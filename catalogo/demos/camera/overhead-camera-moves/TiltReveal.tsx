// tilt-reveal | rivelazione con inclinazione (seconda riprogettazione)
// Tecnica invariata: l'intera pagina distesa in rotateX, all'inizio si vede solo una stretta fascia prospettica del bordo superiore, la camera «alza lo sguardo» e si raddrizza, il contenuto entra nel campo visivo riga dopo riga.
//
// Scelte di progetto
// - look: midnight (notte blu profondo · blu elettrico). L'apertura è un «orizzonte» nella notte — del bordo superiore lontano della pagina distesa resta solo una
//   stretta fascia luminosa (sul bordo lontano una linea bianco-azzurra luminosa + un ampio bagliore blu), come il primo raggio di luce sulla linea dell'orizzonte.
// - Soggetto: la dashboard di render scura di video-shotcraft progettata per la camera — barra superiore (logo del marchio + wordmark), titolone da 120px «Renders are up 38%»,
//   un grafico ad area luminoso che attraversa tutta la larghezza, tre KPI con numeri grandi da 76px. Pochi elementi, testo grande, forte contrasto, a regime è già un poster.
//   La pagina si assesta nel quadro lasciando margine (0.84 volte), attorno si vede la luce del palcoscenico, sotto i piedi un alone blu di «riflesso sul pavimento».
// - Movimento di camera: la pagina, a faccia in su, distesa attorno alla cerniera del bordo inferiore (il punto di vista sta sopra la pagina, il testo nella fascia stretta è dritto), rotateX 86°→−2.2° overshoot→0° raddrizzamento,
//   un'unica progressione p guida scala 2.5→0.84, posizione della cerniera, altezza del punto di vista, distanza prospettica; la pozza di luce di sfondo e la polvere fluttuante scendono con parallasse inversa all'inclinazione — si legge come «la camera alza lo sguardo», non come la pagina che ruota.
// - Luce: durante il sollevamento una banda di riflesso speculare scorre dal bordo superiore al bordo inferiore della pagina (riflesso fisico della variazione dell'angolo radente, Q4: una volta sola per il protagonista,
//   ritagliata negli angoli arrotondati); la linea luminosa del grafico ad area viene tracciata nella seconda metà del sollevamento, all'assestamento si accende un punto luminoso nel punto finale.
// - Q2: l'ingrandimento non usa transform scale, ma layout alla scala di destinazione + rasterizzazione con CSS zoom, poi si ripristina la prospettiva con un rotateX'·scaleY equivalente;
//   quando è distesa si applica un pre-blur anti-aliasing solo verticale in base al rapporto di compressione verticale, che si spegne da solo prima che si legga.
//
// Tabella dei tempi (30fps, in tutto 120f)
//   0–20   preparazione: la fascia stretta è già nel quadro (già il fotogramma 1 ha quella luce), creep lentissimo 86°→83°, il controluce da scuro a luminoso
//   20–60  alzata dello sguardo 40f: in-out asimmetrico (partenza morbida, tratto centrale veloce, velocità zero alla fine), arriva al vertice dell'overshoot a −2.2°;
//          i fotogrammi più veloci hanno motion blur verticale; 32–62 la banda di riflesso speculare attraversa la pagina
//   60–70  ritorno morbido a 0° (smooth) — la camera si assesta
//   38–82  la linea del grafico ad area viene tracciata (out, con una punta luminosa), a 80f si accende il punto luminoso finale; le tre celle KPI salgono sfalsate e si illuminano (le righe un battito dopo la base)
//   70–120 hold 50f: avvicinamento lentissimo 1→1.018, respiro del controluce, il fotogramma finale è un poster completo
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { Dust, LOOKS, Stage, alpha, type } from '../../_fixtures/Look';
import { EASE, FONT, SpeedBlur, mix, ramp } from '../../_fixtures/Polish';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const TILT_REVEAL_DURATION = 120;

const L = LOOKS.midnight;

const HOLD = 20; // Fine del creep di preparazione
const MOVE = 40; // Sollevamento principale 20→60
const SETTLE = 10; // Ritorno dopo l'overshoot 60→70
const FROM = 86; // Angolo dall'alto da distesa (la pagina si adagia lontano attorno alla cerniera del bordo inferiore, a faccia in su)
const CREEP = 3 / 86; // Il tratto di preparazione alza prima di 3°
const OVER = 1 + 2.2 / 86; // Il sollevamento principale supera 0° fino a +2.2°
const S0 = 2.5; // Ingrandimento da distesa (fascia stretta abbastanza larga e abbastanza vicina)
const S1 = 0.84; // Ingrandimento di assestamento: attorno alla pagina resta il palcoscenico
const BOT0 = 600; // y a schermo della cerniera (bordo inferiore della pagina) da distesa — la fascia stretta cade vicino alla linea mediana del quadro
const BOT1 = 540 + (1080 * S1) / 2 - 18; // Bordo inferiore della pagina all'assestamento (leggermente più in alto, per lasciare posto al riflesso sotto i piedi)
const PAGE_R = 26; // Raggio degli angoli della pagina (px della pagina a 1x)

