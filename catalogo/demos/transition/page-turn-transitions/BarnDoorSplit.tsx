// Sipario a battenti (barn-door-split-reveal) — la vecchia pagina si spacca al centro in due porte che cedono il posto accelerando verso l'esterno, e la nuova pagina viene incontro dalla fessura.
//
// Seconda rielaborazione (brace · lancio di avvicendamento di versione):
// - look = ember (nero caldo · arancio). La semantica è «avvicendamento tra vecchio e nuovo»: vecchia pagina = la versione attuale di video-shotcraft «Shotcraft 3» (numero di versione indicativo),
//   grigio freddo, senza colore d'accento, come una lastra di metallo a cui si è spento il fuoco; nuova pagina = poster di pubblicazione «Shotcraft 4», palco nero caldo + arancio brace, con davanti al sopratitolo il marchio dell'inquadratura.
//   Le due pagine hanno lo stesso impaginato e lo stesso slot (sopratitolo / marchio da 220px / sottotitolo / tre dati), così appena le porte si aprono, nella posizione del «3» c'è il «4» — il rapporto di sostituzione si legge a colpo d'occhio.
// - le porte sono lastre fisiche con spessore: il filo interno da 10px viene illuminato dalla luce della fessura (bordo luminoso arancio), la superficie delle porte vicino alla fessura è tinta di caldo dalla luce;
//   dalla fessura trapela la luce della nuova pagina — prima una sottile linea luminosa si traccia dal punto centrale verso l'alto e il basso (anticipazione del punto di spacco), poi si apre una fessura di luce,
//   e mentre le porte scivolano la nuova pagina si sviluppa con un fascio di sovraesposizione (blending screen, che decade man mano che le porte si allontanano).
// - movimento: l'apertura preventiva della fessura in ease-in (preparazione) seguita dalle porte che accelerano in ease-in per 1000px («cedere il posto», non «essere spinte via»), con motion blur orizzontale in base alla velocità;
//   la nuova pagina viene incontro da 1.08 a 1 (snappy, parte 2f dopo le porte); dopo l'assestamento il sottotitolo sale parola per parola e i tre dati scorrono dal vecchio al nuovo valore
//   (rendering 64s → 11.8s, keyframe manuali 12 → 0: sono i numeri stessi a dire «la nuova versione è più comoda», tutti valori indicativi).
//
// Tabella dei tempi (30fps, in tutto 150f):
//   0–24    la vecchia pagina si stabilisce: poster grigio freddo, la camera si avvicina lentissimo 1→1.015; il fotogramma 0 è già un'immagine completa
//   20–30   anticipazione: la sottile linea luminosa sulla giunzione centrale si traccia dal punto centrale verso l'alto e il basso (snappy 10f), le superfici delle porte ai due lati si tingono di caldo con la luce
//   30–40   preparazione: la fessura si apre in ease-in da 0 a 16px, la fessura di luce si accende
//   40–64   azione principale: le due porte con translateX ∓1000 ciascuna (ease-in 24f) + motion blur orizzontale
//   42–78   la nuova pagina viene incontro 1.08→1 (snappy 36f); il fascio di sovraesposizione decade a 40–74
//   64–110  follow-up: il sottotitolo sale parola per parola (64), i tre dati scorrono sfalsati ai nuovi valori (72–104)
//   110–150 hold: la brace sale lentamente, il marchio respira di luce, la camera si avvicina lentissimo dell'1.8%, e l'ultimo fotogramma è il poster di pubblicazione completo
import React from 'react';
import { useCurrentFrame } from 'os-engine';
import { EASE, FONT, SpeedBlur, bezier, mix, ramp, velocity } from '../../_fixtures/Polish';
import { Dust, LOOKS, Stage, TextReveal, alpha, glow, stagger, type } from '../../_fixtures/Look';
import { ShotcraftMark } from '../../_fixtures/Brand';

export const BARN_DOOR_SPLIT_DURATION = 150;

const L = LOOKS.ember;
// Vecchia pagina: lastra di metallo grigio freddo (volutamente senza colore d'accento)
const OLD = { bg0: '#1d1f23', bg1: '#141518', ink: '#9a9ea7', ink2: '#6f737b', ink3: '#4a4d54', line: 'rgba(255,255,255,0.07)' };

