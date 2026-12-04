// bezier-source-converge-merge — Bezier Converge, convergenza e assorbimento di più sorgenti con curve (versione definitiva di motion-lab portata in Remotion nativo)
// Quattro nodi sorgente a sinistra, ciascuno collegato da una sottile curva di Bézier allo stesso punto di convergenza a destra: le curve prima si tracciano (draw-on) da sinistra a destra,
// i nodi scivolano lungo la propria curva verso il punto di convergenza e rimpiccioliscono in tre fasi con accelerazione (come risucchiati), i piccoli cerchi dei pacchetti di dati nel colore d'accento scorrono di continuo lungo
// i percorsi; a assorbimento concluso le curve vengono cancellate al contrario dall'estremo sinistro, restano solo il marchio Jingke di video-shotcraft + il sottotitolo che si scurisce parola per parola.
// Coordinate di progetto 480×270 (DesignStage ingrandisce in proporzione), impaginazione su tela fissa 440×240 centrata.
// Livello di matericità (rifacimento): fondo chiaro con luce morbida + grana; i nodi sorgente diventano dischi di porcellana bianca illuminati + icone lineari in scala di grigi (quattro materiali: screenshot di pagina / scheda di inquadratura / codice / suono);
// le curve hanno il tratto con gradiente grigio→inchiostro; i pacchetti di dati sono punti pieni nel colore d'accento con coda di cometa; il punto di convergenza è il marchio video-shotcraft (versione per fondo chiaro) + increspatura di ricezione;
// nella fase di cancellazione la camera trasla portando il distintivo al centro dell'immagine, la composizione finale si assesta centrata.
import React from 'react';
import { AbsoluteFill } from 'os-engine';
import { DesignStage, E, lerp, seg, useT } from '../../_fixtures/Motion';
import { Backdrop, EASE, FONT, softShadow } from '../../_fixtures/Polish';
import { ShotcraftMark } from '../../_fixtures/Brand';

export const BEZIER_SOURCE_CONVERGE_MERGE_DURATION = 168; // 5600ms @30fps

