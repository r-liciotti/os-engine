// Lettore dell'anteprima: carica la pagina di render (pagina.tsx, con window.__anteprima = true, quindi
// il mosso resta a strati) e le mette intorno i comandi: play/pausa, cursore, passo di un fotogramma,
// numero del fotogramma e tempo. Tasti: spazio = play/pausa, frecce = ±1 fotogramma, Maiusc+frecce = ±10.
//
// Riproduzione: requestAnimationFrame; a ogni giro si calcola il fotogramma dovuto dall'orologio e si disegna
// solo quello (se il disegno è lento i fotogrammi in mezzo si saltano, il tempo non rallenta).
//
// Audio: le tracce compaiono in window.__audio solo quando la loro <Audio> viene disegnata. Il lettore le
// raccoglie dopo ogni disegno e crea un HTMLAudioElement per ciascuna; una traccia inizia quindi appena
// la riproduzione raggiunge il suo fotogramma (al più un fotogramma di ritardo, nessun disegno in anticipo).
// Mentre si riproduce, currentTime viene riallineato a (f - daFotogramma + startFrom) / fps se si discosta
// di oltre 0,25 s. In pausa o durante lo scorrimento del cursore l'audio è fermo.
import './pagina.tsx';

type Traccia = { src: string; daFotogramma: number; startFrom: number };

const ID = 'os-engine-lettore';
const SOGLIA_AUDIO_S = 0.25;

const crea = <K extends keyof HTMLElementTagNameMap>(tag: K, stile = '', testo = '') => {
  const el = document.createElement(tag);
  el.style.cssText = stile;
  el.textContent = testo;
  return el;
};

