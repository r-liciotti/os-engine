#!/usr/bin/env node
// Banco di prova per la velocità del render (strumento di sviluppo, fuori dal pacchetto npm).
// Confronta la cartella di lavoro («dopo») con una versione di riferimento («prima»), alternandole nella stessa sessione.
// Progetto: piani/2026-12-01-banco-di-prova-design.md. Uso: npm run banco -- --contro <tag|commit|ramo> [...]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { eseguiRender, fermaRender, testoAiuto } from './esegui.mjs';
import { argomentiRender, leggiOpzioni, opzioniSupportate, USO } from './opzioni.mjs';
import { avvisiQualita, fedeltaPng, fedeltaTraCartelle, fedeltaVideo, PERDITA_MASSIMA } from './qualita.mjs';
import { preparaRiferimento, pulisciRiferimenti, statoCartella } from './riferimento.mjs';
import { giudica, mediana, ordineGiri } from './statistica.mjs';
import { salvaJson, tabella } from './uscita.mjs';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTCRAFT = path.join(RADICE, 'test', 'scene', 'shotcraft', 'radice.tsx');
const log = (testo) => process.stderr.write(`${testo}\n`);

// Peso relativo di ogni scena nella stima della durata (paper = 1).
export const SCENE_PREDEFINITE = [
  { nome: 'paper', composizione: 'paper', frame: null, peso: 1 },
  { nome: 'icone', composizione: 'icone', frame: null, peso: 7 },
  // drone: il mosso moltiplica gli screenshot; misura del 2026-12-01 sul Mac Intel, paper 4,2 s e drone f0-9 49,4 s
  { nome: 'drone f0-9', chiave: 'drone', composizione: 'drone', frame: [...Array(10).keys()], peso: 12 },
];

export function leggiDescrittore(file) {
  const errore = (m) => new Error(`--corso: ${m} (${file})`);
  let d;
  try {
    d = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw errore(`descrittore illeggibile: ${e.message}`);
  }
  for (const campo of ['nome', 'ingresso', 'composizione', 'publicDir', 'fotogrammi']) if (d[campo] === undefined) throw errore(`manca il campo ${campo}`);
  const [da, a] = d.fotogrammi;
  if (!Number.isInteger(da) || !Number.isInteger(a) || da < 0 || da > a) throw errore(`fotogrammi deve essere [da, a] con 0 ≤ da ≤ a: ${JSON.stringify(d.fotogrammi)}`);
  const base = path.dirname(path.resolve(file));
  const ingresso = path.resolve(base, d.ingresso);
  if (!fs.existsSync(ingresso)) throw errore(`ingresso inesistente: ${ingresso}`);
  return { nome: String(d.nome), ingresso, composizione: String(d.composizione), publicDir: path.resolve(base, d.publicDir), fotogrammi: [da, a] };
}

export function statoMacchina() {
  const cpu = os.cpus();
  let alimentazione = 'non disponibile';
  if (process.platform === 'darwin') {
    try {
      const out = execFileSync('pmset', ['-g', 'batt'], { encoding: 'utf8' });
      alimentazione = /AC Power/.test(out) ? 'rete' : /Battery Power/.test(out) ? 'batteria' : alimentazione;
    } catch {}
  }
  return {
    sistema: `${process.platform}-${process.arch}`,
    cpu: cpu[0]?.model?.trim() ?? 'sconosciuta',
    core: cpu.length,
    memoriaLiberaGB: Math.round((os.freemem() / 1e9) * 10) / 10,
    carico: process.platform === 'win32' ? 'non disponibile' : os.loadavg().map((x) => Math.round(x * 100) / 100),
    alimentazione,
  };
}

// Argomenti dell'encoder H.264 di ciascuna versione: se differiscono, peso, fedeltà e tempo di codifica ne risentono.
export async function avvisiCodifica(motorePrima, motoreDopo) {
  const leggi = (motore) => {
    const url = pathToFileURL(path.join(motore, 'render', 'ffmpeg.mjs')).href;
    const codice = `const m = await import(${JSON.stringify(url)}); console.log(JSON.stringify(m.codificatoreH264(30)));`;
    try {
      return execFileSync(process.execPath, ['--input-type=module', '-e', codice], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return null;
    }
  };
  const prima = leggi(motorePrima);
  const dopo = leggi(motoreDopo);
  if (prima === null || dopo === null) return [`codifica non confrontabile con la versione ${prima === null ? 'prima' : 'dopo'}`];
  if (prima !== dopo) return [`codifica diversa: prima ${JSON.parse(prima).join(' ')}, dopo ${JSON.parse(dopo).join(' ')}`];
  return [];
}

const temporanea = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `os-engine-banco-${nome}-`));
const cancella = (dir) => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });

