// autolayout-gap-dial —— framer-ai 4.5–5.5s
// Il dial della spaziatura guida il layout: un solo valore gap governa nello stesso fotogramma posizione dei blocchi di navigazione, linea di misura, badge e lettura.
//
// Secondo giro di redesign (fondo scuro graphite · poster dell'inspector di un design tool):
// - look = graphite (fondo scuro quasi monocromatico). Semantica a due colori da design tool, «bianco di selezione + oro di misura»: contorno di selezione/maniglie in quasi-bianco,
//   linea di misura della spaziatura/badge/indicatore del dial in accent2 oro champagne — nell'immagine solo «il numero che viene girato» ha un colore.
// - Il protagonista è «il numero»: in alto una lettura tabular enorme da 196px (sopratitolo GAP + valore + unità px), sotto un righello-dial da 760px,
//   le tacche scorrono in orizzontale sotto l'ago d'oro centrale in funzione di gap; durante la regolazione la lettura passa da bianco a oro e, al rilascio, torna bianca — il numero è le redini.
// - Corpo del layout: una fila di blocchi di navigazione alti 120px (la navigazione in alto del sito di video-shotcraft), che occupa ~64–86% della larghezza; la voce attiva ha fondo bianco e testo nero;
//   gli altri sono pannelli grigio scuro con una tinta + linea sottilissima + highlight interno in alto; i blocchi hanno motion blur orizzontale in base alla propria velocità (i blocchi esterni si spostano di più, con la scia più lunga).
// - Ritmo «preparazione — apertura — fiato trattenuto — rimbalzo»: in apertura si ritira un po' il gap (anticip, preparazione, 12→6), poi con una curva swift asimmetrica
//   lo si porta a 104; hold di un battito a fiato trattenuto; al rilascio una molla sottosmorzata fa overshoot fino a diventare più stretta del punto di partenza e poi si stabilizza (tratto di overshoot compresso ×0.45, gap non diventa mai negativo).
//
// Tabella dei tempi (30fps, in tutto 150f):
//   0–20    ingresso: luce di palcoscenico + tela a griglia di punti; i blocchi di navigazione salgono con stagger (prima il padre), il contorno di selezione si richiude dall'esterno, le 8 maniglie compaiono con stagger di 2f
//   6–22    ingresso della lettura: la spaziatura del sopratitolo si stringe, il valore sale da sotto la linea, il righello compare in dissolvenza
//   22–32   preparazione: gap 12→6 (anticip, lo spettatore vede prima «si ritira» e poi «scatta fuori»)
//   32–66   azione principale: gap 6→104 (34f swift), la lettura scatta a passi di 2 e vira all'oro; linea di misura e badge si allungano in tempo reale
//   66–86   hold a fiato trattenuto 20f: la camera si avvicina lentissima (in totale +2.5%), la lettura dorata resta ferma a 104
//   86–118  rimbalzo: spring(damping 9, stiffness 80) 104→~7→12, si assesta a ~118f, la lettura torna bianca
//   118–150 hold di assestamento: poster completo (lettura 12 + barra di navigazione stretta), la camera continua ad avanzare lentissima
import React from 'react';
import { AbsoluteFill, useCurrentFrame, spring } from 'os-engine';
import { EASE, FONT, ramp, softShadow } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, springAt, type } from '../../_fixtures/Look';

export const AUTOLAYOUT_GAP_DIAL_DURATION = 150;

const L = LOOKS.graphite;
const FPS = 30;
const SEL = 'rgba(244,244,242,0.92)'; // Bianco di selezione: contorno di selezione / maniglie
const GOLD = L.accent2; // Oro di misura: linea della spaziatura / badge / indicatore / lettura durante la regolazione

const LABELS = ['Recipes', 'Gallery', 'Workbench', 'Showcase', 'Install']; // navigazione del sito di video-shotcraft
const BLOCK_WIDTHS = [252, 206, 278, 268, 220]; // solo larghezze disuguali sembrano una vera navigazione
const BLOCK_H = 120;
const ROW_Y = 684; // centro della riga
const G_REST = 12;
const G_PRE = 6; // valore della ritrazione preparatoria
const G_MAX = 104;

