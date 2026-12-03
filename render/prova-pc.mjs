// Prova del PC (piani/2026-12-02-processi-chrome-design.md §5.2): quanti processi Chrome e quante schede rendono più
// veloce un render su questa macchina, con la codifica vera del sistema e a priorità bassa come i render veri.
// La esegue os-engine-strumenti; il risultato va in configurazione-pc.json (parallelo.mjs), aggiornato dopo ogni misura.
//
// Regola: prima 1 × 4 (i vecchi predefiniti: riferimento e soglia minima), poi 2 schede per processo con 2, 3, 4, 6, 8
// processi (fino a core logici / 2 e RAM in GB / 2), fermandosi appena un passo guadagna meno del 10%; si sceglie la
// configurazione più piccola entro il 90% della più veloce (margine per il calore e per chi usa il PC: una prova di un
// minuto non vede il rallentamento termico di un portatile dopo minuti di carico), mai più lenta di 1 × 4; infine, con
// quei processi, 1 scheda per processo se è più veloce di oltre il 3%. Tutto in al massimo LIMITE_PROVA_S secondi.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { configurazioneValida, improntaPc, scriviConfigurazione, VERSIONE_PROVA } from './parallelo.mjs';
import { ripulisciMessaggio, scriviRegistro } from './registro.mjs';
import { renderVideo } from './render.mjs';
import { cartellaStrumenti } from './strumenti.mjs';

export const LIMITE_PROVA_S = 90;
const PASSI = [2, 3, 4, 6, 8];
const GUADAGNO_MINIMO = 1.1; // un passo deve dare almeno il 10% in più del precedente
const MARGINE = 0.9; // la più piccola entro il 90% della più veloce
const RUMORE = 1.03; // 1 scheda per processo vince solo se più veloce di oltre il 3%
const SCENA = path.join(import.meta.dirname, 'prova-pc', 'radice.tsx');
const SECONDI_PER_MISURA = 6; // fase dei fotogrammi di ogni configurazione
// Limite di ogni chiamata a Chrome nei render della prova (il predefinito è 300 s): un Chrome appeso fa fallire la
// misura in mezzo minuto, invece di tenere ferma la prova per cinque minuti e farla interrompere prima di ogni salvataggio.
const ATTESA_S = 30;

const chiave = ({ processi, schede }) => `${processi} × ${schede}`;
const numero = (x, cifre = 1) => x.toFixed(cifre).replace('.', ',');

// `misure`: la salita (misure[0] è 1 × 4). Restituisce { processi, schede }.
export function regolaScelta(misure) {
  const base = misure[0];
  const migliore = Math.max(...misure.map((x) => x.fps));
  const [scelta] = misure
    .filter((x) => x.fps >= MARGINE * migliore && x.fps >= base.fps)
    .sort((a, b) => a.processi - b.processi || a.schede - b.schede);
  return { processi: scelta.processi, schede: scelta.schede };
}

// `misura({ processi, schede })` → { fps, secondi } (secondi: durata intera della misura, per stimare la prossima).
// `ora()`: secondi trascorsi (orologio iniettabile nei test). `suMisura({ misure, scelta })` dopo ogni misura riuscita,
// con la scelta provvisoria: chi chiama la salva, così una prova interrotta lascia comunque una scelta usabile.
export async function provaPc({ misura, coreLogici, ramGB, limiteS = LIMITE_PROVA_S, ora = () => performance.now() / 1000, suMisura }) {
  const inizio = ora();
  const misure = [];
  const salita = [];
  let scelta;
  let ultima;
  const registra = (x, r) => {
    misure.push(x);
    ultima = r.secondi;
    suMisura?.({ misure: misure.map((y) => ({ ...y })), scelta: { ...scelta } });
  };
  const restaTempo = () => ora() - inizio + ultima <= limiteS;

  let r;
  try {
    r = await misura({ processi: 1, schede: 4 });
  } catch (e) {
    return { esito: 'fallita', completa: true, misure, errore: e.message };
  }
  salita.push({ processi: 1, schede: 4, fps: r.fps });
  scelta = { processi: 1, schede: 4 };
  registra(salita[0], r);

  const massimo = Math.min(8, Math.floor(coreLogici / 2), Math.floor(ramGB / 2));
  let errore = false;
  for (const processi of PASSI) {
    if (processi > massimo || !restaTempo()) break;
    try {
      r = await misura({ processi, schede: 2 * processi });
    } catch {
      errore = true; // Chrome che non parte, memoria: si sceglie tra le configurazioni già misurate
      break;
    }
    const x = { processi, schede: 2 * processi, fps: r.fps };
    const precedente = salita.at(-1);
    salita.push(x);
    scelta = regolaScelta(salita);
    registra(x, r);
    if (x.fps < GUADAGNO_MINIMO * precedente.fps) break;
  }

  if (!errore && scelta.processi > 1 && restaTempo()) {
    const { processi } = scelta;
    const fpsScelta = salita.find((x) => x.processi === scelta.processi && x.schede === scelta.schede).fps;
    try {
      r = await misura({ processi, schede: processi });
      const x = { processi, schede: processi, fps: r.fps };
      if (x.fps > RUMORE * fpsScelta) scelta = { processi, schede: processi };
      registra(x, r);
    } catch {}
  }
  return { esito: 'riuscita', completa: true, scelta, misure };
}

