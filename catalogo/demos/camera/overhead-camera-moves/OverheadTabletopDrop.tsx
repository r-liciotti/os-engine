// overhead-tabletop-drop | scorrimento e discesa su un tavolo in vista dall'alto (seconda riprogettazione)
// Tecnica invariata: tre card-pagina distese a formare uno schieramento sul tavolo, la camera dall'alto scorre lateralmente in ricognizione (si muove solo translateX, angolo bloccato),
// dopo aver passato il bersaglio una pausa di un battito, poi la discesa improvvisa e il tuffo — i tre canali rotateX / scale / translateX procedono insieme, raddrizzandosi a schermo intero.
//
// Scelte di progetto
// - look: graphite (fondale scuro quasi monocromatico · bianco · un tocco di champagne-oro). Il tavolo è un piano opaco in grafite scura, tre luci zenitali disegnano ciascuna sul piano una
//   pozza di luce, le pagine sono come tre bozze appena stampate sul tavolo di una revisione — tavolo scuro e carta bianca, il contrasto è il livello. Il piano ha una griglia sottilissima + sotto ogni bozza
//   un'etichetta stampata (01 SHOTS / 02 HOME / 03 CHANGELOG), durante lo scorrimento laterale sono il riferimento del «la camera si muove».
// - Contenuto: le tre pagine del sito di video-shotcraft — libreria di inquadrature, home, registro delle modifiche. Ogni pagina è riimpaginata per la camera: titolo grande, pochi elementi,
//   testi verosimili. Il bersaglio è la home al centro, quando è a schermo intero come versione definitiva è un poster: frase del marchio su due righe da 150px + a destra l'immagine di prodotto dello storyboard.
// - Ritmo: ricognizione (50f ease-in-out) → scelta (sosta 8f: la bozza bersaglio si stacca di 16px dal tavolo, la sua luce zenitale si accende di più, le altre due luci si abbassano) →
//   discesa improvvisa (28f, curva asimmetrica con partenza a velocità zero, scale con ~5% di ritrazione preparatoria) → ritorno morbido alla versione definitiva (8f) → dopo la versione definitiva nella pagina
//   l'immagine di prodotto compie una piccola azione: il blocco-inquadratura dorato «Hero shot» scivola nello slot vuoto dello storyboard e si posa con un leggero overshoot → hold.
// - Q2: le card sono impaginate e rasterizzate a 2× la dimensione della versione definitiva, poi riportate a 0.5 nel piano per metterle sul tavolo; quando si tuffa a schermo intero il testo è a risoluzione nativa.
//
// Tabella dei tempi (30fps, in tutto 140f)
//   0–50    ricognizione laterale: translateX +760→−360 (smooth, supera il bersaglio di circa 1/3 della larghezza), angolo bloccato a 62°
//   44–60   scelta: la bozza bersaglio si stacca di 16px dal tavolo, l'ombra si fa più grande e più sfocata; le due luci zenitali laterali scendono al 35%, la luce del bersaglio +25%
//   58–86   discesa e tuffo: rotateX 62→−1.6, scale 1→2.04 (ritrazione preparatoria ~5%), translateX −360→0, i tre canali procedono insieme
//   86–94   ritorno morbido a 0° / 2.0 in vista frontale a schermo intero; contemporaneamente la bozza bersaglio torna sul tavolo
//   98–118  dentro la pagina: il blocco-inquadratura dorato scivola da destra nello slot vuoto (snappy + un overshoot), un blocco della stessa colonna cede il posto e scende
//   94–140  hold: avvicinamento lentissimo 1→1.012, il fotogramma finale è il poster della home di video-shotcraft
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { LOOKS, alpha, type } from '../../_fixtures/Look';
import { EASE, FONT, Grain, Vignette, bezier, mix, ramp, softShadow } from '../../_fixtures/Polish';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const OVERHEAD_TABLETOP_DROP_DURATION = 140;