const PRE_START = 22;
const PRE_END = 32;
const GROW_END = 66;
const HOLD_END = 86;
// l'overshoot grezzo di damping 9 ≈18%×106px porterebbe gap in negativo; con il tratto di overshoot ×0.45 → il punto più stretto è circa 6px, resta comunque «più stretta del punto di partenza prima di stabilizzarsi»
const OVERSHOOT_K = 0.45;

// Lo stesso parametro gap deriva tutta la geometria (posizione dei blocchi, linea di misura, badge, lettura, righello)
const gapAt = (f: number) => {
  if (f < PRE_END) return G_REST + (G_PRE - G_REST) * ramp(f, PRE_START, PRE_END - PRE_START, EASE.swift);
  if (f < HOLD_END) return G_PRE + (G_MAX - G_PRE) * ramp(f, PRE_END, GROW_END - PRE_END, EASE.swift);
  const s = spring({ frame: f - HOLD_END, fps: FPS, config: { damping: 9, stiffness: 80, mass: 1.1 } });
  const s2 = s > 1 ? 1 + (s - 1) * OVERSHOOT_K : s;
  return G_MAX + (G_REST - G_MAX) * s2;
};

// mescola due colori hex in base a t
const mixHex = (a: string, b: string, t: number) => {
  const pa = a.match(/[0-9a-f]{2}/gi)!.map((h) => parseInt(h, 16));
  const pb = b.match(/[0-9a-f]{2}/gi)!.map((h) => parseInt(h, 16));
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${pa.slice(0, 3).map((x, i) => Math.round(x + (pb[i] - x) * k)).join(',')})`;
};

const rowLayout = (gap: number) => {
  const total = BLOCK_WIDTHS.reduce((a, b) => a + b, 0) + gap * (BLOCK_WIDTHS.length - 1);
  const startX = (1920 - total) / 2;
  const xs: number[] = [];
  let acc = startX;
  for (const w of BLOCK_WIDTHS) {
    xs.push(acc);
    acc += w + gap;
  }
  return { total, startX, xs };
};

const IconAutoLayout: React.FC<{ c: string; size?: number }> = ({ c, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
    <rect x={1} y={3} width={3.4} height={8} rx={1} fill={c} />
    <rect x={5.3} y={3} width={3.4} height={8} rx={1} fill={c} opacity={0.7} />
    <rect x={9.6} y={3} width={3.4} height={8} rx={1} fill={c} opacity={0.45} />
  </svg>
);

// Righello del dial: ogni 1 unità = UNIT px, l'ago d'oro al centro legge il gap corrente
const RULER_W = 760;
const UNIT = 6.5;
const Ruler: React.FC<{ gap: number; op: number; hot: number }> = ({ gap, op, hot }) => {
  const ticks: React.ReactNode[] = [];
  for (let u = -60; u <= 180; u += 2) {
    const x = RULER_W / 2 + (u - gap) * UNIT;
    if (x < -10 || x > RULER_W + 10) continue;
    const major = u % 10 === 0;
    const edge = Math.max(0, Math.min(1, Math.min(x, RULER_W - x) / 150)); // dissolvenza alle due estremità
    const near = Math.abs(x - RULER_W / 2);
    ticks.push(
      <div key={u} style={{
        position: 'absolute', left: x - 1, bottom: 0, width: 2, height: major ? 30 : 14, borderRadius: 1,
        background: u < 0 ? alpha(L.ink, 0.08) : major ? alpha(L.ink, 0.5) : alpha(L.ink, 0.22), opacity: edge,
      }} />,
    );
    if (major && u >= 0) {
      ticks.push(
        <div key={`l${u}`} style={{
          position: 'absolute', left: x, bottom: 40, transform: 'translateX(-50%)',
          ...type(22, 500, { mono: true }), color: L.ink3,
          opacity: edge * Math.min(1, Math.max(0, (near - 18) / 22)), // i numeri vicini all'indicatore gli cedono il posto
        }}>{u}</div>,
      );
    }
  }
  return (
    <div style={{ position: 'absolute', left: 960 - RULER_W / 2, top: 414, width: RULER_W, height: 76, opacity: op }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>{ticks}</div>
      {/* linea di base */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, background: `linear-gradient(90deg, transparent, ${alpha(L.ink, 0.18)} 20%, ${alpha(L.ink, 0.18)} 80%, transparent)` }} />
      {/* ago d'oro: alone luminoso durante la regolazione */}
      <div style={{
        position: 'absolute', left: RULER_W / 2 - 1.5, bottom: -6, width: 3, height: 50, borderRadius: 2, background: GOLD,
        boxShadow: `0 0 ${8 + hot * 14}px ${alpha(GOLD, 0.35 + hot * 0.4)}`,
      }} />
      <div style={{
        position: 'absolute', left: RULER_W / 2 - 8, bottom: 44, width: 0, height: 0,
        borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderTop: `10px solid ${GOLD}`,
      }} />
    </div>
  );
};

export const AutolayoutGapDial: React.FC = () => {
  const frame = useCurrentFrame();

  const gap = gapAt(frame);
  const gapShown = Math.max(0, Math.round(gap / 2) * 2); // scatto del numero a ogni tacca (passo 2 = la grana del clic del dial)
  const v = gapAt(frame + 0.5) - gapAt(frame - 0.5); // velocità di gap (px/fotogramma)
  const moving = Math.min(1, Math.abs(v) / 1.2);
  // calore della regolazione: lettura da bianco a oro, con ~6f di calore residuo (dopo il rilascio e la stabilizzazione sfuma piano di nuovo in bianco)
  let hot = 0;
  for (let k = 0; k <= 6; k++) hot = Math.max(hot, Math.min(1, Math.abs(gapAt(frame - k + 0.5) - gapAt(frame - k - 0.5)) / 1.5) * (1 - k / 7));
  // pulsazione dello scatto: la fase è guidata dal valore stesso (un impulso a ogni passo attraversato) × soglia di velocità
  const tickPulse = 1 + 0.06 * Math.abs(Math.sin((Math.PI * gap) / 2)) * moving;

  const { total, startX, xs } = rowLayout(gap);

  // camera: avvicinamento lentissimo per tutta la durata (smooth, senza salti di velocità a inizio e fine)
  const cam = 1 + 0.025 * ramp(frame, 0, AUTOLAYOUT_GAP_DIAL_DURATION, EASE.smooth);

  // contorno di selezione: spring che si richiude da 26px all'esterno
  const selIn = springAt(frame, 4, { damping: 16, stiffness: 140 });
  const pad = 30;
  const grow = (1 - selIn) * 26;
  const selX = startX - pad - grow;
  const selW = total + pad * 2 + grow * 2;
  const selY = ROW_Y - BLOCK_H / 2 - pad - grow;
  const selH = BLOCK_H + pad * 2 + grow * 2;

  const measOp = ramp(frame, 14, 10, EASE.out);
  const eyebrow = ramp(frame, 4, 18, EASE.snappy);
  const numIn = ramp(frame, 8, 18, EASE.snappy);
  const rulerIn = ramp(frame, 12, 16, EASE.out);

  // colore della lettura: bianco ↔ oro
  const numColor = mixHex(L.ink, GOLD, hot);

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden', fontFamily: FONT.sans }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.0 }} fill={{ x: 0.5, y: 1.05 }} horizon={0.62} breathe={0.4}>
        {/* griglia di punti della tela: nitida intorno alla barra di navigazione, svanisce ai lati */}
        <AbsoluteFill style={{
          backgroundImage: `radial-gradient(${alpha(L.ink, 0.13)} 1.4px, transparent 1.7px)`,
          backgroundSize: '36px 36px', backgroundPosition: '6px 16px',
          WebkitMaskImage: 'radial-gradient(ellipse 52% 40% at 50% 62%, #000 20%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 52% 40% at 50% 62%, #000 20%, transparent 100%)',
        }} />
        {/* pozza di luce su cui poggia la barra di navigazione: la barra «sta in piedi» sulla tela */}
        <div style={{
          position: 'absolute', left: 260, right: 260, top: ROW_Y + 40, height: 200,
          background: `radial-gradient(ellipse 50% 50% at 50% 30%, ${alpha(L.light, 0.1)} 0%, transparent 70%)`,
        }} />
      </Stage>

      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: '50% 52%' }}>
        {/* ── lettura: sopratitolo + valore enorme + unità ── */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16,
          opacity: eyebrow, letterSpacing: `${(0.28 + (1 - eyebrow) * 0.4).toFixed(3)}em`,
          ...type(22, 600, { caps: true }), color: L.ink2,
        }}>
          <IconAutoLayout c={L.ink2} />
          <span style={{ letterSpacing: 'inherit' }}>Auto layout · Gap</span>
        </div>
        <div style={{
          position: 'absolute', left: 0, right: 0, top: 186, height: 220, overflow: 'hidden',
          display: 'flex', justifyContent: 'center', alignItems: 'flex-end',
        }}>
          <div style={{
            display: 'flex', alignItems: 'baseline', gap: 18,
            transform: `translateY(${((1 - numIn) * 105).toFixed(2)}%)`,
          }}>
            <span style={{
              ...type(196, 300), letterSpacing: '-0.05em', color: numColor, display: 'inline-block',
              minWidth: '1.9em', textAlign: 'right', transform: `scale(${tickPulse})`, transformOrigin: '100% 80%',
              textShadow: hot > 0.05 ? `0 0 ${(40 * hot).toFixed(1)}px ${alpha(GOLD, 0.35 * hot)}` : undefined,
            }}>{gapShown}</span>
            <span style={{ ...type(60, 500), color: L.ink3, width: '1.9em' }}>px</span>
          </div>
        </div>
        <Ruler gap={gap} op={rulerIn} hot={hot} />

        {/* ── blocchi di navigazione (navigazione in alto del sito di video-shotcraft) ── */}
        {BLOCK_WIDTHS.map((w, i) => {
          const inP = ramp(frame, 1 + i * 2, 16, EASE.snappy);
          const active = i === 0;
          const vx = (i - 2) * v; // velocità del blocco = (i−2)·dgap/dt: i blocchi esterni si spostano di più
          const blur = Math.min(9, Math.abs(vx) * 0.5);
          const fid = `nb${i}`;
          const dy = (1 - inP) * 34;
          return (
            <div key={i} style={{
              position: 'absolute', left: xs[i], top: ROW_Y - BLOCK_H / 2, width: w, height: BLOCK_H,
              opacity: inP, transform: `translateY(${dy.toFixed(2)}px)`,
            }}>
              {blur > 0.5 && (
                <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
                  <filter id={fid} x="-20%" y="-10%" width="140%" height="120%" colorInterpolationFilters="sRGB">
                    <feGaussianBlur stdDeviation={`${blur.toFixed(2)} 0`} />
                  </filter>
                </svg>
              )}
              <div style={{
                position: 'absolute', inset: 0, boxSizing: 'border-box', borderRadius: 24,
                background: active ? 'linear-gradient(180deg, #fbfbf8, #e6e6e1)' : 'linear-gradient(180deg, #212327, #17181b)',
                border: active ? '1px solid rgba(255,255,255,0.7)' : `1px solid ${alpha('#ffffff', 0.09)}`,
                boxShadow: active
                  ? `inset 0 1px 0 rgba(255,255,255,1), inset 0 -2px 0 rgba(0,0,0,0.08), ${softShadow(18, { color: '#000000', strength: 2.4 })}`
                  : `inset 0 1px 0 ${alpha('#ffffff', 0.08)}, ${softShadow(12, { color: '#000000', strength: 2.4 })}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14,
                filter: blur > 0.5 ? `url(#${fid})` : undefined,
              }}>
                {active && <div style={{ width: 12, height: 12, borderRadius: 99, background: '#111214' }} />}
                <span style={{ ...type(36, active ? 650 : 520), color: active ? '#0d0e10' : alpha(L.ink, 0.86) }}>{LABELS[i]}</span>
              </div>
            </div>
          );
        })}

        {/* ── contorno di selezione + 8 maniglie + nome del livello ── */}
        <div style={{
          position: 'absolute', left: selX, top: selY, width: selW, height: selH, boxSizing: 'border-box',
          border: `2px solid ${SEL}`, borderRadius: 6, opacity: Math.min(1, selIn * 1.4),
        }}>
          <div style={{
            position: 'absolute', left: -2, top: -50, display: 'flex', alignItems: 'center', gap: 10,
            ...type(26, 560), color: SEL, whiteSpace: 'nowrap',
          }}>
            <IconAutoLayout c={SEL} size={20} />
            Nav links
            <span style={{ ...type(22, 500, { mono: true }), color: L.ink3, marginLeft: 8 }}>
              {Math.round(total)} × {BLOCK_H}
            </span>
          </div>
          {[[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]].map(([hx, hy], i) => {
            const hp = springAt(frame, 7 + i * 1.2, { damping: 13, stiffness: 240 });
            return (
              <div key={i} style={{
                position: 'absolute', left: `${hx * 100}%`, top: `${hy * 100}%`, width: 16, height: 16, marginLeft: -8, marginTop: -8,
                background: L.bg[1], border: `2px solid ${SEL}`, borderRadius: 3, boxSizing: 'border-box', transform: `scale(${hp})`,
              }} />
            );
          })}
        </div>

        {/* ── quota della spaziatura: prolungamenti ×2 + linea di misura + badge (tutto ricalcolato in tempo reale da gap) ── */}
        {xs.slice(0, -1).map((x, i) => {
          const gx = x + BLOCK_WIDTHS[i];
          const cy = ROW_Y + BLOCK_H / 2 + 74;
          const extTop = ROW_Y + BLOCK_H / 2 + 34;
          const span = Math.max(0, gap);
          const bp = ramp(frame, 14 + i * 2, 12, EASE.snappy);
          return (
            <div key={i} style={{ position: 'absolute', left: 0, top: 0, opacity: measOp }}>
              {[gx, gx + gap].map((lx, k) => (
                <div key={k} style={{
                  position: 'absolute', left: lx - 0.75, top: extTop, width: 1.5, height: 58,
                  backgroundImage: `linear-gradient(${GOLD} 55%, transparent 55%)`, backgroundSize: '1.5px 7px', opacity: 0.7,
                }} />
              ))}
              <div style={{ position: 'absolute', left: gx, top: cy - 1, width: span, height: 2, background: GOLD, boxShadow: `0 0 10px ${alpha(GOLD, 0.4)}` }} />
              <div style={{ position: 'absolute', left: gx - 1, top: cy - 8, width: 2, height: 16, background: GOLD }} />
              <div style={{ position: 'absolute', left: gx + gap - 1, top: cy - 8, width: 2, height: 16, background: GOLD }} />
              <div style={{
                position: 'absolute', left: gx + gap / 2, top: cy + 20,
                transform: `translateX(-50%) translateY(${((1 - bp) * 10).toFixed(1)}px) scale(${(tickPulse * (0.7 + 0.3 * bp)).toFixed(3)})`,
                opacity: bp, minWidth: 64, textAlign: 'center', boxSizing: 'border-box', padding: '6px 14px', borderRadius: 10,
                background: GOLD, color: L.onAccent, ...type(28, 700), lineHeight: 1.1,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.45), 0 6px 18px -6px ${alpha(GOLD, 0.6)}`,
              }}>{gapShown}</div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
