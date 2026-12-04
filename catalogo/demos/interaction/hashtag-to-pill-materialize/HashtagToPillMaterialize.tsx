// hashtag-to-pill-materialize (rifacimento di bear-app 18–21.5s, confrontato fotogramma per fotogramma con i fotogrammi fitti del video originale)
// Ritmo misurato sul video originale (25fps, fotogramma per fotogramma):
//  1) digitazione al centro su fondo bianco "#music": sans-serif geometrico (carattere alla Futura), grigio inchiostro medio, cursore rosso pieno sempre acceso senza lampeggiare, ritmo da mano umana
//  2) materializzazione = stacco netto di 1 fotogramma: testo+cursore → capsula grande grigio chiaro senza bordo + icona di due crome grigie + "music" (corpo invariato, # sostituito dall'icona)
//  3) pausa di circa 0.6s → l'insieme si rimpicciolisce con dolcezza (→~0.55x) e si sposta a sinistra fino alla posizione dell'etichetta nella pagina (circa 0.55s, easeInOut)
//  4) ancora 1 fotogramma di stacco netto rivela la pagina di note finita: fondo crema, grande titolo verde scuro "My favorite shots", capsula che diventa verde salvia, tre righe di testo —
//     il video originale non ha il tratto «la capsula entra in volo e scivola nella scheda sotto» (il tratto di volo del lotto 8 era inventato, ed è stato eliminato)
// Miglioramento della resa: entrambi i fondi sono sostituiti da un gradiente con una leggerissima grana di carta + granulosità (per evitare che grandi aree di colore pieno risultino piatte); la capsula è «un'entità» — il bordo superiore illuminato
// highlight interno + leggero gradiente di volume + ombra morbida staccata da terra (da hero si solleva di 10px, durante lo spostamento con rimpicciolimento scende a 0 con l'atterraggio, a posto è «incastonata» nella pagina);
// nel tratto di spostamento con rimpicciolimento motion blur direzionale in base alla velocità; la pagina finita ha una riga in più di meta-informazioni di intestazione (breadcrumb + ora di modifica), impaginazione completa.
// I due stacchi netti, la curva di rimpicciolimento con spostamento e tutti i punti temporali sono invariati.
// Giro di marca: parola-tema "#music" → "#shots" (stessa lunghezza dell'originale, l'impaginazione della capsula non cambia), l'icona della nota musicale diventa un ciak,
// la pagina finita parla delle inquadrature di video-shotcraft (titolo "My favorite shots", il testo nomina video-shotcraft).
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, Easing } from 'os-engine';
import { Grain, SpeedBlur, velocity } from '../../_fixtures/Polish';

// dopo 83f di rivelazione 37f di vera immobilità (≈1.2s di respiro, R1), l'intera sequenza è di 4s
export const HASHTAG_TO_PILL_MATERIALIZE_DURATION = 120;
const FONT = "Futura, 'Century Gothic', 'Avenir Next', 'Trebuchet MS', sans-serif";

const C = {
  bgWhite: 'linear-gradient(180deg, #fdfdfc 0%, #fbfbfa 60%, #f6f6f3 100%)',
  bgCream: 'linear-gradient(180deg, #f6f3e8 0%, #f3f0e4 55%, #eeeadc 100%)',
  meta: '#a7a392',
  ink: '#454543',
  cursor: '#e0453f',
  pillGray: '#e9e9e7',
  pillTextGray: '#4b4b49',
  iconGray: '#7e7e7c',
  pillSage: '#d5e0cf',
  iconSage: '#5c7a63',
  titleGreen: '#2d5c47',
  pillSageText: '#3f5e4c',
  body: '#4c4b43',
};

// ---- mulberry32 (usato solo per il jitter umano del ritmo di digitazione, deterministico) ----
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEXT = '#shots';
// punto di inizio della digitazione e intervallo tra i caratteri (fotogrammi), 4–8 fotogrammi con jitter, simula il ritmo di una persona vera del video originale
const TYPE_START = 8;
const rand = mulberry32(20260717);
const TYPE_AT: number[] = (() => {
  const at: number[] = [];
  let f = TYPE_START;
  for (let i = 0; i < TEXT.length; i++) {
    at.push(f);
    f += 4 + Math.floor(rand() * 3); // 4–6 fotogrammi (video originale ~6 caratteri/s)
  }
  return at;
})();

// ---- asse dei tempi (30fps, in tutto 132 fotogrammi, ritmo allineato al video originale 18–21.5s) ----
const MORPH = 48;       // materializzazione con stacco netto di 1 fotogramma (dopo la digitazione hold ~0.5s, nel video originale 0.45s)
const MOVE_START = 66;  // la capsula inizia a rimpicciolirsi e spostarsi a sinistra (0.6s dopo il morph, come nel video originale)
const MOVE_END = 80;    // atterraggio (0.47s, nel video originale ~0.45s)
const REVEAL = 83;      // 1 fotogramma di stacco netto rivela la pagina finita, poi quiete di chiusura

