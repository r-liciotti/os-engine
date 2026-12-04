// contact-shadow-lift｜sollevamento dal piano con ombra di contatto
//
// Secondo giro di riprogettazione (tavolo di porcellana bianca · 2.5D ripreso dall'alto in obliquo · chiamata scheda per scheda):
// - look = porcellana (bianco freddo + blu cobalto). Tre schede verticali 440×580 di ricetta di inquadratura di video-shotcraft stese su un tavolo
//   di porcellana bianca ripreso dall'alto in obliquo (rotateX ≈ 30°): Whip pan 8f / Crash zoom 12f / Logo sting 24f (il posto dell'icona della scheda selezionata è il marchio video-shotcraft). La tecnica è resa come vera fisica:
//   la scheda si solleva lungo la normale del tavolo con translateZ, l'ombra è un altro strato, un'entità «posata sul tavolo a z=0» — il nucleo di contatto (piccolo e pieno, quasi aderente al bordo)
//   con il sollevamento si ingrandisce, si sfoca, sbiadisce e si sposta in direzione opposta alla luce (in basso a destra); l'ombra ambientale (grande e morbida) si diffonde in sincronia. Il corpo della scheda non ha box-shadow,
//   l'ombra resta sul tavolo, quindi la distanza «il foglio si stacca dal tavolo» è dimostrata dall'ombra e non suggerita dallo scale.
// - ritmo «scorrere — scorrere — scegliere»: le prime due sono chiamate leggere e svelte (sollevamento 10f out-cubic → sospensione 14f → ricaduta 8f in-cubic + 2f di leggero schiacciamento sul guscio),
//   la terza è la scelta: si solleva più lenta e più in alto (14f, assestamento con spring, un leggero overshoot), resta sospesa in aria senza ricadere, contorno blu cobalto + spunta che salta fuori,
//   diventa l'unica protagonista del poster finale. Una sola scheda alla volta si stacca dal tavolo (P4), le altre due si scuriscono leggermente in sincronia per fare spazio.
// - camera: raddrizzamento lentissimo dell'angolo dall'alto in obliquo per tutto il tratto (30°→26°) + spostamento laterale ±40px che segue la scheda chiamata (morbido, nessuno scatto di velocità).
//
// Tabella dei tempi (30fps, in tutto 150f):
//   0–16    preparazione: tavolo e tre schede già al loro posto, il titolo sale parola per parola
//   16–50   chiamata 1: sollevamento 16–26, sospensione, ricaduta 40–48, schiacciamento sul guscio 48–50
//   50–84   chiamata 2: come sopra
//   86–100  scelta 3: sollevamento di 14f (spring damping 16, ~3% di overshoot), da 100f sospensione con respiro
//   96–118  eco: contorno blu cobalto, la spunta salta fuori (tracciamento della spunta), le caselle del ritmo si tingono in sincronia di blu cobalto
//   118–150 hold: la scheda selezionata resta sospesa in aria, spinta di camera lentissima
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, springAt, type } from '../../_fixtures/Look';
import { ShotcraftMark } from '../../_fixtures/Brand';

export const CONTACT_SHADOW_LIFT_DURATION = 150;

const L = LOOKS.porcelain;

// ───────────── Impaginazione (sistema di coordinate del tavolo, px) ─────────────
const CARD_W = 420;
const CARD_H = 600;
const GAP = 60;
const DESK_W = 3 * CARD_W + 2 * GAP; // 1448
const DESK_H = CARD_H;
const RADIUS = 30;

// ───────────── Sollevamento ─────────────
const LIFT_Z = 96; // Sollevamento lungo la normale del tavolo (circa 40–50px di spostamento visibile sullo schermo, molto più del limite inferiore di 28px del caso di riferimento)
const LIFT_S = 1.05;
const SCANS = [16, 50]; // Partenza delle prime due chiamate
const PICK = 86; // Partenza della terza, la scelta

const outCubic = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const inCubic = (t: number) => Math.pow(Math.min(1, Math.max(0, t)), 3);

// Chiamata (che ricade): ritorno lift 0→1→0 e scala (compreso lo schiacciamento all'atterraggio)
const scanMotion = (t: number) => {
  if (t < 0 || t >= 34) return { lift: 0, s: 1 };
  const up = outCubic(t / 10);
  const down = inCubic((t - 24) / 8);
  const lift = up - down;
  let s = 1 + (LIFT_S - 1) * lift;
  if (t >= 32) s = 0.99 + 0.01 * outCubic((t - 32) / 2); // Dopo 2f di leggero schiacciamento sul guscio torna a 1
  else if (t >= 31) s = 0.99;
  const hover = t >= 10 && t < 24 ? Math.sin(((t - 10) / 14) * Math.PI) : 0;
  return { lift: lift + 0.05 * hover, s };
};

