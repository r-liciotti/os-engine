// Variante E whip-brake a frenata brusca — card di progetti reali disposte in un lungo corridoio orizzontale, dopo aver superato di scatto 7 card si arriva alla card di destinazione (texture ad alta definizione card4-hires)
// con frenata brusca e coda lunga di scivolamento fino a fermarsi. Adatta quando l'arrivo è un'inquadratura in cui «si deve leggere il contenuto»: la coda lunga dà allo sguardo una rampa per raggiungerla.
//
// Seconda rielaborazione (carta calda · corridoio indice + contatore meccanico):
// - look = paper (carta bianco caldo · inchiostro · rosso vermiglio). L'immagine non è più solo una fila di card: in alto a sinistra c'è un **contatore d'indice** «Nº 02 / 10»,
//   il numero serif da 150px è un rullo meccanico — le cifre scorrono in modo continuo con la posizione nel corridoio (le unità con motion blur verticale in base alla velocità di scorrimento, riporto a 9),
//   durante lo scatto i numeri girano all'impazzata, durante la frenata girano sempre più piano e alla fine si fermano con uno «scatto» su 09; movimento e impaginato sono la stessa curva.
// - sulla linea mediana dell'immagine una «testina di lettura» fissa rosso vermiglio (triangolo in alto + sottile linea verticale), e in fondo al corridoio un righello di tacche che corre con il corridoio
//   (una tacca grande per ogni card + numero d'ordine a larghezza fissa, tacche sottili in mezzo): durante lo scatto le tacche si impastano, durante la frenata la testina «scatta» dentro la nona casella.
// - velocità: una sola curva di velocità v(u) = V0·e^(−6u/60)·smoothstep(0,3,u) integrata — 3f di partenza, poi decadimento monotono
//   (il primo 70% del percorso ≈12f di tratto sfocato, l'ultimo 30% del percorso coda lunga di 48f), velocità continua per tutta la durata senza oscillazioni; scia direzionale in base alla velocità istantanea.
// - assestamento: la card di destinazione si solleva e si ingrandisce a 1.2× (texture ad alta definizione, testo leggibile), l'ombra diventa più grande e più sfumata, le card ai due lati si abbassano al 45% e arretrano leggermente;
//   sotto la testina di lettura affiora il nome della sezione di quella card «Efficient Models».
//
// Tabella dei tempi (30fps, in tutto 130f):
//   0–24    hold di partenza: la card numero 02 è sotto la testina di lettura, contatore 02
//   24–36   scatto a tutta velocità (tratto sfocato, picco ~300px/f, il contatore gira all'impazzata)
//   36–84   frenata brusca e coda lunga che scivola nella nona casella
//   80–98   la card di destinazione si solleva 1→1.2, le card vicine si abbassano di luminosità; il nome della sezione sale da 88f
//   98–130  vero fermo hold
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'os-engine';
import layout from '../../_textures/live-layout.json';
import { EASE, FONT, ramp, mix, velocity, softShadow, SpeedBlur } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, type, SERIF } from '../../_fixtures/Look';

export const WHIPBRAKE_DUR = 130;

const L = LOOKS.paper;
const cards = layout.projects.cards;
// Ordine del corridoio: la card di destinazione card4 (alta definizione) è in 9ª posizione, la 10ª è la vera card successiva
const RAIL = [cards[0], cards[1], cards[2], cards[4], cards[5], cards[6], cards[7], cards[8], null, cards[9]];
const TARGET_I = 8;
const START_I = 1;
const CARD_W = 460;
const GAP = 64;
const PITCH = CARD_W + GAP;
const RAIL_Y = 318;
const CARD_H = 402; // 460 × 312/357
const LEFT0 = 960 - CARD_W / 2 - START_I * PITCH; // Punto di partenza: la card numero 02 al centro
const END = (TARGET_I - START_I) * PITCH;
const T0 = 24;