const L = LOOKS.graphite;
const PAPER = '#f4f1ea'; // Colore della carta della bozza (bianco caldo, non bianco puro)
const INK = '#141414';
const INK2 = '#5f5c56';
const INK3 = '#9b968c';
const RULE = 'rgba(20,20,20,0.1)';
const GOLD = '#b8893a'; // L'oro sulla carta (un gradino più scuro dello champagne-oro del look, leggibile su fondo bianco)
const SERIF_STACK = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';

const CARD_W = 996;
const CARD_H = 560;
const GAP = 150;
const PITCH = CARD_W + GAP;
const RES = 2; // Le card sono impaginate alla scala della versione definitiva (1992×1120) e poi riportate a 0.5 nel piano
const INNER = (CARD_H * RES) / 1080; // 1.037: il disegno di progetto 1920×1080 riempie la card 2x

const PAN_END = 50;
const DROP = 58;
const DROP_END = 86;
const SETTLE_END = 94;

const DIVE = bezier(0.36, 0, 0.12, 1); // Partenza a velocità zero, accelerazione rapida, lunga decelerazione fino all'assestamento
const DIVE_SCALE = bezier(0.45, -0.18, 0.12, 1); // Prima si ritrae di ~5% (la camera si solleva leggermente) e poi si tuffa

// ───────────── Tre pagine-bozza (coordinate di progetto 1920×1080) ─────────────

const Nav: React.FC<{ active: string }> = ({ active }) => (
  <div style={{ position: 'absolute', left: 150, right: 150, top: 60, height: 64, display: 'flex', alignItems: 'center', fontFamily: FONT.sans }}>
    <ShotcraftMark size={44} tone="light" style={{ marginRight: 14, flex: 'none' }} />
    <div style={{ ...type(32, 700), fontFamily: BRAND.font, letterSpacing: '0.03em', color: INK }}>{BRAND.name}</div>
    <div style={{ display: 'flex', gap: 46, marginLeft: 90, ...type(26, 550), color: INK2 }}>
      {['Product', 'Shots', 'Changelog', 'Docs'].map((n) => (
        <span key={n} style={{ color: n === active ? INK : INK2, fontWeight: n === active ? 700 : 550 }}>{n}</span>
      ))}
    </div>
    <div style={{ marginLeft: 'auto', padding: '16px 30px', borderRadius: 999, background: INK, color: PAPER, ...type(24, 650) }}>View on GitHub</div>
  </div>
);

