// basic-3d-scene — avanzamento spaziale in stile impress.js (seconda riprogettazione)
// Tecnica invariata: le card sono sparse nello spazio 3D (ognuna con x·y·z + rotazione + scala), la camera vola prendendo l'inversa della posa di ogni tappa per allinearsi,
// e l'ultima tappa si allontana fino alla vista d'insieme OVERVIEW. Formula centrale: camera = stepTransform.inverse().
//
// Scelte di progetto
// - look: graphite (fondale scuro quasi monocromatico, il bianco come enfasi, il champagne-oro solo come accento) — come la narrazione spaziale in «tre capitoli» di una presentazione di lancio.
//   Il prodotto è video-shotcraft, le tre tappe = tre capitoli ricavati dalla frase del marchio: Frame / Craft / Ship,
//   la tappa di insieme è la versione definitiva del marchio «Craft the shot.» (logo + wordmark come sopratitolo).
// - Le card sono poster pensati per la camera e non piccole UI: impaginazione nativa 1:1 da 1240×700 (all'allineamento sullo schermo ci sono i pixel nativi,
//   senza ingrandimento da DesignStage, il testo non sfoca), titolo da 150px + didascalia da 44px + numero di capitolo grande da 420px in carattere sottile (effetto editoriale, tagliato dal bordo della card).
// - Senso dello spazio: nel mondo sono sparse 70 particelle di polvere realmente 3D (ognuna con la sua z, con parallasse reale quando la camera vola/ruota); le card non correnti sfocano e si scuriscono in base alla «distanza di tappa»;
//   a metà volo la camera si allontana in più di ~30% (hop) per far vedere allo spettatore «ci sono altre card nello spazio», e poi si avvicina e si assesta.
// - A ogni sosta, una linea di avanzamento dorata in fondo alla card si completa (come il timer di una slide), il tratto di sosta non è un fotogramma morto; 8f prima dell'arrivo il titolo sale parola per parola da sotto la linea,
//   ogni card viene rivelata una sola volta, poi nella vista d'insieme resta nello stato «già letta».
// - Motion blur: i tratti di volo usano campionamento temporale (otturatore 0.5f, da 3 a 8 sotto-fotogrammi adattati allo spostamento della camera), i tratti di sosta hanno costo zero.
//
// Tabella dei tempi (30fps, 225f = 7.5s)
//   0–36    tappa 1 Capture: la camera si avvicina piano da 1.06 volte la distanza fino alla posizione (snappy 30f); dal 2f il titolo sale parola per parola; la linea di avanzamento si completa
//   36–64   volo 1→2 (28f): spostamento a destra + il mondo ruota a sinistra di 38°, durante il volo hop di allontanamento del 30%
//   64–96   tappa 2 Connect sosta 32f
//   96–128  volo 2→3 (32f): il quadro coricato di 90° viene raddrizzato — il tratto più lungo, lo spettatore deve capire che «il mondo sta ruotando»
//   128–158 tappa 3 Ship sosta 30f
//   158–190 volo 3→insieme (32f): la camera si allontana a 1/2.7, le tre card e la versione definitiva del marchio sono nella stessa inquadratura
//   184–212 versione definitiva: la spaziatura del sopratitolo si stringe → «Craft the shot.» sale parola per parola → la frase secondaria compare in dissolvenza
//   206–224 hold: avvicinamento lentissimo dell'1.5%, il fotogramma finale è un poster completo
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, bezier, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, SERIF, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const BASIC_3D_SCENE_DURATION = 225; // 7.5s @30fps

const L = LOOKS.graphite;
const GOLD = L.accent2;
const CW = 1240; // Dimensioni native della card (sullo schermo 1:1 all'allineamento)
const CH = 700;
const PERSP = 2600;

type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };
// Per ogni tappa: la posa della card stessa (la camera ne prende l'inversa). Tappa 2 il mondo ruota a sinistra di 38°, tappa 3 il quadro si corica di 90°, insieme s=2.7 allontanamento
const POSES: Pose[] = [
  { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 },
  { x: 1690, y: -260, z: -650, rx: 0, ry: -38, rz: 0, s: 1 },
  { x: 2590, y: 830, z: -850, rx: 0, ry: 0, rz: 90, s: 1 },
  { x: 594, y: 480, z: -400, rx: 0, ry: 0, rz: 0, s: 2.7 },
];
const CHAPTERS = [
  { no: '01', kicker: 'Frame', title: 'Frame.', body: 'Real page captures, staged for the camera.' },
  { no: '02', kicker: 'Craft', title: 'Craft.', body: 'Shot recipe cards turn moves into code.' },
  { no: '03', kicker: 'Ship', title: 'Ship.', body: 'One prompt to a finished promo.' },
];

