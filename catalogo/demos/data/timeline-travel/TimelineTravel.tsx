// timeline-travel — spostamento orizzontale sulla linea del tempo (stile «The Kingdom (film del 2007)»)
// La camera accelera in orizzontale lungo l'asse graduato, le quattro tacche v1.0/v2.0/v3.0/Today sfilano una dopo l'altra,
// a ogni tacca superata la scheda corrispondente si alza dalla linea con overshoot spring + breve sosta, la camera non si ferma;
// sull'ultima tacca arresto in 4f + avvicinamento 1.28×. Il livello mondo si muove solo con translateX/scale.
// f0–12 riposo iniziale; da f114 immobilità vera per 46f (durata totale 160f).
//
// Salto di qualità: aggiunta la durata esportata (il workbench aveva dedotto 104f, che tagliava proprio al fotogramma di arresto, quindi la scheda Today e l'avvicinamento non entravano mai in scena); rimosso il titolo di debug,
// sostituito da un'intestazione fissa; le Card scheletro grigie diventano schede di milestone di qualità da pubblicazione (chip della versione / anno / titolo / descrizione / metrica, la scheda Today nel colore d'accento);
// le tacche a barretta verticale color inchiostro da 6px diventano nodi con alone + etichette su due livelli versione/anno, tra scheda e nodo c'è un'asta sottilissima; nel tratto di scatto un SpeedBlur
// orizzontale secondo la velocità della camera (0 da fermi/nei tratti lenti); sullo sfondo gli anni in grande si traslano in parallasse a 0.35× la velocità e sfumano in entrata e uscita secondo la distanza, dando al «viaggio» un riferimento in lontananza; campo luminoso morbido + grana.
import React from 'react';
import { useCurrentFrame, interpolate, Easing, spring } from 'os-engine';
import { G } from '../../_fixtures/Fixtures';
import { Backdrop, FONT, Grain, SpeedBlur, innerHighlight, softShadow, tracking } from '../../_fixtures/Polish';
import { ShotcraftMark } from '../../_fixtures/Brand';

export const TIMELINE_TRAVEL_DURATION = 160;

const W = 1920;
const AXIS_Y = 700;
const TICK_GAP = 1400; // Distanza tra le tacche (coordinate del mondo)
const TICKS = [
  // Storia delle versioni di video-shotcraft (da luglio 2026, una versione maggiore al mese); year = data sulla scheda/tacca, far = scritta grande di sfondo in parallasse (il mese)
  { label: 'v1.0', year: 'Jul 2026', far: 'Jul', x: 960, title: 'Public launch', desc: 'Shot recipe cards, a template and a gallery.', metric: 'Remotion render' },
  { label: 'v2.0', year: 'Aug 2026', far: 'Aug', x: 960 + TICK_GAP, title: 'Camera & sound', desc: '2.5D camera moves with beat-synced SFX.', metric: 'Beat-synced cuts' },
  { label: 'v3.0', year: 'Sep 2026', far: 'Sep', x: 960 + TICK_GAP * 2, title: 'Motion workbench', desc: 'Every shot, tuned in one place.', metric: 'Live preview' },
  { label: 'Today', year: 'Oct 2026', far: 'Oct', x: 960 + TICK_GAP * 3, title: 'One-prompt promos', desc: 'Direct the film. Let the agent shoot it.', metric: 'Claude Code & Codex' },
];
const WORLD_W = 960 + TICK_GAP * 3 + 960;

const TRAVEL_START = 12;
const TRAVEL_END = 104; // Fotogramma di arresto
const ZOOM_END = 114;

