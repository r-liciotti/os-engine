import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, CameraMotionBlur } from 'os-engine';
import { FakeDashboard } from '../../_fixtures/Fixtures';
import { Backdrop, EASE, Grain, mix, ramp } from '../../_fixtures/Polish';

// drone-dive-landing: vista dall'alto, sguardo divino, sull'intera dashboard distesa (angolo dall'alto quasi verticale, rimpicciolita e centrata),
// la camera si tuffa di colpo — l'angolo dall'alto si raddrizza, la pagina si ingrandisce e si mette in piedi, l'ultimo tratto è una lunga decelerazione a cuscino d'aria,
// che si ferma stabile davanti alla card hero in primo piano. Traduzione in movimento di camera di un atterraggio in picchiata di un drone FPV.
//
// Punti della revisione: la pagina non è più una lastra sottile sospesa nel vuoto — è sospesa sopra un terreno a griglia di punti
// (terreno e pagina stanno nello stesso mondo 3D, durante la picchiata la griglia di punti si getta verso la camera e fa da riferimento di velocità), sul terreno
// c'è un'ombra di contatto della stessa forma, che con la «discesa» si stringe e si fa solida; prima della picchiata c'è una preparazione di sollevamento di ~2.5%; dopo l'assestamento
// i dintorni si oscurano leggermente, il fuoco si concentra sulla card hero e si lascia 1.2s di respiro.
//
// card hero = cella in alto a sinistra della griglia A di FakeDashboard:
// barra laterale 220 + padding 36 = parte da x 256, larghezza della colonna (1628-56)/3 = 524;
// barra superiore 72 + padding 36 = parte da y 108, altezza della riga (936-28)/2 = 454.
// centro della card (256+262, 108+227) = (518, 335), per tutto il tempo il transform-origin è inchiodato qui.
const HERO = { cx: 518, cy: 335, w: 524, h: 454 };
const DIVE_START = 24; // Primi 24f: si stabilisce lo sguardo divino + preparazione di sollevamento
const DIVE_END = 49; // Tratto di picchiata principale 25f, ease-in(cubic) più si scende più va veloce
const LAND_END = 69; // Tratto del cuscino d'aria 20f, ease-out(quint) lunga decelerazione, poi vera immobilità
const DIVE_SHARE = 0.82; // Il tratto di picchiata consuma l'82% del percorso, il 18% resta per il cuscino d'aria
const PRE_LIFT = 0.025; // Prima della picchiata la camera si solleva (percorso indietro del 2.5%): preparazione prima della grande azione
export const DRONE_DIVE_LANDING_DURATION = 105; // Dopo l'assestamento hold 36f (1.2s)

// La pagina è impaginata alla scala di ingrandimento finale (CSS zoom), poi tutto scale(1/Z) per riportarla indietro:
// Lo strato di composizione 3D è rasterizzato a risoluzione 1.35 volte, il testo del primo piano finale non sfoca (criterio estetico Q2)
const Z = 1.35;
const LIFT = 150; // Altezza di sospensione iniziale (px locali della pagina, circa 60px dopo la scala del mondo)

// Un solo percorso p: preparazione (-2.5%) → picchiata → cuscino d'aria
const travel = (frame: number) => {
  const pre = -PRE_LIFT * ramp(frame, 4, DIVE_START - 4, EASE.smooth);
  if (frame < DIVE_START) return pre;
  const pDive = interpolate(frame, [DIVE_START, DIVE_END], [-PRE_LIFT, DIVE_SHARE], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  if (frame < DIVE_END) return pDive;
  return (
    DIVE_SHARE +
    interpolate(frame, [DIVE_END, LAND_END], [0, 1 - DIVE_SHARE], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.poly(5)),
    })
  );
};