// Tabella dei voli (fotogrammi): [inizio, fine]
const FLIGHTS: [number, number][] = [[36, 64], [96, 128], [158, 190]];
const ARRIVE = [0, 64, 128, 190]; // Fotogramma di arrivo di ogni tappa (la tappa 0 è già in posizione all'apertura)
const HOLD_END = [36, 96, 158, 225];
const FLY_EASE = bezier(0.62, 0, 0.16, 1); // in-out asimmetrico: partenza stabile, arrivo molto morbido
const HOP = 0.3; // Quota di allontanamento aggiuntivo durante il volo tra le tappe

// Posa della camera (funzione pura del fotogramma, accetta fotogrammi frazionari: serve al campionamento dei sotto-fotogrammi del motion blur)
const camAt = (f: number) => {
  const cam: Pose = { ...POSES[0] };
  // Apertura: avvicinamento lento da 1.06 volte la distanza fino alla posizione (non si parte da un fotogramma morto)
  cam.s = mix(1.06, 1, ramp(f, 0, 30, EASE.snappy));
  let af = 0; // Avanzamento cumulativo del volo (0..3, la parte frazionaria = a metà percorso)
  let hop = 0;
  FLIGHTS.forEach(([a, b], i) => {
    const u = ramp(f, a, b - a, FLY_EASE);
    af += u;
    const p = POSES[i + 1];
    (Object.keys(cam) as (keyof Pose)[]).forEach((k) => {
      cam[k] = mix(cam[k], p[k], u);
    });
    if (i < 2 && u > 0 && u < 1) hop = HOP * Math.sin(Math.PI * u);
  });
  cam.s *= 1 + hop;
  // Nel tratto di sosta, avvicinamento lentissimo dell'1.5%: dopo l'arrivo la camera «entra» piano, e alla partenza del volo successivo la stessa curva lo riporta indietro (l'immagine è viva ma non traballa)
  let creep = 0;
  for (let i = 0; i < 3; i++) {
    creep += ramp(f, ARRIVE[i] + 4, HOLD_END[i] - ARRIVE[i], EASE.smooth) * (1 - ramp(f, FLIGHTS[i][0], 14, EASE.smooth));
  }
  cam.s *= 1 - 0.015 * creep;
  // Dopo l'assestamento sulla vista d'insieme, avvicinamento lentissimo dell'1.5% (il tratto di hold è vivo, non traballa)
  cam.s *= 1 - 0.015 * ramp(f, 196, 29, EASE.smooth);
  return { cam, af };
};

const camTransform = (c: Pose) =>
  `scale(${(1 / c.s).toFixed(5)}) rotateZ(${(-c.rz).toFixed(4)}deg) rotateY(${(-c.ry).toFixed(4)}deg) rotateX(${(-c.rx).toFixed(4)}deg) translate3d(${(-c.x).toFixed(3)}px,${(-c.y).toFixed(3)}px,${(-c.z).toFixed(3)}px)`;
const poseTransform = (p: Pose) =>
  `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg) scale(${p.s})`;

const hash = (n: number) => {
  const x = Math.sin(n * 91.345 + 47.853) * 43758.5453;
  return x - Math.floor(x);
};
// Polvere realmente 3D nel mondo: posizione fissa nelle coordinate del mondo, tutta la parallasse viene dalla camera
const MOTES = Array.from({ length: 70 }, (_, i) => ({
  x: -2600 + hash(i * 3.1) * 6800,
  y: -2000 + hash(i * 5.7 + 1) * 4800,
  z: -3200 + hash(i * 7.3 + 2) * 3600,
  r: 3 + hash(i * 11.9 + 3) * 7,
  a: 0.25 + hash(i * 13.1 + 4) * 0.55,
}));

