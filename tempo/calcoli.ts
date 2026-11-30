// Calcoli puri del motore del tempo (curve, interpolazione, molla): nessuna dipendenza da React o dal browser.
// Formule standard scritte da zero: nessun codice copiato da Remotion.
// ---------- Curve di accelerazione ----------
type Fn = (t: number) => number;

// Bézier cubica come in CSS: risolve x(t) = valore con Newton e poi bisezione.
export const bezier = (x1: number, y1: number, x2: number, y2: number): Fn => {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const solve = (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sx(t) - x;
      if (Math.abs(err) < 1e-7) return t;
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = x;
    while (lo < hi) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-7) return t;
      if (x > v) lo = t; else hi = t;
      t = (lo + hi) / 2;
      if (hi - lo < 1e-9) break;
    }
    return t;
  };
  return (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : sy(solve(x)));
};

export const Easing = {
  linear: (t: number) => t,
  ease: bezier(0.42, 0, 1, 1),
  quad: (t: number) => t * t,
  cubic: (t: number) => t * t * t,
  poly: (n: number): Fn => (t) => Math.pow(t, n),
  sin: (t: number) => 1 - Math.cos((t * Math.PI) / 2),
  circle: (t: number) => 1 - Math.sqrt(1 - t * t),
  exp: (t: number) => Math.pow(2, 10 * (t - 1)),
  back: (s = 1.70158): Fn => (t) => t * t * ((s + 1) * t - s),
  elastic: (bounciness = 1): Fn => {
    const p = bounciness * Math.PI;
    return (t) => 1 - Math.pow(Math.cos((t * Math.PI) / 2), 3) * Math.cos(t * p);
  },
  bounce: (t: number) => {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) { const u = t - 1.5 / 2.75; return 7.5625 * u * u + 0.75; }
    if (t < 2.5 / 2.75) { const u = t - 2.25 / 2.75; return 7.5625 * u * u + 0.9375; }
    const u = t - 2.625 / 2.75; return 7.5625 * u * u + 0.984375;
  },
  bezier,
  in: (f: Fn): Fn => f,
  out: (f: Fn): Fn => (t) => 1 - f(1 - t),
  inOut: (f: Fn): Fn => (t) => (t < 0.5 ? f(t * 2) / 2 : 1 - f((1 - t) * 2) / 2),
};

// ---------- Interpolazione ----------
type Extra = 'clamp' | 'extend' | 'identity';
type Opts = { easing?: Fn; extrapolateLeft?: Extra; extrapolateRight?: Extra };

export const interpolate = (x: number, input: readonly number[], output: readonly number[], opts: Opts = {}): number => {
  if (input.length !== output.length || input.length < 2) throw new Error('interpolate: intervalli non validi');
  const easing = opts.easing ?? Easing.linear;
  const left = opts.extrapolateLeft ?? 'extend';
  const right = opts.extrapolateRight ?? 'extend';
  // segmento che contiene x (o il primo/ultimo per l'estrapolazione)
  let i = 1;
  while (i < input.length - 1 && x > input[i]) i++;
  const i0 = input[i - 1], i1 = input[i], o0 = output[i - 1], o1 = output[i];
  if (x < i0) {
    if (left === 'identity') return x;
    if (left === 'clamp') return o0;
  }
  if (x > i1) {
    if (right === 'identity') return x;
    if (right === 'clamp') return o1;
  }
  if (i1 === i0) return o0;
  const t = easing((x - i0) / (i1 - i0));
  return o0 + (o1 - o0) * t;
};

// ---------- Molla ----------
// Oscillatore armonico smorzato (soluzione analitica), spostamento iniziale da "from" a "to".
export type ConfigMolla = { damping?: number; stiffness?: number; mass?: number; overshootClamping?: boolean };

// Avanzamento 0..1 della molla dopo "f" fotogrammi (f già al netto del ritardo, senza durata imposta).
const avanzamentoMolla = (f: number, fps: number, config: ConfigMolla): number => {
  if (f <= 0) return 0;
  const m = config.mass ?? 1, k = config.stiffness ?? 100, c = config.damping ?? 10;
  const t = f / fps;
  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  const x0 = 1; // spostamento iniziale normalizzato, velocità iniziale 0
  let x: number;
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    x = Math.exp(-zeta * w0 * t) * (x0 * Math.cos(wd * t) + ((zeta * w0 * x0) / wd) * Math.sin(wd * t));
  } else if (zeta === 1) {
    x = Math.exp(-w0 * t) * (x0 + w0 * x0 * t);
  } else {
    const r1 = -w0 * (zeta - Math.sqrt(zeta * zeta - 1));
    const r2 = -w0 * (zeta + Math.sqrt(zeta * zeta - 1));
    const B = (-r1 * x0) / (r2 - r1);
    const A = x0 - B;
    x = A * Math.exp(r1 * t) + B * Math.exp(r2 * t);
  }
  const p = 1 - x;
  return config.overshootClamping ? Math.min(1, p) : p;
};

const LIMITE_MISURA = 100000; // fotogrammi: oltre questo la molla non si assesta (es. smorzamento nullo)
const FOTOGRAMMI_DI_FILA = 10;

// Fotogrammi dopo cui la molla resta entro "soglia" da 1 (per 10 fotogrammi di fila).
export const misuraMolla = ({ fps, config = {}, soglia = 0.005 }: { fps: number; config?: ConfigMolla; soglia?: number }): number => {
  let consecutivi = 0;
  for (let f = 0; f <= LIMITE_MISURA; f++) {
    if (Math.abs(1 - avanzamentoMolla(f, fps, config)) <= soglia) {
      if (++consecutivi === FOTOGRAMMI_DI_FILA) return f - FOTOGRAMMI_DI_FILA + 1;
    } else {
      consecutivi = 0;
    }
  }
  throw new Error('misuraMolla: la molla non si assesta');
};

export const spring = ({ frame, fps, config = {}, from = 0, to = 1, delay = 0, durationInFrames }: {
  frame: number; fps: number; config?: ConfigMolla; from?: number; to?: number; delay?: number; durationInFrames?: number;
}): number => {
  let f = frame - delay;
  if (f <= 0) return from;
  // con durata imposta, il tempo si scala perché la molla si assesti esattamente dopo durationInFrames
  if (durationInFrames) f = (f * misuraMolla({ fps, config })) / durationInFrames;
  return from + (to - from) * avanzamentoMolla(f, fps, config);
};