// ---- Grandezze condivise della scheda (palette minimale svizzera grigio chiaro, coordinata con i token della fixture di Phase 0) ----
const SANS = FONT.sans;
const TXT = '#17181c'; // Testo principale quasi nero (con tono freddo)
const DIM = '#c4c6cc'; // Testo segnaposto grigio chiaro
const LINE = 'rgba(20,22,28,0.09)'; // Tratto sottile
const ACCENT = '#5b63d3'; // Unico colore d'accento (coincide con G.accent della fixture)
const ACCENT_HI = '#7d84ea';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const h2r = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// Interpolazione di colore: mix(p,'#C9C9CE','#111')
const mix = (p: number, a: string, b: string) => {
  const A = h2r(a), B = h2r(b), q = clamp01(p);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * q)},${Math.round(A[1] + (B[1] - A[1]) * q)},${Math.round(A[2] + (B[2] - A[2]) * q)})`;
};

const XC = 332, YC = 120; // Punto di convergenza

// Le quattro sorgenti di materiale (gradazioni di grigio, solo per distinguere i quattro percorsi): screenshot di pagina / scheda ricetta di inquadratura / codice / suono — confluiscono nello stesso video
const SRCS = [
  { y: 36, icon: 'shot', c: '#2a2c33' },
  { y: 92, icon: 'card', c: '#4b4e57' },
  { y: 148, icon: 'code', c: '#6d7079' },
  { y: 204, icon: 'wave', c: '#8f929c' },
];

// Icone lineari (viewBox 24)
const ICON: Record<string, React.ReactNode> = {
  // Screenshot di pagina: finestra del browser
  shot: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.4" />
      <path d="M3.5 9h17" />
      <path d="M6.2 7h.01M8.4 7h.01" />
    </>
  ),
  // Scheda ricetta di inquadratura: una pila di schede
  card: (
    <>
      <rect x="6.5" y="7.5" width="12" height="13" rx="2.2" />
      <path d="M9.5 4.5h7.8c1.2 0 2.2 1 2.2 2.2v9.8" />
      <path d="M9.3 12h6.4M9.3 15.5h4" />
    </>
  ),
  // Codice
  code: (
    <>
      <path d="M8.5 7 3.8 12l4.7 5M15.5 7l4.7 5-4.7 5" />
      <path d="M13.2 5.5 10.8 18.5" />
    </>
  ),
  // Suono: onda sonora
  wave: <path d="M4 12h.01M7.4 9.2v5.6M10.6 5.8v12.4M13.8 8.4v7.2M17 10.4v3.2M20 12h.01" />,
};

type Pt = { x: number; y: number };

// Campionamento cubic bezier scritto a mano: P0=(74,y0) P1=(186,y0) P2=(214,YC) P3=(XC,YC)
const cubic = (y0: number, u: number): Pt => {
  const v = 1 - u;
  return {
    x: v * v * v * 74 + 3 * v * v * u * 186 + 3 * v * u * u * 214 + u * u * u * XC,
    y: v * v * v * y0 + 3 * v * v * u * y0 + 3 * v * u * u * YC + u * u * u * YC,
  };
};

// Geometria del percorso = tratto rettilineo M -22,y L 74,y (lunghezza fissa 96) + la cubic sopra. Equivalente a getTotalLength /
// getPointAtLength: per il tratto cubic si costruisce una tabella di lunghezze d'arco cumulate (spezzata di 1600 segmenti, errore molto inferiore a 0.01px),
// ricerca binaria inversa da lunghezza d'arco a parametro u; solo precalcolo a livello di modulo, nessuna dipendenza dal DOM, rendering deterministico.
const SAMPLES = 1600;
const LINE_LEN = 96;
const mkPathGeom = (y0: number) => {
  const cum: number[] = [0];
  let px = 74, py = y0, acc = 0;
  for (let k = 1; k <= SAMPLES; k++) {
    const p = cubic(y0, k / SAMPLES);
    acc += Math.hypot(p.x - px, p.y - py);
    cum.push(acc);
    px = p.x; py = p.y;
  }
  const len = LINE_LEN + acc;
  const pointAt = (s: number): Pt => {
    const sc = Math.max(0, Math.min(len, s));
    if (sc <= LINE_LEN) return { x: -22 + sc, y: y0 };
    const target = sc - LINE_LEN;
    let lo = 0, hi = SAMPLES;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1; else hi = mid;
    }
    const i = Math.max(1, lo);
    const s0 = cum[i - 1], s1 = cum[i];
    const u = (i - 1 + (s1 > s0 ? (target - s0) / (s1 - s0) : 0)) / SAMPLES;
    return cubic(y0, u);
  };
  // La posizione di riposo dei nodi x=74 è esattamente la fine del tratto rettilineo (lunghezza d'arco 96), si tara direttamente f0 = 96/len —
  // la vecchia scansione a 40 passi aveva precisione di soli 1/40, le posizioni di sosta dei quattro nodi si sfalsavano a sinistra e a destra di 4–16px e non si allineavano in colonna
  const f0 = LINE_LEN / len;
  return { len, pointAt, f0 };
};

const GEOMS = SRCS.map((s) => mkPathGeom(s.y));

// Sottotitolo finale (grammatica dello scurimento parola per parola, usa solo i due stati show + inn)
const CAP_WORDS = 'From screenshot to showreel'.split(' ');
const CAP_ST = 0.78 / CAP_WORDS.length;
const CAP_WIN = CAP_ST * 1.5;

// Punto di convergenza: disco di porcellana bianca + marchio Jingke di video-shotcraft (versione per fondo chiaro)
const BADGE_SIZE = 46; // Diametro del disco di porcellana bianca del punto di convergenza (= diametro iniziale dell'increspatura di ricezione), leggermente più grande dei nodi sorgente da 44
const MARK_SIZE = 34; // Dentro il viewBox 128 del marchio la forma piena occupa circa l'81%, 34 → forma piena ≈28, con ampio margine di sicurezza intorno

// Coda di cometa del pacchetto di dati: si prendono TAIL punti di campionamento all'indietro lungo il percorso, con intervallo TAIL_GAP (in proporzione del percorso), opacità e dimensione decrescenti
const TAIL = 9;
const TAIL_GAP = 0.0055;

// Traslazione della camera finale: durante la cancellazione la tela si sposta a sinistra di SHIFT, in modo che il distintivo cada al centro dell'immagine (bordo sinistro della tela 20 + XC = 352 → 240)
const SHIFT = 352 - 240;

export const BezierSourceConvergeMerge: React.FC = () => {
  const t = useT();
  const conv = seg(t, 0.34, 0.74, E.inOutCubic);            // Progresso principale della convergenza
  const erase = seg(t, 0.78, 0.9, E.outQuad);               // Cancellazione dall'inizio
  const pkCycle = (seg(t, 0.1, 0.74, E.linear) * 2) % 1;    // Ciclo dei pacchetti di dati (periodo intero a t=1)
  const pan = seg(t, 0.76, 0.93, EASE.smooth);              // Traslazione di centratura finale (in parallelo alla cancellazione)

  // Respiro del distintivo: ingresso in dissolvenza + al momento dell'assorbimento si solleva con outBack e poi ricade
  const bp = seg(t, 0.16, 0.26, E.outCubic);
  const badgeScale = lerp(bp, 0.7, 1) * (1 + seg(t, 0.7, 0.78, E.outBack) * 0.12 - seg(t, 0.78, 0.86, E.outQuad) * 0.12);
  // Increspatura di ricezione: al momento dell'assorbimento (0.72) un sottile anello si espande e sfuma, una volta sola
  const ripple = seg(t, 0.72, 0.86, EASE.out);
  const capShow = seg(t, 0.84, 0.9, EASE.out);
  const capInn = seg(t, 0.84, 0.95);

  return (
    <AbsoluteFill>
      <Backdrop tone="light" light={{ x: 0.62, y: 0.3 }} accent={ACCENT} grain={0.05} vignette={0.12} />
      <DesignStage bg="transparent">
        {/* Pagina + tela fissa 440×240 (centrata) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            fontFamily: SANS,
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 440,
              height: 240,
              margin: '-120px 0 0 -220px',
              transform: `translateX(${(-pan * SHIFT).toFixed(2)}px)`,
            }}
          >
            {/* Quattro curve di Bézier: dashoffset in avanti per il draw-on, nella fase di erase cancellazione inversa */}
            <svg width={440} height={240} viewBox="0 0 440 240" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
              <defs>
                {/* Il tratto passa dal grigio chiaro al quasi nero: leggero all'estremo sorgente, pesante all'estremo di convergenza, per leggere la «direzione del flusso» */}
                <linearGradient id="bscm-stroke" gradientUnits="userSpaceOnUse" x1={-22} y1={0} x2={XC} y2={0}>
                  <stop offset="0" stopColor="#b8bac2" />
                  <stop offset="0.45" stopColor="#7c7f89" />
                  <stop offset="1" stopColor="#2a2c33" />
                </linearGradient>
              </defs>
              {SRCS.map((s, i) => {
                const { len } = GEOMS[i];
                const draw = seg(t, 0.04 + i * 0.045, 0.04 + i * 0.045 + 0.17, E.outQuad);
                const off = erase > 0 ? -erase * len : len * (1 - draw);
                return (
                  <path
                    key={i}
                    d={`M -22,${s.y} L 74,${s.y} C 186,${s.y} 214,${YC} ${XC},${YC}`}
                    fill="none"
                    stroke="url(#bscm-stroke)"
                    strokeWidth={0.9}
                    strokeLinecap="round"
                    strokeDasharray={len}
                    strokeDashoffset={off.toFixed(1)}
                    opacity={(draw * (1 - clamp01((erase - 0.85) / 0.15))).toFixed(3)}
                  />
                );
              })}
            </svg>

            {/* Livello dei nodi sorgente + pacchetti di dati */}
            <div style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 240 }}>
              {SRCS.map((s, i) => {
                const { len, pointAt, f0 } = GEOMS[i];
                // Il nodo scivola lungo il percorso verso il punto di convergenza, rimpicciolisce in tre fasi (44→15→0, come risucchiato)
                const tt = conv;
                const frac = f0 + (1 - f0) * tt;
                const pt = pointAt(len * frac);
                const size = tt < 0.75 ? lerp(tt / 0.75, 44, 15) : lerp((tt - 0.75) / 0.25, 15, 0);
                // Ingresso: compare con un leggero overshoot (≈8%), un «assestamento» in più rispetto al vecchio outCubic
                const appear = seg(t, 0.02 + i * 0.04, 0.02 + i * 0.04 + 0.1, EASE.overshoot);
                const appearOp = seg(t, 0.02 + i * 0.04, 0.02 + i * 0.04 + 0.06, EASE.out);
                // Pacchetto di dati (sfasamento di fase, dimensione costante) + coda di cometa
                const ph = (pkCycle + i * 0.13) % 1;
                const pkOn = seg(t, 0.1, 0.16) * (1 - seg(t, 0.7, 0.76));
                const pkOp = pkOn * (1 - Math.abs(ph - 0.5) * 0.6);
                const k = size / 44; // Gli elementi interni al nodo seguono la dimensione in proporzione
                return (
                  <React.Fragment key={i}>
                    {/* Coda di cometa: disegnata dalla coda alla testa, la testa è la più luminosa */}
                    {pkOp > 0.01 &&
                      Array.from({ length: TAIL }, (_, j) => TAIL - j).map((j) => {
                        const pj = ph - j * TAIL_GAP;
                        if (pj < 0) return null;
                        const q = pointAt(len * (f0 + (1 - f0) * pj));
                        const r = 2.6 * (1 - j / (TAIL + 1));
                        return (
                          <div
                            key={`tail${j}`}
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              width: r * 2,
                              height: r * 2,
                              borderRadius: '50%',
                              background: ACCENT,
                              transform: `translate(${(q.x - r).toFixed(2)}px,${(q.y - r).toFixed(2)}px)`,
                              opacity: (pkOp * 0.38 * (1 - j / (TAIL + 1))).toFixed(3),
                            }}
                          />
                        );
                      })}
                    {pkOp > 0.01 && (() => {
                      const q = pointAt(len * (f0 + (1 - f0) * ph));
                      return (
                        <div
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: `radial-gradient(circle at 35% 35%, ${ACCENT_HI}, ${ACCENT})`,
                            boxShadow: '0 0 0 1.5px rgba(91,99,211,0.16), 0 1px 3px rgba(91,99,211,0.45)',
                            transform: `translate(${(q.x - 3).toFixed(2)}px,${(q.y - 3).toFixed(2)}px)`,
                            opacity: pkOp.toFixed(3),
                          }}
                        />
                      );
                    })()}
                    {/* Nodo sorgente: disco di porcellana bianca (sfumatura illuminata dall'alto + filo sottile + luce interna + due strati di ombra morbida) */}
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        borderRadius: '50%',
                        background: 'linear-gradient(180deg, #ffffff 0%, #f6f6f4 100%)',
                        border: `0.5px solid ${LINE}`,
                        boxSizing: 'border-box',
                        boxShadow: `inset 0 0.5px 0 rgba(255,255,255,1), ${softShadow(2 + 4 * k, { strength: 0.8 })}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: s.c,
                        willChange: 'transform',
                        width: Math.max(0.1, size),
                        height: Math.max(0.1, size),
                        transform: `translate(${(pt.x - size / 2).toFixed(2)}px,${(pt.y - size / 2).toFixed(2)}px) scale(${appear.toFixed(3)})`,
                        opacity: (appearOp * (tt > 0.92 ? clamp01((1 - tt) / 0.08) : 1)).toFixed(3),
                      }}
                    >
                      <svg
                        width={Math.max(0.1, size * 0.46)}
                        height={Math.max(0.1, size * 0.46)}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {ICON[s.icon]}
                      </svg>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Increspatura di ricezione: un anello sottile nel colore d'accento, che dal bordo del distintivo si espande a 2.1 volte e sfuma */}
            <div
              style={{
                position: 'absolute',
                left: XC - BADGE_SIZE / 2,
                top: YC - BADGE_SIZE / 2,
                width: BADGE_SIZE,
                height: BADGE_SIZE,
                borderRadius: '50%',
                border: `0.75px solid ${ACCENT}`,
                boxSizing: 'border-box',
                transform: `scale(${lerp(ripple, 1, 2.1)})`,
                opacity: ripple > 0 && ripple < 1 ? (1 - ripple) * 0.55 : 0,
              }}
            />

            {/* Punto di convergenza: disco di porcellana bianca (stesso materiale dei nodi sorgente, copre l'estremo di arrivo di curve e pacchetti di dati) che regge il marchio Jingke di video-shotcraft (versione per fondo chiaro,
                il marchio stesso senza gradiente/ombra); ingresso e impulso di ricezione riprendono lo scale del vecchio distintivo */}
            <div
              style={{
                position: 'absolute',
                width: BADGE_SIZE,
                height: BADGE_SIZE,
                left: XC - BADGE_SIZE / 2,
                top: YC - BADGE_SIZE / 2,
                borderRadius: '50%',
                background: 'linear-gradient(180deg, #ffffff 0%, #f6f6f4 100%)',
                border: `0.5px solid ${LINE}`,
                boxSizing: 'border-box',
                boxShadow: `inset 0 0.5px 0 rgba(255,255,255,1), ${softShadow(8, { strength: 1 })}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: bp,
                transform: `scale(${badgeScale})`,
              }}
            >
              <ShotcraftMark size={MARK_SIZE} tone="light" />
            </div>

            {/* Sottotitolo finale: scurimento parola per parola (segnaposto grigio chiaro → quasi nero), centrato sotto il distintivo, compare in dissolvenza e sale con show */}
            <div
              style={{
                position: 'absolute',
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'center',
                whiteSpace: 'nowrap',
                left: XC - 120,
                width: 240,
                top: YC + 36,
                opacity: capShow,
                transform: `translateY(${((1 - capShow) * 4).toFixed(2)}px)`,
              }}
            >
              {CAP_WORDS.map((w, i) => {
                const q = clamp01((capInn - i * CAP_ST) / CAP_WIN);
                return (
                  <span
                    key={i}
                    style={{
                      font: `600 13px/1.25 ${SANS}`,
                      color: mix(q, DIM, TXT),
                      letterSpacing: (-0.012 - 0.02 * (1 - q)).toFixed(4) + 'em',
                      marginRight: i === CAP_WORDS.length - 1 ? 0 : 4,
                    }}
                  >
                    {w}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </DesignStage>
    </AbsoluteFill>
  );
};