const CRACK = 20; // Inizio della linea luminosa sottile
const GAP = 30; // Inizio dell'apertura preventiva della fessura
const SLIDE = 40; // Le porte cominciano ad accelerare
const SLIDE_D = 24;
const SLIDE_EASE = bezier(0.42, 0, 0.8, 0.25); // ease-in (≈cubic-in, piuttosto brusco): la partenza è visibile e va sempre più veloce, non scompare solo all'ultimo fotogramma

const gapAt = (f: number) => 16 * ramp(f, GAP, 10, EASE.exit);
const slideAt = (f: number) => 1000 * ramp(f, SLIDE, SLIDE_D, SLIDE_EASE);
const doorAt = (f: number) => gapAt(f) / 2 + slideAt(f); // Spostamento verso l'esterno di una singola porta

// Tre dati: vecchio valore → nuovo valore (valori indicativi)
const STATS = [
  { from: 64, to: 11.8, dec: 1, unit: 's', label: 'Median render' },
  { from: 12, to: 0, dec: 0, unit: '', label: 'Manual keyframes' },
  { from: 6, to: 30, dec: 0, unit: '', label: 'Preview fps' },
];

// Scheletro di impaginato condiviso dalle due pagine: sopratitolo / marchio / sottotitolo / riga dei dati (stesso slot = rapporto di sostituzione)
const Layout: React.FC<{
  kicker: React.ReactNode; mark: React.ReactNode; sub: React.ReactNode; stats: React.ReactNode;
}> = ({ kicker, mark, sub, stats }) => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: FONT.sans }}>
    <div style={{ marginTop: 214, height: 40 }}>{kicker}</div>
    <div style={{ marginTop: 26, height: 230, display: 'flex', alignItems: 'center' }}>{mark}</div>
    <div style={{ marginTop: 34, height: 60 }}>{sub}</div>
    <div style={{ marginTop: 92 }}>{stats}</div>
  </div>
);

const StatRow: React.FC<{ cells: { value: string; label: string; color: string; labelColor: string; line: string; o?: number; y?: number }[] }> = ({ cells }) => (
  <div style={{ display: 'flex', gap: 56 }}>
    {cells.map((c, k) => (
      <div key={k} style={{ width: 300, borderTop: `1px solid ${c.line}`, paddingTop: 26, opacity: c.o ?? 1, transform: `translateY(${(c.y ?? 0).toFixed(2)}px)` }}>
        <div style={{ ...type(72, 700), color: c.color, letterSpacing: '-0.04em' }}>{c.value}</div>
        <div style={{ ...type(30, 500), color: c.labelColor, marginTop: 10 }}>{c.label}</div>
      </div>
    ))}
  </div>
);

// Vecchia pagina: Shotcraft 3 (poster grigio freddo)
const OldPage: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 70% 60% at 50% 30%, #25272c 0%, ${OLD.bg0} 45%, ${OLD.bg1} 100%)` }}>
    {/* Sottili righe orizzontali sulla superficie della lastra: la grana del metallo spazzolato (leggerissime) */}
    <div style={{ position: 'absolute', inset: 0, opacity: 0.5, background: 'repeating-linear-gradient(180deg, rgba(255,255,255,0.012) 0px, rgba(255,255,255,0.012) 1px, transparent 1px, transparent 4px)' }} />
    <Layout
      kicker={<span style={{ ...type(30, 650, { caps: true }), letterSpacing: '0.22em', color: OLD.ink3 }}>Current release</span>}
      mark={<span style={{ ...type(220, 760), color: OLD.ink, letterSpacing: '-0.055em' }}>Shotcraft 3</span>}
      sub={<span style={{ ...type(48, 450), color: OLD.ink2 }}>Shot recipes for product films.</span>}
      stats={<StatRow cells={STATS.map((s) => ({
        value: `${s.from.toFixed(s.dec)}${s.unit}`, label: s.label, color: OLD.ink, labelColor: OLD.ink3, line: OLD.line,
      }))} />}
    />
  </div>
);

