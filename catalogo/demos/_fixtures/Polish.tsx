// Strumenti di resa Polish (Fase 0) — piccoli strumenti per dare alle demo la rifinitura «da prodotto finito»: easing di Bézier,
// grana di pellicola, vignettatura, ombra morbida su due livelli / filo di capello / highlight interno, sfocatura di movimento direzionale calcolata in base alla velocità,
// sfondo con gradiente di luce morbida. Tutte funzioni pure di props / frame, render deterministico (niente Math.random / Date).
// Dipende solo da remotion + react; pezzo condiviso opzionale — quando si copia la demo si porta con sé e si correggono i percorsi di import.
import React from 'react';
import { useCurrentFrame } from 'os-engine';

// ───────────────────────── Easing ─────────────────────────

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

// cubic-bezier(x1,y1,x2,y2) → (t)=>number, stesso significato di CSS; risolto con Newton-Raphson, e se fallisce si ripiega sulla bisezione.
// x1/x2 devono stare in [0,1]; y può uscire dall'intervallo (per anticipazione/overshoot). L'input t viene limitato automaticamente a [0,1].
export const bezier = (x1: number, y1: number, x2: number, y2: number) => {
  if (x1 === y1 && x2 === y2) return (t: number) => clamp01(t);
  const ax = 1 - 3 * x2 + 3 * x1, bx = 3 * x2 - 6 * x1, cx = 3 * x1;
  const ay = 1 - 3 * y2 + 3 * y1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
  const sx = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sy = (u: number) => ((ay * u + by) * u + cy) * u;
  const dx = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  const solve = (x: number) => {
    let u = x;
    for (let i = 0; i < 8; i++) {
      const err = sx(u) - x;
      if (Math.abs(err) < 1e-7) return u;
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }
    let lo = 0, hi = 1;
    u = x;
    for (let i = 0; i < 40; i++) {
      const v = sx(u);
      if (Math.abs(v - x) < 1e-7) break;
      if (v < x) lo = u; else hi = u;
      u = (lo + hi) / 2;
    }
    return u;
  };
  return (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : sy(solve(t)));
};

// Preset di easing con nome (ingresso snappy / cambio di posizione smooth / uscita exit / anticipazione anticip / overshoot overshoot)
export const EASE = {
  snappy: bezier(0.16, 1, 0.3, 1), // ease-out forte (≈ expo-out): ingressi, spinte rapide che si assestano
  out: bezier(0.22, 1, 0.36, 1), // ease-out un po' più morbido (≈ quint-out): ingresso di elementi secondari, elementi che seguono
  smooth: bezier(0.65, 0, 0.35, 1), // in-out simmetrico: cambi di posizione, traslazioni di camera
  swift: bezier(0.4, 0, 0.2, 1), // in-out asimmetrico (partenza un po' più rapida, arrivo molto morbido): spostamenti generici
  exit: bezier(0.7, 0, 0.84, 0), // ease-in forte (≈ quart-in): uscite, lanciare fuori dall'immagine
  anticip: bezier(0.5, -0.32, 0.25, 1), // Prima tira indietro di circa il 5% in senso opposto e poi parte: anticipazione prima di un grande movimento
  overshoot: bezier(0.34, 1.45, 0.64, 1), // Supera di circa l'8% e poi ricade: comparsa a scatto, assestamento
  linear: (t: number) => clamp01(t),
};

// Progresso a segmenti: frame normalizzato dentro [start, start+dur] → easing, con clamp fuori intervallo (la primitiva dell'asse temporale di tutti i movimenti)
export const ramp = (frame: number, start: number, dur: number, ease: (t: number) => number = EASE.snappy) =>
  ease(clamp01((frame - start) / Math.max(1e-6, dur)));

// Miscela lineare a→b (t non viene limitato, da usare con i valori fuori intervallo di overshoot/anticip)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Velocità numerica (spostamento per fotogramma): differenza centrale f(frame+0.5) - f(frame-0.5). Serve a fornire la velocità a SpeedBlur
export const velocity = (f: (frame: number) => number, frame: number) => f(frame + 0.5) - f(frame - 0.5);