const tempo = (f: number, fps: number) => {
  const s = f / fps;
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}`;
};

async function avvia() {
  while (!window.__pronto) {
    if (window.__errore) return mostraErrore(window.__errore);
    await new Promise((r) => setTimeout(r, 30));
  }
  const { durationInFrames: durata, fps, width, height } = window.__info!;
  const radice = document.getElementById('radice')!;

  // Struttura: pagina scura, scena scalata al riquadro, barra dei comandi in basso.
  for (const el of [document.documentElement, document.body]) {
    el.style.width = '100%';
    el.style.height = '100%';
  }
  document.body.style.cssText += ';background:#1b1b1f;color:#e8e8ec;font:14px system-ui,sans-serif;display:flex;flex-direction:column';
  const riquadro = crea('div', 'flex:1;position:relative;overflow:hidden;min-height:0');
  const scena = crea('div', `position:absolute;left:0;top:0;width:${width}px;height:${height}px;transform-origin:0 0;box-shadow:0 0 0 1px #444`);
  document.body.insertBefore(riquadro, radice);
  riquadro.appendChild(scena);
  scena.appendChild(radice);
  const adatta = () => {
    const k = Math.min(riquadro.clientWidth / width, riquadro.clientHeight / height);
    scena.style.transform = `translate(${(riquadro.clientWidth - width * k) / 2}px,${(riquadro.clientHeight - height * k) / 2}px) scale(${k})`;
  };
  addEventListener('resize', adatta);
  adatta();

  const barra = crea('div', 'display:flex;align-items:center;gap:10px;padding:8px 12px;background:#26262c;border-top:1px solid #3a3a42');
  barra.id = ID;
  const bottone = (testo: string, titolo: string) => {
    const b = crea('button', 'min-width:36px;padding:4px 10px;font:inherit;cursor:pointer', testo);
    b.title = titolo;
    return b;
  };
  const indietro = bottone('◀', 'Fotogramma precedente');
  const riproduci = bottone('Play', 'Play / Pausa (spazio)');
  const avanti = bottone('▶', 'Fotogramma successivo');
  const cursore = crea('input', 'flex:1');
  cursore.type = 'range';
  cursore.min = '0';
  cursore.max = String(durata - 1);
  cursore.value = '0';
  const etichetta = crea('span', 'min-width:260px;text-align:right;font-variant-numeric:tabular-nums');
  barra.append(indietro, riproduci, avanti, cursore, etichetta);
  document.body.appendChild(barra);

  let corrente = 0;
  let inRiproduzione = false;
  let t0 = 0;
  let f0 = 0;
  let richiesto: number | null = null; // ultimo fotogramma chiesto durante un disegno in corso
  let disegnando = false;
  const audio = new Map<string, { traccia: Traccia; el: HTMLAudioElement }>();

  const aggiorna = () => {
    cursore.value = String(corrente);
    etichetta.textContent = `fotogramma ${corrente + 1} / ${durata}  ·  ${tempo(corrente, fps)} / ${tempo(durata, fps)}`;
    riproduci.textContent = inRiproduzione ? 'Pausa' : 'Play';
  };

  const raccogliAudio = () => {
    for (const t of ((window as any).__audio ?? []) as Traccia[]) {
      const chiave = `${t.src}|${t.daFotogramma}|${t.startFrom}`;
      if (!audio.has(chiave)) {
        const el = new Audio(t.src);
        el.preload = 'auto';
        audio.set(chiave, { traccia: t, el });
      }
    }
  };
  // Allinea le tracce al fotogramma `f`; `suona` = in riproduzione.
  const sincronizzaAudio = (f: number, suona: boolean) => {
    for (const { traccia, el } of audio.values()) {
      const secondi = (f - traccia.daFotogramma + traccia.startFrom) / fps;
      const attiva = suona && secondi >= 0 && !(el.duration && secondi >= el.duration);
      if (!attiva) {
        if (!el.paused) el.pause();
        continue;
      }
      if (Math.abs(el.currentTime - secondi) > SOGLIA_AUDIO_S) el.currentTime = secondi;
      if (el.paused) el.play().catch(() => {}); // il browser può rifiutare finché l'utente non ha interagito
    }
  };

  // Disegna sempre l'ultimo fotogramma richiesto; richieste intermedie si saltano.
  const vai = async (f: number) => {
    corrente = Math.min(durata - 1, Math.max(0, Math.round(f)));
    aggiorna();
    richiesto = corrente;
    if (disegnando) return;
    disegnando = true;
    try {
      while (richiesto !== null) {
        const n = richiesto;
        richiesto = null;
        await window.__vai(n, 0);
        raccogliAudio();
      }
    } catch (e) {
      mostraErrore(e instanceof Error ? e.message : String(e));
      inRiproduzione = false;
    } finally {
      disegnando = false;
    }
  };

  const giro = () => {
    if (!inRiproduzione) return;
    const dovuto = f0 + Math.floor(((performance.now() - t0) / 1000) * fps);
    if (dovuto >= durata - 1) {
      void vai(durata - 1);
      pausa();
      return;
    }
    if (dovuto !== corrente && !disegnando) { // se il disegno è ancora in corso si salta a quello dovuto al giro dopo
      void vai(dovuto);
      sincronizzaAudio(dovuto, true);
    }
    requestAnimationFrame(giro);
  };
  const play = () => {
    if (inRiproduzione) return;
    if (corrente >= durata - 1) corrente = 0;
    inRiproduzione = true;
    f0 = corrente;
    t0 = performance.now();
    aggiorna();
    void vai(corrente);
    sincronizzaAudio(corrente, true);
    requestAnimationFrame(giro);
  };
  const pausa = () => {
    inRiproduzione = false;
    sincronizzaAudio(corrente, false);
    aggiorna();
  };
  const sposta = (f: number) => {
    pausa();
    void vai(f);
  };

  riproduci.onclick = () => (inRiproduzione ? pausa() : play());
  indietro.onclick = () => sposta(corrente - 1);
  avanti.onclick = () => sposta(corrente + 1);
  cursore.oninput = () => sposta(Number(cursore.value));
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
    const passo = e.shiftKey ? 10 : 1;
    if (e.key === ' ') riproduci.click();
    else if (e.key === 'ArrowLeft') sposta(corrente - passo);
    else if (e.key === 'ArrowRight') sposta(corrente + passo);
    else return;
    e.preventDefault();
  });
  aggiorna();
}

function mostraErrore(messaggio: string) {
  const el = document.getElementById('os-engine-errore') ?? document.body.appendChild(crea('pre', 'position:fixed;left:0;right:0;bottom:0;margin:0;padding:12px;background:#5a1d1d;color:#fff;white-space:pre-wrap;z-index:10'));
  el.id = 'os-engine-errore';
  el.textContent = messaggio;
}

avvia().catch((e: unknown) => mostraErrore(e instanceof Error ? e.message : String(e)));