// Immagine di prodotto a destra della home: lo storyboard di un video promozionale (cinque atti × blocchi-inquadratura); slot = avanzamento dello scivolamento del blocco dorato «Hero shot»
const DAYS = ['Open', 'Hook', 'Demo', 'Proof', 'Outro'];
const BLOCKS: { d: number; y: number; h: number; t: string }[] = [
  { d: 0, y: 40, h: 120, t: 'Tilt reveal' },
  { d: 1, y: 190, h: 150, t: 'Crash zoom' },
  { d: 2, y: 60, h: 100, t: 'Whip pan' },
  { d: 3, y: 230, h: 120, t: 'Drone dive' },
  { d: 4, y: 40, h: 140, t: 'Logo sting' },
  { d: 0, y: 300, h: 110, t: 'Title card' },
  { d: 4, y: 290, h: 110, t: 'End card' },
];
const Planner: React.FC<{ slot: number }> = ({ slot }) => {
  const colW = 126;
  const x0 = 38;
  const s = Math.max(0, slot);
  return (
    <div style={{
      position: 'absolute', left: 1080, top: 250, width: 690, height: 600, borderRadius: 28, background: '#1a1a1c',
      boxShadow: '0 40px 80px -30px rgba(20,16,8,0.55), 0 0 0 1px rgba(0,0,0,0.2)', overflow: 'hidden', fontFamily: FONT.sans,
    }}>
      <div style={{ position: 'absolute', left: 40, top: 32, ...type(30, 700), color: '#f4f4f2' }}>Launch film</div>
      <div style={{ position: 'absolute', right: 40, top: 36, ...type(24, 550), color: '#8f8c86' }}>0:42 · 30 fps</div>
      {DAYS.map((d, i) => (
        <div key={d} style={{ position: 'absolute', left: x0 + i * colW, top: 96, width: colW - 12, ...type(22, 650, { caps: true }), color: '#8f8c86', letterSpacing: '0.12em' }}>{d}</div>
      ))}
      <div style={{ position: 'absolute', left: 40, right: 40, top: 132, height: 1, background: 'rgba(255,255,255,0.1)' }} />
      <div style={{ position: 'absolute', left: 0, top: 150, width: 700, height: 440 }}>
        {BLOCKS.map((b, i) => {
          // Il blocco della colonna Demo (d=2) cede il posto e scende quando il blocco dorato si posa
          const push = b.d === 2 ? 150 * s : 0;
          return (
            <div key={i} style={{
              position: 'absolute', left: x0 + b.d * colW, top: b.y + push, width: colW - 12, height: b.h, borderRadius: 14,
              background: '#2a2a2d', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)', padding: '14px 14px', boxSizing: 'border-box',
              ...type(22, 600), color: '#c9c6bf', lineHeight: 1.18,
            }}>{b.t}</div>
          );
        })}
        {/* Blocco-inquadratura dorato: scivola da destra, da fuori quadro, nello slot vuoto della colonna Demo */}
        <div style={{
          position: 'absolute', left: mix(760, x0 + 2 * colW, slot), top: 60, width: colW - 12, height: 136, borderRadius: 14,
          background: 'linear-gradient(180deg, #e8c983 0%, #d4a85a 100%)', padding: '14px 14px', boxSizing: 'border-box',
          boxShadow: `0 ${12 + 18 * (1 - s)}px ${26 + 20 * (1 - s)}px -8px rgba(212,168,90,0.45), inset 0 1px 0 rgba(255,255,255,0.5)`,
          ...type(22, 750), color: '#2a1e08', lineHeight: 1.18,
        }}>Hero shot<div style={{ ...type(19, 650), color: 'rgba(42,30,8,0.65)', marginTop: 8 }}>120f</div></div>
      </div>
    </div>
  );
};

const HomePage: React.FC<{ slot: number }> = ({ slot }) => (
  <div style={{ position: 'absolute', inset: 0, background: PAPER, fontFamily: FONT.sans }}>
    <Nav active="Product" />
    <div style={{ position: 'absolute', left: 150, top: 290 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, ...type(24, 700, { caps: true }), color: GOLD, letterSpacing: '0.18em' }}>
        <div style={{ width: 36, height: 2, background: GOLD }} />For Claude Code &amp; Codex
      </div>
      <div style={{ ...type(148, 800), color: INK, marginTop: 34, lineHeight: 0.98, letterSpacing: '-0.05em' }}>
        Frame motion.<br /><span style={{ fontFamily: SERIF_STACK, fontStyle: 'italic', fontWeight: 400, letterSpacing: '-0.03em' }}>Craft the shot.</span>
      </div>
      <div style={{ ...type(34, 450), color: INK2, marginTop: 44, width: 860, lineHeight: 1.4 }}>
        Cinematic product videos, crafted by your agent. From screenshot to showreel.
      </div>
      <div style={{ display: 'flex', gap: 22, marginTop: 52 }}>
        <div style={{ padding: '22px 40px', borderRadius: 999, background: INK, color: PAPER, ...type(28, 650) }}>Get the skill</div>
        <div style={{ padding: '22px 40px', borderRadius: 999, boxShadow: `inset 0 0 0 2px ${RULE}`, color: INK, ...type(28, 600) }}>Watch the film →</div>
      </div>
    </div>
    <Planner slot={slot} />
  </div>
);

