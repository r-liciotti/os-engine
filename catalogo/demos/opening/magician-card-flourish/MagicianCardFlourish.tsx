// magician-card-flourish — il prestigiatore lancia la carta: una stella blu lampeggia, la carta viene «fatta apparire» dalla luce,
// vola verso la camera su un arco in rotazione velocissima, si ferma di colpo nell'istante in cui arriva, e dopo l'arresto passa una volta lo sheen.
//
// Secondo giro di riprogettazione (blu mezzanotte · invito a una presentazione):
// - look = midnight. La carta non è più un poster a fondo bianco con testo piccolo, ma un biglietto di prima di video-shotcraft «Launch Film» blu navy profondo:
//   stemma centrale = logo di video-shotcraft, poggiato su un anello sottile concentrico + linee ad ago incrociate della stella di apertura «che resta sulla carta», titolo grande Launch / Film +
//   numero di proiezione; sulla faccia della carta c'è uno strato di lamina olografica che cambia colore con l'angolo di rotazione (luce che scorre in volo, congelata all'arresto). Il retro è uno stemma + logo.
// - Composizione: la carta cade a un terzo sinistro del quadro (cx=700, altezza della carta ≈ 86% dell'altezza del quadro), la destra è lasciata a un gruppo di testi promozionali di video-shotcraft —
//   rivelati riga per riga solo dopo l'arresto, nel segmento di hold c'è contenuto in movimento e l'immagine sembra un poster d'invito completo.
// - Stella (valori fissati dall'utente giro dopo giro, mantenuti): raggi aghiformi diagonali a X + puntino luminoso centrale/alone/spine radiali corte, ruota di 90° in 9f.
//   Punto del lampo = punto di atterraggio della carta: lo spettatore vede prima dov'è la luce, e la carta viene «fatta apparire» proprio da lì, descrive un arco e torna qui per fermarsi.
// - Sparo: slow-in (nel primo 14% del tempo percorre solo il 6%) → salto di pendenza che calcia → arco con decelerazione cubic ease-out;
//   rotazione di 13 giri interi attorno all'asse diagonale della carta, nel restante 60% la velocità angolare si smorza con potenza 2.4; il numero intero di giri garantisce che l'arresto sia esattamente di fronte.
// - Arresto = congelamento totale senza rimbalzo (sensazione di magia). Nell'istante dell'assestamento: un anello di impulso di luce blu si espande dal bordo della carta (un «clac»),
//   si accende la retroilluminazione dietro la carta, la luce principale del palco va dal buio alla luce; 8f dopo una banda obliqua sheen passa una volta (ritagliata negli angoli arrotondati, Q4).
//
// Tabella dei tempi (30fps, in tutto 156f):
//   0–9     la stella lampeggia (9f, accensione progressiva 2.5f → lieve lampo → collasso, ruota di 90°); il palco si scurisce lasciando solo un po' di luce fredda
//   9–57    volo 48f: slow-in 7f → sparo → arco con decelerazione; CameraMotionBlur avvolge solo il segmento di volo
//   57      arresto secco; impulso di luce 57–79, retroilluminazione e luce del palco si accendono 53–85
//   65–91   lo sheen passa una volta (26f)
//   62–100  testo a destra: sopratitolo con spaziatura che si stringe 63 → le due righe del titolo salgono 67/74 → testo secondario parola per parola 86
//   104–156 hold: la retroilluminazione respira lentissimamente, il pulviscolo deriva, gli ultimi ~1.7s sono un poster d'invito completo
import React, { useId } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, CameraMotionBlur } from 'os-engine';
import { EASE, FONT, ramp } from '../../_fixtures/Polish';
import { Dust, LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

const L = LOOKS.midnight;

const CARD_W = 380;
const CARD_H = 540;
// Asse diagonale (direzione della diagonale della carta stessa, normalizzata)
const AX = CARD_W / Math.hypot(CARD_W, CARD_H);
const AY = CARD_H / Math.hypot(CARD_W, CARD_H);

// — Linea temporale (30fps / 156 fotogrammi) —
export const MAGICIAN_CARD_FLOURISH_DURATION = 156;
const TAKEOFF = 9; // La carta decolla solo dopo l'effetto di luce di apertura di 0.3s (9f)
const FLASH_END = 12; // La coda del lampo sparisce del tutto (il collasso si trascina per altri 3 fotogrammi)
const FLIGHT = 48; // Numero di fotogrammi di volo
const LAND = TAKEOFF + FLIGHT; // f=57 arresto secco
const SHEEN_START = LAND + 8; // Dopo 8 fotogrammi di stabilità dell'arresto parte lo sheen
const SHEEN_DUR = 26; // Durata dello sheen (una sola volta)
const TURNS = 13; // Numero totale di giri in volo (intero → nell'istante dell'arresto è esattamente di fronte alla camera)
const FINAL_SCALE = 1.72; // Stato finale: altezza della carta 540×1.72≈929 ≈ 86% dell'altezza del quadro
const CX = 700; // Punto di atterraggio (= punto del lampo)
const CY = 540;
const TEXT_X = 1130; // Bordo sinistro del testo a destra

// Fronte della carta: coordinate di design 380×540; l'esterno è impaginato con ×FINAL_SCALE e poi rasterizzato con zoom (il fotogramma di arresto è nitido per natura, Q2)
const CardFace: React.FC<{ theta: number }> = ({ theta }) => {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  // Lamina olografica: la tinta scorre con l'angolo di rotazione (luce che scorre in volo, dopo l'arresto theta è congelato → ferma)
  const holo = (theta * 0.9) % 360;
  return (
    <div style={{
      width: CARD_W, height: CARD_H, borderRadius: 24, boxSizing: 'border-box', padding: '22px 24px 24px',
      position: 'relative', overflow: 'hidden', fontFamily: FONT.sans, color: L.ink,
      background: 'linear-gradient(165deg, #16244a 0%, #0d1631 46%, #080d20 100%)',
      boxShadow: 'inset 0 0 0 1px rgba(170,200,255,0.16), inset 0 1px 0 rgba(255,255,255,0.22)',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Lamina olografica: solo una pennellata sopra l'area dello stemma, sovrapposizione screen */}
      <div style={{
        position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: 0.28,
        background: `conic-gradient(from ${holo}deg at 50% 40%, rgba(91,140,255,0.0), rgba(62,230,208,0.5), rgba(91,140,255,0.0), rgba(167,139,250,0.45), rgba(91,140,255,0.0))`,
        WebkitMaskImage: 'radial-gradient(ellipse 70% 46% at 50% 40%, #000 0%, transparent 75%)',
      }} />
      {/* Riga del brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
        <ShotcraftMark size={22} tone="dark" />
        <div style={{ fontFamily: BRAND.font, fontSize: 14, fontWeight: 700, letterSpacing: '0.03em' }}>{BRAND.name}</div>
        <div style={{ marginLeft: 'auto', fontFamily: FONT.mono, fontSize: 11, color: L.ink2, letterSpacing: '0.04em' }}>SC 01 · TAKE 01</div>
      </div>
      {/* Stemma: anello sottile concentrico + linee ad ago incrociate (il «fossile» della stella di apertura) + logo di video-shotcraft (il logo stesso non ha luce aggiunta, l'alone dietro è la luce del palco) */}
      <div style={{ flex: 1, position: 'relative' }}>
        <svg viewBox="-190 -150 380 300" width={332} height={262} style={{ position: 'absolute', left: 0, top: 6 }}>
          <defs>
            <radialGradient id={`halo${gid}`}>
              <stop offset="0" stopColor="#5b8cff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#5b8cff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`ray${gid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#bcd4ff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#5b8cff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle r={130} fill={`url(#halo${gid})`} />
          {/* Anello e linee ad ago partono dal bordo esterno del logo (≈56 unità) verso l'esterno: il logo è un riquadro con apertura, le linee non devono attraversare l'apertura */}
          {[68, 94, 120].map((r, i) => (
            <circle key={r} r={r} fill="none" stroke={`rgba(170,200,255,${0.18 - i * 0.04})`} strokeWidth={0.8} />
          ))}
          {[-38, 52, 142, 232].map((d, i) => (
            <path key={d} transform={`rotate(${d})`} d={`M 62 -0.9 L ${i % 2 ? 110 : 180} 0 L 62 0.9 Z`} fill={`url(#ray${gid})`} />
          ))}
        </svg>
        {/* Il logo poggia sul centro dello svg (svg 332×262 @ top 6, l'origine del viewBox è al centro → centro dello schermo (166, 137)) */}
        <ShotcraftMark size={112} tone="dark" style={{ position: 'absolute', left: 166 - 56, top: 6 + 131 - 56 }} />
      </div>
      {/* Titolo */}
      <div style={{ position: 'relative' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: L.accent, marginBottom: 8 }}>PREMIERE · REEL 01</div>
        <div style={{ fontSize: 58, fontWeight: 760, letterSpacing: '-0.045em', lineHeight: 0.92 }}>Launch</div>
        <div style={{ fontSize: 58, fontWeight: 300, letterSpacing: '-0.04em', lineHeight: 0.98, color: '#c9d6f5' }}>Film</div>
      </div>
      {/* Riga del talloncino in basso */}
      <div style={{
        position: 'relative', display: 'flex', alignItems: 'center', marginTop: 18, paddingTop: 12,
        borderTop: '1px dashed rgba(170,200,255,0.22)', fontFamily: FONT.mono, fontSize: 11, color: L.ink2, letterSpacing: '0.06em',
      }}>
        <span>ADMIT ONE</span>
        <span style={{ marginLeft: 'auto' }}>1920×1080 · 30 FPS</span>
      </div>
    </div>
  );
};

// Retro della carta: blu navy profondo + sottile stemma + logo di video-shotcraft al centro
const CardBack: React.FC = () => (
  <div style={{
    position: 'absolute', inset: 0, borderRadius: 24, overflow: 'hidden',
    background: 'linear-gradient(160deg, #1b2a55 0%, #101a3a 55%, #0a1028 100%)',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.18)',
  }}>
    <div style={{
      position: 'absolute', inset: 0,
      background:
        'repeating-linear-gradient(45deg, rgba(150,180,255,0.07) 0 1px, transparent 1px 12px), ' +
        'repeating-linear-gradient(-45deg, rgba(150,180,255,0.07) 0 1px, transparent 1px 12px)',
    }} />
    <div style={{
      position: 'absolute', inset: 22, borderRadius: 14, boxShadow: 'inset 0 0 0 1px rgba(200,215,255,0.24)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <ShotcraftMark size={120} tone="dark" />
    </div>
  </div>
);

// — Stella di apertura (forma convergita giro dopo giro sull'immagine di riferimento dell'utente IMG_2505, mantenuta) —
// Raggi aghiformi diagonali a X (asse lungo 840 / asse corto 420) + puntino luminoso centrale + alone blu + spine radiali corte; ruota di 90° in 9f.
const SpawnFlash: React.FC<{ f: number }> = ({ f }) => {
  const SPIKE_ID = `mcf-needle-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (f > FLASH_END) return null;
  const grow = interpolate(f, [0, 2.5], [0.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
  const shrink = interpolate(f, [6, TAKEOFF, FLASH_END], [1, 0.3, 0.05], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) });
  const s = grow * shrink;
  const flicker = 0.94 + 0.06 * (0.5 + 0.5 * Math.sin(f * 1.9) * Math.sin(f * 0.83 + 1.7));
  const opacity = interpolate(f, [0, 1.5, 6, FLASH_END], [0.35, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) * flicker;
  const rot = interpolate(f, [0, FLASH_END], [0, 90], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  const needle = (deg: number, len: number, w0: number) => (
    <g key={`${deg}-${len}-${w0}`} transform={`rotate(${deg})`}>
      <path d={`M 0 ${-w0 / 2} L ${len} 0 L 0 ${w0 / 2} Z`} fill={`url(#${SPIKE_ID})`} />
      <path d={`M 0 ${-w0 / 2} L ${len} 0 L 0 ${w0 / 2} Z`} fill={`url(#${SPIKE_ID})`} transform="scale(-1,1)" />
    </g>
  );
  return (
    <div style={{ position: 'absolute', left: CX, top: CY, width: 0, height: 0, transform: `scale(${s})`, opacity, pointerEvents: 'none' }}>
      <div style={{
        position: 'absolute', left: -13, top: -13, width: 26, height: 26, borderRadius: 13,
        background: 'radial-gradient(circle, #ffffff 0%, rgba(225,245,255,0.95) 45%, rgba(140,215,255,0) 80%)', filter: 'blur(0.6px)',
      }} />
      <div style={{
        position: 'absolute', left: -70, top: -70, width: 140, height: 140, borderRadius: 70,
        background: 'radial-gradient(circle, rgba(90,175,255,0.75) 0%, rgba(50,130,245,0.35) 45%, rgba(40,110,235,0) 75%)', filter: 'blur(4px)',
      }} />
      <svg width={260} height={260} viewBox="-130 -130 260 260" style={{ position: 'absolute', left: -130, top: -130, transform: `rotate(${-rot * 0.6}deg)` }}>
        {[15, 52, 88, 123, 160, 197, 231, 268, 305, 341].map((deg, i) => {
          const ln = 46 + ((i * 37) % 3) * 16;
          return (
            <g key={deg} transform={`rotate(${deg})`} opacity={0.75}>
              <path d={`M 8 -1.1 L ${ln} 0 L 8 1.1 Z`} fill="rgba(150,210,255,0.85)" filter="blur(0.8px)" />
            </g>
          );
        })}
      </svg>
      <svg width={3200} height={3200} viewBox="-1600 -1600 3200 3200" style={{ position: 'absolute', left: -1600, top: -1600, transform: `rotate(${rot}deg)` }}>
        <defs>
          <linearGradient id={SPIKE_ID} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#eaf6ff" stopOpacity="1" />
            <stop offset="0.05" stopColor="#8cc8ff" stopOpacity="0.95" />
            <stop offset="0.3" stopColor="#3f9bff" stopOpacity="0.88" />
            <stop offset="0.62" stopColor="#2277f2" stopOpacity="0.6" />
            <stop offset="0.88" stopColor="#1b64e0" stopOpacity="0.25" />
            <stop offset="1" stopColor="#1a5fd8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g filter="blur(7px)" opacity={0.75}>{needle(-38, 826, 26)}</g>
        <g filter="blur(1.8px)">{needle(-38, 840, 8)}</g>
        {needle(-38, 819, 3)}
        <g filter="blur(5px)" opacity={0.75}>{needle(52, 413, 20)}</g>
        <g filter="blur(1.5px)">{needle(52, 420, 6.5)}</g>
        {needle(52, 410, 2.6)}
      </svg>
    </div>
  );
};

// Stato del volo (funzione pura del fotogramma; dopo l'arresto tEff=1 congelato del tutto)
const flight = (f: number) => {
  const tEff = Math.min(1, Math.max(0, (f - TAKEOFF) / FLIGHT));
  // Rotazione: nel primo 40% quasi uniforme e velocissima, poi smorzamento con potenza 2.4; spinP(1)=1 → giri interi → arresto di fronte
  const spinP = tEff < 0.4 ? tEff * 1.55 : 0.62 + 0.38 * (1 - Math.pow(1 - (tEff - 0.4) / 0.6, 2.4));
  const theta = TURNS * 360 * Math.min(1, spinP);
  // Corsa: slow-in (primo 14% del tempo il 6% della corsa) → sparo → decelerazione cubic ease-out
  const tp = tEff < 0.14 ? 0.06 * (tEff / 0.14) ** 2 : 0.06 + 0.94 * (1 - Math.pow(1 - (tEff - 0.14) / 0.86, 3));
  // Arco: parte dal punto di atterraggio, oscilla in alto a destra (passando per la posizione del futuro testo) e poi rientra nel punto di atterraggio
  const arc = Math.sin(tp * Math.PI);
  const cx = CX + arc * 470;
  const cy = CY - arc * 230;
  // Profondità: vera prospettiva scale=F/(F+z), z passa da lontanissimo a 0
  const FOCAL = 900;
  const z = 14000 * (1 - tp);
  const scale = FINAL_SCALE * (FOCAL / (FOCAL + z));
  return { tEff, theta, cx, cy, scale };
};

const Card: React.FC = () => {
  const f = useCurrentFrame();
  const { theta, cx, cy, scale } = flight(f);
  const facingBack = Math.cos((theta * Math.PI) / 180) < 0;
  const sheenP = ramp(f, SHEEN_START, SHEEN_DUR, EASE.smooth);
  const sheenOn = f >= SHEEN_START && f <= SHEEN_START + SHEEN_DUR;
  const W = CARD_W * FINAL_SCALE;
  const H = CARD_H * FINAL_SCALE;
  const R = 24 * FINAL_SCALE;
  const landed = f >= LAND;
  const sin = Math.sin((theta * Math.PI) / 180);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', left: cx - W / 2, top: cy - H / 2, width: W, height: H,
        transform: `scale(${scale / FINAL_SCALE})`, transformOrigin: '50% 50%', opacity: f >= TAKEOFF ? 1 : 0,
      }}>
        <div style={{
          width: '100%', height: '100%', position: 'relative', borderRadius: R,
          transform: `perspective(${1300 * FINAL_SCALE}px) rotate3d(${AX}, ${AY}, 0, ${theta}deg)`, transformOrigin: '50% 50%',
          // Dopo l'arresto: due strati di ombra scura con tinta + un anello di luce di contorno blu leggerissima
          boxShadow: landed
            ? `0 40px 90px -20px rgba(0,2,10,0.9), 0 12px 30px rgba(0,2,10,0.6), 0 0 0 1px rgba(140,175,255,0.18), 0 0 80px ${alpha(L.accent, 0.22)}`
            : `0 0 70px ${alpha(L.accent, 0.55)}, 0 0 0 1px rgba(160,195,255,0.35)`, // In volo: la carta porta ancora la luce di quando è stata fatta apparire (trascinata dal motion blur in una coda di luce)
        }}>
          <div style={{ position: 'absolute', inset: 0, zoom: FINAL_SCALE }}>
            <CardFace theta={theta} />
            <div style={{ opacity: facingBack ? 1 : 0, position: 'absolute', inset: 0 }}><CardBack /></div>
          </div>
          {/* Luce laterale dinamica durante la rotazione (aderente alla faccia della carta); dopo l'arresto si congela con theta */}
          <div style={{
            position: 'absolute', inset: 0, borderRadius: R, pointerEvents: 'none', mixBlendMode: 'screen',
            background: `linear-gradient(${115 + sin * 30}deg, rgba(255,255,255,0) 30%, rgba(200,220,255,${0.08 + 0.16 * Math.abs(sin)}) 50%, rgba(255,255,255,0) 70%)`,
          }} />
          {/* Sheen una tantum dopo l'arresto: banda obliqua di riflesso da sinistra → destra (ritagliata negli angoli arrotondati, Q4) */}
          {sheenOn && (
            <div style={{ position: 'absolute', inset: 0, borderRadius: R, overflow: 'hidden', pointerEvents: 'none' }}>
              <div style={{
                position: 'absolute', top: '-45%', bottom: '-45%', left: `${-70 + sheenP * 215}%`, width: '34%', transform: 'rotate(16deg)',
                background: 'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(210,225,255,0.10) 35%, rgba(235,242,255,0.34) 50%, rgba(210,225,255,0.10) 65%, rgba(255,255,255,0) 100%)',
                mixBlendMode: 'screen',
              }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Impulso di luce all'assestamento: una cornice ad angoli arrotondati della stessa forma della carta si espande dal bordo della carta e sfuma (una volta)
const LandPulse: React.FC = () => {
  const f = useCurrentFrame();
  if (f < LAND || f > LAND + 24) return null;
  const p = ramp(f, LAND, 22, EASE.out);
  const W = CARD_W * FINAL_SCALE;
  const H = CARD_H * FINAL_SCALE;
  const grow = 1 + p * 0.14;
  return (
    <div style={{
      position: 'absolute', left: CX - W / 2, top: CY - H / 2, width: W, height: H, borderRadius: 24 * FINAL_SCALE,
      transform: `scale(${grow})`, opacity: (1 - p) * 0.9, pointerEvents: 'none',
      boxShadow: `0 0 0 ${(2.5 - p * 1.5).toFixed(2)}px ${alpha('#9cc0ff', 0.9)}, 0 0 40px ${alpha(L.accent, 0.7)}, inset 0 0 40px ${alpha(L.accent, 0.35)}`,
    }} />
  );
};

// Testo a destra: compare solo dopo l'arresto (sopratitolo con spaziatura che si stringe → le due righe del titolo salgono → testo secondario parola per parola)
const Copy: React.FC = () => {
  const f = useCurrentFrame();
  const rule = ramp(f, 62, 22, EASE.snappy);
  return (
    <div style={{ position: 'absolute', left: TEXT_X, top: 300, width: 700, color: L.ink }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 34 }}>
        <div style={{ width: 56 * rule, height: 2, background: L.accent, boxShadow: `0 0 12px ${alpha(L.accent, 0.8)}` }} />
        <TextReveal text="NOW SHOWING" variant="track" start={63} each={20} gap={0.8}
          style={{ ...type(TYPE_LABEL, 700, { caps: true }), letterSpacing: '0.26em', color: L.accent }} />
      </div>
      <div style={{ ...type(132, 780), color: L.ink }}>
        <TextReveal text={'Craft\nthe shot.'} by="line" variant="rise" start={67} each={22} gap={7} />
      </div>
      <div style={{ ...type(36, 420), color: L.ink2, marginTop: 40, maxWidth: 600, lineHeight: 1.38, letterSpacing: '-0.01em' }}>
        <TextReveal text={'Cinematic product videos,\ncrafted by your agent.'} by="word" variant="blur" start={86} each={16} gap={1.6} />
      </div>
    </div>
  );
};
const TYPE_LABEL = 24;

export const MagicianCardFlourish: React.FC = () => {
  const f = useCurrentFrame();
  const moving = f >= TAKEOFF && f <= LAND;
  // Luce del palco: scurita durante il lampo (perché la stella sia l'unica fonte di luce), si accende intorno all'assestamento, nell'hold respira lentissimamente
  const lit = ramp(f, LAND - 6, 30, EASE.out);
  const back = lit * (1 + 0.06 * Math.sin((f - LAND) / 16));
  return (
    <AbsoluteFill style={{ background: L.bg[2] }}>
      <Stage look={L} keyLight={{ x: CX / 1920, y: 0.1 }} fill={null} intensity={0.25 + 0.75 * lit} vignette={0.6}>
        {/* Retroilluminazione dietro la carta: una massa di luce blu che si accende dopo l'assestamento */}
        <div style={{
          position: 'absolute', left: CX - 620, top: CY - 560, width: 1240, height: 1120, opacity: back,
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.light, 0.38)} 0%, ${alpha(L.light, 0.1)} 42%, ${alpha(L.light, 0)} 70%)`,
        }} />
        <Dust look={L} count={26} seed={7} drift={0.22} opacity={0.35 + 0.35 * lit} />
      </Stage>
      {moving ? (
        <CameraMotionBlur shutterAngle={150} samples={7}>
          <Card />
        </CameraMotionBlur>
      ) : (
        <Card />
      )}
      <LandPulse />
      <Copy />
      {/* Lo strato del lampo è indipendente da CameraMotionBlur (la rotazione dei raggi aghiformi sottili verrebbe scomposta dal campionamento in copie a strisce) */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <SpawnFlash f={f} />
      </div>
    </AbsoluteFill>
  );
};
