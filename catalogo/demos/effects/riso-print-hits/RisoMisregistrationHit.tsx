// Fotogramma d'urto con errore di registro di stampa (riso-misregistration-hit) — nell'istante in cui il titolo si schianta e si ferma si spacca in due «matrici» monocolore
// (mix-blend-mode: multiply sovrapposto alla carta), come se la stampa riso non avesse allineato le matrici; le due matrici sfasate in direzioni opposte (x prevalente, y in piccola quantità)
// con oscillazione che decade offset = A·cos(ωt)·exp(-t/τ) trema due volte, al fotogramma 72 con uno schiocco torna a registro con taglio netto, con un impulso di scale di 4f a chiudere.
//
// Seconda rielaborazione (poster di spettacolo riso a due colori · rosa fluorescente × blu):
// - Colori custom: carta di giornale riciclata #f3eee2 + due inchiostri riso — rosa fluorescente FLUO #ff4fa3 e blu BLUE #1f5fc4.
//   Quando le due matrici vanno a registro con multiply si sovrappongono in un inchiostro viola scuro (lo stesso glifo con due matrici coincidenti), quando sono sfasate si hanno bordi colorati, rosa da un lato e blu dall'altro — la classica sbavatura riso.
// - Impaginazione: poster con griglia svizzera (il poster promozionale riso di video-shotcraft). Due righe di grotesque da 300px allineate a sinistra «CRAFT IT / LOUD.» sopra
//   un grande sole a punti di mezzatinta sulla destra (matrice rosa, il diametro dei punti diminuisce con la distanza dal centro = vera mezzatinta), in alto la marca di registro, in basso informazioni sui punti di forza su tre colonne (matrice blu). Solo le due matrici del titolo si sfasano,
//   gli elementi di sfondo restano a registro (se l'intera immagine si spacca si legge come un guasto e non come stampa).
// - Ritmo: in apertura il sole è come stampato sulla carta da un rullo d'inchiostro (passata dall'alto verso il basso 0–16f), la barra informativa si posa sfalsata → il titolo si schianta con ease-in in 8f
//   → nello stesso fotogramma del colpo la matrice si spacca + un contraccolpo dell'1.2% dell'intera pagina → 44f di oscillazione che decade → a 72f taglio netto a registro + cala il sigillo circolare «ON REGISTER»
//   (al centro del sigillo c'è il marchio Jingke in versione monocolore — BRAND.md prescrive la versione mono per la stampa monocolore, la matrice blu lo stampa in un colore)
//   → 44f di hold pulito (zoom-in lentissimo).
//
// Tabella dei tempi (30fps, in tutto 120f):
//   0–18    preparazione: carta e marca di registro già al fotogramma 1; il rullo d'inchiostro passa sul sole 0–16f; la barra informativa in basso sale sfalsata a 4–18f
//   20–28   azione principale: il titolo si schianta da fuori campo a destra con ease-in(cubic) (blur direzionale di velocità), colpo a segno a 28f
//   28–71   onda residua: le due matrici oscillano con decadimento in direzioni opposte (periodo 18f, τ 60f, prima di 72f resta ancora un residuo di ~11px per matrice singola)
//   72–76   registro: taglio netto a zero + 4f scale 1.03→1; il sigillo circolare cala a 72f (scale 1.5→1, 4f)
//   76–120  hold 44f: camera con zoom-in lentissimo smooth 1.000→1.012 (convergenza in ~110f), nella coda i fotogrammi sono quasi identici
import React from 'react';
import { useCurrentFrame } from 'os-engine';
import { EASE, FONT, Grain, SpeedBlur, Vignette, bezier, mix, ramp, velocity } from '../../_fixtures/Polish';
import { MARK_PATHS } from '../../_fixtures/Brand';

export const RISO_MISREGISTRATION_HIT_DURATION = 120;