// Nuova pagina: Shotcraft 4 (poster di pubblicazione sul palco di brace)
const NewPage: React.FC<{ frame: number }> = ({ frame }) => {
  const statP = (k: number) => ramp(frame, 72 + stagger(k, 3, 12, EASE.out), 26, EASE.snappy);
  const breath = 0.85 + 0.15 * Math.sin(frame / 16);
  return (
    <>
      <Layout
        kicker={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 18 }}>
            <ShotcraftMark size={44} tone="dark" />
            <span style={{ ...type(30, 700, { caps: true }), letterSpacing: '0.22em', color: L.accent }}>Introducing</span>
          </span>
        }
        mark={
          <span style={{ ...type(220, 800), letterSpacing: '-0.055em', color: L.ink, position: 'relative' }}>
            Shotcraft{' '}
            <span style={{
              backgroundImage: `linear-gradient(180deg, ${L.accent2} 0%, ${L.accent} 70%, #e0471a 100%)`,
              WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
              filter: `drop-shadow(0 0 ${(30 * breath).toFixed(1)}px ${alpha(L.accent, 0.55)})`,
            }}>4</span>
          </span>
        }
        sub={
          <span style={{ ...type(48, 450), color: L.ink2 }}>
            <TextReveal text="One prompt to a finished promo." start={64} by="word" variant="rise" each={18} gap={3} />
          </span>
        }
        stats={<StatRow cells={STATS.map((s, k) => {
          const p = statP(k);
          const v = mix(s.from, s.to, p);
          return {
            value: `${v.toFixed(s.dec)}${s.unit}`, label: s.label,
            color: L.ink,
            labelColor: L.ink2, line: alpha(L.accent, 0.35),
            o: ramp(frame, 66 + k * 4, 12, EASE.out), y: mix(18, 0, ramp(frame, 66 + k * 4, 18, EASE.snappy)),
          };
        })} />}
      />
    </>
  );
};

// Porte: in un viewport largo 960 sta un'intera vecchia pagina (il livello interno della porta destra è spostato a sinistra di 960 per combaciare) + filo interno + colorazione di luce della fessura
// (le porte non proiettano ombra sulla nuova pagina: la luce viene da dietro le porte, l'ombra cade sul lato della camera, e proiettata nella fessura grigeggia soltanto la luce)
const Door: React.FC<{ side: 'left' | 'right'; offset: number; light: number; edge: number }> = ({ side, offset, light, edge }) => {
  const inner = side === 'left' ? 'right' : 'left';
  const toward = side === 'left' ? 'to left' : 'to right';
  return (
    <div style={{
      position: 'absolute', top: 0, left: side === 'left' ? 0 : 960, width: 960, height: 1080, overflow: 'hidden',
      transform: `translateX(${side === 'left' ? -offset : offset}px)`,
    }}>
      <div style={{ position: 'absolute', top: 0, left: side === 'left' ? 0 : -960, width: 1920, height: 1080 }}>
        <OldPage />
      </div>
      {/* La superficie delle porte è tinta di caldo dalla luce della fessura: più luminosa vicino alla fessura, decade verso l'esterno per 520px */}
      {light > 0.01 && (
        <div style={{
          position: 'absolute', top: 0, bottom: 0, [inner]: 0, width: 620, mixBlendMode: 'screen', opacity: light,
          background: `linear-gradient(${toward}, ${alpha(L.light, 0.5)} 0%, ${alpha(L.light, 0.14)} 30%, ${alpha(L.light, 0)} 100%)`,
        }} />
      )}
      {/* Filo del pannello: banda di spessore 10px, illuminata dalla luce della fessura (chiaro → caldo → scuro) */}
      {edge > 0.01 && (
        <div style={{
          position: 'absolute', top: 0, bottom: 0, [inner]: 0, width: 10, opacity: edge,
          background: `linear-gradient(${toward}, #ffe2c2 0%, ${L.accent} 35%, #5a2410 100%)`,
        }} />
      )}
    </div>
  );
};