// Tabella di integrazione della curva di velocità (precalcolata in modo deterministico, passo 0.05f): partenza smoothstep di 3f, poi decadimento e^(−6u/60)
const STEP = 0.05;
const TABLE = (() => {
  const n = Math.round(60 / STEP);
  const vel = (u: number) => {
    const r = Math.min(1, u / 3);
    return Math.exp((-6 * u) / 60) * r * r * (3 - 2 * r);
  };
  const out = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) out[i] = out[i - 1] + ((vel((i - 1) * STEP) + vel(i * STEP)) / 2) * STEP;
  const total = out[n];
  for (let i = 0; i <= n; i++) out[i] /= total;
  return out;
})();
const progress = (u: number) => {
  if (u <= 0) return 0;
  if (u >= 60) return 1;
  const x = u / STEP;
  const i = Math.floor(x);
  return TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (x - i);
};
const dxAt = (f: number) => END * progress(f - T0);
// Valore del contatore: numero d'ordine della card sotto la testina di lettura (continuo, a base 1)
const indexAt = (f: number) => START_I + 1 + dxAt(f) / PITCH;

// Una cifra del rullo meccanico: nastro verticale di numeri, con sfocatura verticale in base alla velocità di rotazione
const DIGIT = 150;
const Wheel: React.FC<{ pos: number; speed: number }> = ({ pos, speed }) => {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const p = ((pos % 10) + 10) % 10;
  const blur = Math.min(14, speed * DIGIT * 0.2);
  return (
    <span style={{
      display: 'inline-block', width: '0.6em', height: '1em', overflow: 'hidden', position: 'relative', verticalAlign: 'top',
      // Senso di cilindro: i bordi superiore e inferiore sfumano (i numeri escono ruotando dal cilindro, non sono tagliati da una cornice netta)
      WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 16%, #000 84%, transparent 100%)',
      maskImage: 'linear-gradient(180deg, transparent 0%, #000 16%, #000 84%, transparent 100%)',
    }}>
      {blur > 0.3 && (
        <svg width={0} height={0} style={{ position: 'absolute' }}>
          <filter id={`wb${id}`} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation={`0 ${blur.toFixed(2)}`} /></filter>
        </svg>
      )}
      <span style={{
        position: 'absolute', left: 0, top: 0, display: 'flex', flexDirection: 'column', lineHeight: 1,
        transform: `translateY(${(-p).toFixed(4)}em)`, filter: blur > 0.3 ? `url(#wb${id})` : undefined,
      }}>
        {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d, k) => <span key={k} style={{ height: '1em', textAlign: 'center' }}>{d}</span>)}
      </span>
    </span>
  );
};

