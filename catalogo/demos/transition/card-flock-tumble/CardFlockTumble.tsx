// card-flock-tumble — tre card di pagine UI volano in 3D dal bordo laterale sottile e si fermano a scalinata (una sola spline Catmull-Rom, sempre nitide),
// da ferme continuano a ruotare lentamente senza fermarsi, in 10f vengono risucchiate accelerando al centro, fanno esplodere un singolo anello di fumo turbolento che si espande, e chiude una scritta gigante che attraversa lo schermo.
// Tutti i verdetti precedenti dell'utente sono mantenuti: le tre card senza alcuna sfocatura per tutta la durata; un solo anello di fumo, bordo turbolento sfilacciato, decadimento lentissimo; da ferme non devono fermarsi; la raccolta deve essere veloce; nessuna particella.
//
// Seconda rielaborazione (decisioni di design)
// - look = aurora (campo scuro con aurora viola-rosa). L'intero video è raccolto in un solo schema di colore: bagliore ambientale delle card, muro di lettere di sfondo, anello di fumo, scritta gigante cadono tutti
//   su un'unica banda di colore viola → rosa → crema-pesca, eliminando l'arcobaleno originale a quattro colori giallo / magenta / viola / blu; il senso di energia viene dalla luminosità e dal movimento, non dal numero di colori.
// - sfondo: il muro di lettere arcobaleno a contorno è sostituito da due righe da 300px «CRAFT THE SHOT» a contorno monocromatico che scorrono lentamente in direzione opposta (lilla tenue 0.16), dietro le card una luce principale aurora
//   sostiene il gruppo di card; durante la raccolta il muro di lettere si contrae verso il centro con il risucchio e sfuma (senza sfocare le card).
// - composizione: il baricentro del gruppo di card torna al centro dell'immagine spostato in basso (nell'originale era in alto a sinistra), punto di raccolta = centro dell'anello = centro della scritta gigante, un'unica linea di sguardo.
// - ritmo: eliminato il vuoto di nero di 72–84f dell'originale — nello stesso fotogramma in cui il risucchio arriva al punto (70f) un nucleo di flash bianco incandescente al centro (decadimento in 6f), e l'anello
//   nasce dal flash; la scritta gigante a 74f «piomba» dentro (1.22 → 1, snappy 14f + spaziatura che si stringe), poi cresce lentissimo senza fermarsi; sopratitolo / slogan seguono sfalsati.
// - la scritta gigante diventa piena: riempimento con gradiente verticale dal nucleo bianco incandescente al lilla tenue + bagliore rosa-viola (l'unico protagonista del bagliore di tutto il video, Q4),
//   sopra il logo di video-shotcraft + sopratitolo col marchio, sotto la breve frase del brand da 44px, e il finale è un poster di pubblicazione completo.
// - la UI delle card = banco di lavoro di video-shotcraft (posta in arrivo / elenco inquadrature / home), rasterizzata con ingrandimento a livello di layout tramite CARD_ZOOM (Q2).
//
// Tabella dei tempi (30fps, 135f)
//   0–22    il muro di lettere si accende (6–22f), la prima card ha già in scena il bordo laterale sottile
//   10–54   volo: bordo laterale → volo → posizione a scalinata (spline + out cubic)
//   46–62   rotazione lenta da ferme (ry +0.34°/f, senza fermarsi)
//   62–72   raccolta: 10f ease-in risucchiate al centro rimpicciolendosi; il muro di lettere si contrae verso il centro in sincrono e sfuma
//   70–76   nucleo di flash: nucleo bianco incandescente + micro-sovraesposizione su tutto lo schermo, decadimento in 6f
//   70–135  anello di fumo: espansione che rallenta → crescita lenta per tutta la durata, decadimento lentissimo
//   74–88   la scritta gigante piomba dentro (snappy) → poi cresce lentissimo; a 84f il sopratitolo, a 92f lo slogan sale parola per parola
//   106–135 hold: l'anello continua a crescere, la scritta si avvicina lentissimo, l'ultimo fotogramma è il poster
import React, { useId } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'os-engine';
import { EASE, Grain, Vignette, ramp, mix } from '../../_fixtures/Polish';
import { LOOKS, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, PITCH, ShotcraftMark } from '../../_fixtures/Brand';

