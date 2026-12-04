// orbit-ring-title-open — apertura con titolo e anello di schede
// Otto schede di contenuto 16:9 distribuite a 45° su un'ellisse orbitano a velocità costante (il corpo della scheda non si inclina mai, la profondità dà solo scala con sin(θ),
// ordine z, profondità di campo e chiaroscuro), nella fase di ingresso il contenuto delle schede è congelato sul primo fotogramma e parte tutto insieme dopo l'apertura e l'assestamento dell'anello; il titolo centrale si sfoca-risolve lettera per lettera e scende fino ad assestarsi,
// nell'istante in cui tutte le parole chiave sono al loro posto un blocco evidenziatore fluorescente la copre da sinistra a destra (le lettere attraversate si invertono in inchiostro), poi emerge la riga secondaria in mono.
//
// Secondo giro di riprogettazione (notte grafite · evidenziatore):
// - look = lime: fondo scuro grafite + verde-giallo fluorescente. Il blocco marker passa da «post-it giallo» a un evidenziatore — l'unico blocco di colore ad alta saturazione su fondo scuro,
//   dato solo alla parola chiave «Ogni singolo movimento». Tutte e otto le schede sono sostituite da schede di prodotto scure (fondo grafite scuro + filo sottile + luce interna in alto),
//   i piccoli movimenti dentro le schede usano il verde fluorescente come unico accento, il testo dentro le schede fa solo da texture (quello che si legge è il titolo).
// - Il titolo passa da una riga singola da 64px a due livelli: riga superiore 64px grigio secondario «Lascia che le schede pensino per te», riga inferiore 156px «Ogni singolo movimento» da protagonista;
//   quando il blocco evidenziatore passa, due strati di ritaglio fanno virare il testo da bianco a inchiostro (l'inversione avviene in sincronia sul fronte del blocco, e si legge come «passato dall'evidenziatore»).
// - Spazio: l'orbita ellittica stessa è disegnata come un filo sottilissimo (tracciato in ingresso), la profondità delle schede oltre alla scala ±12%,
//   le schede lontane (in alto) vengono scurite + leggermente sfocate, quelle vicine (in basso) restano piene e nitide — l'anello ha un davanti e un dietro, il titolo è sul piano focale.
//   Dietro il titolo uno scrim scuro assicura che il titolo regga sempre mentre le schede passano alle sue spalle.
// - Chiusura: nella versione originale nel finale l'intera riga si sfocava in uscita per passare il testimone; la demo a inquadratura singola si ferma sul poster completo (l'interruttore HANDOFF_EXIT conserva la logica di uscita).
//
// Tabella dei tempi (30fps, in tutto 150f):
//   0–24    l'anello si apre da 0.62 al raggio pieno (snappy) + dissolvenza scheda per scheda; filo dell'orbita tracciato 0–30
//   24      le otto schede partono insieme (primo fotogramma congelato → linea temporale normale)
//   10–40   riga superiore lettera per lettera si mette a fuoco e scende (sfalsamento 1f)
//   18–52   riga inferiore con lettere grandi si mette a fuoco e scende lettera per lettera (sfalsamento 2f, più pesante e più lenta)
//   50–64   il blocco evidenziatore fluorescente passa (spring, damping 20), le lettere attraversate si invertono in inchiostro
//   60–76   riga secondaria (logo + video-shotcraft + codice in mono) emerge
//   76–150  hold: l'anello gira a velocità costante + avvicinamento complessivo lentissimo del 2.5%; gli ultimi 2.5s sono un poster completo
import React from 'react';
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame, useVideoConfig } from 'os-engine';
import { EASE, FONT, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, springAt } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const ORBIT_RING_TITLE_OPEN_DURATION = 150; // 5s @30fps

const L = LOOKS.lime;
const LIME = L.accent;

// ---- Anello ----
const RX = 720; // Semiasse maggiore dell'ellisse
const RY = 380; // Semiasse minore dell'ellisse (RY/RX≈0.53 → si legge come un anello visto dall'alto, non un piatto circolare)
const CW = 400; // Larghezza della scheda (16:9)
const CH = 225;
const N = 8;
const ROT_SPEED = 0.3; // rad/s, valore positivo = senso orario
const RING_IN = 24; // f: dall'apertura al centro fino al raggio pieno
const RING_SCALE_FROM = 0.62;
const PLAY_START = 24; // f: il contenuto delle schede parte solo dopo l'apertura dell'anello
const DEPTH_SCALE = 0.12; // Ampiezza vicino-grande/lontano-piccolo (in basso vicino, in alto lontano)