// Scelta (senza ricaduta): sollevamento con spring + respiro in sospensione
const pickMotion = (f: number) => {
  if (f < PICK) return { lift: 0, s: 1 };
  const k = springAt(f, PICK, { damping: 16, stiffness: 120 });
  const breathe = f > PICK + 16 ? 0.04 * Math.sin(((f - PICK - 16) / 40) * Math.PI * 2) * ramp(f, PICK + 16, 20, EASE.smooth) : 0;
  const lift = 1.15 * k + breathe;
  return { lift, s: 1 + (LIFT_S - 1) * Math.min(1.2, k) };
};

const motionOf = (i: number, f: number) => (i < 2 ? scanMotion(f - SCANS[i]) : pickMotion(f));

// ───────────── Contenuto ─────────────
// Scheda ricetta di inquadratura: tag = nome dell'inquadratura, hours = durata (fotogrammi), days = su quali battute cade (mantiene i vecchi nomi dei campi)
type Focus = { tag: string; hours: string; note: string; days: number[]; glyph: 'whip' | 'zoom' | 'sting' };
const CARDS: Focus[] = [
  { tag: 'Whip pan', hours: '8f', note: 'A blurred hand-off between two scenes.', days: [0, 1, 0, 1, 0, 0, 0], glyph: 'whip' },
  { tag: 'Crash zoom', hours: '12f', note: 'Punch in on the number that matters.', days: [1, 0, 1, 0, 1, 1, 0], glyph: 'zoom' },
  { tag: 'Logo sting', hours: '24f', note: 'Lands the mark on the final downbeat.', days: [1, 1, 1, 1, 1, 0, 0], glyph: 'sting' },
];

// whip = linee di velocità di una panoramica orizzontale, zoom = angoli di inquadratura di uno zoom in avanti; sting (colpo del logo di chiusura) usa direttamente il marchio video-shotcraft (il marchio non cambia colore con lo stato di selezione)
const Glyph: React.FC<{ kind: Focus['glyph']; color: string }> = ({ kind, color }) =>
  kind === 'sting' ? (
    <ShotcraftMark size={46} tone="light" />
  ) : (
    <svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      {kind === 'whip' && <path d="M3 8h11M6 12h14M3 16h11M16 8.5l4 3.5-4 3.5" />}
      {kind === 'zoom' && (<><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /><circle cx={12} cy={12} r={2.4} /></>)}
    </svg>
  );

const DAYS = ['1', '2', '3', '4', '5', '6', '7']; // Numero di battuta (mantiene il vecchio nome della variabile)

const CardFace: React.FC<{ d: Focus; sel: number; check: number }> = ({ d, sel, check }) => {
  const tint = (a: number) => alpha(sel > 0.5 ? L.accent : L.ink, a);
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '44px 46px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{
          width: 80, height: 80, borderRadius: 22, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: tint(0.07), border: `1px solid ${tint(0.08)}`,
        }}>
          <Glyph kind={d.glyph} color={sel > 0.5 ? L.accent : L.ink2} />
        </div>
        {/* Spunta di selezione */}
        <div style={{
          width: 58, height: 58, borderRadius: 29, background: L.accent, display: 'flex', alignItems: 'center', justifyContent: 'center',
          transform: `scale(${check.toFixed(4)})`, opacity: Math.min(1, check * 2), boxShadow: `0 8px 20px -6px ${alpha(L.accent, 0.7)}`,
        }}>
          <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray={22} strokeDashoffset={22 * (1 - Math.min(1, Math.max(0, check * 1.2 - 0.2)))} />
          </svg>
        </div>
      </div>
      <div style={{ ...type(26, 650, { caps: true }), letterSpacing: '0.14em', color: L.ink2, marginTop: 44 }}>{d.tag}</div>
      <div style={{ ...type(160, 780), color: L.ink, letterSpacing: '-0.055em', marginTop: 14, lineHeight: 0.92 }}>{d.hours}</div>
      <div style={{ ...type(32, 500), color: L.ink2, marginTop: 22, lineHeight: 1.32 }}>{d.note}</div>
      <div style={{ display: 'flex', gap: 10, marginTop: 'auto' }}>
        {d.days.map((on, k) => (
          <div key={k} style={{
            flex: 1, height: 52, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: on ? (sel > 0.5 ? L.accent : alpha(L.ink, 0.82)) : alpha(L.ink, 0.05),
            color: on ? '#fff' : L.ink3, ...type(22, 650),
          }}>
            {DAYS[k]}
          </div>
        ))}
      </div>
    </div>
  );
};