// X della camera: in-out ma lento nella prima parte e veloce nella seconda (prevale poly(3) in, alla fine out con frenata secca)
// Composto da due tratti: 0–0.82 tratto di accelerazione (Easing.in(poly(2.2))), 0.82–1 tratto di frenata brusca
const camXAt = (f: number): number => {
  const total = TICKS[3].x - 960; // Distanza del mondo da percorrere
  const t = interpolate(f, [TRAVEL_START, TRAVEL_END], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Accelerazione → crociera → frenata brusca: easing a tratti, primo 15% partenza lenta, tratto centrale scatto quasi ad accelerazione costante, ultimo 12% frenata secca
  const eased = interpolate(t, [0, 0.15, 0.88, 1], [0, 0.055, 0.9, 1], {
    easing: Easing.inOut(Easing.quad),
  });
  return eased * total;
};

// Fotogramma di comparsa di ogni scheda: il momento in cui il centro della camera spazza quella tacca (calcolato in anticipo numericamente, per evitare di invertire la funzione a ogni fotogramma)
// Ricerca inversa tramite camXAt: trova il fotogramma in cui camX == tick.x - 960
const popFrameOf = (tickX: number): number => {
  for (let f = TRAVEL_START; f <= TRAVEL_END; f++) {
    if (camXAt(f) >= tickX - 960) return f;
  }
  return TRAVEL_END;
};

const CARD_W = 360;
const CARD_H = 240;
const STEM = 36; // Lunghezza dell'asta dal fondo della scheda all'asse

const MilestoneCard: React.FC<{ i: number }> = ({ i }) => {
  const t = TICKS[i];
  const hero = i === TICKS.length - 1;
  return (
    <div
      style={{
        width: CARD_W,
        height: CARD_H,
        boxSizing: 'border-box',
        borderRadius: 18,
        padding: '24px 26px',
        background: hero ? 'linear-gradient(180deg, #ffffff 0%, #f7f7ff 100%)' : '#ffffff',
        border: hero ? '1px solid rgba(91,99,211,0.35)' : `1px solid ${G.hairline}`,
        boxShadow: `${innerHighlight(0.9)}, ${softShadow(hero ? 18 : 8, { strength: hero ? 1.3 : 1 })}`,
        display: 'flex',
        flexDirection: 'column',
        fontFamily: FONT.sans,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            height: 30,
            padding: '0 12px',
            borderRadius: 8,
            background: hero ? G.accent : G.fill,
            color: hero ? '#fff' : G.ink2,
            fontFamily: FONT.mono,
            fontSize: 18,
            fontWeight: 650,
            lineHeight: '30px',
          }}
        >
          {hero ? 'v4.0' : t.label}
        </div>
        <div style={{ marginLeft: 'auto', fontSize: 20, color: G.ink3, fontVariantNumeric: 'tabular-nums' }}>{t.year}</div>
      </div>
      <div style={{ marginTop: 18, fontSize: 32, fontWeight: 700, letterSpacing: tracking(32), color: G.ink1 }}>{t.title}</div>
      <div style={{ marginTop: 8, fontSize: 23, lineHeight: 1.3, color: G.ink2 }}>{t.desc}</div>
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 20, fontWeight: 600, color: hero ? G.accent : G.ink3 }}>
        <div style={{ width: 8, height: 8, borderRadius: 4, background: hero ? G.accent : '#c4c6cc' }} />
        {t.metric}
      </div>
    </div>
  );
};

