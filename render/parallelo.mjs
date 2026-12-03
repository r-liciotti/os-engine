// Quante schede e quanti processi Chrome usa un render (piani/2026-12-02-processi-chrome-design.md §5.1, §5.3):
// - valori del chiamante, se ne dà almeno uno (come prima: gli altri a PREDEFINITI);
// - altrimenti la scelta della prova del PC (prova-pc.mjs, eseguita da os-engine-strumenti) salvata in
//   <cartella strumenti>/configurazione-pc.json, se è di questa macchina (impronta) e di questa versione della prova;
// - altrimenti una stima dai core. Sotto node --test (NODE_TEST_CONTEXT, impostata anche nei processi figli) sempre
//   PREDEFINITI: i test girano in parallelo e non devono aprire decine di Chrome.
// Un file mancante, rovinato o di un'altra macchina non è mai un errore: si usa la stima.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cartellaStrumenti, rinominaSync, versioniStrumenti } from './strumenti.mjs';

// Da alzare quando cambiano la prova o la regola di scelta: le configurazioni salvate prima non valgono più.
// 2: la prova misura con la grafica dei render (piani/2026-12-02-scheda-grafica-design.md §5.3); le prove di prima
// erano col processore e con la scheda la scelta migliore cambia.
export const VERSIONE_PROVA = 2;
export const FILE_CONFIGURAZIONE = 'configurazione-pc.json';
export const PREDEFINITI = { schede: 4, processi: 1 };

// Ciò che, se cambia, rende vecchia la prova: processore, core, RAM, sistema e sua versione, Chrome.
export function improntaPc() {
  return {
    cpu: os.cpus()[0]?.model?.trim() ?? 'sconosciuta',
    coreLogici: os.cpus().length,
    ramGB: Math.round(os.totalmem() / 2 ** 30),
    sistema: process.platform,
    sistemaVersione: os.release(),
    arch: process.arch,
    chrome: process.env.OS_ENGINE_CHROME || versioniStrumenti().chrome.buildId,
  };
}

const intero = (v) => Number.isInteger(v) && v >= 1;
const oggetto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// La configurazione salvata, oppure null se manca o non ha la forma attesa.
export function leggiConfigurazione(cartella = cartellaStrumenti()) {
  let conf;
  try {
    conf = JSON.parse(fs.readFileSync(path.join(cartella, FILE_CONFIGURAZIONE), 'utf8'));
  } catch {
    return null;
  }
  if (!oggetto(conf) || !oggetto(conf.impronta)) return null;
  if (conf.esito === 'riuscita') return oggetto(conf.scelta) && intero(conf.scelta.processi) && intero(conf.scelta.schede) ? conf : null;
  return conf.esito === 'fallita' ? conf : null;
}

// Scrittura atomica: un render che legge nel frattempo trova il file vecchio o quello nuovo, mai uno a metà.
export function scriviConfigurazione(conf, cartella = cartellaStrumenti()) {
  fs.mkdirSync(cartella, { recursive: true });
  const finale = path.join(cartella, FILE_CONFIGURAZIONE);
  const temporaneo = `${finale}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temporaneo, `${JSON.stringify(conf, null, 2)}\n`);
    rinominaSync(temporaneo, finale);
  } finally {
    fs.rmSync(temporaneo, { force: true });
  }
}

export function configurazioneValida(conf, impronta = improntaPc()) {
  if (!oggetto(conf) || conf.versioneProva !== VERSIONE_PROVA || !oggetto(conf.impronta)) return false;
  const chiavi = Object.keys(impronta);
  return Object.keys(conf.impronta).length === chiavi.length && chiavi.every((k) => conf.impronta[k] === impronta[k]);
}

// Stima senza prova: mai meno di oggi (4 schede).
export function stima(coreLogici = os.cpus().length) {
  const processi = Math.max(1, Math.min(4, Math.floor(coreLogici / 4)));
  return { processi, schede: Math.max(4, 2 * processi) };
}

// `fotogrammi`: con renderFotogrammi, quanti ne servono (più schede che fotogrammi non servono).
export function scegliParallelo({ schede, processi, fotogrammi } = {}, opzioni = {}) {
  const { sottoTest = Boolean(process.env.NODE_TEST_CONTEXT) } = opzioni;
  let scelta;
  if (schede != null || processi != null) {
    scelta = { schede: schede ?? PREDEFINITI.schede, processi: processi ?? PREDEFINITI.processi, origine: 'chiamante' };
  } else if (sottoTest) {
    scelta = { ...PREDEFINITI, origine: 'predefinito' };
  } else {
    const conf = 'configurazione' in opzioni ? opzioni.configurazione : leggiConfigurazione();
    if (conf?.esito === 'riuscita' && configurazioneValida(conf, opzioni.impronta ?? improntaPc())) {
      scelta = { schede: conf.scelta.schede, processi: conf.scelta.processi, origine: 'prova' };
      if (conf.grafica) scelta.graficaProva = conf.grafica;
    } else {
      scelta = { ...stima(opzioni.coreLogici), origine: 'stima' };
    }
    if (fotogrammi != null) scelta.schede = Math.min(scelta.schede, fotogrammi);
  }
  const r = { processi: Math.min(scelta.processi, scelta.schede), schede: scelta.schede, origine: scelta.origine };
  // grafica con cui è stata fatta la prova: il riepilogo suggerisce di rifarla se i render ne usano un'altra
  if (scelta.graficaProva) r.graficaProva = scelta.graficaProva;
  return r;
}