// Fedeltà e peso di una scena dal primo giro di ciascuna versione. Non lancia mai: un errore (decodifica, SSIM,
// fotogramma senza riferimento, FFmpeg interrotto da Ctrl+C) diventa { fedelta: { errore } } e un avviso, così
// il banco salva comunque il JSON con i tempi già misurati.
export async function misuraQualita(scena, conservate) {
  try {
    if (scena.corso) {
      const fedelta = { traLoro: await fedeltaTraCartelle(conservate.dopo, conservate.prima) };
      const avvisi = 1 - fedelta.traLoro.medio > PERDITA_MASSIMA ? [`${scena.nome}: il dopo differisce dal prima, SSIM medio ${fedelta.traLoro.medio.toFixed(5)}`] : [];
      return { fedelta, peso: null, avvisi };
    }
    const chiave = scena.chiave ?? scena.nome;
    const misura = scena.frame ? (u) => fedeltaPng(u, chiave) : (u) => fedeltaVideo(u, chiave);
    const fedelta = { prima: await misura(conservate.prima), dopo: await misura(conservate.dopo) };
    const peso = scena.frame ? null : { prima: fs.statSync(conservate.prima).size, dopo: fs.statSync(conservate.dopo).size };
    return { fedelta, peso, avvisi: avvisiQualita({ scena: chiave, prima: fedelta.prima, dopo: fedelta.dopo }) };
  } catch (e) {
    const messaggio = String(e.message ?? e).split('\n')[0];
    return { fedelta: { errore: messaggio }, peso: null, avvisi: [`${scena.nome}: fedeltà e peso non misurati (${messaggio})`] };
  }
}