const TickStop: React.FC<{ i: number; frame: number }> = ({ i, frame }) => {
  const tick = TICKS[i];
  const hero = i === TICKS.length - 1;
  const pop = popFrameOf(tick.x) - 6; // Inizia a rimbalzare 6f prima, così al passaggio è esattamente in piedi
  const s = spring({
    frame: frame - pop,
    fps: 30,
    config: { damping: 11, stiffness: 160, mass: 0.9 }, // Overshoot evidente
    durationInFrames: 26,
  });
  const appeared = frame >= pop;
  // Il nodo si «accende»: nello stesso beat in cui la scheda inizia a rimbalzare passa da grigio vuoto a pieno
  const lit = interpolate(frame, [pop, pop + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div style={{ position: 'absolute', left: tick.x, top: 0 }}>
      {/* Nodo della tacca: alone esterno + nucleo pieno */}
      <div
        style={{
          position: 'absolute',
          left: -16,
          top: AXIS_Y - 16,
          width: 32,
          height: 32,
          borderRadius: 16,
          background: hero ? 'rgba(91,99,211,0.16)' : 'rgba(20,22,28,0.06)',
          transform: `scale(${(0.6 + 0.4 * lit).toFixed(3)})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -8,
          top: AXIS_Y - 8,
          width: 16,
          height: 16,
          borderRadius: 8,
          boxSizing: 'border-box',
          border: `3px solid ${hero ? G.accent : G.ink1}`,
          background: lit > 0.5 ? (hero ? G.accent : G.ink1) : '#f4f4f2',
        }}
      />
      {/* Etichetta della tacca: versione + anno */}
      <div style={{ position: 'absolute', left: -110, top: AXIS_Y + 34, width: 220, textAlign: 'center', fontFamily: FONT.sans }}>
        <div style={{ fontWeight: 720, fontSize: 40, letterSpacing: tracking(40), color: hero ? G.accent : G.ink1 }}>{tick.label}</div>
        <div style={{ marginTop: 2, fontSize: 28, fontWeight: 500, color: G.ink3, fontVariantNumeric: 'tabular-nums' }}>{tick.year}</div>
      </div>
      {/* La scheda si alza dalla linea della tacca: con il bordo inferiore come asse scaleY 0→1 (con overshoot), accompagnata da un leggero restringimento orizzontale */}
      {appeared && (
        <>
          <div
            style={{
              position: 'absolute',
              left: -0.5,
              top: AXIS_Y - 8 - STEM * Math.min(1, s),
              width: 1,
              height: STEM * Math.min(1, s),
              background: hero ? 'rgba(91,99,211,0.5)' : 'rgba(20,22,28,0.22)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: -CARD_W / 2,
              top: AXIS_Y - 8 - STEM - CARD_H,
              transform: `scaleY(${s}) scaleX(${0.85 + 0.15 * s})`,
              transformOrigin: '50% 100%',
              opacity: Math.min(1, s * 2),
            }}
          >
            <MilestoneCard i={i} />
          </div>
        </>
      )}
    </div>
  );
};

export const TimelineTravel: React.FC = () => {
  const frame = useCurrentFrame();
  const camX = camXAt(frame);
  const vx = -(camXAt(frame + 0.5) - camXAt(frame - 0.5)); // Velocità sullo schermo del livello mondo (px/f, verso sinistra negativa)

  // Avvicinamento all'ultima tacca dopo l'arresto: scale 1 → 1.28, centro puntato sulla tacca Today
  const zoom = interpolate(frame, [TRAVEL_END, ZOOM_END], [1, 1.28], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const headIn = interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });

  return (
    <div style={{ width: W, height: 1080, overflow: 'hidden', position: 'relative', fontFamily: FONT.sans }}>
      <Backdrop tone="light" light={{ x: 0.5, y: 0.22 }} accent={G.accent} vignette={0.16} grain={0} />
      {/* Parallasse dello sfondo: gli anni in grande si traslano a 0.35× la velocità e avanzano solo di 0.35 volte l'ampiezza dell'avvicinamento (lo sfondo sta fuori dal livello di avvicinamento);
          sfumano in entrata e uscita secondo la distanza dal centro della camera, in ogni istante si legge solo l'anno corrente */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${(1 + (zoom - 1) * 0.35).toFixed(4)})`,
          transformOrigin: '50% 62%',
        }}
      >
        {TICKS.map((t, i) => {
          const d = Math.abs(camX - i * TICK_GAP) / TICK_GAP; // 0 = la tacca di quell'anno è esattamente di fronte alla camera
          const op = Math.max(0, 1 - d / 0.62);
          if (op <= 0) return null;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 960 + i * TICK_GAP * 0.35 - camX * 0.35 - 500,
                width: 1000,
                top: 210,
                textAlign: 'center',
                fontSize: 280,
                lineHeight: 1,
                fontWeight: 800,
                letterSpacing: '-0.05em',
                color: `rgba(20,22,28,${(0.04 * op).toFixed(4)})`,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {t.far}
            </div>
          );
        })}
      </div>
      {/* Livello di avvicinamento: ingrandimento con origine al centro dell'immagine un po' più in basso (punto d'arrivo dell'ultima tacca) */}
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: '50% 62%' }}>
        {/* Livello mondo: l'unico contenitore che si sposta in orizzontale; nel tratto di scatto motion blur orizzontale */}
        <SpeedBlur vx={vx} amount={0.16} max={9}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: WORLD_W, height: 1080, transform: `translateX(${(-camX).toFixed(2)}px)` }}>
            {/* Asse principale */}
            <div
              style={{
                position: 'absolute',
                left: 200,
                top: AXIS_Y - 1,
                width: WORLD_W - 400,
                height: 2,
                background: 'linear-gradient(90deg, rgba(20,22,28,0) 0%, rgba(20,22,28,0.22) 4%, rgba(20,22,28,0.22) 96%, rgba(20,22,28,0) 100%)',
              }}
            />
            {/* Tacche secondarie (barrette sottili e corte, riferimento di velocità) */}
            {Array.from({ length: 22 }).map((_, i) =>
              i % 5 === 0 ? null : (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: 960 + i * (TICK_GAP / 5) - 1,
                    top: AXIS_Y - 9,
                    width: 2,
                    height: 18,
                    background: 'rgba(20,22,28,0.2)',
                    borderRadius: 1,
                  }}
                />
              ),
            )}
            {TICKS.map((_, i) => (
              <TickStop key={i} i={i} frame={frame} />
            ))}
          </div>
        </SpeedBlur>
      </div>
      {/* Intestazione fissa */}
      <div style={{ position: 'absolute', left: 120, top: 96, opacity: headIn, transform: `translateY(${((1 - headIn) * 8).toFixed(2)}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 30, fontWeight: 650, letterSpacing: tracking(30, true), textTransform: 'uppercase', color: G.accent }}>
          <ShotcraftMark size={36} tone="light" />
          Release history
        </div>
        <div style={{ marginTop: 6, fontSize: 56, fontWeight: 720, letterSpacing: tracking(56), color: G.ink1 }}>Shipping every month</div>
      </div>
      <Grain opacity={0.05} />
    </div>
  );
};