// Pagina della libreria di inquadrature: tre schede di ricette di inquadratura (nome / durata / in breve), l'impaginazione riprende le card a tre colonne
const PLANS = [
  { n: 'Crash zoom', p: '2s', u: '60 frames', d: 'Punch in on the one number that matters.' },
  { n: 'Drone dive', p: '4s', u: '120 frames', d: 'Fall from the overview straight into the hero.', hi: true },
  { n: 'Whip pan', p: '1s', u: '30 frames', d: 'Cut between pages at full speed.' },
];
const ShotsPage: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, background: PAPER, fontFamily: FONT.sans }}>
    <Nav active="Shots" />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 200, textAlign: 'center', ...type(104, 800), color: INK, letterSpacing: '-0.045em' }}>Pick a shot.</div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 336, textAlign: 'center', ...type(32, 450), color: INK2 }}>Shot recipes for cinematic product films.</div>
    <div style={{ position: 'absolute', left: 200, right: 200, top: 450, display: 'flex', gap: 40 }}>
      {PLANS.map((pl) => (
        <div key={pl.n} style={{
          flex: 1, height: 500, borderRadius: 28, padding: '44px 44px', boxSizing: 'border-box',
          background: pl.hi ? INK : '#fbf9f4', color: pl.hi ? PAPER : INK,
          boxShadow: pl.hi ? '0 30px 60px -24px rgba(20,16,8,0.5)' : `inset 0 0 0 2px ${RULE}`,
        }}>
          <div style={{ ...type(30, 650), color: pl.hi ? '#e4c58a' : INK2 }}>{pl.n}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 30 }}>
            <div style={{ ...type(120, 800), letterSpacing: '-0.05em' }}>{pl.p}</div>
            <div style={{ ...type(26, 500), opacity: 0.6 }}>/ {pl.u}</div>
          </div>
          <div style={{ ...type(28, 450), opacity: 0.72, marginTop: 30, lineHeight: 1.4 }}>{pl.d}</div>
        </div>
      ))}
    </div>
  </div>
);