// ───────── Card capitolo ─────────
const ChapterCard: React.FC<{ i: number; frame: number; focus: number }> = ({ i, frame, focus }) => {
  const c = CHAPTERS[i];
  const arrive = ARRIVE[i];
  const reveal = arrive - (i === 0 ? -2 : 8); // Il titolo comincia a salire un battito prima dell'arrivo
  const hold = ramp(frame, arrive, HOLD_END[i] - arrive, EASE.smooth); // Linea di avanzamento
  const numIn = ramp(frame, reveal - 4, 26, EASE.out);
  const bodyIn = ramp(frame, reveal + 8, 18, EASE.out);
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '74px 84px', boxSizing: 'border-box', fontFamily: FONT.sans }}>
      {/* Numero di capitolo grande in carattere sottile: un tratto tagliato dal bordo destro della card (effetto editoriale), solo come livello di texture */}
      <div style={{
        position: 'absolute', right: -36, bottom: -118, ...type(560, 200), letterSpacing: '-0.06em',
        color: 'transparent', backgroundImage: `linear-gradient(170deg, ${alpha('#ffffff', 0.16)} 10%, ${alpha('#ffffff', 0.02)} 70%)`,
        WebkitBackgroundClip: 'text', backgroundClip: 'text',
        transform: `translateY(${((1 - numIn) * 60).toFixed(1)}px)`, opacity: numIn,
      }}>{c.no}</div>
      {/* Sopratitolo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, ...type(26, 600, { mono: true }), letterSpacing: '0.14em', color: L.ink3, textTransform: 'uppercase' }}>
        <span style={{ color: GOLD }}>{c.no}</span>
        <span style={{ width: 44, height: 1, background: alpha(GOLD, 0.6) }} />
        <span>Chapter · {c.kicker}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12, textTransform: 'none', fontFamily: BRAND.font, fontSize: 28, fontWeight: 700, letterSpacing: '0.03em', color: L.ink2 }}>
          <ShotcraftMark size={32} tone="dark" />{BRAND.name}
        </span>
      </div>
      {/* Titolo: sale parola per parola da sotto la linea */}
      <div style={{ marginTop: 150, ...type(156, 760), color: L.ink }}>
        <TextReveal text={c.title} by="char" variant="rise" start={reveal} each={20} gap={1.8} />
      </div>
      <div style={{
        marginTop: 34, maxWidth: 820, ...type(44, 420), lineHeight: 1.3, color: L.ink2, textWrap: 'balance',
        opacity: bodyIn, transform: `translateY(${((1 - bodyIn) * 18).toFixed(1)}px)`,
      }}>{c.body}</div>
      {/* In basso: avanzamento dei tre capitoli, il segmento corrente si completa in oro */}
      <div style={{ position: 'absolute', left: 84, right: 84, bottom: 70, display: 'flex', gap: 14 }}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ flex: 1, height: 3, borderRadius: 2, background: alpha('#ffffff', 0.1), overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${(k < i ? 1 : k === i ? hold : 0) * 100}%`,
              background: k === i ? `linear-gradient(90deg, ${alpha(GOLD, 0.7)}, ${GOLD})` : alpha('#ffffff', 0.45),
              boxShadow: k === i ? `0 0 ${10 * focus}px ${alpha(GOLD, 0.6)}` : undefined,
            }} />
          </div>
        ))}
      </div>
    </div>
  );
};

// ───────── Versione definitiva dell'insieme (agganciata nel mondo alla tappa di insieme: impaginata ingrandita di s volte, la camera la guarda a 1/s = 1:1 sullo schermo) ─────────
const OverviewPlate: React.FC<{ frame: number }> = ({ frame }) => {
  const st = 184;
  const kick = ramp(frame, st, 22, EASE.snappy);
  const sub = ramp(frame, st + 20, 18, EASE.out);
  return (
    <div style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 120, bottom: 128 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, ...type(24, 600, { mono: true }), letterSpacing: `${mix(0.6, 0.16, kick).toFixed(3)}em`, color: GOLD, opacity: kick, textTransform: 'uppercase' }}>
          <ShotcraftMark size={40} tone="dark" />
          <span style={{ textTransform: 'none', fontFamily: BRAND.font, fontSize: 30, fontWeight: 700, letterSpacing: '0.03em', color: L.ink }}>{BRAND.name}</span>
          <span>· Three chapters, one film</span>
        </div>
        <div style={{ marginTop: 26, ...type(150, 400, { serif: true }), letterSpacing: '-0.035em', color: L.ink }}>
          <TextReveal text="Craft the shot." by="word" variant="rise" start={st + 6} each={22} gap={5} />
        </div>
        <div style={{ marginTop: 22, ...type(38, 420), color: L.ink2, opacity: sub, transform: `translateY(${((1 - sub) * 14).toFixed(1)}px)` }}>
          Shot recipes for cinematic product films.
        </div>
      </div>
    </div>
  );
};

// Un mondo completo (dato un fotogramma, può essere frazionario)
const World: React.FC<{ f: number; frame: number }> = ({ f, frame }) => {
  const { cam, af } = camAt(f);
  const over = ramp(f, FLIGHTS[2][0], FLIGHTS[2][1] - FLIGHTS[2][0], EASE.smooth);
  const plateOn = ramp(frame, 176, 16, EASE.out);
  return (
    <div style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, transformStyle: 'preserve-3d', transform: camTransform(cam) }}>
      {MOTES.map((m, k) => (
        <div key={k} style={{
          position: 'absolute', left: -m.r, top: -m.r, width: m.r * 2, height: m.r * 2, borderRadius: '50%',
          transform: `translate3d(${m.x}px,${m.y}px,${m.z}px)`,
          background: `radial-gradient(circle, ${alpha('#f4efe4', m.a)} 0%, ${alpha('#f4efe4', 0)} 70%)`,
        }} />
      ))}
      {CHAPTERS.map((_, i) => {
        const p = POSES[i];
        // enter/exit: sfocano e si scuriscono in base alla «distanza di tappa»; nella vista d'insieme tutto torna leggibile (ma leggermente oscurato, per dare alla versione definitiva la gerarchia)
        const d = Math.min(1, Math.abs(af - i));
        const focus = Math.max(1 - d, over * 0.85);
        const lift = (1 - d) * 18;
        return (
          <div key={i} style={{
            position: 'absolute', left: -CW / 2, top: -CH / 2, width: CW, height: CH, borderRadius: 34, overflow: 'hidden',
            transform: `${poseTransform(p)} translateZ(${lift.toFixed(2)}px)`,
            background: `radial-gradient(ellipse 80% 90% at 18% 0%, ${alpha('#ffffff', 0.07)} 0%, ${alpha('#ffffff', 0)} 60%), linear-gradient(165deg, #202226 0%, #16171a 55%, #111214 100%)`,
            border: `1.5px solid ${alpha('#ffffff', 0.08 + 0.08 * focus)}`,
            boxShadow: `inset 0 1.5px 0 ${alpha('#ffffff', 0.12)}, 0 30px 80px -10px rgba(0,0,0,0.7), 0 6px 18px rgba(0,0,0,0.5)`,
            opacity: 0.22 + 0.78 * focus,
            filter: focus < 0.985 ? `blur(${((1 - focus) * 7).toFixed(2)}px)` : undefined,
          }}>
            {/* Luce sul bordo superiore: al centro luminosa, alle estremità svanisce */}
            <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 2, background: `linear-gradient(90deg, transparent, ${alpha('#ffffff', 0.35 * (0.4 + 0.6 * focus))}, transparent)` }} />
            <ChapterCard i={i} frame={frame} focus={focus} />
          </div>
        );
      })}
      {/* Versione definitiva dell'insieme: sulla posa della tappa di insieme (impaginata ingrandita di 2.7 volte), emerge solo all'inizio dell'ultimo volo */}
      <div style={{ position: 'absolute', left: 0, top: 0, transform: poseTransform(POSES[3]), opacity: plateOn }}>
        <OverviewPlate frame={frame} />
      </div>
    </div>
  );
};