// ---- Titolo ----
const LINE1 = '让镜头卡替你想好';
const LINE2 = '每一个动效';
const S1 = 64;
const S2 = 156;
const MARKER_AT = 50; // Il passaggio parte dal momento in cui l'ultima lettera della riga inferiore è visivamente al suo posto
// Riga secondaria = logo di video-shotcraft + wordmark minuscolo + codice di prodotto in mono (non si scrive il numero di schede: invecchierebbe)
const KICKER = 'SHOT RECIPE CARDS';
const HANDOFF_EXIT = false; // true = nel finale l'intera riga sfuma sfocandosi, l'anello continua a girare passando il testimone all'inquadratura successiva (si attiva quando nel video finito segue un'altra inquadratura)
const EXIT_AT = 118;

const SANS = `${FONT.sans.replace('Arial, sans-serif', '')}"PingFang SC", "Hiragino Sans GB", sans-serif`;
const MONO = FONT.mono;
const INK = L.ink;
const DIM = '#8d937f';

// ── Contenuto segnaposto nelle schede (schede di prodotto scure, disegnate a 960×540 e poi ridotte in blocco alla larghezza della scheda) ──────────────────
const F = (frame: number, a: number, b: number, ease = Easing.out(Easing.cubic)) =>
  interpolate(frame, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });

const Pad: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = L.surface }) => (
  <div style={{ position: 'absolute', inset: 0, background: bg, padding: 60, fontFamily: SANS, boxSizing: 'border-box' }}>{children}</div>
);

const T: React.FC<{ size: number; color?: string; weight?: number; mono?: boolean; style?: React.CSSProperties; children: React.ReactNode }> = ({
  size, color = INK, weight = 500, mono, style, children,
}) => (
  <div style={{
    fontSize: size, color, fontWeight: weight, fontFamily: mono ? MONO : SANS,
    letterSpacing: mono ? 0 : size >= 40 ? '-0.035em' : '-0.01em', lineHeight: 1.2, whiteSpace: 'nowrap', ...style,
  }}>{children}</div>
);
const Caps: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = DIM }) => (
  <div style={{ fontSize: 24, fontWeight: 650, letterSpacing: '0.16em', color }}>{children}</div>
);

/** 1 Lettura con evidenziatore */
const TileSweep: React.FC = () => {
  const f = useCurrentFrame();
  const s = F(f, 14, 32, EASE.snappy);
  return (
    <Pad>
      <Caps>RELEASE NOTES · 4.2</Caps>
      <div style={{ position: 'relative', display: 'inline-block', marginTop: 40 }}>
        <div style={{ position: 'absolute', left: -12, right: -12, top: 4, bottom: 0, background: LIME, borderRadius: 4, transformOrigin: 'left center', transform: `scaleX(${s})` }} />
        <T size={58} weight={700} color={s > 0.6 ? L.onAccent : INK} style={{ position: 'relative' }}>Motion, considered.</T>
      </div>
      <T size={30} color={DIM} weight={450} style={{ marginTop: 34 }}>Every card ships with timing, easing</T>
      <T size={30} color={DIM} weight={450} style={{ marginTop: 8 }}>and a validated reference build.</T>
    </Pad>
  );
};

/** 2 Indicatore + tratto della sparkline */
const SPARK = 'M8 118 L118 92 L228 104 L338 56 L448 68 L558 20 L632 34';
const TileMetric: React.FC = () => {
  const f = useCurrentFrame();
  const draw = F(f, 10, 46, EASE.smooth);
  const val = 128 + Math.round(F(f, 8, 40, Easing.out(Easing.quad)) * 84);
  const chip = F(f, 34, 46);
  return (
    <Pad>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <Caps>RENDERS / DAY</Caps>
        <div style={{ fontSize: 24, fontWeight: 650, color: L.onAccent, background: LIME, padding: '4px 12px', borderRadius: 999, opacity: chip, transform: `translateY(${(1 - chip) * 8}px)` }}>+18.4%</div>
      </div>
      <div style={{ fontSize: 140, fontWeight: 700, color: INK, letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.1, fontFamily: SANS }}>{val}</div>
      <svg width={640} height={140} viewBox="0 0 640 140" style={{ marginTop: 8, overflow: 'visible' }}>
        <defs>
          <linearGradient id="orto-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={LIME} stopOpacity={0.28} />
            <stop offset="1" stopColor={LIME} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={`${SPARK} L632 140 L8 140 Z`} fill="url(#orto-area)" opacity={draw} />
        <path d={SPARK} fill="none" stroke="rgba(220,255,170,0.12)" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={SPARK} fill="none" stroke={LIME} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
      </svg>
    </Pad>
  );
};

