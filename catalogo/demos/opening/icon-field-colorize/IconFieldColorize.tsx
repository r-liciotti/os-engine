// icon-field-colorize — il campo di icone in scala di grigi compare sfalsato e riempie tutto lo schermo, un beat di sosta, poi più bande orizzontali di colore del brand spazzano rapidissime la scena verso il basso e la ribaltano,
// stato finale a bande multicolore. Riferimento bear-app.mp4 0–3s (verificato sui fotogrammi fitti: non un ribaltamento rigido sullo stesso fotogramma, ma un cambio colore a più onde rapidissime).
//
// Secondo giro di riprogettazione (fondo scuro brace · una matrice di tasti spenti accesa da fasci di luce uno dopo l'altro):
// - look = ember (nero caldo + arancio / oro). 170 icone diventano tasti scuri spenti (fondo nero caldo, bordo sottilissimo, bordo superiore illuminato, glifo grigio scuro) —
//   la scala di grigi su fondo scuro si legge come «non ancora alimentato»; cambio di colore = alimentazione: il tasto diventa un blocco di colore luminoso (glifo scuro), con bagliore dello stesso colore, flash bianco nell'istante del ribaltamento + pop 1.22×,
//   e nello stesso tempo il palco alle spalle di quella riga si tinge della luce dello stesso colore (luce che trabocca), l'intero campo si «accende» davvero.
// - Le onde di colore sono un gradiente alba di colori caldi (oro → ambra → arancio → rosso corallo): 4 onde spazzano veloci verso il basso in successione, ognuna dalla propria riga di partenza, le onde successive coprono bande di righe più basse,
//   lo stato finale a quattro bande orizzontali passa dall'oro caldo al rosso corallo dall'alto in basso — bande della stessa famiglia di colore, non un arcobaleno.
// - Ritmo: comparsa dal centro verso l'esterno (46f) → nella quiete l'intera scena «prende fiato» e si scurisce leggermente → le onde di colore finiscono in ~28f → a luce stabile al centro parte un velo scuro,
//   cadono il wordmark di video-shotcraft + il titolo su due righe da 132px «Every shot, / one place.», il fotogramma finale è un poster di brand.
//
// Tabella dei tempi (30fps, in tutto 170f):
//   0–48    comparsa: 10 lotti sfalsati secondo la distanza dal centro (+ rumore), 4f tra i lotti + ≤3f dentro il lotto; ogni icona 0.6→1.06→1 overshoot + salita di 10px
//   48–66   quiete (58–66 l'intera scena si scurisce del 12% = accumulo di forza)
//   66–96   cambio di colore: 4 onde (partono a 66/72/78/84f), differenza tra righe 1.4f + lieve inclinazione per colonna 0.25f + jitter ≤1.5f, ogni icona 4f di ribaltamento + pop + flash bianco
//   96–118  coda: bagliore e luce che trabocca si stabilizzano
//   118–140 velo scuro + wordmark + le due righe del titolo salgono
//   140–170 hold; per tutta la durata avvicinamento lentissimo del 4%
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { ShotcraftWordmark } from '../../_fixtures/Brand';