// Campionamento temporale dei tratti di volo: N sotto-fotogrammi nella finestra di otturatore di 0.5 fotogrammi, sovrapposti strato per strato con opacity 1/(i+1) = media a pesi uguali; N si adatta allo spostamento della camera
const SHUTTER = 0.5;
const samplesAt = (f: number) => {
  const a = camAt(f).cam, b = camAt(f - SHUTTER).cam;
  const disp = Math.hypot(a.x - b.x, a.y - b.y) / a.s + Math.abs(a.z - b.z) * 0.4
    + (Math.abs(a.ry - b.ry) + Math.abs(a.rz - b.rz)) * 14 + Math.abs(Math.log(a.s / b.s)) * 1400;
  return Math.max(1, Math.min(8, Math.ceil(disp / 5)));
};

export const Basic3DScene: React.FC = () => {
  const frame = useCurrentFrame();
  const flying = FLIGHTS.some(([a, b]) => frame > a && frame < b);
  const n = flying ? samplesAt(frame) : 1;
  return (
    <AbsoluteFill style={{ background: L.bg[2] }}>
      <Stage look={L} keyLight={{ x: 0.5, y: -0.08 }} fill={{ x: 0.85, y: 1.05 }} breathe={0.6} intensity={0.55} />
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        {Array.from({ length: n }, (_, i) => (
          <AbsoluteFill key={i} style={{ perspective: `${PERSP}px`, opacity: 1 / (i + 1) }}>
            <World f={n > 1 ? frame - (SHUTTER * i) / (n - 1) : frame} frame={frame} />
          </AbsoluteFill>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
