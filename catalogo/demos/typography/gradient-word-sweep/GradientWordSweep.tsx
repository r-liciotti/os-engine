// gradient-word-sweep v3 — il lotto 12 è una messa a punto secondo il parere dell'utente (struttura della v2 mantenuta):
// 1) fulmini sul viola-rossastro + spessore della linea ridotto (circa la metà);
// 2) intensità complessiva del bagliore leggermente ridotta (opacity di ogni strato di glow abbassata);
// 3) gradiente della scia del fronte d'onda: il carattere appena acceso ha il bagliore più forte, che decade fino allo stato stabile con la distanza percorsa dalla scansione
//    (strato di luminosità trailing-window, dopo la fine del riempimento svanisce nel respiro stabile).
// Livello di resa (revisione v4):
// a) correzione della «luce a riquadro»: la mask/clip degli strati di bagliore prima era tagliata sul box del testo, e lo sfocato che traboccava dal box veniva tagliato di netto in un rettangolo —
//    ora tutti gli strati con sfocatura stanno in un box Halo espanso di PAD su tutti i lati, e i color stop della mask si riconvertono in coordinate del testo con calc;
// b) i fulmini passano da 36 eventi casuali a 7 programmati (intervallo ≥9f, ≤1 fulmine sullo schermo), l'ultimo si spegne a ~92f, nel tratto finale resta un respiro;
// c) l'ingresso passa a due righe sfalsate in blur-slide; zoom-in lentissimo dell'intero tratto 1→1.025; il fondo nero diventa un quasi nero con tinta + vignettatura + grana.
// Testo: la parola di carica Supercharged è mantenuta (fulmini e bagliore si dispongono sulla sua larghezza), lo slogan diventa una frase promozionale di video-shotcraft.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'os-engine';
import { EASE, Grain, Vignette, ramp } from '../../_fixtures/Polish';
import { BRAND } from '../../_fixtures/Brand';