/** 3 Elenco di passi verticale spuntato voce per voce */
const STEPS = ['Draft the storyboard', 'Pick shot cards', 'Tune easing curves', 'Render & review'];
const TileSteps: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Pad bg={L.surface2}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        {STEPS.map((label, i) => {
          const on = F(f, 8 + i * 9, 22 + i * 9);
          const tick = F(f, 12 + i * 9, 22 + i * 9, EASE.overshoot);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              <div style={{
                width: 46, height: 46, borderRadius: 23, flex: 'none', boxSizing: 'border-box',
                background: on > 0.6 ? LIME : 'transparent', border: on > 0.6 ? 'none' : '3px solid rgba(220,255,170,0.18)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width={26} height={26} viewBox="0 0 24 24" style={{ transform: `scale(${tick})` }}>
                  <path d="M5 12.5 L10 17 L19 7.5" fill="none" stroke={L.onAccent} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <T size={38} weight={on > 0.6 ? 600 : 500} color={on > 0.6 ? INK : '#5f6556'}>{label}</T>
            </div>
          );
        })}
      </div>
    </Pad>
  );
};

/** 4 Tratto di un percorso + puntina del punto di arrivo (fondo di mappa a griglia scura) */
const ROUTE = 'M40 380 C 200 380 190 210 340 200 C 500 190 500 90 700 70';
const TileRoute: React.FC = () => {
  const f = useCurrentFrame();
  const draw = F(f, 6, 42, EASE.smooth);
  const pin = springAt(f, 36, { damping: 12 });
  const tag = F(f, 42, 54);
  return (
    <Pad bg={L.surface2}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(220,255,170,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(220,255,170,0.06) 2px, transparent 2px)', backgroundSize: '80px 80px' }} />
      <svg width={848} height={428} viewBox="0 0 848 428" style={{ position: 'relative', overflow: 'visible' }}>
        <path d={ROUTE} fill="none" stroke="rgba(220,255,170,0.14)" strokeWidth={10} strokeLinecap="round" />
        <path d={ROUTE} fill="none" stroke={LIME} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
        <circle cx={40} cy={380} r={14} fill={L.surface2} stroke={LIME} strokeWidth={6} />
        <g transform={`translate(700 70) scale(${pin})`}>
          <circle r={36} fill={alpha(LIME, 0.2)} />
          <circle r={24} fill={LIME} />
          <circle r={9} fill={L.onAccent} />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 470, top: 64, padding: '10px 18px', borderRadius: 12, background: '#262a20', boxShadow: '0 0 0 2px rgba(220,255,170,0.1), 0 10px 24px rgba(0,0,0,0.4)', opacity: tag, transform: `translateY(${(1 - tag) * 10}px)` }}>
        <T size={28} weight={600}>ETA 12 min</T>
      </div>
    </Pad>
  );
};

/** 5 Digitazione nel terminale (la digitazione ha la semantica di una velocità meccanica uniforme, rivelazione lineare lettera per lettera) */
const TERM = [
  { t: '$ npx remotion render Open', c: '#e8ecdf' },
  { t: '✓ Bundled in 2.1s', c: LIME },
  { t: '  Rendering frames 0–149', c: '#8d937f' },
  { t: '✓ Done → out/open.mp4', c: LIME },
];
const TileTerminal: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Pad bg="#0b0c09">
      <div style={{ display: 'flex', gap: 14, marginBottom: 34 }}>
        {[0.5, 0.3, 0.2].map((o, i) => <div key={i} style={{ width: 20, height: 20, borderRadius: 10, background: `rgba(220,255,170,${o})` }} />)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <T size={30} mono color={LIME}>~/shotcraft</T>
        {TERM.map((row, i) => {
          const p = F(f, 8 + i * 11, 20 + i * 11, Easing.linear);
          const n = Math.round(row.t.length * p);
          return <T key={i} size={30} mono color={row.c} style={{ height: 37 }}>{row.t.slice(0, n)}</T>;
        })}
      </div>
    </Pad>
  );
};