export const BarnDoorSplit: React.FC = () => {
  const frame = useCurrentFrame();
  const door = doorAt(frame);
  const vx = velocity(doorAt, frame);

  // Linea luminosa di anticipazione: si traccia dal punto centrale verso l'alto e il basso; non appena la fessura si apre confluisce nella fessura di luce
  const crack = ramp(frame, CRACK, 10, EASE.snappy);
  const seamLight = ramp(frame, CRACK, 12, EASE.out); // Colorazione di luce della superficie delle porte / luminosità del filo
  const edge = frame >= GAP ? 1 : 0;
  // Fascio di sovraesposizione: decade man mano che le porte si allontanano
  const flash = ramp(frame, GAP, 12, EASE.exit) * (1 - ramp(frame, SLIDE + 6, 30, EASE.out));
  const bP = ramp(frame, SLIDE + 2, 36, EASE.snappy);
  const bScale = mix(1.08, 1, bP) * mix(1, 1.018, ramp(frame, 78, 72, EASE.smooth)); // Dopo l'assestamento si avvicina ancora lentissimo, perché il tratto di hold non sia morto
  const push = mix(1, 1.015, ramp(frame, 0, SLIDE, EASE.smooth));
  const doorsGone = frame > SLIDE + SLIDE_D;
  const showNew = frame >= GAP;
  // Colorazione di luce della superficie delle porte: si attenua man mano che le porte si aprono (più le porte sono lontane dalla sorgente di luce, più sono scure)
  const doorLight = seamLight * (1 - ramp(frame, SLIDE, 14, EASE.out) * 0.6);

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: L.bg[2] }}>
      {/* Nuova pagina: si disegna solo uno Stage come fondo del palco; si monta solo quando la fessura si apre */}
      {showNew && (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${bScale.toFixed(5)})`, transformOrigin: '50% 46%' }}>
          <Stage look={L} keyLight={{ x: 0.5, y: 0.12 }} fill={{ x: 0.5, y: 1.08 }} breathe={0.6}>
            <Dust look={L} count={28} seed={4} drift={0.35} opacity={0.55} color={L.accent2} />
          </Stage>
          {/* Alone di luce calda dietro il marchio */}
          <div style={{
            position: 'absolute', left: 960 - 700, top: 366 - 260, width: 1400, height: 520,
            background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.accent, 0.16)} 0%, ${alpha(L.accent, 0)} 70%)`,
          }} />
          <NewPage frame={frame} />
          {/* Fascio di sovraesposizione: la luce che si riversa dalla fessura */}
          {flash > 0.01 && (
            <div style={{
              position: 'absolute', top: 0, bottom: 0, left: 960 - (door + 160), width: 2 * (door + 160), mixBlendMode: 'screen', opacity: flash,
              background: `linear-gradient(90deg, ${alpha(L.light, 0)} 0%, ${alpha(L.light, 0.55)} 40%, ${alpha('#ffe6cc', 0.85)} 50%, ${alpha(L.light, 0.55)} 60%, ${alpha(L.light, 0)} 100%)`,
            }} />
          )}
        </div>
      )}

      {!doorsGone && (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(5)})`, transformOrigin: '50% 50%' }}>
          <SpeedBlur vx={-vx} amount={0.09} max={22}>
            <Door side="left" offset={door} light={doorLight} edge={edge} />
          </SpeedBlur>
          <SpeedBlur vx={vx} amount={0.09} max={22}>
            <Door side="right" offset={door} light={doorLight} edge={edge} />
          </SpeedBlur>
          {/* Anticipazione del punto di spacco: sottile linea luminosa + bagliore, tracciata dal punto centrale verso l'alto e il basso */}
          {crack > 0 && frame < SLIDE + 4 && (
            <div style={{
              position: 'absolute', left: 960 - 1, top: 0, width: 2, height: 1080, transform: `scaleY(${crack.toFixed(4)})`,
              background: 'linear-gradient(180deg, rgba(255,226,194,0) 0%, #ffe2c2 22%, #fff6ec 50%, #ffe2c2 78%, rgba(255,226,194,0) 100%)',
              boxShadow: glow(L.accent, 0.9), opacity: 1 - ramp(frame, SLIDE, 4, EASE.out),
            }} />
          )}
        </div>
      )}
    </div>
  );
};