const mulberry32 = (a: number) => () => {
  let t = (a += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const FONT = '"Avenir Next", Futura, "Helvetica Neue", sans-serif';
// Screenshot 5: S tendente al blu-ciano → tratto centrale viola → rosa → coda ambra
const GRAD = 'linear-gradient(92deg, #59c2ff 0%, #9d6bff 32%, #ff6ed4 62%, #ffc46b 100%)';

export const GRADIENT_WORD_SWEEP_DURATION = 105;

const FILL_START = 12;
const FILL_END = 30; // 18 fotogrammi ≈ 0.6s, scansione rapida
const LIGHT_START = FILL_END + 3;

// ---------- Rumore e fulmini con seme ----------
const rand = mulberry32(20260718);
const FLICKER: number[] = Array.from({ length: 160 }, () => rand());

type Bolt = { d: string; long: boolean };
const makeLongBolt = (r: () => number): Bolt => {
  // Lungo arco di collegamento sopra la parola: attraversa diversi caratteri, spezzata a dente di sega
  const x0 = 30 + r() * 220;
  const x1 = x0 + 160 + r() * 320;
  const yBase = 38 + r() * 42;
  const n = 7 + Math.floor(r() * 4);
  let d = `M ${x0.toFixed(1)} ${(yBase + 26 + r() * 20).toFixed(1)}`;
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n + (r() - 0.5) * 22;
    const arch = Math.sin((i / n) * Math.PI) * -22; // Arcuato nel tratto centrale
    const y = yBase + arch + (r() - 0.5) * 30 + (i === n ? 30 + r() * 18 : 0);
    d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return { d, long: true };
};
const makeShortBolt = (r: () => number): Bolt => {
  // Brevi collegamenti tra i caratteri: piccoli denti di sega verticali
  const x = 60 + r() * 540;
  const y0 = 72 + r() * 24;
  const y1 = y0 + 55 + r() * 45;
  const n = 4 + Math.floor(r() * 3);
  let d = `M ${x.toFixed(1)} ${y0.toFixed(1)}`;
  for (let i = 1; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const xx = x + (r() - 0.5) * 30;
    d += ` L ${xx.toFixed(1)} ${y.toFixed(1)}`;
  }
  return { d, long: false };
};

const BOLTS: Bolt[] = Array.from({ length: 16 }, (_, i) =>
  i % 3 === 0 ? makeShortBolt(rand) : makeLongBolt(rand),
);
// Eventi di lampeggio: programmati e non casuali — radi e sporadici (≤1 fulmine sullo schermo, intervallo ≥9f), l'ultimo si spegne a circa 92f, lasciando il respiro dell'assestamento
type Flash = { at: number; life: number; bolt: number };
const FLASH_AT = [2, 12, 22, 33, 43, 52, 56];
const FLASHES: Flash[] = FLASH_AT.map((d, k) => ({
  at: LIGHT_START + d,
  life: k === FLASH_AT.length - 1 ? 3 : 3 + Math.floor(rand() * 2),
  bolt: (k * 5 + 1) % BOLTS.length,
}));

// Box espanso: gli strati di bagliore con sfocatura stanno in un box espanso di PAD su tutti i lati, la mask non taglia più la luce che trabocca in un rettangolo
const PAD = 90;
// Percentuale x in coordinate del testo → color stop della mask nel box espanso
const at = (x: number) => `calc(${PAD}px + (100% - ${PAD * 2}px) * ${(Math.max(-20, Math.min(120, x)) / 100).toFixed(4)})`;
const Halo: React.FC<{ mask?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ mask, style, children }) => (
  <span
    aria-hidden
    style={{
      position: 'absolute',
      left: -PAD,
      top: -PAD,
      right: -PAD,
      bottom: -PAD,
      padding: PAD,
      ...(mask ? { WebkitMaskImage: mask, maskImage: mask } : {}),
      ...style,
    }}
  >
    <span style={{ position: 'relative', display: 'block', width: '100%', height: '100%' }}>{children}</span>
  </span>
);

export const GradientWordSweep: React.FC = () => {
  const frame = useCurrentFrame();

  // Ingresso: blur-slide sfalsato a due righe (la seconda 4f in ritardo), la stessa progressione snappy guida y/blur/opacity
  const enter1 = ramp(frame, 0, 14, EASE.snappy);
  const enter2 = ramp(frame, 4, 14, EASE.snappy);
  const lineIn = (e: number): React.CSSProperties => ({
    opacity: e,
    transform: `translateY(${(1 - e) * 36}px)`,
    filter: e < 0.999 ? `blur(${((1 - e) * 10).toFixed(2)}px)` : undefined,
  });
  // Zoom-in lentissimo dell'intero tratto (smooth, velocità zero a inizio e fine)
  const push = 1 + 0.025 * ramp(frame, 0, 104, EASE.smooth);

  // Progresso del riempimento rapido
  const p = interpolate(frame, [FILL_START, FILL_END], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  const pPct = p * 100;
  const filling = frame >= FILL_START && frame <= FILL_END + 4;
  const headFade = interpolate(frame, [FILL_END, FILL_END + 6], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Scia del fronte d'onda: il carattere appena acceso è il più luminoso e decade verso dietro; dopo la fine del riempimento tutto svanisce fino allo stato stabile
  const trailFade = interpolate(frame, [FILL_END, FILL_END + 10], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const TRAIL = 34; // Lunghezza della scia (% della larghezza)
  const trailMask =
    `linear-gradient(90deg, transparent 0%, transparent ${at(pPct - TRAIL)}, ` +
    `rgba(0,0,0,0.9) ${at(pPct - 3)}, rgba(0,0,0,0.9) ${at(pPct + 1)}, ` +
    `transparent ${at(pPct + 6)})`;
  // Nucleo luminoso della testa del riempimento: mostra solo ~10% della larghezza della parola al fronte d'onda, bordi morbidi ai due lati (prima clipPath con taglio netto → riquadro)
  const headMask =
    `linear-gradient(90deg, transparent 0%, transparent ${at(pPct - 12)}, #000 ${at(pPct - 6)}, ` +
    `#000 ${at(pPct - 1)}, transparent ${at(pPct + 2)})`;

  const noise = FLICKER[Math.min(frame, FLICKER.length - 1)];
  // Fulmini attivi nel fotogramma corrente
  const active = FLASHES.filter((f) => frame >= f.at && frame < f.at + f.life);
  const boltBoost = active.length > 0 ? 0.35 : 0;
  // Respiro del bagliore: dopo il riempimento un leggero lampeggio con rumore + aumento di luminosità durante i fulmini
  const glowLvl =
    interpolate(frame, [FILL_START, FILL_END], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) *
    (0.82 + 0.18 * noise) +
    boltBoost;

  // Maschera a bordo morbido: il bordo di riempimento degli strati di bagliore non è netto
  const softMask = (soft: number): string | undefined =>
    p >= 1
      ? undefined
      : `linear-gradient(90deg, #000 0%, #000 ${at(pPct - soft)}, transparent ${at(pPct + soft * 0.6)})`;

  const lineStyle: React.CSSProperties = {
    fontFamily: FONT,
    fontWeight: 700,
    fontStyle: 'italic',
    fontSize: 92,
    letterSpacing: -1,
    lineHeight: 1.28,
    color: '#ffffff',
    whiteSpace: 'nowrap',
  };

  const gradText: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    backgroundImage: GRAD,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
  };

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse 70% 70% at 50% 48%, #0d0b14 0%, #07060a 60%, #040405 100%)',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push})` }}>
        {/* Bagliore ambientale dietro la parola (grande raggio, si intensifica con la carica) */}
        <div
          style={{
            position: 'absolute',
            left: 500,
            top: 340,
            width: 820,
            height: 320,
            borderRadius: '50%',
            background:
              'radial-gradient(closest-side, rgba(180,110,255,0.6), rgba(255,110,212,0.25) 55%, transparent 78%)',
            filter: 'blur(38px)',
            opacity: 0.55 * glowLvl,
          }}
        />
      </div>
      <div style={{ textAlign: 'center', transform: `scale(${push})` }}>
        <div style={{ ...lineStyle, ...lineIn(enter1) }}>
          <span style={{ position: 'relative', display: 'inline-block' }}>
            <span>Supercharged</span>
            {/* Glow alla AE: strato di luce morbida a grande raggio (il più sfocato) */}
            <Halo mask={softMask(14)} style={{ opacity: 0.55 * glowLvl }}>
              <span style={{ ...gradText, filter: 'blur(46px) saturate(1.6)', transform: 'scale(1.05)' }}>Supercharged</span>
            </Halo>
            {/* Strato dell'alone medio */}
            <Halo mask={softMask(10)} style={{ opacity: 0.62 * glowLvl }}>
              <span style={{ ...gradText, filter: 'blur(18px) saturate(1.4) brightness(1.15)' }}>Supercharged</span>
            </Halo>
            {/* Luce morbida vicina al nucleo */}
            <Halo mask={softMask(7)} style={{ opacity: 0.72 * Math.min(1, glowLvl + 0.1) }}>
              <span style={{ ...gradText, filter: 'blur(6px) brightness(1.25)' }}>Supercharged</span>
            </Halo>
            {/* Corpo con gradiente nitido (senza sfocatura, il taglio netto di clipPath è il fronte del gradiente) */}
            <span
              aria-hidden
              style={{
                ...gradText,
                clipPath: `inset(-25% ${100 - pPct}% -25% 0)`,
              }}
            >
              Supercharged
            </span>
            {/* Aumento di luminosità della scia del fronte d'onda: il carattere appena acceso ha il bagliore più forte, che decade verso dietro fino allo stato stabile */}
            {trailFade > 0.01 && (
              <Halo mask={trailMask} style={{ opacity: 0.95 * trailFade }}>
                <span style={{ ...gradText, filter: 'blur(9px) saturate(1.7) brightness(1.7)' }}>Supercharged</span>
              </Halo>
            )}
            {/* Nucleo luminoso sovraesposto del carattere in testa al riempimento (forma del carattere, non un punto luce indipendente; solo durante il riempimento; la mask a bordo morbido non produce più riquadri) */}
            {filling && p < 1 && (
              <Halo mask={headMask} style={{ opacity: 0.9 * headFade }}>
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    color: '#fff',
                    filter: 'blur(3px)',
                    textShadow: '0 0 22px rgba(255,255,255,0.9), 0 0 55px rgba(216,150,255,0.8)',
                  }}
                >
                  Supercharged
                </span>
              </Halo>
            )}
            {/* Fulmini di collegamento: dopo il completamento del riempimento, secondo la programmazione lampeggiano tra i caratteri/sopra la parola */}
            <svg
              aria-hidden
              viewBox="0 0 700 240"
              style={{
                position: 'absolute',
                left: -25,
                top: -62,
                width: 700,
                height: 240,
                overflow: 'visible',
                pointerEvents: 'none',
              }}
            >
              {active.map((f, i) => {
                const b = BOLTS[f.bolt];
                const decay = 1 - (frame - f.at) / f.life;
                return (
                  <g key={`${f.at}-${i}`} opacity={Math.min(1, 1.1 * decay)}>
                    <path
                      d={b.d}
                      fill="none"
                      stroke="rgba(216,60,190,0.65)"
                      strokeWidth={b.long ? 6 : 4.5}
                      strokeLinejoin="miter"
                      style={{ filter: 'blur(6px)' }}
                    />
                    <path
                      d={b.d}
                      fill="none"
                      stroke="rgba(235,110,215,0.9)"
                      strokeWidth={b.long ? 2.4 : 1.9}
                      strokeLinejoin="miter"
                      style={{ filter: 'blur(1.5px)' }}
                    />
                    <path
                      d={b.d}
                      fill="none"
                      stroke="#ffd8f2"
                      strokeWidth={b.long ? 1.4 : 1.1}
                      strokeLinejoin="miter"
                    />
                  </g>
                );
              })}
            </svg>
          </span>{' '}
          <span>product films</span>
        </div>
        <div style={{ ...lineStyle, ...lineIn(enter2) }}>made with {BRAND.name}</div>
      </div>
      <Vignette strength={0.5} inner={0.45} color="#000000" />
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