/** 6 Disegno a tratto (fondo di carta a punti) */
const SKETCH = ['M80 380 L768 380', 'M140 380 L200 90 L648 90 L708 380', 'M280 90 L280 380', 'M500 90 L500 380'];
const TileSketch: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Pad>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(220,255,170,0.14) 2px, transparent 2.5px)', backgroundSize: '40px 40px' }} />
      <svg width={848} height={428} viewBox="0 0 848 428" style={{ position: 'relative' }}>
        {SKETCH.map((d, i) => <path key={`g${i}`} d={d} fill="none" stroke="rgba(220,255,170,0.12)" strokeWidth={7} strokeLinecap="round" />)}
        {SKETCH.map((d, i) => {
          const p = F(f, 6 + i * 10, 24 + i * 10, EASE.smooth);
          return <path key={i} d={d} fill="none" stroke={i === 1 ? LIME : INK} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />;
        })}
      </svg>
    </Pad>
  );
};

/** 7 La scheda si riduce a capsula (il corpo principale cede il posto) */
const TileShrink: React.FC = () => {
  const f = useCurrentFrame();
  const p = F(f, 16, 44, EASE.smooth);
  const cont = F(f, 28, 50);
  return (
    <Pad bg={L.surface2}>
      <div style={{
        position: 'absolute', left: 60, top: 60, width: 840 - 690 * p, height: 420 - 342 * p, borderRadius: 16 + 30 * p,
        background: '#262a20', boxShadow: '0 0 0 2px rgba(220,255,170,0.08), 0 12px 28px rgba(0,0,0,0.35)', overflow: 'hidden',
        display: 'flex', alignItems: p > 0.6 ? 'center' : 'flex-start', justifyContent: p > 0.6 ? 'center' : 'flex-start',
        padding: p > 0.6 ? 0 : 40, boxSizing: 'border-box',
      }}>
        {p <= 0.6 ? (
          <div style={{ opacity: 1 - p / 0.6 }}>
            <Caps>WEEKLY SUMMARY</Caps>
            <T size={46} weight={700} style={{ marginTop: 18 }}>12 shots approved</T>
            <T size={28} color={DIM} weight={450} style={{ marginTop: 10 }}>3 pending review · 1 re-render</T>
          </div>
        ) : (
          <T size={30} weight={600} color={LIME} style={{ opacity: (p - 0.6) / 0.4 }}>Summary</T>
        )}
      </div>
      <div style={{ position: 'absolute', left: 260, top: 150, opacity: cont, transform: `translateX(${(1 - cont) * 24}px)` }}>
        <T size={48} weight={700}>Q3 launch plan</T>
        <T size={28} color={DIM} weight={450} style={{ marginTop: 14 }}>Owner · Studio team</T>
        <T size={28} color={DIM} weight={450} style={{ marginTop: 6 }}>Due Oct 18</T>
      </div>
    </Pad>
  );
};

/** 8 Scheda di testo d'impatto */
const TileImpact: React.FC = () => {
  const f = useCurrentFrame();
  const p = springAt(f, 8, { damping: 13, mass: 0.7 });
  return (
    <Pad bg="#0f110c">
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
        <div style={{ fontSize: 30, fontWeight: 650, color: LIME, letterSpacing: '0.4em', fontFamily: SANS }}>2026 · Q3</div>
        <div style={{ fontSize: 150, fontWeight: 850, letterSpacing: '-0.05em', color: INK, fontFamily: SANS, transform: `scale(${0.72 + p * 0.28})`, opacity: Math.min(1, p) }}>GO LIVE</div>
      </div>
    </Pad>
  );
};

const TILES: React.FC[] = [TileSweep, TileShrink, TileMetric, TileRoute, TileSteps, TileTerminal, TileSketch, TileImpact];