// ───────────────────────── Font ─────────────────────────

export const FONT = {
  sans: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Inter, Arial, sans-serif',
  mono: '"SF Mono", "JetBrains Mono", Menlo, monospace',
};

// Spaziatura dei caratteri (em) in funzione del corpo: stretta per i grandi titoli, appena stretta per il testo, aperta per i caratteri piccoli; con caps=true (tutto maiuscolo) nel complesso si allenta di un gradino
export const tracking = (size: number, caps = false) => {
  const base = size >= 96 ? -0.04 : size >= 56 ? -0.03 : size >= 28 ? -0.02 : size >= 16 ? -0.008 : 0.01;
  return `${(base + (caps ? 0.03 : 0)).toFixed(3)}em`;
};

// ───────────────────────── Materiale delle superfici ─────────────────────────

const rgb = (hex: string) => {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  const n = parseInt(f, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
};
const r1 = (x: number) => Math.round(x * 10) / 10;

// Ombra morbida su due livelli: ombra di contatto vicina al suolo (piccola e netta, sbiadisce con l'altezza) + ombra ambientale lontana dal suolo (grande e sfocata, si ingrandisce e si scurisce con l'altezza).
// elevation ≈ distanza in pixel dell'oggetto dal suolo (0 a terra / 4 scheda a riposo / 16 sospesa / 48+ in volo); color usa un colore scuro con dominante di tinta.
export const softShadow = (elevation: number, opts: { color?: string; strength?: number } = {}) => {
  const e = Math.max(0, elevation);
  const c = rgb(opts.color ?? '#10121a');
  const s = opts.strength ?? 1;
  const contactA = (0.12 * s) / (1 + e / 24);
  const ambientA = (0.08 + (Math.min(e, 64) / 64) * 0.22) * s;
  return `0 ${r1(0.5 + e * 0.06)}px ${r1(1 + e * 0.18)}px rgba(${c},${contactA.toFixed(3)}), ` +
    `0 ${r1(e * 0.55)}px ${r1(e * 1.3)}px ${r1(-e * 0.22)}px rgba(${c},${ambientA.toFixed(3)})`;
};

// Valore del border a filo di capello da 1px (uso: border: hairline()); per le scene scure tone='dark' usa il bianco a bassa opacità
export const hairline = (alpha = 0.08, tone: 'light' | 'dark' = 'light') =>
  `1px solid ${tone === 'light' ? `rgba(20,22,28,${alpha})` : `rgba(255,255,255,${alpha})`}`;

// Highlight interno di 1px in alto (frammento di box-shadow, si concatena con softShadow usando la virgola): dà al pannello «un bordo superiore che riceve la luce»
export const innerHighlight = (alpha = 0.8) => `inset 0 1px 0 rgba(255,255,255,${alpha})`;

// Pannello raffinato in un colpo solo: sfondo + filo di capello + angoli arrotondati + highlight interno + ombra morbida su due livelli (restituisce un oggetto style, che si può espandere di nuovo per sovrascrivere)
export const surface = (opts: { tone?: 'light' | 'dark'; elevation?: number; radius?: number; background?: string } = {}): React.CSSProperties => {
  const tone = opts.tone ?? 'light';
  const dark = tone === 'dark';
  return {
    background: opts.background ?? (dark ? '#18191e' : '#ffffff'),
    border: hairline(0.08, tone),
    borderRadius: opts.radius ?? 14,
    boxShadow: `${innerHighlight(dark ? 0.06 : 0.85)}, ${softShadow(opts.elevation ?? 4, { strength: dark ? 2.6 : 1, color: dark ? '#000000' : '#10121a' })}`,
  };
};

// ───────────────────────── Strati sovrapposti ─────────────────────────

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Cache della texture di grana: una piccola immagine data-URI senza giunzioni per ciascuno dei 6 seed di feTurbulence, rasterizzata da Chrome una sola volta
const grainCache = new Map<string, string>();
const grainTile = (variant: number, tile: number, freq: number) => {
  const key = `${variant}|${tile}|${freq}`;
  const hit = grainCache.get(key);
  if (hit) return hit;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${tile}' height='${tile}'>` +
    `<filter id='g' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='2' seed='${variant * 17 + 3}' stitchTiles='stitch'/>` +
    `<feColorMatrix type='matrix' values='0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1'/>` +
    `<feComponentTransfer><feFuncR type='linear' slope='2.4' intercept='-0.7'/><feFuncG type='linear' slope='2.4' intercept='-0.7'/>` +
    `<feFuncB type='linear' slope='2.4' intercept='-0.7'/></feComponentTransfer></filter>` +
    `<rect width='100%' height='100%' filter='url(#g)'/></svg>`;
  const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  grainCache.set(key, url);
  return url;
};

// Grana di pellicola: strato di rumore in scala di grigi che riempie il genitore (absolute inset 0), ogni step fotogrammi cambia texture e offset (deterministico).
// Opacity 0.04–0.08 su scena chiara, 0.06–0.12 su scena scura; blend di default overlay (su scena scura si può provare 'soft-light' / 'screen').
// Uso: evitare le bande di colore nei grandi gradienti, dare un po' di resa pellicola a un'interfaccia piatta. Si mette dopo il contenuto da coprire (strato superiore).
export const Grain: React.FC<{
  opacity?: number; step?: number; scale?: number; freq?: number;
  blend?: React.CSSProperties['mixBlendMode']; style?: React.CSSProperties;
}> = ({ opacity = 0.06, step = 2, scale = 1, freq = 0.85, blend = 'overlay', style }) => {
  const frame = useCurrentFrame();
  const k = Math.floor(frame / Math.max(1, step));
  const tile = 256;
  const ox = Math.floor(hash(k * 3 + 1) * tile);
  const oy = Math.floor(hash(k * 7 + 2) * tile);
  return (
    <div style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', opacity, mixBlendMode: blend,
      backgroundImage: grainTile(k % 6, tile, freq), backgroundSize: `${tile * scale}px ${tile * scale}px`,
      backgroundPosition: `${ox}px ${oy}px`, ...style,
    }} />
  );
};