// ---- geometria (1920x1080, convertita in proporzione dai pixel misurati sul video originale 1280x720) ----
const FS = 132;                       // corpo del testo di digitazione/capsula (convertito dall'altezza uguale dei glifi nel video originale)
const HERO = { x: 960, y: 540 };      // centro della capsula grande
const PILL_W = 740, PILL_H = 236;     // misurato sul video originale 493x157 @720p ×1.5
const END_SCALE = 0.554;              // scala all'atterraggio (video originale 273/493)
const SLOT = { x: 361, y: 473 };      // centro della posizione dell'etichetta (compromesso tra il punto di atterraggio della capsula grigia nel video originale (244.5,317.5)×1.5 e la posizione di rivelazione)

// icona del ciak (sagoma piena, con lo stesso peso visivo della nota musicale originale): corpo + battacchio con cerniera sinistra sollevata, le strisce oblique del battacchio sono ricavate con una maschera
const ClapperIcon: React.FC<{ size: number; color: string }> = ({ size, color }) => {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" style={{ display: 'block' }}>
      <defs>
        <mask id={`k${id}`}>
          <rect x="0" y="0" width="48" height="48" fill="#fff" />
          {[0, 1, 2].map((i) => (
            <polygon key={i} points={`${11 + i * 10},8 ${15.5 + i * 10},8 ${19.5 + i * 10},18 ${15 + i * 10},18`} fill="#000" />
          ))}
        </mask>
      </defs>
      <rect x="4" y="21" width="40" height="23" rx="3.5" fill={color} />
      <g transform="rotate(-17 5 19.5)">
        <rect x="4" y="9" width="40" height="9" rx="2" fill={color} mask={`url(#k${id})`} />
      </g>
    </svg>
  );
};

// capsula (disegnata con corpo grande, scalata con un transform complessivo, garantisce che prima e dopo la materializzazione il testo resti nella stessa posizione e della stessa dimensione)
// lift = altezza da terra (px nelle coordinate del corpo grande): in hero si solleva, all'atterraggio va a zero e aderisce alla pagina
const Pill: React.FC<{ bg: string; iconColor: string; textColor: string; lift: number }> = ({ bg, iconColor, textColor, lift }) => (
  <div style={{
    width: PILL_W, height: PILL_H, borderRadius: PILL_H / 2,
    // senza bordo: il senso di entità viene dal micro-volume chiaro in alto e scuro in basso + highlight interno sul bordo superiore + ombra morbida staccata da terra (non da un bordo)
    background: `linear-gradient(180deg, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0) 46%, rgba(0,0,0,0.025) 100%), ${bg}`,
    boxShadow: `inset 0 3px 0 rgba(255,255,255,0.7), inset 0 -2px 0 rgba(40,40,30,0.03), ` +
      `0 ${(1 + lift * 0.12).toFixed(1)}px ${(2 + lift * 0.3).toFixed(1)}px rgba(40,40,30,${(0.04 + lift * 0.003).toFixed(3)}), ` +
      `0 ${(lift * 1.6).toFixed(1)}px ${(lift * 4).toFixed(1)}px ${(-lift * 0.6).toFixed(1)}px rgba(40,40,30,${(lift * 0.009).toFixed(3)})`,
    display: 'flex', alignItems: 'center', paddingLeft: 96, boxSizing: 'border-box', gap: 66,
  }}>
    <ClapperIcon size={104} color={iconColor} />
    <span style={{ fontSize: FS, fontWeight: 500, color: textColor, letterSpacing: 2 }}>shots</span>
  </div>
);