// ── Titolo lettera per lettera: lo spostamento occupa solo il primo terzo, la messa a fuoco dura per intero (stessa partenza, fine diversa = la sensazione del blur-slide) ──
const charStyle = (frame: number, at: number, size: number, dur: number): React.CSSProperties => {
  const pMain = ramp(frame, at, dur, EASE.out);
  const pTravel = ramp(frame, at, dur / 3, EASE.out);
  return {
    display: 'inline-block', whiteSpace: 'pre', transformOrigin: '50% 55%', opacity: pMain,
    filter: pMain < 1 ? `blur(${((1 - pMain) * (size / 6)).toFixed(2)}px)` : undefined,
    transform: `translateY(${((1 - pTravel) * size * 0.22).toFixed(2)}px)`,
  };
};

// ── Corpo principale ───────────────────────────────────────────────────────────────────
export const OrbitRingTitleOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const ringIn = ramp(frame, 0, RING_IN, EASE.snappy);
  const ringScale = RING_SCALE_FROM + (1 - RING_SCALE_FROM) * ringIn;
  const rot = t * ROT_SPEED;
  const track = ramp(frame, 0, 30, EASE.out);
  const push = 1 + 0.025 * ramp(frame, 40, 110, EASE.smooth); // Avvicinamento lentissimo nel segmento di hold

  const marker = Math.min(1.03, springAt(frame, MARKER_AT, { damping: 20, stiffness: 190 }));
  const kickerIn = ramp(frame, 60, 16, EASE.out);
  const exitQ = HANDOFF_EXIT ? ramp(frame, EXIT_AT, 10, EASE.exit) : 0;
  const titleExit: React.CSSProperties = { opacity: 1 - exitQ, filter: exitQ > 0.01 ? `blur(${(exitQ * 6.5).toFixed(2)}px)` : undefined };

  const l1 = Array.from(LINE1);
  const l2 = Array.from(LINE2);
  const line2 = (color: string) => l2.map((ch, j) => <span key={j} style={{ ...charStyle(frame, 18 + j * 2, S2, 32), color }}>{ch}</span>);
  // Il blocco evidenziatore è più largo del testo di 0.14em a sinistra e a destra: posizione del fronte del blocco nel box del testo = (m·(W+0.28em) − 0.14em) / W, W ≈ 5.05em
  const edge = Math.min(1, Math.max(0, (Math.min(1, marker) * 5.33 - 0.14) / 5.05));
  const clipR = ((1 - edge) * 100).toFixed(2);
  const clipL = (edge * 100).toFixed(2);

  return (
    <AbsoluteFill style={{ background: L.bg[1], fontFamily: SANS }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.0 }} fill={null} intensity={0.5} vignette={0.62}>
        {/* Scrim scuro dietro il titolo: il titolo regge sempre mentre le schede passano alle sue spalle */}
        <div style={{ position: 'absolute', left: 360, top: 300, width: 1200, height: 480, background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha('#050604', 0.75)} 0%, ${alpha('#050604', 0)} 70%)` }} />
      </Stage>

      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        {/* Filo sottile dell'orbita ellittica: tracciato in ingresso, dà all'anello una geometria visibile */}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <ellipse cx={960} cy={540} rx={RX * ringScale} ry={RY * ringScale} fill="none" stroke={alpha(LIME, 0.16)} strokeWidth={1.5}
            pathLength={1} strokeDasharray="1" strokeDashoffset={1 - track} />
        </svg>

        {TILES.map((Comp, i) => {
          const theta = -Math.PI / 2 + (i * Math.PI * 2) / N + rot;
          const x = 960 + Math.cos(theta) * RX * ringScale;
          const y = 540 + Math.sin(theta) * RY * ringScale;
          const depth = Math.sin(theta); // +1 = parte bassa del quadro (vicino), −1 = alto (lontano)
          const s = 1 + DEPTH_SCALE * depth;
          const op = ramp(frame, 2 + i * 1.5, 11, EASE.out);
          const grow = 0.9 + 0.1 * op;
          const far = Math.max(0, -depth); // In lontananza: scurimento + lieve sfocatura
          const elev = 14 + 12 * depth;
          return (
            <div key={i} style={{
              position: 'absolute', left: x - (CW * s) / 2, top: y - (CH * s) / 2, width: CW * s, height: CH * s,
              borderRadius: 14, overflow: 'hidden', opacity: op, transform: `scale(${grow})`, zIndex: 10 + Math.round(depth * 5),
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.08), 0 0 0 1px ${L.line}, 0 ${(elev * 0.6).toFixed(1)}px ${(elev * 1.6).toFixed(1)}px rgba(0,0,0,${(0.45 + 0.2 * depth).toFixed(2)})`,
              filter: far > 0.05 ? `blur(${(far * 1.6).toFixed(2)}px)` : undefined,
            }}>
              {/* Dentro la scheda si disegna a 960×540 e poi si riduce in blocco alla larghezza della scheda — i componenti di contenuto non devono sapere di essere rimpiccioliti */}
              <div style={{ position: 'absolute', left: 0, top: 0, width: 960, height: 540, transform: `scale(${(CW * s) / 960})`, transformOrigin: 'top left' }}>
                <Freeze frame={Math.max(0, frame - PLAY_START)}>
                  <Comp />
                </Freeze>
              </div>
              {/* Chiaroscuro di profondità: in lontananza scurito, in primo piano un po' di luce dall'alto */}
              <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(255,255,255,${(0.04 * Math.max(0, depth)).toFixed(3)}) 0%, rgba(5,6,4,${(0.5 * far).toFixed(3)}) 100%), rgba(5,6,4,${(0.25 * far).toFixed(3)})` }} />
            </div>
          );
        })}

        {/* Scrim scuro tra le schede e il titolo (sopra le schede, sotto il testo): le schede vicine che passano dietro il titolo vengono scurite, il testo regge sempre */}
        <div style={{ position: 'absolute', left: 260, top: 250, width: 1400, height: 560, zIndex: 25, background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha('#060705', 0.82)} 0%, ${alpha('#060705', 0.55)} 45%, ${alpha('#060705', 0)} 72%)` }} />

        {/* Titolo: riga superiore grigio secondario, riga inferiore lettere grandi da protagonista + evidenziatore fluorescente */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 336, textAlign: 'center', zIndex: 30, ...titleExit }}>
          <div style={{ fontSize: S1, fontWeight: 500, letterSpacing: '0.02em', color: '#b7bdaa', whiteSpace: 'nowrap', lineHeight: 1 }}>
            {l1.map((ch, i) => <span key={i} style={charStyle(frame, 10 + i, S1, 27)}>{ch}</span>)}
          </div>
          <div style={{ marginTop: 34, display: 'inline-block', position: 'relative', fontSize: S2, fontWeight: 600, letterSpacing: '0.01em', lineHeight: 1.12, whiteSpace: 'nowrap' }}>
            {/* Blocco evidenziatore: copre da sinistra a destra (sotto il testo) */}
            <span aria-hidden style={{
              position: 'absolute', left: '-0.14em', right: '-0.14em', top: '0.1em', bottom: '0.04em', background: LIME, borderRadius: 8,
              transformOrigin: 'left center', transform: `scaleX(${marker.toFixed(4)})`, boxShadow: marker > 0.02 ? `0 0 60px ${alpha(LIME, 0.28)}` : undefined,
            }} />
            {/* Due strati di testo: a sinistra del fronte del blocco è inchiostro, a destra è bianco — dove passa si inverte */}
            <span style={{ position: 'relative', display: 'inline-block', clipPath: `inset(-20% 0 -20% ${clipL}%)`, color: INK }}>{line2(INK)}</span>
            <span aria-hidden style={{ position: 'absolute', left: 0, top: 0, display: 'inline-block', clipPath: `inset(-20% ${clipR}% -20% 0)` }}>{line2(L.onAccent)}</span>
          </div>
          <div style={{
            marginTop: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, whiteSpace: 'pre',
            opacity: kickerIn, transform: `translateY(${((1 - kickerIn) * 12).toFixed(2)}px)`,
          }}>
            <ShotcraftMark size={44} tone="dark" />
            <span style={{ fontFamily: BRAND.font, fontSize: 30, fontWeight: 700, letterSpacing: '0.03em', color: INK, lineHeight: 1 }}>{BRAND.name}</span>
            <span style={{ fontFamily: MONO, fontSize: 26, fontWeight: 600, color: DIM, lineHeight: 1 }}>·</span>
            <span style={{ fontFamily: MONO, fontSize: 26, fontWeight: 600, letterSpacing: '0.2em', marginRight: '-0.2em', color: DIM, lineHeight: 1 }}>{KICKER}</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