const L = LOOKS.aurora;
const DISPLAY = '"Avenir Next", "SF Pro Display", "Helvetica Neue", sans-serif';

// ---------- Asse dei tempi ----------
export const CARD_FLOCK_TUMBLE_DURATION = 135;
const WALL_UP = [6, 22] as const; // Il muro di lettere si accende
const FLIGHT = [10, 54] as const; // Bordo laterale → volo → posizione finale: un'unica spline continua
const CARD_OUT = [62, 72] as const; // Raccolta (veloce! 10 fotogrammi di convergenza verso il centro)
const RING_T0 = 70; // L'anello di fumo si espande dal punto di raccolta (= fotogramma del nucleo di flash)
const TEXT_T0 = 74; // La scritta gigante piomba dentro
const CY_OFF = 30; // Spostamento in basso del gruppo di card / punto di raccolta rispetto al centro dell'immagine (baricentro della composizione)

// ---------- Sfondo: muro di lettere a contorno monocromatico + luce principale aurora ----------
const Backdrop: React.FC<{ frame: number }> = ({ frame }) => {
  const up = interpolate(frame, [WALL_UP[0], WALL_UP[1]], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out });
  const k = ramp(frame, CARD_OUT[0], CARD_OUT[1] - CARD_OUT[0] + 4, EASE.exit); // Raccolta: contrazione verso il centro + dissolvenza
  const wallOp = up * (1 - k);
  const drift = frame * 2.4;
  // Dopo la raccolta la luce principale aurora diventa una macchia di bagliore residuo dietro l'anello
  const bloomA = mix(0.5, 0.32, ramp(frame, CARD_OUT[0], 14, EASE.smooth));
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${L.bg[0]} 0%, ${L.bg[1]} 55%, ${L.bg[2]} 100%)`, overflow: 'hidden' }}>
      <AbsoluteFill style={{
        background: `radial-gradient(ellipse 46% 52% at 50% ${50 + (CY_OFF / 10.8).toFixed(1)}%, ${alpha(L.light, bloomA)} 0%, ${alpha(L.accent2, bloomA * 0.28)} 40%, ${alpha(L.light, 0)} 72%)`,
      }} />
      {wallOp > 0.01 && (
        <AbsoluteFill style={{ opacity: wallOp, transform: `scale(${mix(1, 0.7, k).toFixed(4)})` }}>
          {[0, 1].map((row) => (
            <div key={row} style={{
              position: 'absolute', top: row === 0 ? 60 : 640, left: 0, whiteSpace: 'nowrap',
              fontFamily: DISPLAY, fontWeight: 900, fontStyle: 'italic', fontSize: 300, letterSpacing: '-0.02em', lineHeight: 1,
              transform: `translateX(${((row === 0 ? -1 : 1) * drift - (row === 0 ? 300 : 1400)).toFixed(1)}px)`,
              color: 'transparent', WebkitTextStroke: `2.5px ${alpha('#d9c8ff', row === 0 ? 0.18 : 0.12)}`,
            }}>
              {'CRAFT THE SHOT  ·  CRAFT THE SHOT  ·  CRAFT THE SHOT  ·  '}
            </div>
          ))}
        </AbsoluteFill>
      )}
      {/* Luce residua dell'orizzonte */}
      <div style={{
        position: 'absolute', left: '-10%', right: '-10%', top: '74%', height: '30%',
        background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.accent, 0.12)} 0%, ${alpha(L.accent, 0)} 70%)`,
      }} />
    </AbsoluteFill>
  );
};

