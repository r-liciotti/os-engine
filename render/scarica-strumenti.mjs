#!/usr/bin/env node
// Prepara gli strumenti esterni del motore in cartellaStrumenti():
// - Chrome (chrome-headless-shell) con @puppeteer/browsers, su Mac e Windows;
// - FFmpeg LGPL: su Windows lo zip già pronto di BtbN/FFmpeg-Builds, su Mac l'archivio già pronto del rilascio di
//   os-engine (ffmpeg-mac.mjs); con OS_ENGINE_FFMPEG_DAI_SORGENTI=1 sul Mac si compila dai sorgenti (servono gli strumenti di Xcode);
// - i suoni di catalogo/suoni.json in <cartella>/suoni (un errore non fa fallire lo strumento);
// - la prova del PC (prova-pc.mjs, al massimo circa 90 s): processi Chrome e schede, salvati in configurazione-pc.json.
// Uso: npx os-engine-strumenti [--prova | --senza-prova] [--senza-suoni]   (oppure npm run strumenti nel repository).
// Rieseguirlo non rifà nulla se le versioni in render/versioni-strumenti.json non sono cambiate e la prova del PC vale
// ancora per questa macchina. --prova la rifà comunque; --senza-prova (o la variabile CI) la salta. Un errore della prova
// non fa fallire lo strumento: i render useranno la stima dai core. --senza-suoni non scarica i suoni (per la CI).
import { Browser, detectBrowserPlatform, install } from '@puppeteer/browsers';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { costruisciFfmpegMac } from './costruisci-ffmpeg-mac.mjs';
import { verificaLicenzaFfmpeg } from './ffmpeg.mjs';
import { scaricaFfmpegMac, sceltaFfmpegMac } from './ffmpeg-mac.mjs';
import { improntaPc, leggiConfigurazione } from './parallelo.mjs';
import { FILE_REGISTRO } from './registro.mjs';
import { scaricaSuoni } from './suoni.mjs';
import { eseguiProvaPc, provaDaFare, provaSaltata } from './prova-pc.mjs';
import { cartellaStrumenti, eseguibile, rinomina, scaricaVerificato, versioniStrumenti } from './strumenti.mjs';

const VERSIONE_INSTALLATA = 'versione-os-engine.json';

async function preparaChrome(cartella) {
  const { buildId } = versioniStrumenti().chrome;
  const platform = detectBrowserPlatform();
  if (!platform) throw new Error(`Sistema non supportato da Chrome for Testing: ${process.platform} ${process.arch}`);
  console.log(`[strumenti] Chrome headless shell ${buildId} (${platform})`);
  const installato = await install({
    browser: Browser.CHROMEHEADLESSSHELL,
    buildId,
    platform,
    cacheDir: path.join(cartella, 'chrome'),
  });
  console.log(`[strumenti] Chrome: ${installato.executablePath}`);
}