const HIT = 28; // Fotogramma del colpo a segno all'arresto
const SNAP = 72; // Fotogramma in cui le matrici coincidono a registro
const AX = 20; // Ampiezza dello sfasamento x per matrice singola (le due matrici in direzioni opposte → separazione totale ~40px; percepibile solo con caratteri grandi da 300px)
const AY = 8; // Ampiezza dello sfasamento y per matrice singola (piccola, sembra di più una matrice non allineata)
const OMEGA = (2 * Math.PI) / 18; // Periodo di oscillazione 18f, due volte e mezza in 44f
const TAU = 60; // Decadimento lento: prima del fotogramma 72 resta ancora un residuo visibile, azzerato con uno «schiocco» da un taglio netto

const PAPER = '#f3eee2'; // Carta di giornale riciclata
const FLUO = '#ff4fa3'; // Matrice riso rosa fluorescente
const BLUE = '#1f5fc4'; // Matrice riso blu
const inCubic = bezier(0.55, 0.055, 0.675, 0.19);
const SANS = FONT.sans;

// Matrice monocolore: stesso glifo, colore regolabile, sfasabile, sovrapposta alla carta con multiply
const Plate: React.FC<{ color: string; dx: number; dy: number; scale?: number }> = ({ color, dx, dy, scale = 1 }) => (
  <div style={{
    position: 'absolute', left: 120, top: 250,
    transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${scale})`, transformOrigin: '30% 60%',
    mixBlendMode: 'multiply', color, fontFamily: SANS, fontWeight: 900, fontSize: 300, lineHeight: 0.84,
    letterSpacing: '-0.045em', whiteSpace: 'nowrap',
  }}>
    {/* Con una crenatura di −0.045em i tratti orizzontali superiori di F e T si toccano esattamente, l'antialiasing lascia una sottile fessura — dopo la F si stringe ancora di 0.01em perché i due tratti si sovrappongano */}
    <div>CRA<span style={{ marginRight: '-0.01em' }}>F</span>T IT</div>
    <div>LOUD.</div>
  </div>
);

// Sole a punti di mezzatinta: matrice rosa, punti disposti a griglia, il diametro dei punti diminuisce con la distanza dal centro (vera mezzatinta, non una griglia di punti uguali)
const SUN_R = 372;
const SUN_STEP = 22;
const SUN_DOTS = (() => {
  const out: { x: number; y: number; r: number }[] = [];
  const n = Math.ceil(SUN_R / SUN_STEP);
  for (let iy = -n; iy <= n; iy++) {
    for (let ix = -n; ix <= n; ix++) {
      // Angolo di retino 45°: le righe dispari sfalsate di mezza cella
      const x = ix * SUN_STEP + (iy % 2 ? SUN_STEP / 2 : 0);
      const y = iy * SUN_STEP * 0.866;
      const d = Math.hypot(x, y) / SUN_R;
      if (d > 1) continue;
      const tone = 1 - Math.pow(d, 2.4); // Pieno al centro, il diametro dei punti ai bordi si riduce a 0 (il contorno è un cerchio, non l'esagono della griglia)
      const r = (SUN_STEP / 2) * 1.1 * Math.sqrt(tone);
      if (r > 0.9) out.push({ x, y, r });
    }
  }
  return out;
})();

const Sun: React.FC<{ reveal: number }> = ({ reveal }) => (
  <svg width={SUN_R * 2 + 40} height={SUN_R * 2 + 40} viewBox={`${-SUN_R - 20} ${-SUN_R - 20} ${SUN_R * 2 + 40} ${SUN_R * 2 + 40}`}
    style={{
      position: 'absolute', left: 1090, top: 108, mixBlendMode: 'multiply',
      // Passata del rullo d'inchiostro: maschera a bordo netto dall'alto verso il basso (la stampa passa una volta sola, non è una dissolvenza in entrata)
      clipPath: `inset(0 0 ${((1 - reveal) * 100).toFixed(2)}% 0)`,
    }}>
    <g fill={FLUO}>
      {SUN_DOTS.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}
    </g>
  </svg>
);

// Croce di registro (segno di allineamento di stampa): ancoraggio fisso della scenografia
const RegMark: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <svg width={40} height={40} viewBox="0 0 40 40" style={{ position: 'absolute', left: x - 20, top: y - 20, mixBlendMode: 'multiply' }}>
    <g fill="none" stroke={BLUE} strokeWidth={1.6} opacity={0.75}>
      <circle cx={20} cy={20} r={9} />
      <path d="M20 1 V39 M1 20 H39" />
    </g>
  </svg>
);

// Sigillo circolare: «ON REGISTER» che cala nel fotogramma del registro (matrice blu, testo ad anello + marchio Jingke monocromo al centro; il marchio ruota di nuovo indietro di 14° per restare dritto)
const Stamp: React.FC<{ s: number; o: number }> = ({ s, o }) => (
  <svg width={300} height={300} viewBox="-130 -130 260 260"
    style={{ position: 'absolute', left: 1480, top: 500, mixBlendMode: 'multiply', opacity: o, transform: `rotate(-14deg) scale(${s.toFixed(4)})` }}>
    <defs>
      <path id="rmh-ring" d="M -88 0 A 88 88 0 1 1 88 0 A 88 88 0 1 1 -88 0" />
    </defs>
    <g fill="none" stroke={BLUE} strokeWidth={5}>
      <circle r={122} />
      <circle r={66} strokeWidth={3} />
    </g>
    <text fill={BLUE} style={{ fontFamily: FONT.mono, fontSize: 28, fontWeight: 700 }}>
      <textPath href="#rmh-ring" textLength={540} lengthAdjust="spacing">ON REGISTER ✶ SHOTCRAFT ✶</textPath>
    </text>
    {/* Riquadro del contenuto del marchio x16–120 / y16–112, centro (68,64); ridotto a ~66px di larghezza e messo nel cerchio interno r66 */}
    <g transform="rotate(14) scale(0.64) translate(-68 -64)" fill={BLUE}>
      <path d={MARK_PATHS.frame} />
      <path d={MARK_PATHS.cut} />
    </g>
  </svg>
);

// Spostamento d'ingresso con schianto: 1700px fuori campo a destra → 0, 8f ease-in(cubic) (arresto in accelerazione)
const slideAt = (f: number) => mix(1700, 0, ramp(f, 20, HIT - 20, inCubic));

export const RisoMisregistrationHit: React.FC = () => {
  const frame = useCurrentFrame();

  const split = frame >= HIT && frame < SNAP;
  const slideX = frame < HIT ? slideAt(frame) : 0;
  const vx = frame >= 20 && frame < HIT ? velocity(slideAt, frame) : 0;

  // Inviluppo dell'oscillazione dello sfasamento: t dal colpo, coseno che decade; fotogramma 72 taglio netto a zero
  const t = frame - HIT;
  const m = split ? Math.cos(OMEGA * t) * Math.exp(-t / TAU) : 0;
  const dx = AX * m;
  const dy = AY * m;

  // Impulso di registro: da 72f 4f scale 1.03 → 1
  const pulse = frame >= SNAP && frame < SNAP + 4 ? 1 + 0.03 * (1 - (frame - SNAP) / 4) : 1;
  // Contraccolpo del colpo a segno: l'intera pagina 1.2% in un fotogramma, ricaduta esponenziale (fuori dalla finestra di 10f esattamente 1)
  const th = frame - HIT;
  const kick = th >= 0 && th < 10 ? 1 + 0.012 * Math.exp(-th / 2.5) : 1;
  // Camera: zoom-in lentissimo smooth, convergenza in 110f
  const cam = 1 + 0.012 * ramp(frame, 0, 110, EASE.smooth);

  // Sigillo circolare: cala a 72f, in 4f da 1.5 a 1 (ease-out), poi fermo
  const sp = ramp(frame, SNAP, 4, EASE.out);
  const stampS = frame < SNAP ? 1.5 : mix(1.5, 1, sp);
  const stampO = frame < SNAP ? 0 : Math.min(1, sp * 2.5);

  const sunReveal = ramp(frame, 0, 16, EASE.swift);
  const info = (i: number) => {
    const p = ramp(frame, 4 + i * 4, 14, EASE.snappy);
    return { opacity: p, transform: `translateY(${((1 - p) * 26).toFixed(2)}px)` };
  };

  return (
    <div style={{ width: 1920, height: 1080, background: PAPER, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${(cam * kick).toFixed(5)})`, transformOrigin: '40% 50%' }}>
        {/* Superficie della carta: centro leggermente più luminoso + fibre di carta statiche (multiply) */}
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 72% 70% at 42% 44%, #f8f4ea 0%, #f3eee2 58%, #e8e1d1 100%)' }} />
        <Grain opacity={0.11} step={100000} scale={2.4} freq={0.55} blend="multiply" />

        <Sun reveal={sunReveal} />

        {/* Marca di registro: croci di registro ai quattro angoli + barra superiore (matrice blu) */}
        <RegMark x={64} y={64} />
        <RegMark x={1856} y={64} />
        <RegMark x={64} y={1016} />
        <RegMark x={1856} y={1016} />
        <div style={{
          position: 'absolute', left: 120, right: 120, top: 104, display: 'flex', justifyContent: 'space-between',
          fontFamily: FONT.mono, fontSize: 26, fontWeight: 600, letterSpacing: '0.12em', color: BLUE, mixBlendMode: 'multiply',
          opacity: ramp(frame, 0, 10, EASE.out),
        }}>
          <span>VIDEO-SHOTCRAFT — Nº 07</span>
          <span>TWO-COLOUR RISO · 1 OF 300</span>
        </div>
        <div style={{ position: 'absolute', left: 120, right: 120, top: 150, height: 4, background: BLUE, mixBlendMode: 'multiply', transformOrigin: '0 50%', transform: `scaleX(${ramp(frame, 0, 18, EASE.snappy).toFixed(4)})` }} />

        {/* Informazioni dello spettacolo su tre colonne in basso (matrice blu) */}
        <div style={{ position: 'absolute', left: 120, right: 120, top: 878, height: 4, background: BLUE, mixBlendMode: 'multiply', transformOrigin: '0 50%', transform: `scaleX(${ramp(frame, 2, 18, EASE.snappy).toFixed(4)})` }} />
        <div style={{ position: 'absolute', left: 120, right: 120, top: 906, display: 'grid', gridTemplateColumns: '1.25fr 1fr 1fr', gap: 48, color: BLUE, mixBlendMode: 'multiply' }}>
          {[
            ['SHOT RECIPE CARDS', 'Cinematic product films'],
            ['ONE PROMPT', 'To a finished promo'],
            ['BUILT ON REMOTION', 'For Claude Code & Codex'],
          ].map(([a, b], i) => (
            <div key={i} style={info(i)}>
              <div style={{ fontFamily: SANS, fontSize: 40, fontWeight: 850, letterSpacing: '-0.01em', lineHeight: 1.1 }}>{a}</div>
              <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 450, letterSpacing: '-0.01em', lineHeight: 1.35, marginTop: 6 }}>{b}</div>
            </div>
          ))}
        </div>

        {/* Ingresso con schianto: le due matrici coincidenti (stato a registro) volano orizzontalmente insieme, con motion blur direzionale */}
        {frame >= 20 && frame < HIT && (
          <SpeedBlur vx={vx} amount={0.09} max={34}>
            <div style={{ position: 'absolute', inset: 0, transform: `translateX(${slideX.toFixed(1)}px)` }}>
              <Plate color={FLUO} dx={0} dy={0} />
              <Plate color={BLUE} dx={0} dy={0} />
            </div>
          </SpeedBlur>
        )}

        {/* Sfasamento delle due matrici: la matrice rosa e quella blu si spostano in direzioni opposte, multiply produce la «stampa con doppio contorno»; dopo il registro le due matrici tornano a zero e coincidono in viola scuro */}
        {frame >= HIT && (
          <>
            <Plate color={FLUO} dx={-dx} dy={dy} scale={pulse} />
            <Plate color={BLUE} dx={dx} dy={-dy} scale={pulse} />
          </>
        )}

        <Stamp s={stampS} o={stampO} />
      </div>

      {/* Grana d'inchiostro: un sottile rumore screen dà ai blocchi d'inchiostro i puntini bianchi irregolari tipici del riso (statico) + vignettatura marrone caldo */}
      <Grain opacity={0.2} step={100000} freq={1.25} blend="screen" />
      <Vignette strength={0.13} inner={0.55} color="#5a4a32" />
    </div>
  );
};