const mulberry32 = (a: number) => () => {
  let t = (a += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// 16 icone semplificate (viewBox 0 0 24 24, solo riempimento), l'importante è che siano riconoscibili, non raffinate
const SHAPES: ((c: string, k: string) => React.ReactNode)[] = [
  (c) => <path fill={c} d="M12 21s-7.5-4.7-9.6-9C.9 8.7 2.7 5 6.2 5c2 0 3.3 1 4 2.1h3.6C14.5 6 15.8 5 17.8 5c3.5 0 5.3 3.7 3.8 7-2.1 4.3-9.6 9-9.6 9z" transform="scale(0.92) translate(1,0)" />,
  (c) => <path fill={c} d="M12 2l2.7 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.2 6.1 19.8l1.6-6.6L2.5 8.8l6.8-.5z" />,
  (c) => <path fill={c} d="M13 2L4 14h6l-1 8 9-12h-6z" />,
  (c) => <circle fill={c} cx="12" cy="12" r="9" />,
  (c) => <path fill={c} d="M9 3v12.3A3.5 3.5 0 1 0 11 18V7h7v6.3A3.5 3.5 0 1 0 20 16V3z" transform="scale(0.85) translate(1.5,1.5)" />,
  (c) => <path fill={c} d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z" transform="scale(0.85) translate(2,2)" />,
  (c, k) => <><rect fill={c} x="3" y="6" width="18" height="13" rx="2.5" /><circle fill={k} cx="12" cy="12.5" r="3.6" /><rect fill={c} x="8" y="3.5" width="8" height="4" rx="1.5" /></>,
  (c) => <path fill={c} d="M6.5 19a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 17.8 8.7 4.2 4.2 0 0 1 17.5 19z" />,
  (c) => <path fill={c} d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" transform="scale(0.9) translate(1.2,0.5)" />,
  (c) => <path fill={c} d="M3.5 10L12 3l8.5 7V21h-6v-6h-5v6h-6z" />,
  (c, k) => <><rect fill={c} x="3" y="8" width="18" height="4" rx="1" /><rect fill={c} x="5" y="12" width="14" height="9" rx="1" /><rect fill={k} x="10.9" y="8" width="2.2" height="13" /></>,
  (c) => <path fill={c} d="M9.4 20.6l-1 1.9 7.2-.1 4.9-8.5-2.2.1-2 3.4L13 4.5h-2.1L7.6 17.3z" transform="scale(0.9) translate(1,1)" />,
  (c) => <path fill={c} d="M20.3 6.7L9.6 17.4l-5.9-5.9 2.1-2.1 3.8 3.8 8.6-8.6z" />,
  (c) => <path fill={c} d="M21.5 15.5L14 12V5.5a2 2 0 1 0-4 0V12l-7.5 3.5v2l7.5-2v4l-2.5 2v1.5l4.5-1 4.5 1V21.5l-2.5-2v-4l7.5 2z" transform="scale(0.85) translate(1.8,1.8)" />,
  (c) => <><circle fill={c} cx="12" cy="12" r="4" /><path fill={c} d="M12 1.5l1.4 3.6h-2.8zM12 22.5l-1.4-3.6h2.8zM1.5 12l3.6-1.4v2.8zM22.5 12l-3.6 1.4v-2.8zM4.6 4.6l3.5 1.5-2 2zM19.4 19.4l-3.5-1.5 2-2zM19.4 4.6l-1.5 3.5-2-2zM4.6 19.4l1.5-3.5 2 2z" /></>,
  (c) => <path fill={c} d="M20 4C10 4 4.5 9 4 15.7 3.9 17.5 4 20 4 20s2.7-.2 4.4-.3C15 19.2 20 13.5 20 4zM6.8 17.2C10 11 15 8 15 8s-5.5 1.5-8.8 8z" />,
];

export const ICON_FIELD_COLORIZE_DURATION = 170; // comparsa ~48f + quiete 18f + cambio colore ~30f + coda / titolo / hold

const L = LOOKS.ember;
const COLS = 17, ROWS = 10;
const CELL_X = 108, CELL_Y = 106; // Passo della griglia (le righe sono sfalsate di mezza cella)
const TILE = 66; // Lato del tasto
const GLYPH = 32;
const X0 = (1920 - ((COLS - 1) * CELL_X + CELL_X / 2 + TILE)) / 2;
const Y0 = (1080 - ((ROWS - 1) * CELL_Y + TILE)) / 2;
// Glifi in stato spento: 3 livelli di grigio caldo
const GRAYS = ['#6e5c50', '#806b5d', '#5f4f45'];
// Quattro onde di colore: gradiente alba (oro → ambra → arancio → rosso corallo), le onde successive coprono bande di righe più basse
type RGB = [number, number, number];
const WAVES: { color: RGB; fromRow: number; start: number }[] = [
  { color: [255, 196, 84], fromRow: 0, start: 66 },
  { color: [255, 150, 62], fromRow: 3, start: 72 },
  { color: [255, 108, 46], fromRow: 5, start: 78 },
  { color: [240, 70, 86], fromRow: 8, start: 84 },
];
const shade = (c: RGB, k: number): RGB => c.map((v) => Math.round(Math.max(0, Math.min(255, v + k * 255)))) as RGB;
const css = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const FLIP = 4; // Fotogrammi di ribaltamento per ogni icona

// Calcolo preventivo delle proprietà deterministiche di ogni icona
const rnd = mulberry32(20260718);
const ICONS = Array.from({ length: ROWS * COLS }, (_, idx) => {
  const r = Math.floor(idx / COLS);
  const c = idx % COLS;
  const r1 = rnd(), r2 = rnd(), r3 = rnd();
  const x = X0 + c * CELL_X + (r % 2) * (CELL_X / 2);
  const y = Y0 + r * CELL_Y;
  const d = Math.hypot(x + TILE / 2 - 960, y + TILE / 2 - 540) / Math.hypot(960, 540);
  const batch = Math.min(9, Math.floor((d * 0.75 + r1 * 0.35) * 10));
  return {
    r, c, x, y,
    t0: 2 + batch * 4.4 + r2 * 3,
    gray: GRAYS[Math.floor(r2 * GRAYS.length)],
    jit: (r1 - 0.5) * 0.08, // Lievi differenze di luminosità ±4% dentro la stessa banda di colore
    shape: SHAPES[Math.floor(r3 * SHAPES.length) % SHAPES.length],
    arrive: WAVES.filter((w) => r >= w.fromRow).map((w) => ({ w, at: w.start + (r - w.fromRow) * 1.4 + c * 0.25 + r3 * 1.5 })),
  };
});

// Tasto: tint=null è lo stato spento
const Key: React.FC<{ shape: (c: string, k: string) => React.ReactNode; gray: string; tint: RGB | null; glowK?: number }> = ({ shape, gray, tint, glowK = 1 }) => {
  const lit = tint !== null;
  const top = lit ? shade(tint, 0.08) : null;
  return (
    <div style={{
      position: 'absolute', inset: 0, borderRadius: 18,
      background: lit ? `linear-gradient(180deg, ${css(top!)} 0%, ${css(tint)} 55%, ${css(shade(tint, -0.08))} 100%)` : 'linear-gradient(180deg, #2a1e17 0%, #1d1510 100%)',
      boxShadow: lit
        ? `inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -2px 0 ${css(shade(tint, -0.2), 0.5)}, 0 0 ${(26 * glowK).toFixed(1)}px ${css(tint, 0.42 * glowK)}, 0 10px 22px -8px ${css(shade(tint, -0.3), 0.6)}`
        : `inset 0 1px 0 rgba(255,220,190,0.07), inset 0 0 0 1px rgba(255,200,160,0.06), 0 6px 14px -6px rgba(0,0,0,0.7)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <svg viewBox="0 0 24 24" width={GLYPH} height={GLYPH} style={{ display: 'block' }}>
        {shape(lit ? alpha(L.onAccent, 0.86) : gray, lit ? css(tint) : '#241a14')}
      </svg>
    </div>
  );
};

export const IconFieldColorize: React.FC = () => {
  const frame = useCurrentFrame();
  // «Respiro» nella quiete: prima del cambio di colore l'intera scena si scurisce del 12%, e torna piena all'arrivo della prima onda
  const inhale = ramp(frame, 56, 10, EASE.smooth) * (1 - ramp(frame, 66, 8, EASE.out));
  const rowLit = new Array(ROWS).fill(0);
  const rowColor: (RGB | null)[] = new Array(ROWS).fill(null);

  const icons = ICONS.map((ic) => {
    const op = ramp(frame, ic.t0, 7, EASE.out);
    if (op <= 0) return null;
    const appearScale = mix(0.6, 1, ramp(frame, ic.t0, 13, EASE.overshoot));
    const lift = (1 - ramp(frame, ic.t0, 13, EASE.snappy)) * 10;
    let prev: RGB | null = null;
    let cur: RGB | null = null;
    let p = 0;
    let since = -1;
    for (const a of ic.arrive) {
      const q = Math.min(1, Math.max(0, (frame - a.at) / FLIP));
      if (q > 0) { prev = cur; cur = shade(a.w.color, ic.jit); p = q; since = frame - a.at; }
    }
    if (cur) { rowLit[ic.r] += 1 / COLS; rowColor[ic.r] = cur; }
    const flipping = p > 0 && p < 1;
    const pop = flipping ? 1 + Math.sin(p * Math.PI) * 0.22 : 1;
    // Flash bianco di alimentazione + overshoot del bagliore: entro ~10f dal ribaltamento passa da forte a stabile
    // Il flash bianco parte solo dopo che il nuovo colore ha riempito tutto, la sovrapposizione screen schiarisce soltanto senza ingrigire
    const flash = since >= FLIP ? Math.max(0, 1 - (since - FLIP) / 5) : 0;
    const glowK = since >= 0 ? 1 + 1.2 * Math.max(0, 1 - since / 12) : 1;
    return (
      <div key={`${ic.r}-${ic.c}`} style={{
        position: 'absolute', left: ic.x, top: ic.y + lift, width: TILE, height: TILE,
        opacity: op, transform: `scale(${(appearScale * pop).toFixed(4)})`,
      }}>
        <Key shape={ic.shape} gray={ic.gray} tint={flipping ? prev : cur} glowK={glowK} />
        {flipping && (
          // Il nuovo colore «riempie» il tasto dall'alto in basso (nella stessa direzione dell'onda): entrata con clip e senza mescolare l'opacità, per evitare che l'oro caldo sovrapposto al fondo scuro vada sul verde oliva
          <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 ${((1 - EASE.out(p)) * 100).toFixed(2)}% 0 round 18px)` }}>
            <Key shape={ic.shape} gray={ic.gray} tint={cur} glowK={glowK} />
          </div>
        )}
        {flash > 0 && <div style={{ position: 'absolute', inset: 0, borderRadius: 18, mixBlendMode: 'screen', background: `rgba(255,244,226,${(0.45 * flash).toFixed(3)})` }} />}
      </div>
    );
  });

  const push = 1 + 0.04 * ramp(frame, 0, ICON_FIELD_COLORIZE_DURATION, EASE.smooth);
  const title = ramp(frame, 118, 22, EASE.out);
  const litAll = ramp(frame, 66, 34, EASE.out);
  return (
    <AbsoluteFill style={{ background: L.bg[2], overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.0 }} fill={{ x: 0.5, y: 1.1 }} intensity={0.45 + 0.35 * litAll} grain={0} vignette={0.62}>
        {/* Luce che trabocca: dopo che ogni riga si è accesa, alle sue spalle si tinge una banda di luce orizzontale dello stesso colore */}
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${push})` }}>
          {rowColor.map((c, r) => c && (
            <div key={r} style={{
              position: 'absolute', left: -100, right: -100, top: Y0 + r * CELL_Y + TILE / 2 - CELL_Y * 1.1, height: CELL_Y * 2.2,
              background: `linear-gradient(180deg, ${css(c, 0)} 0%, ${css(c, 0.16 * rowLit[r])} 50%, ${css(c, 0)} 100%)`,
            }} />
          ))}
        </div>
      </Stage>
      <AbsoluteFill style={{ transform: `scale(${push})`, opacity: 1 - 0.12 * inhale }}>{icons}</AbsoluteFill>

      {/* Chiusura: velo scuro al centro + titolo (il velo scurisce solo il centro, la luce ai bordi resta) */}
      <AbsoluteFill style={{
        opacity: title, pointerEvents: 'none',
        background: `radial-gradient(ellipse 46% 44% at 50% 50%, ${alpha('#0a0503', 0.9)} 0%, ${alpha('#0a0503', 0.78)} 45%, ${alpha('#0a0503', 0)} 100%)`,
      }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        {/* Posizione del sopratitolo: wordmark di video-shotcraft (in origine «400+ INTEGRATIONS») */}
        <div style={{
          opacity: ramp(frame, 120, 14, EASE.out), transform: `translateY(${((1 - ramp(frame, 120, 18, EASE.snappy)) * 12).toFixed(2)}px)`,
        }}>
          <ShotcraftWordmark size={36} tone="dark" />
        </div>
        <div style={{ ...type(132, 750), color: L.ink, marginTop: 30, textAlign: 'center' }}>
          <TextReveal text="Every shot," by="word" variant="rise" start={124} each={20} gap={5} />
        </div>
        {/* La seconda riga usa l'oro caldo della prima onda (con background-clip:text, davanti a figli con transform parola per parola l'intera riga sparisce, perciò niente testo a gradiente) */}
        <div style={{ ...type(132, 750), marginTop: 6, textAlign: 'center', color: css(WAVES[0].color) }}>
          <TextReveal text="one place." by="word" variant="rise" start={132} each={20} gap={5} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