// Tempo → posa (funzione pura; la velocità si ricava con differenze centrali). L'angolo segue q con overshoot, scala/spostamento/prospettiva seguono p senza overshoot
const poseAt = (f: number) => {
  const creep = ramp(f, 0, HOLD, EASE.smooth) * CREEP;
  const lift = ramp(f, HOLD, MOVE, EASE.swift);
  const q = mix(creep, OVER, lift) - (OVER - 1) * ramp(f, HOLD + MOVE, SETTLE, EASE.smooth);
  const p = mix(creep, 1, lift);
  return {
    p,
    rotX: FROM * (1 - q),
    scale: mix(S0, S1, p),
    bot: mix(BOT0, BOT1, p),
    eye: mix(BOT0 - 300, 520, p), // Altezza del punto di vista: da distesa sta sopra la pagina (vista dall'alto si vede il lato frontale), all'assestamento torna al centro del quadro
    persp: mix(700, 1500, p),
  };
};

// ───────────── Pagina: dashboard di render scura di video-shotcraft (coordinate di progetto 1920×1080) ─────────────

// Dati del grafico ad area (deterministici): salita lenta + due ricadute + scatto finale
const SERIES = [22, 26, 24, 31, 35, 33, 38, 44, 41, 47, 52, 49, 55, 61, 58, 66, 71, 69, 78, 86];
const CH = { x: 0, y: 0, w: 1600, h: 300 };
const pt = (i: number) => {
  const x = CH.x + (i / (SERIES.length - 1)) * CH.w;
  const y = CH.y + CH.h - (SERIES[i] / 100) * CH.h;
  return [x, y] as const;
};
// Catmull-Rom → bezier cubica, linea spezzata levigata
const linePath = (() => {
  let d = '';
  for (let i = 0; i < SERIES.length; i++) {
    const [x, y] = pt(i);
    if (i === 0) { d += `M${x},${y}`; continue; }
    const [x0, y0] = pt(Math.max(0, i - 2));
    const [x1, y1] = pt(i - 1);
    const [x3, y3] = pt(Math.min(SERIES.length - 1, i + 1));
    d += ` C${x1 + (x - x0) / 6},${y1 + (y - y0) / 6} ${x - (x3 - x1) / 6},${y - (y3 - y1) / 6} ${x},${y}`;
  }
  return d;
})();
const areaPath = `${linePath} L${CH.w},${CH.h} L0,${CH.h} Z`;

const KPIS = [
  { k: 'Frames rendered', v: '4.82M', d: '+38%' },
  { k: 'Shots rendered', v: '12,480', d: '+2.1k' },
  { k: 'Cuts on the beat', v: '99.1%', d: '+1.4 pts' },
];