// Punti del terreno: un grande piano steso con centro sulla hero, sfuma radialmente verso il lontano, senza bordi netti
const FLOOR = { x: -2400, y: -1500, w: 6720, h: 3300 };
const floorStyle: React.CSSProperties = {
  position: 'absolute',
  left: FLOOR.x,
  top: FLOOR.y,
  width: FLOOR.w,
  height: FLOOR.h,
  backgroundImage: 'radial-gradient(circle at 3px 3px, rgba(40,44,60,0.34) 2.2px, rgba(40,44,60,0) 3.2px)',
  backgroundSize: '48px 48px',
  backgroundPosition: `${(-FLOOR.x) % 48}px ${(-FLOOR.y) % 48}px`,
  WebkitMaskImage: `radial-gradient(ellipse ${FLOOR.w * 0.36}px ${FLOOR.h * 0.42}px at ${-FLOOR.x + 960}px ${-FLOOR.y + 600}px, #000 30%, transparent 100%)`,
  maskImage: `radial-gradient(ellipse ${FLOOR.w * 0.36}px ${FLOOR.h * 0.42}px at ${-FLOOR.x + 960}px ${-FLOOR.y + 600}px, #000 30%, transparent 100%)`,
};

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = travel(frame);

  // Collegamento su tre assi, tutti guidati dallo stesso p (un'unica manovra continua della stessa «camera»)
  const rotX = mix(72, 0, p); // Raddrizzamento dell'angolo dall'alto
  const scale = mix(0.42, 1.35, p); // Campo largo rimpicciolito → primo piano della hero
  // Traslazione: all'inizio l'intera pagina distesa è al centro del quadro; alla fine il centro della card hero è di fronte al centro del quadro
  const tx = mix(256, 960 - HERO.cx, p);
  const ty = mix(170, 540 - HERO.cy, p);

  // Atterraggio: l'altezza di sospensione si riduce a 0 con il percorso (alla fine del tratto del cuscino d'aria tocca esattamente terra)
  const lift = LIFT * Math.pow(1 - Math.min(1, Math.max(0, p)), 1.4);
  // Ombra di contatto: quando è in alto grande e sfocata, spostata in basso a destra (luce principale in alto a sinistra), all'atterraggio si stringe e si fa solida
  const shOff = lift * 0.22;
  const shBlur = 22 + lift * 0.42;
  const shOp = interpolate(p, [0, 0.9, 1], [0.16, 0.12, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* Camera = contenitore perspective; terreno + pagina stanno nello stesso mondo, attorno al centro della card hero rotateX + scale + translate */}
      <AbsoluteFill style={{ perspective: 1400 }}>
        <div
          style={{
            position: 'absolute',
            width: 1920,
            height: 1080,
            transformOrigin: `${HERO.cx}px ${HERO.cy}px`,
            transform: `translate(${tx}px, ${ty}px) rotateX(${rotX}deg) scale(${scale})`,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Punti del terreno (durante la picchiata si gettano verso la camera = riferimento di velocità) */}
          <div style={{ ...floorStyle, opacity: 1 - 0.45 * Math.min(1, Math.max(0, p)) }} />
          {/* Ombra di contatto sul terreno: della stessa forma della pagina, si stringe con l'atterraggio */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 1920,
              height: 1080,
              borderRadius: 18,
              background: 'rgba(22,24,34,1)',
              opacity: shOp,
              filter: `blur(${shBlur.toFixed(1)}px)`,
              transform: `translate3d(${(shOff * 0.5).toFixed(1)}px, ${shOff.toFixed(1)}px, 1px) scale(${(1 + lift * 0.0004).toFixed(4)})`,
            }}
          />
          {/* Corpo della pagina: sospeso sopra il terreno all'altezza lift */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 1920,
              height: 1080,
              borderRadius: 16,
              overflow: 'hidden',
              transform: `translateZ(${lift.toFixed(2)}px)`,
              boxShadow: '0 0 0 1px rgba(20,22,28,0.10)',
            }}
          >
            <div style={{ width: 1920 * Z, height: 1080 * Z, transform: `scale(${1 / Z})`, transformOrigin: '0 0' }}>
              <div style={{ zoom: Z }}>
                <FakeDashboard variant="A" />
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Fuoco dopo l'assestamento: attorno alla card hero un anello di leggero oscuramento (spazio dello schermo, la hero è già al centro del quadro), compare solo nel tratto fermo
const Focus: React.FC = () => {
  const frame = useCurrentFrame();
  const k = ramp(frame, LAND_END - 6, 22, EASE.out);
  if (k <= 0) return null;
  // Dimensioni a schermo della card hero al punto finale = 524×454 × 1.35
  const hw = (HERO.w * 1.35) / 2 + 40;
  const hh = (HERO.h * 1.35) / 2 + 40;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        opacity: k,
        background: `radial-gradient(${hw * 1.9}px ${hh * 1.9}px at 50% 50%, rgba(14,16,24,0) 48%, rgba(14,16,24,0.13) 100%)`,
      }}
    />
  );
};

export const DroneDiveLanding: React.FC = () => (
  <AbsoluteFill>
    {/* Lo sfondo è fermo, messo fuori dal motion blur: la sovrapposizione di campionamenti multipli con gradienti di grande area genera anelli di colore da quantizzazione */}
    <Backdrop tone="light" light={{ x: 0.5, y: 0.12 }} grain={0} vignette={0.16} />
    <CameraMotionBlur shutterAngle={220} samples={12}>
      <Scene />
    </CameraMotionBlur>
    <Focus />
    {/* La grana è messa fuori dal motion blur: non viene mediata via dai campionamenti multipli */}
    <Grain opacity={0.06} />
  </AbsoluteFill>
);