const LOG = [
  { v: '2.4', d: 'Sep 12', t: 'Motion workbench', b: 'Tune every shot on a timeline, then render in one click.' },
  { v: '2.3', d: 'Aug 28', t: 'JianYing export', b: 'Hand the finished cut to your editor as a native draft.' },
  { v: '2.2', d: 'Aug 09', t: 'Beat-synced cuts', b: 'Every cut lands on the music, frame-accurate.' },
];
const ChangelogPage: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, background: PAPER, fontFamily: FONT.sans }}>
    <Nav active="Changelog" />
    <div style={{ position: 'absolute', left: 150, top: 200, ...type(104, 800), color: INK, letterSpacing: '-0.045em' }}>Changelog</div>
    <div style={{ position: 'absolute', left: 150, right: 150, top: 380 }}>
      {LOG.map((e) => (
        <div key={e.v} style={{ display: 'flex', gap: 60, padding: '38px 0', borderTop: `2px solid ${RULE}` }}>
          <div style={{ width: 260 }}>
            <div style={{ display: 'inline-block', padding: '8px 18px', borderRadius: 999, background: INK, color: PAPER, ...type(24, 700) }}>v{e.v}</div>
            <div style={{ ...type(26, 500), color: INK3, marginTop: 14 }}>{e.d}</div>
          </div>
          <div>
            <div style={{ ...type(48, 750), color: INK }}>{e.t}</div>
            <div style={{ ...type(28, 450), color: INK2, marginTop: 12 }}>{e.b}</div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

// ───────────── Tavolo ─────────────

// Una singola bozza: distesa sul tavolo; lift = altezza dal tavolo (px, lungo la normale del piano)
const PageCard: React.FC<{ x: number; lift?: number; children: React.ReactNode }> = ({ x, lift = 0, children }) => (
  <div style={{
    position: 'absolute', left: x - (CARD_W * RES) / 2, top: -(CARD_H * RES) / 2, width: CARD_W * RES, height: CARD_H * RES,
    borderRadius: 10 * RES, overflow: 'hidden', boxSizing: 'border-box', background: PAPER,
    boxShadow: `${softShadow((4 + lift * 1.6) * RES, { strength: 3.2, color: '#000000' })}, inset 0 ${RES}px 0 rgba(255,255,255,0.7)`,
    backfaceVisibility: 'hidden', transform: `translateZ(${4 + lift}px) scale(${1 / RES})`,
  }}>
    <div style={{ width: 1920, height: 1080, zoom: INNER, position: 'relative' }}>{children}</div>
  </div>
);

// Etichetta stampata sul tavolo: numero + nome della pagina (a spaziatura fissa, tutto maiuscolo), attaccata fuori dal bordo inferiore della bozza
const DeskTag: React.FC<{ x: number; n: string; label: string; on: number }> = ({ x, n, label, on }) => (
  <div style={{
    position: 'absolute', left: x - CARD_W / 2, top: CARD_H / 2 + 34, width: CARD_W, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18,
    fontFamily: FONT.mono, fontSize: 30, letterSpacing: '0.16em', color: alpha(L.ink, 0.42 + 0.5 * on), transform: 'translateZ(1px)',
  }}>
    <span style={{ color: on > 0.5 ? L.accent2 : alpha(L.ink, 0.5) }}>{n}</span>
    <span style={{ flex: 'none', width: 40, height: 2, background: alpha(L.ink, 0.25) }} />
    <span>{label}</span>
  </div>
);

export const OverheadTabletopDrop: React.FC = () => {
  const f = useCurrentFrame();

  // Scorrimento laterale: si muove solo translateX (angolo bloccato — la ricognizione è ricognizione)
  const panX = mix(760, -360, ramp(f, 0, PAN_END, EASE.smooth));
  // Discesa: i tre canali partono e finiscono insieme
  const d = ramp(f, DROP, DROP_END - DROP, DIVE);
  const ds = ramp(f, DROP, DROP_END - DROP, DIVE_SCALE);
  const rotX = f < DROP_END
    ? mix(62, -1.6, d)
    : f < 90
      ? mix(-1.6, 0.5, ramp(f, DROP_END, 4, EASE.smooth))
      : mix(0.5, 0, ramp(f, 90, 4, EASE.smooth));
  const push = mix(1, 1.012, ramp(f, SETTLE_END, 46, EASE.smooth)); // Avvicinamento lentissimo dopo la versione definitiva
  const scale = (f < DROP_END ? mix(1, 2.04, ds) : mix(2.04, 2.0, ramp(f, DROP_END, SETTLE_END - DROP_END, EASE.smooth))) * push;
  const tx = f <= DROP ? panX : mix(-360, 0, d);

  // Scelta: la bozza bersaglio si stacca dal tavolo, luci zenitali più chiare/più scure
  const pick = ramp(f, 44, 16, EASE.out);
  const lift = 16 * (pick - ramp(f, 70, 18, EASE.smooth));
  const tilt = Math.max(0, Math.min(1, rotX / 62));
  // Piccola azione dentro la pagina: il blocco dorato del calendario si posa (spostamento snappy + chiusura con overshoot)
  const slot = ramp(f, 98, 20, EASE.overshoot);

  // Pozze di luce zenitale (coordinate del mondo, cadono su ogni bozza): dopo la scelta le due laterali si abbassano
  const pool = (x: number, k: number) =>
    `radial-gradient(ellipse 820px 620px at ${2800 + x}px 3200px, ${alpha('#f2efe6', 0.2 * k)} 0%, ${alpha('#f2efe6', 0.07 * k)} 45%, ${alpha('#f2efe6', 0)} 75%)`;
  const side = 1 - 0.65 * pick;
  const hero = 1 + 0.25 * pick;

  return (
    <AbsoluteFill style={{ background: L.bg[2], overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, perspective: 1600, perspectiveOrigin: '50% 42%' }}>
        {/* Origine del mondo = centro dello schermo; prima scale nel piano, poi rotateX, infine translateX */}
        <div style={{
          position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, transformStyle: 'preserve-3d',
          transform: `translateX(${tx}px) rotateX(${rotX}deg) scale(${scale})`,
        }}>
          {/* Piano del tavolo: grafite scura + tre pozze di luce zenitale + griglia sottilissima (fine 80 / spessa 400) */}
          <div style={{
            position: 'absolute', left: -2800, top: -3200, width: 5600, height: 4100, backfaceVisibility: 'hidden',
            background: [
              pool(-PITCH, side), pool(0, hero), pool(PITCH, side),
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1.5px, transparent 1.5px, transparent 400px)',
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1.5px, transparent 1.5px, transparent 400px)',
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.022) 0px, rgba(255,255,255,0.022) 1px, transparent 1px, transparent 80px)',
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.022) 0px, rgba(255,255,255,0.022) 1px, transparent 1px, transparent 80px)',
              `linear-gradient(180deg, ${L.bg[0]}, ${L.bg[1]})`,
            ].join(', '),
          }} />
          <DeskTag x={-PITCH} n="01" label="SHOTS" on={0} />
          <DeskTag x={0} n="02" label="HOME" on={pick} />
          <DeskTag x={PITCH} n="03" label="CHANGELOG" on={0} />
          <PageCard x={-PITCH}><ShotsPage /></PageCard>
          <PageCard x={0} lift={lift}><HomePage slot={slot} /></PageCard>
          <PageCard x={PITCH}><ChangelogPage /></PageCard>
          {/* Le bozze laterali si scuriscono con la luce zenitale: si sovrappone uno strato del colore del tavolo */}
          {[-PITCH, PITCH].map((x) => (
            <div key={x} style={{
              position: 'absolute', left: x - CARD_W / 2, top: -CARD_H / 2, width: CARD_W, height: CARD_H, borderRadius: 10,
              background: L.bg[1], opacity: 0.08 + 0.34 * pick, transform: 'translateZ(5px)', pointerEvents: 'none',
            }} />
          ))}
        </div>
      </div>
      {/* Fasci delle luci zenitali (luce volumetrica nello spazio dello schermo): ciascuna delle tre luci un fascio obliquo che cade sulla bozza, segue lo scorrimento laterale dello schieramento; durante il tuffo si dissolve con l'angolo dall'alto */}
      {[-PITCH, 0, PITCH].map((x, i) => {
        const k = (i === 1 ? hero : side) * tilt;
        if (k < 0.02) return null;
        const cx = 960 + tx + x * 0.92; // Linea centrale dello schieramento → x dello schermo (in prospettiva leggermente più stretta)
        return (
          <div key={x} style={{
            position: 'absolute', left: cx - 560, top: -60, width: 1120, height: 560, pointerEvents: 'none', opacity: k,
            filter: 'blur(26px)', mixBlendMode: 'screen',
          }}>
            <div style={{
              position: 'absolute', inset: 0, clipPath: 'polygon(44% 0, 56% 0, 90% 100%, 10% 100%)',
              background: `linear-gradient(180deg, ${alpha('#f2efe6', 0.22)} 0%, ${alpha('#f2efe6', 0.09)} 60%, ${alpha('#f2efe6', 0.0)} 100%)`,
            }} />
          </div>
        );
      })}
      {/* Spazio dello schermo: la parte lontana (parte alta del quadro) sprofonda nella notte, si ritira con l'angolo dall'alto; vignettatura + grana */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: `linear-gradient(180deg, ${alpha(L.bg[2], 0.95 * tilt)} 0%, ${alpha(L.bg[2], 0.55 * tilt)} 24%, ${alpha(L.bg[2], 0)} 48%)`,
      }} />
      <Vignette strength={0.12 + 0.45 * tilt} inner={0.45} color="#000000" />
      <Grain opacity={0.04 + 0.05 * tilt} blend="soft-light" />
    </AbsoluteFill>
  );
};