// ---------- Card UI di video-shotcraft (contenuti finti di qualità da pubblicazione: navigazione laterale + tre tipi di pagina — posta in arrivo / elenco inquadrature / home) ----------
// Le card in 3D vengono ingrandite di 1.6–1.74 volte: ingrandimento a livello di layout con CARD_ZOOM (CSS zoom, rasterizzato alla dimensione di destinazione),
// e poi all'esterno riportate indietro con scale(s / CARD_ZOOM) — il testo non è una bitmap larga 560 ingrandita in lettere sfocate (Q2).
const CARD_ZOOM = 1.75;
const UI = {
  sans: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Inter, Arial, sans-serif',
  ink: '#17132a', ink2: '#5d5873', ink3: '#9a95ad', line: 'rgba(40,24,80,0.08)', fill: '#f5f3fb',
  violet: '#7c5cf6', pink: '#ec5fae', sky: '#5b8cff', mint: '#2fbf9b', amber: '#f0a23b',
};
const AV_COLORS = [UI.violet, UI.pink, UI.sky, UI.mint, UI.amber];
const Av: React.FC<{ t: string; i: number; size?: number }> = ({ t, i, size = 22 }) => (
  <div style={{
    width: size, height: size, borderRadius: size / 2, flex: 'none', background: AV_COLORS[i % AV_COLORS.length],
    color: '#fff', fontSize: size * 0.4, fontWeight: 650, display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 0 1.5px #fff', letterSpacing: '0.02em',
  }}>{t}</div>
);
const Chip: React.FC<{ c: string; children: React.ReactNode }> = ({ c, children }) => (
  <div style={{
    height: 19, padding: '0 8px', borderRadius: 6, fontSize: 10, fontWeight: 650, display: 'flex', alignItems: 'center',
    gap: 4, color: c, background: `${c}1c`, whiteSpace: 'nowrap', flex: 'none',
  }}>
    <div style={{ width: 5, height: 5, borderRadius: 3, background: c }} />{children}
  </div>
);
const NAV = ['Home', 'Inbox', 'Shots', 'Renders', 'Gallery'];
const INBOX = [
  ['AK', 'Ana Kim', 'Approved shot 04 · crash zoom', '2m'],
  ['MR', 'Marco Ruiz', 'Can we render the launch film today?', '9m'],
  ['JL', 'Jamie Lee', 'Assigned you “Cursor flyover”', '24m'],
  ['SO', 'Sam Ortiz', 'Left a note on the storyboard', '1h'],
  ['TN', 'Tara Nair', 'Approved the sound design pass', '2h'],
];
const TASKS: [string, string, string][] = [
  ['Crash zoom punch', 'Done', UI.mint],
  ['Cursor flyover', 'Rendering', UI.violet],
  ['Logo sting', 'Rendering', UI.violet],
  ['Beat-synced cuts', 'To do', UI.amber],
  ['Sound design pass', 'To do', UI.amber],
];
const PageBody: React.FC<{ seed: number }> = ({ seed }) => {
  if (seed === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {INBOX.map(([t, n, m, ago], i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, height: 46, borderBottom: `1px solid ${UI.line}` }}>
            <Av t={t} i={i} size={27} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 650, color: UI.ink }}>{n}</div>
              <div style={{ fontSize: 11, color: UI.ink2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m}</div>
            </div>
            <div style={{ fontSize: 10, color: UI.ink3, fontVariantNumeric: 'tabular-nums' }}>{ago}</div>
            {i < 2 && <div style={{ width: 6, height: 6, borderRadius: 3, background: UI.violet }} />}
          </div>
        ))}
      </div>
    );
  }
  if (seed === 1) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', fontSize: 9, fontWeight: 650, color: UI.ink3, letterSpacing: '0.08em', height: 24, alignItems: 'center', borderBottom: `1px solid ${UI.line}` }}>
          <span style={{ flex: 1, paddingLeft: 25 }}>SHOT</span><span style={{ width: 96 }}>STATUS</span><span style={{ width: 28 }} />
        </div>
        {TASKS.map(([name, st, c], i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', height: 42, borderBottom: `1px solid ${UI.line}` }}>
            <div style={{
              width: 14, height: 14, borderRadius: 7, marginRight: 11, flex: 'none',
              border: st === 'Done' ? 'none' : `1.5px solid ${UI.ink3}`, background: st === 'Done' ? UI.mint : 'transparent',
            }} />
            <div style={{ flex: 1, fontSize: 12.5, fontWeight: 550, color: st === 'Done' ? UI.ink3 : UI.ink, whiteSpace: 'nowrap' }}>{name}</div>
            <div style={{ width: 96 }}><Chip c={c}>{st}</Chip></div>
            <Av t={INBOX[(i + 2) % 5][0]} i={i + 2} size={21} />
          </div>
        ))}
      </div>
    );
  }
  const bars = [0.42, 0.66, 0.5, 0.82, 0.58, 0.94, 0.72];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <div style={{ flex: 1, background: UI.fill, borderRadius: 10, padding: '11px 13px', boxShadow: `inset 0 0 0 1px ${UI.line}` }}>
          <div style={{ fontSize: 10, color: UI.ink3, fontWeight: 650 }}>Rendered this week</div>
          <div style={{ fontSize: 30, fontWeight: 750, color: UI.ink, letterSpacing: '-0.035em', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>12</div>
          <div style={{ fontSize: 10, color: UI.mint, fontWeight: 650 }}>4 ahead of plan</div>
        </div>
        <div style={{ flex: 1.4, background: UI.fill, borderRadius: 10, padding: '11px 13px', boxShadow: `inset 0 0 0 1px ${UI.line}` }}>
          <div style={{ fontSize: 10, color: UI.ink3, fontWeight: 650 }}>Renders</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 54, marginTop: 6 }}>
            {bars.map((h, i) => (
              <div key={i} style={{
                flex: 1, height: `${h * 100}%`, borderRadius: 3,
                background: i === 5 ? `linear-gradient(180deg, ${UI.pink}, ${UI.violet})` : 'rgba(124,92,246,0.2)',
              }} />
            ))}
          </div>
        </div>
      </div>
      {TASKS.slice(1, 4).map(([name, st, c], i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, height: 27 }}>
          <div style={{ width: 3, height: 18, borderRadius: 2, background: c }} />
          <div style={{ flex: 1, fontSize: 12.5, fontWeight: 550, color: UI.ink }}>{name}</div>
          <Chip c={c}>{st}</Chip>
        </div>
      ))}
    </div>
  );
};
const UiCard: React.FC<{ seed: number; title: string }> = ({ seed, title }) => (
  <div
    style={{
      width: 560, height: 400, borderRadius: 16, boxSizing: 'border-box', display: 'flex', overflow: 'hidden', fontFamily: UI.sans,
      background: 'linear-gradient(180deg, #ffffff 0%, #faf8ff 100%)',
      // Bagliore ambientale viola del campo aurora + ombra a terra + highlight interno di luce sul bordo superiore + cornice esterna sottilissima da 1px
      boxShadow: `inset 0 1px 0 #ffffff, 0 0 0 1px ${alpha('#d6c4ff', 0.4)}, 0 0 70px ${alpha(L.light, 0.32)}, 0 26px 70px rgba(4,1,12,0.6)`,
    }}
  >
    <div style={{ width: 118, background: '#f4f2fa', padding: '15px 10px', display: 'flex', flexDirection: 'column', gap: 3, borderRight: `1px solid ${UI.line}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '0 4px 11px' }}>
        <ShotcraftMark size={17} tone="light" />
        <div style={{ fontSize: 12, fontWeight: 800, color: UI.ink, letterSpacing: '-0.02em' }}>{BRAND.short}</div>
      </div>
      {NAV.map((n, i) => {
        const on = n === title;
        return (
          <div key={n} style={{
            display: 'flex', alignItems: 'center', gap: 7, height: 25, padding: '0 6px', borderRadius: 6,
            background: on ? 'rgba(124,92,246,0.12)' : 'transparent', color: on ? UI.violet : UI.ink2,
            fontSize: 11, fontWeight: on ? 650 : 500,
          }}>
            <div style={{ width: 9, height: 9, borderRadius: i % 2 ? 5 : 2.5, border: `1.5px solid ${on ? UI.violet : UI.ink3}` }} />
            {n}
          </div>
        );
      })}
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 6, padding: '0 4px' }}>
        <Av t="JL" i={2} size={18} />
        <div style={{ fontSize: 10, color: UI.ink2 }}>Jamie Lee</div>
      </div>
    </div>
    <div style={{ flex: 1, padding: '17px 20px', display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ fontWeight: 800, fontSize: 27, color: UI.ink, letterSpacing: '-0.035em' }}>{title}</div>
        <div style={{ marginLeft: 'auto', display: 'flex' }}>
          {[0, 1, 2].map((j) => <div key={j} style={{ marginLeft: j ? -5 : 0 }}><Av t={INBOX[(j + seed) % 5][0]} i={j + seed} size={20} /></div>)}
        </div>
        <div style={{
          height: 23, padding: '0 10px', borderRadius: 7, background: UI.violet, color: '#fff', fontSize: 10.5, fontWeight: 650,
          display: 'flex', alignItems: 'center', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25)',
        }}>+ New</div>
      </div>
      <div style={{ fontSize: 11, color: UI.ink3, marginTop: -6 }}>
        {seed === 0 ? '5 unread · Today' : seed === 1 ? 'Launch film · 5 shots' : 'Good morning, Jamie'}
      </div>
      <PageBody seed={seed} />
    </div>
  </div>
);

// ---------- Nucleo di flash: nucleo bianco incandescente nello stesso fotogramma in cui il risucchio arriva al punto + un livello di micro-sovraesposizione su tutto lo schermo (decadimento in 6f; senza anello geometrico a contorno e senza particelle) ----------
const CoreFlash: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame - RING_T0;
  if (t < -1 || t > 14) return null;
  const a = t < 0 ? 0.4 : Math.exp(-t / 3.2);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
      <div style={{
        position: 'absolute', left: 960 - 420, top: 540 + CY_OFF - 420, width: 840, height: 840, borderRadius: '50%',
        background: `radial-gradient(circle, rgba(255,250,255,${a.toFixed(3)}) 0%, rgba(255,226,246,${(0.85 * a).toFixed(3)}) 9%, ${alpha(L.accent2, 0.45 * a)} 22%, ${alpha(L.light, 0.22 * a)} 44%, ${alpha(L.light, 0)} 70%)`,
      }} />
      <AbsoluteFill style={{ background: alpha('#f3e6ff', 0.12 * a) }} />
    </AbsoluteFill>
  );
};

// ---------- Un solo anello di fumo turbolento ----------
// Forma (definita dall'utente in confronto al video originale): un solo anello; bordo frantumato che si sfilaccia (spostamento turbolento), sul corpo dell'anello macchie chiare e scure alternate;
// prevalenza viola-rosa, crema-pesca in alto; dopo la comparsa si espande rallentando e cresce lentamente per tutta la durata; decadimento lentissimo (si dissolve e schiarisce invece di spegnersi); nessuna luce da superficie d'acqua al centro.
const SmokeRing: React.FC<{ frame: number }> = ({ frame }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const t = frame - RING_T0;
  if (t < 0) return null;
  const grow = Easing.out(Easing.cubic)(Math.min(1, t / 52));
  const R = 46 + 330 * grow + Math.max(0, t - 52) * 1.6;
  const op = interpolate(t, [0, 4, 30, 60], [0, 1, 0.94, 0.76], { extrapolateRight: 'clamp' });
  const w = R * interpolate(t, [0, 52], [0.36, 0.27], { extrapolateRight: 'clamp' });
  const disp = 60 + grow * 90;
  const rot = t * 0.35;
  const cy = 540 + CY_OFF;
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', mixBlendMode: 'screen' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <filter id={`smokeA-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
            <feTurbulence type="fractalNoise" baseFrequency="0.013 0.016" numOctaves={4} seed={11} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={disp} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id={`smokeB-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
            <feTurbulence type="fractalNoise" baseFrequency="0.021 0.018" numOctaves={4} seed={37} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={disp * 0.85} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id={`smokeC-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
            <feTurbulence type="fractalNoise" baseFrequency="0.019 0.023" numOctaves={3} seed={73} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={disp * 1.1} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          {/* Gradiente del corpo dell'anello dal crema-pesca in alto → rosa → viola (banda aurora) */}
          <linearGradient id={`ringGrad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsla(24 80% 82% / 0.92)" />
            <stop offset="38%" stopColor="hsla(322 78% 72% / 0.9)" />
            <stop offset="100%" stopColor="hsla(262 80% 66% / 0.9)" />
          </linearGradient>
        </defs>
        <g transform={`rotate(${rot} 960 ${cy})`} opacity={op}>
          <g style={{ filter: `url(#smokeA-${uid})` }}>
            <circle cx={960} cy={cy} r={R} fill="none" stroke="hsla(285 70% 62% / 0.3)" strokeWidth={w * 1.9} style={{ filter: 'blur(22px)' }} />
          </g>
          <g style={{ filter: `url(#smokeA-${uid})` }}>
            <circle cx={960} cy={cy} r={R} fill="none" stroke={`url(#ringGrad-${uid})`} strokeWidth={w} style={{ filter: 'blur(9px)' }} opacity={0.88} />
          </g>
          <g style={{ filter: `url(#smokeB-${uid})` }}>
            <circle cx={960} cy={cy} r={R * 0.99} fill="none" stroke="hsla(318 90% 90% / 0.62)" strokeWidth={w * 0.42} style={{ filter: 'blur(6px)' }} />
          </g>
          <g style={{ filter: `url(#smokeC-${uid})` }}>
            <circle cx={960} cy={cy} r={R * 1.005} fill="none" stroke="hsla(262 50% 8% / 0.4)" strokeWidth={w * 0.4} style={{ filter: 'blur(7px)' }} />
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------- Posa delle card: interpolazione continua con spline Catmull-Rom (rotazione 3D fluidissima) ----------
type Pose = { x: number; y: number; rx: number; ry: number; rz: number; s: number };
const POSE_KEYS: (keyof Pose)[] = ['x', 'y', 'rx', 'ry', 'rz', 's'];

const catmull = (p0: number, p1: number, p2: number, p3: number, t: number): number => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};
const splinePose = (keys: Pose[], u: number): Pose => {
  const seg = u < 0.55 ? 0 : 1;
  const lt = seg === 0 ? u / 0.55 : (u - 0.55) / 0.45;
  const out = {} as Pose;
  for (const k of POSE_KEYS) {
    out[k] = catmull(keys[Math.max(0, seg - 1)][k], keys[seg][k], keys[seg + 1][k], keys[Math.min(2, seg + 2)][k], lt);
  }
  return out;
};

// Tre card: k0 bordo laterale (bordo sottile vicino a 90°) → k1 metà del volo → k2 posizione a scalinata (fortemente sovrapposte in una pila, s 1.6–1.74)
const CARDS: { title: string; k: [Pose, Pose, Pose]; conv: Pose }[] = [
  {
    title: 'Inbox',
    k: [
      { x: -8, y: -16, rx: 9, ry: 88, rz: 12, s: 1.05 },
      { x: -135, y: -92, rx: 16, ry: 44, rz: -8, s: 1.38 },
      { x: -108, y: -76, rx: 4, ry: 13, rz: -2, s: 1.62 },
    ],
    conv: { x: -20, y: -12, rx: 0, ry: 55, rz: 4, s: 0.12 },
  },
  {
    title: 'Shots',
    k: [
      { x: 0, y: 0, rx: 8, ry: 89, rz: 12, s: 1.0 },
      { x: -16, y: -7, rx: 13, ry: 38, rz: -7, s: 1.42 },
      { x: -5, y: -2, rx: 3, ry: 11, rz: -2, s: 1.68 },
    ],
    conv: { x: 0, y: 0, rx: 0, ry: 60, rz: 4, s: 0.12 },
  },
  {
    title: 'Home',
    k: [
      { x: 8, y: 16, rx: 7, ry: 90, rz: 12, s: 0.95 },
      { x: 112, y: 78, rx: 11, ry: 34, rz: -6, s: 1.46 },
      { x: 90, y: 70, rx: 2, ry: 9, rz: -1, s: 1.74 },
    ],
    conv: { x: 15, y: 10, rx: 0, ry: 65, rz: 4, s: 0.12 },
  },
];
const lerpPose = (a: Pose, b: Pose, t: number): Pose => {
  const out = {} as Pose;
  for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
};

// Rotazione lenta da ferme (non devono fermarsi, ingresso con quadrato per evitare lo scatto nel raccordo con la spline), la raccolta parte dalla posa dopo la deriva
const idleAt = (f: number) => {
  const t = Math.min(f, CARD_OUT[0]) - FLIGHT[1] * 0.86;
  if (t <= 0) return { ry: 0, rx: 0, rz: 0 };
  const r = Math.min(1, t / 14) ** 2;
  return { ry: t * 0.34 * r, rx: t * -0.1 * r, rz: t * 0.05 * r };
};

export const CardFlockTumble: React.FC = () => {
  const frame = useCurrentFrame();

  // Scritta gigante: in 14f snappy piomba da 1.22 a 1, con la spaziatura che si stringe in sincrono, poi cresce lentissimo (senza fermarsi su un fotogramma morto)
  const st = frame - TEXT_T0;
  const slam = ramp(frame, TEXT_T0, 14, EASE.snappy);
  const textScale = mix(1.22, 1, slam) + Math.max(0, st - 14) * 0.0008;
  const textOp = ramp(frame, TEXT_T0, 5, EASE.out);
  const glowK = 0.6 + 0.4 * Math.exp(-Math.max(0, st) / 10); // Nell'istante dell'atterraggio il bagliore è più luminoso, poi ricade
  const tracking = mix(0.06, -0.025, slam);

  return (
    <AbsoluteFill style={{ background: L.bg[2] }}>
      <Backdrop frame={frame} />

      {/* Gruppo di card (sempre nitido: senza blur) */}
      {frame < CARD_OUT[1] + 2 && (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', perspective: 1400, transform: `translateY(${CY_OFF}px)` }}>
          {CARDS.map((c, i) => {
            let pose: Pose;
            let op = 1;
            const drift = idleAt(frame);
            if (frame < FLIGHT[0]) {
              pose = c.k[0];
            } else if (frame < CARD_OUT[0]) {
              const raw = Math.min(1, (frame - FLIGHT[0]) / (FLIGHT[1] - FLIGHT[0]));
              pose = splinePose(c.k, Easing.out(Easing.cubic)(raw));
              pose = { ...pose, ry: pose.ry + drift.ry, rx: pose.rx + drift.rx, rz: pose.rz + drift.rz };
            } else {
              // Raccolta: 10 fotogrammi di accelerazione ease-in che convergono al centro rimpicciolendo; opacità piena per il primo 55%, il «risucchio» è chiaramente leggibile
              const r = Math.min(1, (frame - CARD_OUT[0]) / (CARD_OUT[1] - CARD_OUT[0]));
              const e = Easing.in(Easing.quad)(r);
              const from = { ...c.k[2], ry: c.k[2].ry + drift.ry, rx: c.k[2].rx + drift.rx, rz: c.k[2].rz + drift.rz };
              pose = lerpPose(from, c.conv, e);
              op = 1 - Easing.in(Easing.cubic)(Math.max(0, (r - 0.55) / 0.45));
            }
            return (
              <div key={i} style={{
                position: 'absolute', opacity: op, zIndex: 10 + i,
                transform: `translate3d(${pose.x}px, ${pose.y}px, 0) rotateX(${pose.rx}deg) rotateY(${pose.ry}deg) rotateZ(${pose.rz}deg) scale(${pose.s / CARD_ZOOM})`,
              }}>
                <div style={{ zoom: CARD_ZOOM, position: 'relative' }}>
                  <UiCard seed={i} title={c.title} />
                  {/* Profondità a livelli sovrapposti: le card nelle file posteriori sono scurite di un grado */}
                  {i < 2 && (
                    <div style={{ position: 'absolute', inset: 0, borderRadius: 16, background: '#140b26', opacity: i === 0 ? 0.2 : 0.1, pointerEvents: 'none' }} />
                  )}
                </div>
              </div>
            );
          })}
        </AbsoluteFill>
      )}

      <SmokeRing frame={frame} />
      <CoreFlash frame={frame} />

      {/* Blocco della scritta gigante: sopratitolo / scritta gigante piena / slogan */}
      {st >= 0 && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: `translateY(${CY_OFF}px)` }}>
          {/* Sopratitolo: logo del brand + marchio tutto minuscolo (il marchio non va in maiuscolo) */}
          <div style={{ position: 'absolute', top: 540 - 262, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
            <ShotcraftMark size={50} tone="dark" frameProgress={ramp(frame, TEXT_T0 + 8, 12, EASE.out)} cutProgress={ramp(frame, TEXT_T0 + 14, 10, EASE.out)} />
            <div style={{ ...type(30, 700), fontFamily: BRAND.font, color: '#f1e9ff', letterSpacing: '0.12em' }}>
              <TextReveal text={BRAND.name} by="char" variant="blur" start={TEXT_T0 + 10} each={12} gap={0.9} />
            </div>
          </div>
          <div style={{
            fontFamily: DISPLAY, fontWeight: 900, fontStyle: 'italic', fontSize: 282, lineHeight: 1, whiteSpace: 'nowrap',
            letterSpacing: `${tracking.toFixed(4)}em`, opacity: textOp, transform: `scale(${textScale.toFixed(4)})`,
            backgroundImage: 'linear-gradient(180deg, #ffffff 0%, #fbf3ff 38%, #d8c2ff 72%, #b693ff 100%)',
            WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
            filter: `drop-shadow(0 0 ${(18 * glowK).toFixed(1)}px ${alpha(L.accent2, 0.55 * glowK)}) drop-shadow(0 0 ${(60 * glowK).toFixed(1)}px ${alpha(L.light, 0.5 * glowK)})`,
            paddingRight: '0.08em',
          }}>CINEMATIC</div>
          <div style={{ position: 'absolute', top: 540 + 200, left: 0, right: 0, textAlign: 'center', ...type(44, 500), color: alpha('#f3ecff', 0.82) }}>
            <TextReveal text={PITCH.en.motto} by="word" variant="rise" start={TEXT_T0 + 18} each={16} gap={3} />
          </div>
        </AbsoluteFill>
      )}
      <Vignette strength={0.5} inner={0.48} color={L.shadow} />
      <Grain opacity={0.08} blend="soft-light" />
    </AbsoluteFill>
  );
};