export async function principale(argv = process.argv.slice(2)) {
  let o;
  try {
    o = leggiOpzioni(argv);
  } catch (e) {
    log(`${e.message}\n${USO}`);
    return 2;
  }
  if (o.aiuto) {
    process.stdout.write(`${USO}\n`);
    return 0;
  }
  if (o.pulisci) {
    log(`[banco] copie di lavoro rimosse: ${await pulisciRiferimenti(RADICE)}`);
    return 0;
  }

  // Interruzione: si ferma il render in corso, si salvano i giri completati, nessun verdetto.
  let segnale = null;
  const gestori = { SIGINT: () => { segnale ??= 'SIGINT'; fermaRender(); }, SIGTERM: () => { segnale ??= 'SIGTERM'; fermaRender(); } };
  for (const [s, g] of Object.entries(gestori)) process.on(s, g);
  const lavoro = temporanea('lavoro');
  try {
    let corso = null;
    let prima;
    let supportate;
    try {
      corso = o.corso ? leggiDescrittore(o.corso) : null;
      prima = await preparaRiferimento(o.contro, RADICE, { log });
      supportate = { prima: opzioniSupportate(testoAiuto(prima.cartella)), dopo: opzioniSupportate(testoAiuto(RADICE)) };
    } catch (e) {
      log(`Errore: ${e.message}`);
      return 1;
    }
    let argomenti;
    try {
      argomenti = argomentiRender(o, supportate.prima, supportate.dopo);
    } catch (e) {
      log(`Errore: ${e.message}`);
      return 1;
    }
    const motori = { prima: { cartella: prima.cartella, env: prima.env }, dopo: { cartella: RADICE, env: {} } };
    const risultato = {
      data: new Date().toISOString(),
      macchina: { inizio: statoMacchina(), fine: null },
      giri: o.giri,
      prima: { ref: o.contro, breve: prima.breve, commit: prima.commit },
      dopo: statoCartella(RADICE),
      argomenti,
      avvisi: await avvisiCodifica(prima.cartella, RADICE),
      interrotto: false,
      scene: [],
    };

    const pubVuota = path.join(lavoro, 'public');
    fs.mkdirSync(pubVuota);
    const scene = SCENE_PREDEFINITE.filter((s) => !o.solo || o.solo.includes(s.chiave ?? s.nome)).map((s) => ({ ...s, ingresso: SHOTCRAFT, publicDir: pubVuota }));
    if (corso) {
      const [da, a] = corso.fotogrammi;
      const frame = Array.from({ length: a - da + 1 }, (_, i) => da + i);
      scene.push({ nome: corso.nome, composizione: corso.composizione, frame, ingresso: corso.ingresso, publicDir: corso.publicDir, peso: 3 * (frame.length / 100), corso: true });
    }

    let contatore = 0;
    const uscitaDi = (scena) => (scena.frame ? path.join(lavoro, `u${++contatore}`) : path.join(lavoro, `u${++contatore}.mp4`));
    const esegui = (versione, scena, uscita) =>
      eseguiRender({ motore: motori[versione].cartella, env: motori[versione].env, ingresso: scena.ingresso, composizione: scena.composizione, uscita, frame: scena.frame, argomenti, publicDir: scena.publicDir });

    // Riscaldamento: paper una volta per versione, scartato (prima compilazione, cache del disco, avvio a freddo di Chrome).
    log('[banco] riscaldamento (paper, una volta per versione, non conta)');
    const caldo = {};
    for (const v of ['prima', 'dopo']) {
      const u = uscitaDi({ frame: null });
      caldo[v] = await esegui(v, { ingresso: SHOTCRAFT, composizione: 'paper', frame: null, publicDir: pubVuota }, u);
      cancella(u);
      if (caldo[v].errore) risultato.avvisi.push(`riscaldamento ${v}: ${caldo[v].errore.split('\n')[0]}`);
      if (segnale) break;
    }
    if (!segnale && !caldo.prima.errore && !caldo.dopo.errore) {
      const minuti = ((caldo.prima.secondi + caldo.dopo.secondi) * scene.reduce((t, s) => t + s.peso, 0) * o.giri) / 60;
      const m = Math.max(1, Math.round(minuti));
      log(`[banco] durata stimata: circa ${m} ${m === 1 ? 'minuto' : 'minuti'}`);
    }

    for (const scena of scene) {
      if (segnale) break;
      const r = { nome: scena.nome, giri: [], rapporti: null, verdetto: null, errore: null, fedelta: null, peso: null, screenshot: null };
      risultato.scene.push(r);
      const conservate = {};
      for (const [i, ordine] of ordineGiri(o.giri).entries()) {
        const g = {};
        for (const v of ordine) {
          if (segnale) break;
          const u = uscitaDi(scena);
          g[v] = await esegui(v, scena, u);
          log(`[banco] giro ${i + 1}/${o.giri} · ${scena.nome} · ${v}: ${g[v].errore ? `errore (${g[v].errore.split('\n')[0]})` : `${g[v].secondi.toFixed(1).replace('.', ',')} s`}`);
          if (i === 0 && !g[v].errore) conservate[v] = u;
          else cancella(u);
        }
        if (segnale) break;
        r.giri.push(g);
        if (g.prima.errore || g.dopo.errore) {
          r.errore = g.prima.errore ? `prima: ${g.prima.errore}` : `dopo: ${g.dopo.errore}`;
          break;
        }
      }
      if (segnale) break;
      if (!r.errore) {
        const g = giudica(r.giri.map((x) => x.prima.secondi), r.giri.map((x) => x.dopo.secondi));
        r.rapporti = g.rapporti;
        r.verdetto = g.verdetto;
        r.rumorosa = g.rumorosa;
        if (g.rumorosa) {
          const pc = (x) => `${Math.round(x * 100)}%`;
          risultato.avvisi.push(`${scena.nome}: misura rumorosa, una versione varia tra i giri del ${pc(g.variazione)}, più dell'effetto misurato (${pc(Math.abs(1 - mediana(g.rapporti)))}): verdetto sospeso, chiudi gli altri programmi e ripeti`);
        }
        if (!scena.frame) {
          const perFotogramma = (v) => mediana(r.giri.map((g) => g[v].misure && g[v].fotogrammi ? g[v].misure.screenshotMs / g[v].fotogrammi : NaN).filter(Number.isFinite));
          try {
            r.screenshot = { prima: perFotogramma('prima'), dopo: perFotogramma('dopo') };
          } catch {
            r.screenshot = null; // versione senza misure
          }
        }
      }
      // fedeltà e peso sul primo giro di ciascuna versione
      if (conservate.prima && conservate.dopo) {
        const q = await misuraQualita(scena, conservate);
        r.fedelta = q.fedelta;
        r.peso = q.peso;
        risultato.avvisi.push(...q.avvisi);
      }
      for (const u of Object.values(conservate)) cancella(u);
    }

    risultato.interrotto = Boolean(segnale);
    if (risultato.interrotto) for (const s of risultato.scene) s.verdetto = null;
    risultato.macchina.fine = statoMacchina();
    const file = salvaJson(risultato, RADICE);
    process.stdout.write(`${tabella(risultato)}\n`);
    log(`[banco] risultati: ${file}`);
    return segnale ? (segnale === 'SIGINT' ? 130 : 143) : 0;
  } finally {
    for (const [s, g] of Object.entries(gestori)) process.off(s, g);
    cancella(lavoro);
  }
}

const principaleDiretto = (() => {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (principaleDiretto) process.exitCode = await principale();