const DashboardPage: React.FC<{ draw: number; dot: number; rows: number[] }> = ({ draw, dot, rows }) => {
  const [lx, ly] = pt(SERIES.length - 1);
  return (
    <div style={{
      position: 'absolute', inset: 0, borderRadius: PAGE_R, overflow: 'hidden', fontFamily: FONT.sans,
      background: `linear-gradient(180deg, #121a2e 0%, ${L.surface} 46%, #0c1222 100%)`,
      boxShadow: `inset 0 0 0 1.5px ${L.line}, inset 0 1.5px 0 rgba(200,215,255,0.16)`,
    }}>
      {/* Barra superiore: sul bordo inferiore un filo sottile blu elettrico — da distesa è proprio quell'«orizzonte» dell'apertura */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 0, height: 104, display: 'flex', alignItems: 'center',
        padding: '0 64px', gap: 22, background: 'rgba(160,190,255,0.035)',
      }}>
        <ShotcraftMark size={48} tone="dark" style={{ flex: 'none' }} />
        <div style={{ ...type(36, 700), fontFamily: BRAND.font, letterSpacing: '0.03em', color: L.ink }}>{BRAND.name}</div>
        <div style={{ display: 'flex', gap: 44, marginLeft: 72, ...type(28, 550), color: L.ink3 }}>
          <span style={{ color: L.ink }}>Overview</span><span>Shots</span><span>Renders</span><span>Gallery</span>
        </div>
        <div style={{
          marginLeft: 'auto', padding: '12px 26px', borderRadius: 999, border: `1.5px solid ${L.line}`,
          ...type(26, 550), color: L.ink2, background: 'rgba(160,190,255,0.05)',
        }}>Last 12 months</div>
        <div style={{ width: 52, height: 52, borderRadius: 26, background: 'linear-gradient(135deg,#5b8cff,#3ee6d0)', boxShadow: `0 0 0 3px ${L.surface}` }} />
      </div>
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 103, height: 2,
        background: `linear-gradient(90deg, ${alpha(L.accent, 0)} 0%, ${L.accent} 22%, #b9cdff 50%, ${L.accent} 78%, ${alpha(L.accent, 0)} 100%)`,
        boxShadow: `0 0 18px ${alpha(L.accent, 0.8)}`,
      }} />

      {/* Area del titolo */}
      <div style={{ position: 'absolute', left: 120, top: 168, opacity: rows[0], transform: `translateY(${(1 - rows[0]) * 18}px)` }}>
        <div style={{ ...type(26, 650, { caps: true }), color: L.accent, letterSpacing: '0.2em' }}>Render studio · Q3 Overview</div>
        <div style={{ ...type(TYPE_H1, 760), color: L.ink, marginTop: 26 }}>
          Renders are up <span style={{ color: L.accent, textShadow: `0 0 40px ${alpha(L.accent, 0.45)}` }}>38%</span>
        </div>
      </div>

      {/* Grafico ad area: attraversa tutta la larghezza */}
      <div style={{ position: 'absolute', left: 160, top: 420, width: CH.w, height: CH.h + 60, opacity: rows[1] }}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <div key={g} style={{ position: 'absolute', left: 0, right: 0, top: CH.h * (1 - g), height: 1.5, background: L.line }} />
        ))}
        <svg width={CH.w} height={CH.h} viewBox={`0 0 ${CH.w} ${CH.h}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          <defs>
            <linearGradient id="mer-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={L.accent} stopOpacity={0.38} />
              <stop offset="1" stopColor={L.accent} stopOpacity={0} />
            </linearGradient>
            <clipPath id="mer-clip"><rect x={-10} y={-40} width={(CH.w + 20) * draw} height={CH.h + 80} /></clipPath>
          </defs>
          <g clipPath="url(#mer-clip)">
            <path d={areaPath} fill="url(#mer-area)" />
            <path d={linePath} fill="none" stroke={alpha(L.accent, 0.35)} strokeWidth={14} strokeLinecap="round" style={{ filter: 'blur(8px)' }} />
            <path d={linePath} fill="none" stroke="#a9c1ff" strokeWidth={5} strokeLinecap="round" />
          </g>
          {draw > 0.02 && draw < 0.995 && (() => {
            const i = Math.min(SERIES.length - 1, draw * (SERIES.length - 1));
            const i0 = Math.floor(i), i1 = Math.min(SERIES.length - 1, i0 + 1);
            const [ax, ay] = pt(i0), [bx, by] = pt(i1);
            const hx = ax + (bx - ax) * (i - i0), hy = ay + (by - ay) * (i - i0);
            return <circle cx={hx} cy={hy} r={9} fill="#e6edff" style={{ filter: `drop-shadow(0 0 10px ${L.accent})` }} />;
          })()}
          {dot > 0 && (
            <g opacity={dot}>
              <circle cx={lx} cy={ly} r={34 * dot} fill={alpha(L.accent, 0.18)} />
              <circle cx={lx} cy={ly} r={11} fill="#e6edff" stroke={L.accent} strokeWidth={5} />
            </g>
          )}
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, top: CH.h + 22, display: 'flex', justifyContent: 'space-between', ...type(24, 550, { caps: true }), color: L.ink3, letterSpacing: '0.14em' }}>
          {['Oct', 'Dec', 'Feb', 'Apr', 'Jun', 'Sep'].map((m) => <span key={m}>{m}</span>)}
        </div>
      </div>

      {/* Tre celle KPI: numero grande + crescita */}
      <div style={{ position: 'absolute', left: 120, right: 120, top: 830, display: 'flex', gap: 40 }}>
        {KPIS.map((k, i) => (
          <div key={k.k} style={{
            flex: 1, height: 190, borderRadius: 22, padding: '30px 38px', boxSizing: 'border-box',
            background: `linear-gradient(180deg, ${L.surface2} 0%, rgba(23,32,54,0.6) 100%)`,
            boxShadow: `inset 0 0 0 1.5px ${L.line}, inset 0 1.5px 0 rgba(200,215,255,0.1)`,
            opacity: 0.55 + 0.45 * rows[2 + i], transform: `translateY(${(1 - rows[2 + i]) * 26}px)`,
          }}>
            <div style={{ ...type(26, 550), color: L.ink2 }}>{k.k}</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 20, marginTop: 14 }}>
              <div style={{ ...type(76, 720), color: L.ink }}>{k.v}</div>
              <div style={{ ...type(28, 650), color: L.accent2 }}>{k.d}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
const TYPE_H1 = 120;

export const TiltReveal: React.FC = () => {
  const f = useCurrentFrame();
  const { p, rotX, scale: s0, bot, eye, persp } = poseAt(f);
  // Dopo l'assestamento, avvicinamento lentissimo (nel tratto di hold la camera è viva)
  const push = mix(1, 1.018, ramp(f, 70, 50, EASE.smooth));
  const scale = s0 * push;
  const botY = 540 + (bot - 540) * push;
  const topY = botY - 1080 * scale; // Bordo superiore del riquadro di layout (prima della trasformazione 3D)

  // Velocità angolare dell'alzata dello sguardo (°/fotogramma) → spostamento verticale approssimato dell'immagine, attivo solo nei tratti veloci
  const vRot = poseAt(f + 0.5).rotX - poseAt(f - 0.5).rotX;
  const vy = -vRot * 7;

  // Q2: rotateX'·scaleY equivalente (sul piano impaginato a scala s), la proiezione coincide con scale(s)·rotateX(r)
  const rad = (rotX * Math.PI) / 180;
  const rEq = (Math.atan2(Math.sin(rad), scale * Math.cos(rad)) * 180) / Math.PI;
  const kEq = Math.sqrt(scale * scale * Math.cos(rad) ** 2 + Math.sin(rad) ** 2) / scale;
  const vScale = kEq * Math.abs(Math.cos((rEq * Math.PI) / 180));
  const sigma = vScale > 0.6 ? 0 : (0.55 / Math.max(0.05, vScale)) * 1.6 - 1.2;

  const flat = Math.min(1, Math.abs(rotX) / 86); // 1 = distesa
  // y a schermo della proiezione del bordo lontano (bordo superiore della pagina): quell'«orizzonte» dell'apertura è agganciato qui
  const Hs = 1080 * scale * kEq;
  const zFar = -Hs * Math.sin((rEq * Math.PI) / 180);
  const farY = eye + (botY - Hs * Math.cos((rEq * Math.PI) / 180) - eye) * (persp / (persp - zFar));
  const glowUp = ramp(f, 0, 26, EASE.out); // Il controluce dell'apertura da scuro a luminoso
  // Parallasse dello sfondo: la camera alza lo sguardo → la pozza di luce del palcoscenico / la polvere fluttuante scendono in proporzione
  const bgShift = mix(-150, 0, p);
  // Banda di riflesso speculare: con l'angolo dall'alto scorre dal bordo superiore al bordo inferiore (ritagliata negli angoli arrotondati della pagina)
  const sheen = ramp(f, 32, 30, EASE.swift);
  // Contenuto: linea tracciata, punto luminoso finale, righe sfalsate
  const draw = ramp(f, 38, 44, EASE.out);
  const dot = ramp(f, 80, 14, EASE.overshoot);
  const rows = [0, 1, 2, 3, 4].map((i) => ramp(f, 34 + i * 4, 22, EASE.out));
  // «Orizzonte» dell'apertura: la luce di bordo blu elettrico del bordo superiore della pagina, la più luminosa da distesa, dopo il sollevamento si ritira in un'alta luce sul bordo superiore della pagina
  const rim = glowUp * Math.pow(flat, 3);
  rows[0] = Math.max(rows[0], 0.85 + 0.15 * ramp(f, 30, 20, EASE.out)); // Il titolo c'è già da distesa (si vede nella fascia stretta)
  rows[1] = 1;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: L.bg[2] }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.0 }} fill={{ x: 0.82, y: 0.95 }} intensity={0.75 + 0.25 * glowUp} breathe={0.6}
        style={{ transform: `translateY(${bgShift}px)`, inset: '-160px 0 -160px 0' }}>
        <Dust look={L} count={34} seed={7} drift={0.18} opacity={0.5} />
      </Stage>

      {/* Controluce dietro la pagina: da distesa è un bagliore blu attaccato alla fascia stretta, dopo il sollevamento diventa una luce di contorno attorno alla pagina */}
      <div style={{
        position: 'absolute', left: 960 - 900, width: 1800, top: mix(farY - 90, farY - 40, p), height: mix(180, 1000, p),
        background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.light, 0.55 * glowUp)} 0%, ${alpha(L.light, 0)} 70%)`,
        filter: 'blur(30px)', opacity: 0.9,
      }} />
      {/* Riflesso sul pavimento: un alone blu sotto i piedi della pagina */}
      <div style={{
        position: 'absolute', left: 160, right: 160, top: 1080 - 150, height: 260, opacity: p,
        background: `radial-gradient(ellipse 50% 40% at 50% 30%, ${alpha(L.accent, 0.4)} 0%, ${alpha(L.accent, 0.08)} 55%, ${alpha(L.accent, 0)} 75%)`,
      }} />

      <SpeedBlur vx={0} vy={vy} amount={0.2} max={9}>
        <div style={{ position: 'absolute', inset: 0, perspective: persp, perspectiveOrigin: `50% ${(eye / 1080) * 100}%` }}>
          <div style={{
            position: 'absolute', left: 960 - 960 * scale, top: topY, width: 1920 * scale, height: 1080 * scale,
            transformOrigin: '50% 100%', transform: `rotateX(${rEq}deg) scaleY(${kEq})`,
            borderRadius: PAGE_R * scale, overflow: 'hidden',
            boxShadow: `0 ${40 * scale}px ${120 * scale}px ${alpha(L.shadow, 0.7)}, 0 0 ${60 * scale}px ${alpha(L.light, 0.18 * (1 - flat))}`,
          }}>
            {sigma > 0.5 && (
              <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
                <filter id="tilt-aa" x="0" y="-5%" width="100%" height="110%" colorInterpolationFilters="sRGB">
                  <feGaussianBlur stdDeviation={`0 ${sigma.toFixed(2)}`} />
                </filter>
              </svg>
            )}
            <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, zoom: scale, filter: sigma > 0.5 ? 'url(#tilt-aa)' : undefined }}>
              <DashboardPage draw={draw} dot={dot} rows={rows} />
            </div>
            {/* Luce radente: da distesa la parte lontana (parte bassa della pagina, lontana dalla cerniera) sprofonda nella notte */}
            <div style={{
              position: 'absolute', inset: 0, pointerEvents: 'none',
              background: `linear-gradient(0deg, ${alpha(L.bg[2], 0.1 * flat)} 0%, ${alpha(L.bg[2], 0.5 * flat)} 45%, ${alpha(L.bg[2], 0.9 * flat ** 1.5)} 100%)`,
            }} />
            {/* Banda di riflesso speculare: una sola volta, dal bordo superiore al bordo inferiore */}
            {sheen > 0 && sheen < 1 && (
              <div style={{
                position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen',
                background: `linear-gradient(180deg, transparent ${(sheen * 130 - 30).toFixed(1)}%, ${alpha('#9fb6ff', 0.16 * Math.sin(sheen * Math.PI))} ${(sheen * 130 - 12).toFixed(1)}%, transparent ${(sheen * 130 + 6).toFixed(1)}%)`,
              }} />
            )}
          </div>
        </div>
      </SpeedBlur>

      {/* Luce di bordo dell'orizzonte: una linea luminosa attaccata al bordo superiore della fascia stretta + ampio bagliore (spazio dello schermo, segue la cerniera) */}
      {rim > 0.01 && (
        <>
          <div style={{
            position: 'absolute', left: 0, right: 0, top: farY - 60, height: 120, opacity: rim, pointerEvents: 'none',
            background: `radial-gradient(ellipse 46% 50% at 50% 50%, ${alpha(L.accent, 0.5)} 0%, ${alpha(L.accent, 0)} 70%)`,
            mixBlendMode: 'screen',
          }} />
          <div style={{
            position: 'absolute', left: 0, right: 0, top: farY - 1.5, height: 3, opacity: rim, pointerEvents: 'none',
            background: `linear-gradient(90deg, ${alpha('#cfdcff', 0)} 4%, #cfdcff 32%, #ffffff 50%, #cfdcff 68%, ${alpha('#cfdcff', 0)} 96%)`,
            boxShadow: `0 0 14px ${alpha(L.accent, 0.9)}, 0 0 40px ${alpha(L.accent, 0.6)}`,
          }} />
        </>
      )}
    </AbsoluteFill>
  );
};