// ───────────── Corpo principale ─────────────
export const ContactShadowLift: React.FC = () => {
  const frame = useCurrentFrame();
  const motions = [0, 1, 2].map((i) => motionOf(i, frame));
  const lifts = motions.map((m) => Math.max(0, Math.min(1, m.lift)));

  // Camera: l'angolo dall'alto in obliquo si raddrizza lentamente + spostamento laterale che segue la scheda chiamata; dopo la scelta zoom lentissimo
  const tilt = 24 - 4 * ramp(frame, 0, 150, EASE.smooth);
  const follow = lifts.reduce((acc, l, i) => acc + l * (1 - i) * 40, 0);
  const push = 1 + 0.025 * ramp(frame, PICK, 64, EASE.smooth);

  const sel = ramp(frame, PICK + 10, 10, EASE.out);
  const check = frame < PICK + 14 ? 0 : springAt(frame, PICK + 14, { damping: 13, stiffness: 220 });

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.3, y: 0.05 }} fill={null} grain={0.045} vignette={0.2} />

      {/* Titolo (spazio schermo, non entra nel 3D) */}
      <div style={{ position: 'absolute', top: 92, left: 0, right: 0, textAlign: 'center' }}>
        <div style={{ ...type(24, 600, { mono: true }), letterSpacing: '0.16em', color: L.ink3, opacity: ramp(frame, 0, 14, EASE.out) }}>
          SHOT RECIPES · LAUNCH FILM
        </div>
        <div style={{ ...type(120, 760), color: L.ink, marginTop: 18 }}>
          <TextReveal text="Pick your shot." by="word" start={2} each={18} gap={4} />
        </div>
      </div>

      {/* Tavolo: piano 3D ripreso dall'alto in obliquo */}
      <div style={{ position: 'absolute', inset: 0, perspective: 2600, perspectiveOrigin: '50% 34%' }}>
        <div style={{
          position: 'absolute', left: (1920 - DESK_W) / 2, top: 350, width: DESK_W, height: DESK_H,
          transformStyle: 'preserve-3d',
          transform: `translateX(${follow.toFixed(2)}px) scale(${push.toFixed(5)}) rotateX(${tilt.toFixed(3)}deg)`,
          transformOrigin: '50% 60%',
        }}>
          {/* Punti del tavolo: perché questo piano «tavolo» abbia una prospettiva concreta nella ripresa dall'alto in obliquo (rado lontano, fitto vicino), sfuma ai bordi */}
          <div style={{
            position: 'absolute', left: -700, top: -520, width: DESK_W + 1400, height: DESK_H + 1000,
            backgroundImage: `radial-gradient(circle, ${alpha(L.ink, 0.13)} 1.6px, transparent 2.2px)`, backgroundSize: '44px 44px',
            backgroundPosition: '-6px 14px',
            WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 52%, #000 30%, transparent 78%)',
          }} />
          {CARDS.map((d, i) => {
            const { lift, s } = motions[i];
            const l = Math.max(0, lift);
            const x = i * (CARD_W + GAP);
            const others = Math.max(0, ...lifts.filter((_, k) => k !== i));
            return (
              <React.Fragment key={i}>
                {/* Ombra ambientale: grande e morbida sul tavolo, si diffonde con il sollevamento e si sposta verso il lato opposto alla luce (in basso a destra) */}
                <div style={{
                  position: 'absolute', left: x, top: 0, width: CARD_W, height: CARD_H, borderRadius: RADIUS,
                  background: alpha(L.shadow, 0.09 + 0.13 * l),
                  filter: `blur(${(14 + 40 * l).toFixed(1)}px)`,
                  transform: `translate3d(${(10 + 40 * l).toFixed(1)}px, ${(16 + 60 * l).toFixed(1)}px, 0.5px) scale(${(1.0 + 0.06 * l).toFixed(4)})`,
                }} />
                {/* Nucleo di contatto: piccolo e pieno sul bordo, dopo il sollevamento si ingrandisce, si sfoca, sbiadisce */}
                <div style={{
                  position: 'absolute', left: x, top: 0, width: CARD_W, height: CARD_H, borderRadius: RADIUS,
                  background: alpha(L.shadow, 0.32 - 0.18 * l),
                  filter: `blur(${(3 + 22 * l).toFixed(1)}px)`,
                  transform: `translate3d(${(2 + 18 * l).toFixed(1)}px, ${(4 + 36 * l).toFixed(1)}px, 1px) scale(${(0.99 + 0.05 * l).toFixed(4)})`,
                }} />
                {/* Corpo della scheda: si solleva lungo la normale, senza box-shadow (l'ombra resta sul tavolo) */}
                <div style={{
                  position: 'absolute', left: x, top: 0, width: CARD_W, height: CARD_H, borderRadius: RADIUS, overflow: 'hidden',
                  transform: `translate3d(0, 0, ${(2 + LIFT_Z * lift).toFixed(2)}px) scale(${s.toFixed(4)})`,
                  background: 'linear-gradient(180deg, #ffffff 0%, #f8faff 100%)',
                  border: `1px solid ${alpha(L.ink, 0.07)}`, boxSizing: 'border-box',
                  boxShadow: `inset 0 1px 0 #ffffff${i === 2 ? `, inset 0 0 0 ${(3 * sel).toFixed(2)}px ${L.accent}` : ''}`,
                }}>
                  <CardFace d={d} sel={i === 2 ? sel : 0} check={i === 2 ? check : 0} />
                  {/* Scurimento per fare spazio: quando un'altra scheda si stacca dal tavolo questa affonda leggermente */}
                  <div style={{ position: 'absolute', inset: 0, background: alpha('#dfe5ef', 1), opacity: others * 0.22, mixBlendMode: 'multiply' }} />
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>

    </AbsoluteFill>
  );
};