// Vignettatura: gradiente radiale che copre il genitore e schiaccia i bordi. strength = opacità massima negli angoli (0.2 leggera / 0.4 media / 0.6 forte),
// inner = proporzione del raggio del centro completamente trasparente (0–1), color usa un colore scuro con dominante di tinta anziché il nero puro; cx/cy possono spostare il centro della luce (0–1).
export const Vignette: React.FC<{
  strength?: number; inner?: number; color?: string; cx?: number; cy?: number; style?: React.CSSProperties;
}> = ({ strength = 0.35, inner = 0.5, color = '#0b0c12', cx = 0.5, cy = 0.46, style }) => {
  const c = rgb(color);
  const mid = inner + (1 - inner) * 0.55;
  return (
    <div style={{
      position: 'absolute', inset: 0, pointerEvents: 'none',
      background: `radial-gradient(ellipse 72% 72% at ${cx * 100}% ${cy * 100}%, rgba(${c},0) ${inner * 100}%, ` +
        `rgba(${c},${(strength * 0.32).toFixed(3)}) ${(mid * 100).toFixed(1)}%, rgba(${c},${strength.toFixed(3)}) 100%), ` +
        `radial-gradient(ellipse 100% 100% at ${cx * 100}% ${cy * 100}%, rgba(${c},0) 60%, rgba(${c},${(strength * 0.6).toFixed(3)}) 100%)`,
      ...style,
    }} />
  );
};