export const HashtagToPillMaterialize: React.FC = () => {
  const frame = useCurrentFrame();

  // ---- digitazione ----
  const typedCount = TYPE_AT.filter((t) => frame >= t).length;
  const typed = TEXT.slice(0, typedCount);

  // ---- rimpicciolimento e spostamento a sinistra ----
  const moveAt = (f: number) => interpolate(f, [MOVE_START, MOVE_END], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.5, 0, 0.25, 1),
  });
  const pxAt = (f: number) => interpolate(moveAt(f), [0, 1], [HERO.x, SLOT.x]);
  const pyAt = (f: number) => interpolate(moveAt(f), [0, 1], [HERO.y, SLOT.y]);
  const moveT = moveAt(frame);
  const px = pxAt(frame);
  const py = pyAt(frame);
  const ps = interpolate(moveT, [0, 1], [1, END_SCALE]);
  // picco dello spostamento con rimpicciolimento ~70px/fotogramma: scia lungo la direzione del moto in base alla velocità, alle estremità la velocità →0 e quindi nessun blur in automatico
  const vx = velocity(pxAt, frame);
  const vy = velocity(pyAt, frame);
  // staccata da terra: in hero hold si solleva di 10px, nella seconda metà dello spostamento con rimpicciolimento scende, all'atterraggio aderisce piatta (Q9: a posto è incastonata nella pagina)
  const lift = 10 * (1 - interpolate(moveT, [0.35, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  // nell'istante della materializzazione un assestamento leggerissimo (il video originale è quasi uno stacco netto, solo 3 fotogrammi 1.03→1 per evitare la rigidità)
  const settle = interpolate(frame, [MORPH, MORPH + 3], [1.03, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad),
  });

  const revealed = frame >= REVEAL;

  return (
    <AbsoluteFill style={{ background: revealed ? C.bgCream : C.bgWhite, fontFamily: FONT }}>
      {/* pagina finita (rivelata con stacco netto, poi completamente ferma) */}
      {revealed && (
        <>
          {/* meta-informazioni di intestazione: breadcrumb + ora di modifica, per completare l'impaginazione della «pagina finita» (testo ausiliario 32px, basso contrasto per non rubare la scena al titolo) */}
          <div style={{
            position: 'absolute', left: 164, right: 160, top: 86, display: 'flex', alignItems: 'center',
            fontSize: 32, fontWeight: 500, color: C.meta, letterSpacing: 0.6,
          }}>
            <span>Notes</span>
            <span style={{ margin: '0 18px', opacity: 0.7 }}>/</span>
            <span>Shots</span>
            <span style={{ marginLeft: 'auto' }}>Edited just now</span>
          </div>
          <div style={{
            position: 'absolute', left: 164, right: 160, top: 144, height: 1,
            background: 'linear-gradient(90deg, rgba(120,112,80,0.16), rgba(120,112,80,0.06))',
          }} />
          <div style={{
            position: 'absolute', left: 160, top: 168,
            fontSize: 122, fontWeight: 700, color: C.titleGreen, letterSpacing: 0.5,
          }}>
            My favorite shots
          </div>
          <div style={{
            position: 'absolute', left: 152, top: 618,
            fontSize: 70, fontWeight: 500, color: C.body, lineHeight: 1.33, letterSpacing: 0.3,
          }}>
            A few camera moves I keep stealing from<br />
            video-shotcraft: the crash zoom, the orbit,<br />
            the whip pan. Welcome. Bring popcorn.
          </div>
        </>
      )}

      {/* livello di digitazione: testo + cursore rosso sempre acceso (il cursore del video originale non lampeggia), nel fotogramma di materializzazione scompare tutto insieme */}
      {frame < MORPH && (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: FS, fontWeight: 500, color: C.ink, letterSpacing: 2, whiteSpace: 'pre' }}>
              {typed}
            </span>
            <span style={{
              display: 'inline-block', width: 7, height: 150,
              background: C.cursor, marginLeft: 8, borderRadius: 2,
            }} />
          </div>
        </AbsoluteFill>
      )}

      {/* livello della capsula: compare con stacco netto di 1 fotogramma alla materializzazione → hold → si rimpicciolisce e si sposta a sinistra fino al posto → nel fotogramma di rivelazione diventa verde salvia */}
      {frame >= MORPH && (
        <SpeedBlur vx={vx} vy={vy} amount={0.1} max={7}>
        <div style={{
          position: 'absolute', left: 0, top: 0,
          // origin deve essere 0 0: la translate porta prima l'origine nel centro di destinazione, e lo scale scala attorno a quel punto,
          // altrimenti il predefinito 50% 50% fa derivare il centro all'atterraggio di (1-s)*metà larghezza
          transformOrigin: '0 0',
          transform: `translate(${px}px, ${py}px) scale(${ps * settle})`,
        }}>
          <div style={{ transform: 'translate(-50%, -50%)' }}>
            {revealed
              ? <Pill bg={C.pillSage} iconColor={C.iconSage} textColor={C.pillSageText} lift={0} />
              : <Pill bg={C.pillGray} iconColor={C.iconGray} textColor={C.pillTextGray} lift={lift} />}
          </div>
        </div>
        </SpeedBlur>
      )}
      {/* grana di carta debolissima: evita bande di colore chiaro su grandi aree, nel fotogramma di rivelazione fa stacco netto insieme al colore di fondo (stesso livello, senza transizione) */}
      <Grain opacity={0.05} step={2} />
    </AbsoluteFill>
  );
};