export const WhipBrakeReal: React.FC = () => {
  const frame = useCurrentFrame();
  const dx = dxAt(frame);
  const v = velocity(dxAt, frame);

  // Contatore: le unità scorrono in modo continuo, le decine si riportano solo quando le unità passano da 9 a 0
  const idx = indexAt(frame);
  const ones = idx % 10;
  const tens = Math.floor(idx / 10) + Math.max(0, ones - 9);
  const iv = Math.abs(velocity(indexAt, frame));

  // Messa a fuoco dell'assestamento
  const lift = ramp(frame, 80, 18, EASE.out);
  const dim = ramp(frame, 82, 16, EASE.out);
  const label = ramp(frame, 88, 16, EASE.snappy);
  const targetScale = mix(1, 1.2, lift);

  const cardStyle = (k: number): React.CSSProperties => ({
    position: 'absolute', left: LEFT0 + k * PITCH, top: RAIL_Y, width: CARD_W, borderRadius: 12,
    boxShadow: softShadow(8, { color: L.shadow, strength: 0.9 }),
    opacity: k === TARGET_I ? 1 : 1 - 0.55 * dim,
    transform: k !== TARGET_I && dim > 0 ? `scale(${(1 - 0.04 * dim).toFixed(4)})` : undefined,
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: L.bg[1] }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.25 }} fill={null} />

      {/* Corridoio (il mondo): card + righello di tacche, spostati in blocco con lo spostamento della camera, con scia orizzontale in base alla velocità */}
      <SpeedBlur vx={-v} amount={0.085} max={64}>
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${(-dx).toFixed(2)}px)` }}>
          {RAIL.map((c, k) => (c ? (
            <Img key={c.file} src={staticFile(`textures/live/${c.file}`)} style={cardStyle(k)} />
          ) : (
            <Img key="target" src={staticFile('textures/live/card4-hires.png')} style={{
              ...cardStyle(k), top: RAIL_Y - 12 * lift, transform: lift > 0 ? `scale(${targetScale.toFixed(4)})` : undefined,
              boxShadow: softShadow(mix(8, 44, lift), { color: L.shadow, strength: 1.3 }), zIndex: 2,
            }} />
          )))}
          {/* Righello di tacche: una tacca grande per ogni card + numero d'ordine, 4 tacche sottili in mezzo */}
          <svg width={LEFT0 + RAIL.length * PITCH + 400} height={200} style={{ position: 'absolute', left: 0, top: 812 }}>
            <line x1={LEFT0 - 300} x2={LEFT0 + RAIL.length * PITCH + 200} y1={0} y2={0} stroke={alpha(L.ink, 0.22)} strokeWidth={1.5} />
            {Array.from({ length: (RAIL.length + 1) * 5 + 6 }, (_, j) => {
              const x = LEFT0 + CARD_W / 2 + (j - 5) * (PITCH / 5);
              const major = j % 5 === 0;
              return <line key={j} x1={x} x2={x} y1={0} y2={major ? 26 : 12} stroke={alpha(L.ink, major ? 0.5 : 0.22)} strokeWidth={major ? 2 : 1.5} />;
            })}
          </svg>
          {RAIL.map((_, k) => (
            <div key={k} style={{
              position: 'absolute', left: LEFT0 + k * PITCH, width: CARD_W, top: 852, textAlign: 'center',
              fontFamily: FONT.mono, fontSize: 32, fontWeight: 500, color: k === TARGET_I ? L.ink : L.ink3,
              opacity: k === TARGET_I ? 1 : 1 - 0.5 * dim,
            }}>
              {String(k + 1).padStart(2, '0')}
            </div>
          ))}
        </div>
      </SpeedBlur>

      {/* Testina di lettura fissa: triangolo rosso vermiglio in alto + sottile linea verticale (attraversa il righello) */}
      <svg width={40} height={80} style={{ position: 'absolute', left: 940, top: 770 }}>
        <path d="M6 0 L34 0 L20 18 Z" fill={L.accent} />
        <line x1={20} x2={20} y1={16} y2={70} stroke={L.accent} strokeWidth={2} />
      </svg>
      {/* Dopo l'assestamento: sotto la testina di lettura affiora il nome della sezione */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 930, textAlign: 'center', ...type(32, 600, { caps: true }), letterSpacing: '0.16em',
        color: L.accent, opacity: label, transform: `translateY(${((1 - label) * 16).toFixed(2)}px)`,
      }}>
        Efficient Models
      </div>

      {/* Contatore d'indice */}
      <div style={{ position: 'absolute', left: 120, top: 70 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...type(30, 600, { caps: true }), color: L.ink2, letterSpacing: '0.18em' }}>
          <span style={{ width: 12, height: 12, borderRadius: 6, background: L.accent }} />Project index
        </div>
      </div>
      <div style={{ position: 'absolute', left: 1800, top: 64, transform: 'translateX(-100%)', display: 'flex', alignItems: 'flex-start', whiteSpace: 'nowrap' }}>
        <span style={{ fontFamily: SERIF, fontSize: 56, fontStyle: 'italic', color: L.ink3, marginRight: 18, marginTop: 30 }}>Nº</span>
        <span style={{ fontFamily: SERIF, fontSize: DIGIT, fontWeight: 600, color: L.ink, lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', height: '1em' }}>
          <Wheel pos={tens} speed={0} />
          <Wheel pos={ones} speed={iv} />
        </span>
        <span style={{ fontFamily: SERIF, fontSize: 56, color: L.ink3, marginLeft: 16, marginTop: 84 }}>/ 10</span>
      </div>
    </AbsoluteFill>
  );
};