// Prova vera: render della scena di prova con renderVideo, configurazione scritta in `cartella` dopo ogni misura.
// `render`: renderVideo, sostituibile nei test.
export async function eseguiProvaPc({ cartella = cartellaStrumenti(), suRiga = (t) => console.log(`[strumenti] ${t}`), limiteS = LIMITE_PROVA_S, render = renderVideo } = {}) {
  const t0 = performance.now();
  const impronta = improntaPc();
  const base = { versioneProva: VERSIONE_PROVA, impronta };
  const lavoro = path.join(os.tmpdir(), 'os-engine', `prova-pc-${process.pid}`);
  fs.mkdirSync(lavoro, { recursive: true });
  let n = 0;
  // Grafica dell'ultimo render della prova: salvata con la scelta (piani/2026-12-02-scheda-grafica-design.md §5.3).
  let grafica = null;
  const rendi = async ({ processi, schede, fotogrammi }) => {
    const inizio = performance.now();
    const uscita = path.join(lavoro, `prova-${++n}.mp4`);
    const r = await render({ ingresso: SCENA, composizione: 'ProvaPc', props: { fotogrammi }, uscita, publicDir: lavoro, processi, schede, attesaS: ATTESA_S, priorita: 'bassa', registro: false });
    if (r.grafica) grafica = { gradino: r.grafica.gradino, nome: r.grafica.nome, tipo: r.grafica.tipo };
    fs.rmSync(uscita, { force: true });
    return { fps: fotogrammi / r.misure.fasi.fotogrammi, secondi: (performance.now() - inizio) / 1000 };
  };
  const salva = (conf) => scriviConfigurazione({ ...base, ...conf, ...(grafica ? { grafica } : {}), data: new Date().toISOString() }, cartella);

  suRiga(`prova del PC: circa ${limiteS} secondi (processi Chrome e schede più veloci su questo computer)`);
  let esito;
  try {
    // Riscaldamento (primo avvio di Chrome, cache del disco), scartato; dà un'idea della velocità per dosare i fotogrammi.
    let fps;
    try {
      ({ fps } = await rendi({ processi: 1, schede: 1, fotogrammi: 15 }));
    } catch (e) {
      esito = { esito: 'fallita', completa: true, misure: [], errore: e.message };
    }
    if (!esito) {
      const trascorso = (performance.now() - t0) / 1000;
      let precedente = null;
      const misura = async (c) => {
        // fotogrammi per circa SECONDI_PER_MISURA s di fase dei fotogrammi; la prima volta dalla velocità a 1 × 1
        const fotogrammi = Math.min(900, Math.max(30, Math.round((precedente ?? 2 * fps) * SECONDI_PER_MISURA)));
        const r = await rendi({ ...c, fotogrammi });
        // con 1 scheda per processo (controllo finale, dopo la salita) il confronto col passo prima non dice nulla
        const unaPerProcesso = c.processi > 1 && c.schede === c.processi;
        const guadagno = unaPerProcesso ? ' (1 scheda per processo)'
          : precedente ? ` (${r.fps >= precedente ? '+' : ''}${Math.round((r.fps / precedente - 1) * 100)}% sul passo prima)` : '';
        suRiga(`  ${chiave(c)}: ${numero(r.fps)} fotogrammi/s${guadagno}`);
        precedente = r.fps;
        return r;
      };
      esito = await provaPc({
        misura, coreLogici: impronta.coreLogici, ramGB: impronta.ramGB, limiteS: limiteS - trascorso,
        suMisura: ({ misure, scelta }) => salva({ esito: 'riuscita', completa: false, scelta, misure }),
      });
    }
  } finally {
    fs.rmSync(lavoro, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
  salva(esito);
  // Una riga nel registro della macchina per tutta la prova (i suoi render non ne scrivono).
  scriviRegistro({
    data: new Date().toISOString(), tipo: 'prova', esito: esito.esito, ...(esito.errore ? { errore: ripulisciMessaggio(esito.errore) } : {}),
    ...impronta, chrome: ripulisciMessaggio(impronta.chrome), scelta: esito.scelta ?? null, grafica, misure: esito.misure,
    secondi: (performance.now() - t0) / 1000,
  }, { cartella });
  const secondi = Math.round((performance.now() - t0) / 1000);
  if (esito.esito === 'fallita') {
    suRiga(`prova del PC non riuscita (${esito.errore.split('\n')[0]}): i render useranno la stima dai core; riprova con --prova`);
  } else {
    const { scelta, misure } = esito;
    const fpsDi = (c) => misure.find((x) => x.processi === c.processi && x.schede === c.schede).fps;
    const migliore = misure.reduce((a, b) => (b.fps > a.fps ? b : a));
    const motivo = migliore.processi === scelta.processi && migliore.schede === scelta.schede
      ? 'la più veloce'
      : `la più veloce, ${chiave(migliore)}, dava solo il ${Math.round((migliore.fps / fpsDi(scelta) - 1) * 100)}% in più`;
    suRiga(`scelta: ${scelta.processi} ${scelta.processi === 1 ? 'processo' : 'processi'} Chrome × ${scelta.schede} schede, ${numero(fpsDi(scelta))} fotogrammi/s (${motivo}); prova in ${secondi} s`);
  }
  return { ...base, ...esito };
}

// La prova va (ri)fatta? Sì se manca, se non vale per questa macchina, se è stata interrotta, o con `forza`.
// Una prova fallita su questa stessa macchina non si ritenta da sola (si rifà con --prova).
export function provaDaFare(conf, impronta = improntaPc(), { forza = false } = {}) {
  if (forza || !conf || !configurazioneValida(conf, impronta)) return true;
  if (conf.esito === 'fallita') return false;
  return conf.completa !== true;
}

// Motivo per non fare la prova (--senza-prova, oppure CI impostata come in GitHub Actions), altrimenti null.
export function provaSaltata({ argv = [], env = {} } = {}) {
  if (argv.includes('--senza-prova')) return 'prova del PC saltata (--senza-prova)';
  if (env.CI) return 'prova del PC saltata (CI impostata)';
  return null;
}