// Su Windows lo zip contiene <nome>/bin/{ffmpeg,ffprobe,ffplay}.exe, LICENSE.txt e doc/.
async function scaricaFfmpegWindows(cartella) {
  const v = versioniStrumenti().ffmpegWindows;
  const lavoro = path.join(cartella, 'scaricati');
  fs.rmSync(lavoro, { recursive: true, force: true });
  try {
    console.log(`[strumenti] FFmpeg LGPL ${v.versione}: scarico ${v.url}`);
    const zip = await scaricaVerificato(v.url, v.sha256, path.join(lavoro, path.basename(new URL(v.url).pathname)));
    const estratto = path.join(lavoro, 'estratto');
    fs.mkdirSync(estratto);
    // tar.exe di Windows (bsdtar, presente da Windows 10 1803) scompatta gli zip; non quello di Git Bash.
    const tar = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe');
    execFileSync(tar, ['-xf', zip, '-C', estratto], { stdio: 'inherit', windowsHide: true });
    const [radice] = fs.readdirSync(estratto);
    const destinazione = path.join(cartella, 'ffmpeg');
    fs.rmSync(destinazione, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    // Defender controlla gli .exe appena estratti: la cartella può restare bloccata per un attimo
    await rinomina(path.join(estratto, radice), destinazione);
    fs.rmSync(path.join(destinazione, 'bin', 'ffplay.exe'), { force: true }); // non serve al motore
  } finally {
    fs.rmSync(lavoro, { recursive: true, force: true });
  }
}

// Cosa si installa, scritto in <cartella>/ffmpeg/versione-os-engine.json: se cambia, FFmpeg si rifà.
// Sul Mac l'archivio pronto si riconosce dallo SHA-256 (non dall'URL, che OS_ENGINE_FFMPEG_MAC_URL può cambiare).
function ffmpegAtteso() {
  const v = versioniStrumenti();
  if (process.platform === 'win32') return { attesa: v.ffmpegWindows };
  const scelta = sceltaFfmpegMac();
  if (scelta.modo === 'compila') return { scelta, attesa: { arch: process.arch, ...v.ffmpegMac } };
  return { scelta, attesa: { arch: scelta.arch, versione: scelta.versione, sha256: scelta.sha256 } };
}

async function preparaFfmpeg(cartella) {
  if (!['win32', 'darwin'].includes(process.platform)) throw new Error(`Sistema non supportato: ${process.platform}`);
  const { scelta, attesa: datiAttesi } = ffmpegAtteso();
  const attesa = JSON.stringify(datiAttesi);
  const fileVersione = path.join(cartella, 'ffmpeg', VERSIONE_INSTALLATA);
  const pronto =
    fs.existsSync(fileVersione) &&
    fs.readFileSync(fileVersione, 'utf8') === attesa &&
    ['ffmpeg', 'ffprobe'].every((n) => fs.existsSync(path.join(cartella, 'ffmpeg', 'bin', eseguibile(n))));
  if (pronto) {
    console.log(`[strumenti] FFmpeg già pronto in ${path.join(cartella, 'ffmpeg')}`);
    return;
  }
  if (process.platform === 'win32') await scaricaFfmpegWindows(cartella);
  else if (scelta.modo === 'compila') {
    console.log('[strumenti] FFmpeg per macOS: compilo dai sorgenti (OS_ENGINE_FFMPEG_DAI_SORGENTI=1)');
    await costruisciFfmpegMac({ cartella });
  } else await scaricaFfmpegMac({ cartella, ...scelta });
  fs.writeFileSync(fileVersione, attesa);
  console.log(`[strumenti] FFmpeg: ${path.join(cartella, 'ffmpeg', 'bin')}`);
}

// I suoni non sono indispensabili: un errore (rete, file cambiato) è solo un avviso, i render senza suoni funzionano.
async function preparaSuoni(cartella) {
  if (process.argv.slice(2).includes('--senza-suoni')) {
    console.log('[strumenti] suoni saltati (--senza-suoni)');
    return;
  }
  try {
    const { scaricati, presenti, mancanti } = await scaricaSuoni({ cartella, log: (m) => console.log(`[strumenti] ${m}`) });
    console.log(`[strumenti] suoni: ${scaricati} scaricati, ${presenti} già presenti`);
    if (mancanti.length) {
      console.warn(`[strumenti] suoni non scaricati: ${mancanti.map((m) => m.id).join(', ')} (primo errore: ${mancanti[0].errore}); rieseguendo il comando si riprova`);
    }
  } catch (e) {
    console.warn(`[strumenti] suoni non scaricati: ${e.message}`);
  }
}

async function provaDelPc(cartella) {
  const argv = process.argv.slice(2);
  const saltata = provaSaltata({ argv, env: process.env });
  if (saltata) {
    console.log(`[strumenti] ${saltata}`);
    return;
  }
  try {
    const conf = leggiConfigurazione(cartella);
    if (!provaDaFare(conf, improntaPc(), { forza: argv.includes('--prova') })) {
      if (conf.esito === 'fallita') {
        console.log(`[strumenti] prova del PC fallita il ${conf.data?.slice(0, 10) ?? '?'} (${String(conf.errore).split('\n')[0]}): i render usano la stima dai core; riprova con --prova`);
      } else {
        const { processi, schede } = conf.scelta;
        console.log(`[strumenti] configurazione del PC già provata: ${processi} ${processi === 1 ? 'processo' : 'processi'} Chrome × ${schede} schede (--prova per rifarla)`);
      }
      return;
    }
    await eseguiProvaPc({ cartella });
  } catch (e) {
    console.error(`[strumenti] prova del PC non riuscita: ${e.message}; i render useranno la stima dai core`);
  }
}

const cartella = cartellaStrumenti();
fs.mkdirSync(cartella, { recursive: true });
console.log(`[strumenti] cartella: ${cartella}`);
// da farsi mandare da chi ha problemi di render: non contiene percorsi né nomi di corsi
console.log(`[strumenti] registro dei render: ${path.join(cartella, FILE_REGISTRO)}`);
try {
  await preparaChrome(cartella);
  await preparaFfmpeg(cartella);
  // Controllo finale con lo stesso codice del render: OS_ENGINE_FFMPEG non deve deviare su un altro FFmpeg qui.
  delete process.env.OS_ENGINE_FFMPEG;
  delete process.env.OS_ENGINE_FFPROBE;
  verificaLicenzaFfmpeg();
  await preparaSuoni(cartella);
  await provaDelPc(cartella);
  console.log('[strumenti] pronto.');
} catch (e) {
  console.error(`[strumenti] ERRORE: ${e.message}`);
  process.exit(1);
}