// Sfocatura di movimento direzionale: si avvolge l'oggetto in movimento e, in base alla velocità (px/fotogramma), si applica una scia gaussiana lungo la direzione del moto; con velocità ≈0 non si applica il filtro (costo zero).
// Principio: lo strato esterno ruota fino alla direzione del moto → SVG feGaussianBlur sfoca solo sull'asse x locale → lo strato interno ruota in senso inverso per rimettersi a posto, e funziona in qualsiasi direzione.
// È di per sé uno strato absolute inset 0 che riempie tutto (gli elementi figli si posizionano da sé in modo assoluto); amount = quanta sfocatura per ogni 1px/fotogramma di velocità (default 0.45),
// max è il tetto. Si usa velocity() per ricavare la velocità dalla funzione di posizione; agisce solo nei tratti veloci, non va lasciato sempre attivo.
export const SpeedBlur: React.FC<{
  vx: number; vy?: number; amount?: number; max?: number; children: React.ReactNode; style?: React.CSSProperties;
}> = ({ vx, vy = 0, amount = 0.45, max = 36, children, style }) => {
  const rid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const speed = Math.hypot(vx, vy);
  const sd = Math.min(max, speed * amount);
  const fill: React.CSSProperties = { position: 'absolute', inset: 0 };
  if (sd < 0.35) return <div style={{ ...fill, ...style }}>{children}</div>;
  const deg = (Math.atan2(vy, vx) * 180) / Math.PI;
  const id = `speedblur-${rid}`;
  return (
    <div style={{ ...fill, ...style }}>
      <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
        <filter id={id} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={`${sd.toFixed(2)} 0`} edgeMode="none" />
        </filter>
      </svg>
      <div style={{ ...fill, transform: `rotate(${deg}deg)`, filter: `url(#${id})` }}>
        <div style={{ ...fill, transform: `rotate(${-deg}deg)` }}>{children}</div>
      </div>
    </div>
  );
};

// Sfondo di luce morbida: gradiente verticale a basso contrasto + una macchia di luce principale morbida (+ luce di rimbalzo del colore di accento opzionale) + vignettatura + grana, al posto di un fondo a tinta unita piatta e morta.
// tone chiaro/scuro; light = posizione della luce principale (0–1, default in alto a sinistra, un po' verso il centro); accent dà un velo di luce di rimbalzo di tinta molto tenue; con drift>0 la macchia di luce deriva lentamente (ampiezza in px).
export const Backdrop: React.FC<{
  tone?: 'light' | 'dark'; light?: { x: number; y: number }; accent?: string;
  grain?: number; vignette?: number; drift?: number; style?: React.CSSProperties;
}> = ({ tone = 'light', light = { x: 0.32, y: 0.18 }, accent, grain, vignette, drift = 0, style }) => {
  const frame = useCurrentFrame();
  const dark = tone === 'dark';
  const dx = drift * Math.sin(frame / 90);
  const dy = drift * 0.6 * Math.cos(frame / 110);
  const base = dark
    ? 'linear-gradient(180deg, #13151b 0%, #0c0d11 55%, #08090c 100%)'
    : 'linear-gradient(180deg, #f6f6f4 0%, #efefec 55%, #e8e8e4 100%)';
  const glow = dark ? 'rgba(150,160,200,0.16)' : 'rgba(255,255,255,0.95)';
  const lx = `calc(${light.x * 100}% + ${dx.toFixed(2)}px)`;
  const ly = `calc(${light.y * 100}% + ${dy.toFixed(2)}px)`;
  const tint = accent
    ? `radial-gradient(ellipse 55% 60% at ${(1 - light.x) * 100}% ${(1 - light.y * 0.4) * 100}%, rgba(${rgb(accent)},${dark ? 0.14 : 0.07}) 0%, rgba(${rgb(accent)},0) 70%), `
    : '';
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: base, ...style }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: `${tint}radial-gradient(ellipse 62% 70% at ${lx} ${ly}, ${glow} 0%, rgba(255,255,255,0) 72%)`,
      }} />
      <Vignette strength={vignette ?? (dark ? 0.5 : 0.14)} color={dark ? '#000000' : '#2a2c36'} inner={0.45} />
      {(grain ?? (dark ? 0.08 : 0.05)) > 0 && (
        <Grain opacity={grain ?? (dark ? 0.08 : 0.05)} blend={dark ? 'soft-light' : 'overlay'} />
      )}
    </div>
  );
};
