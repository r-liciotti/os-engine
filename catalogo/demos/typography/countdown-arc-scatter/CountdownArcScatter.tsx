// countdown-arc-scatter — numeri del quadrante che scorrono: numeri della stessa dimensione disposti tangenzialmente lungo un grande arco, l'intero quadrante ruota di 96° e si ferma di colpo,
// il "5" si ferma al vertice dell'arco e subito trasla posizionandosi come primo carattere del titolo, gli altri numeri si dissolvono sul posto con blur, il titolo entra parola per parola con blur e dissolvenza, l'ultima parola vira al colore d'accento.
//
// Seconda riedizione (griglia svizzera · strumento di carta):
// - look = paper (carta bianco caldo · inchiostro · vermiglione). Disegnato in 1920×1080 nativo (non più ingrandito da 480×270):
//   raggio del quadrante 700px, centro sotto il quadro (960,1150), vertice dell'arco a y=450, la finestra angolare visibile ±70° fa sì che l'intero arco copra ~70% del quadro;
//   9 numeri Helvetica grassetto 112px tabular, disposti tangenzialmente, come incisi su un enorme strumento di carta.
// - stratificazione del quadrante: all'interno dei numeri una corona di sottili tacche che gira alla stessa velocità del quadrante (una ogni 4°, più lunga in corrispondenza dei numeri) + all'esterno un filetto ad arco fermo e
//   un indicatore di lettura vermiglione (dopo che il quadrante si è dissolto restano sul poster al 35%, il titolo sembra letto dallo strumento);
//   la lancetta vermiglione torna in posizione con una velocità differenziale di 0.35 volte («quadrante vs lancetta»), è l'unico colore d'accento della fase di rotazione.
// - rotazione: prima 5f di carica inversa di 3° (anticipation), poi una spring fisica che ruota di 99°→0° (damping 12 / stiffness 60,
//   ~2° di overshoot visibile e arresto di colpo, come una vera lancetta); nella fase rapida ogni numero riceve un motion blur direzionale in base alla velocità tangenziale.
// - posizionamento: il "5" decolla nello stesso istante in cui il rimbalzo si assesta (senza pausa), 20f di traslazione in-out asimmetrica + ingrandimento 112→150px fino
//   allo slot del primo carattere del titolo; gli altri numeri perdono fuoco e svaniscono sul posto (senza spostamento, per non rubare la scena al "5"), tacche/lancetta escono in sincrono.
// - titolo «5 min to install» 150px, blur e dissolvenza parola per parola (finestre sovrapposte = una frase), l'ultima parola install vira al vermiglione, l'unico
//   evento di colore del video; sotto, una riga di comando mono 34px `$ npx skills add Vincentwei1021/video-shotcraft` (il vero comando di installazione del README) aggiunge un fatto di prodotto.
// - cornice a griglia svizzera: in alto un filetto + a sinistra l'etichetta SETUP TIME / a destra il marchio video-shotcraft, per tutto il tempo 0.6% di zoom-in lentissimo.
//
// Tabella dei tempi (30fps, in tutto 100f):
//   0–5     preparazione: il quadrante è già in quadro (al fotogramma 0 ci sono numeri/tacche), carica inversa di 3°
//   5–34    rotazione: spring 99°→0°, ~24f per superare 0° (≈−2°), ~34f per assestarsi
//   28–44   gli altri numeri / tacche / lancetta perdono fuoco e svaniscono (4f prima del decollo del "5", per fargli strada)
//   32–52   il "5" trasla + si ingrandisce posizionandosi
//   42–66   le tre parole del titolo entrano parola per parola con blur e dissolvenza (il "5" cade dentro una frase che si sta formando); 64–76 install → vermiglione
//   62–78   la riga di comando sale
//   78–100  hold 22f
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, SpeedBlur, ramp, mix } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, springAt } from '../../_fixtures/Look';
import { ShotcraftWordmark } from '../../_fixtures/Brand';

export const COUNTDOWN_ARC_SCATTER_DURATION = 100;

const L = LOOKS.paper;
const GROT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const NUMS = [45, 35, 28, 22, 17, 10, 5, 4, 3]; // Decrescita a passi disuguali = vera scala di valori; il "5" è in i=6
const HERO = 6;
const SP = 24; // Distanza angolare tra numeri adiacenti
const R = 700; // Raggio su cui stanno i numeri
const CX = 960;
const CY = 1150; // Centro: vertice dell'arco y = 450
const NUM_SIZE = 112;
const TITLE_SIZE = 150;
const ARC = 800; // Raggio del filetto ad arco esterno (vertice dell'arco y = 350)
const SLOT_EM = 0.6; // Larghezza fissa dello slot del "5" (em): il 5 in volo è allineato rigorosamente al centro dello slot del titolo
const TITLE_Y = 600;
const WORDS: { text: string; win: [number, number] }[] = [
  { text: 'min', win: [42, 56] },
  { text: 'to', win: [46, 60] },
  { text: 'install', win: [50, 66] },
];
const GAP_EM = 0.24;
// Stima della larghezza totale del titolo (larghezza dei caratteri Helvetica Neue Bold, spaziatura -0.03em): serve solo a centrare l'intera riga
const TITLE_EM = SLOT_EM + GAP_EM * 3 + 1.69 + 0.88 + 2.68;
const TITLE_X0 = CX - (TITLE_EM * TITLE_SIZE) / 2;
const SLOT_CX = TITLE_X0 + (SLOT_EM * TITLE_SIZE) / 2;

// Angolo di rotazione del quadrante: 0–5 carica inversa +3°, da 5 la spring ruota fino a 0 (~2° di overshoot)
const rotAt = (f: number) => {
  const pre = 96 + 3 * ramp(f, 0, 5, EASE.swift);
  if (f <= 5) return pre;
  return 99 * (1 - springAt(f, 5, { damping: 12, stiffness: 60 }));
};
const HAND0 = 32;
const handAt = (f: number) => ramp(f, HAND0, 20, EASE.swift);
const outAt = (f: number) => ramp(f, 28, 16, EASE.swift);

const deg = Math.PI / 180;
const polar = (a: number, r: number) => ({ x: CX + Math.sin(a * deg) * r, y: CY - Math.cos(a * deg) * r });
const windowOp = (pa: number) => Math.min(1, Math.max(0, (70 - Math.abs(pa)) / 22)); // Dissolvenza in entrata e uscita alle due estremità dell'arco in base all'angolo

// Il numero i-esimo: posizione del centro / rotazione propria / opacità / corpo
const numState = (i: number, f: number) => {
  const pa = (i - HERO) * SP + rotAt(f);
  const p = polar(pa, R);
  let { x, y } = p;
  let rSelf = pa;
  let op = windowOp(pa);
  let size = NUM_SIZE;
  if (i === HERO) {
    const h = handAt(f);
    x = mix(x, SLOT_CX, h);
    y = mix(y, TITLE_Y, h);
    rSelf *= 1 - h;
    size = mix(NUM_SIZE, TITLE_SIZE, h);
    op = Math.max(op, h);
  } else {
    op *= 1 - outAt(f);
  }
  return { x, y, rSelf, op, size };
};

const TICKS = Array.from({ length: 61 }, (_, k) => (k - 30) * 4 - 48); // Angolo del quadrante −168°..+72° (copre l'intera rotazione)

export const CountdownArcScatter: React.FC = () => {
  const frame = useCurrentFrame();
  const rot = rotAt(frame);
  const out = outAt(frame);
  const push = 1 + 0.006 * ramp(frame, 0, 100, EASE.smooth);
  const frameIn = ramp(frame, 0, 14, EASE.out);
  const tint = ramp(frame, 64, 12, EASE.swift); // install → vermiglione
  const cmd = ramp(frame, 62, 16, EASE.snappy);

  return (
    <AbsoluteFill>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.3 }} fill={null} vignette={0.14} grain={0.05} />

      {/* Cornice a griglia svizzera: filetto in alto + etichetta */}
      <div style={{ position: 'absolute', left: 120, right: 120, top: 150, height: 1.5, background: alpha(L.ink, 0.5), transform: `scaleX(${frameIn})`, transformOrigin: 'left' }} />
      <div style={{
        position: 'absolute', top: 104, left: 120, fontFamily: GROT, fontSize: 28, fontWeight: 700,
        letterSpacing: '0.14em', color: L.ink, opacity: frameIn,
      }}>
        SETUP TIME
      </div>
      {/* In alto a destra: marchio video-shotcraft (tutto minuscolo), sulla stessa fascia di linea di base dell'etichetta a sinistra */}
      <div style={{ position: 'absolute', top: 104, right: 120, opacity: frameIn }}>
        <ShotcraftWordmark size={28} markScale={1.3} gap={12} tone="light" color={L.ink} />
      </div>

      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: '50% 50%' }}>
        {/* Quadrante: sottili tacche che girano con il quadrante + filetto ad arco fermo + lancetta vermiglione con velocità differenziale di 0.35 volte */}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: 1 - out }}>
          {TICKS.map((a, k) => {
            const pa = a + rot;
            const op = windowOp(pa);
            if (op <= 0) return null;
            const major = ((a % SP) + SP) % SP === 0;
            const p0 = polar(pa, major ? 584 : 600);
            const p1 = polar(pa, 620);
            return (
              <line key={k} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y}
                stroke={L.ink} strokeOpacity={op * (major ? 0.7 : 0.28)} strokeWidth={major ? 3 : 1.5} strokeLinecap="round" />
            );
          })}
          {(() => {
            const a = rot * 0.35;
            const p0 = polar(a, 490), p1 = polar(a, 566);
            return <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke={L.accent} strokeWidth={6} strokeLinecap="round" />;
          })()}
        </svg>

        {/* Filetto ad arco esterno fermo + indicatore di lettura vermiglione: dopo che il quadrante si è dissolto restano sul poster al 35%, come memoria della «lettura dello strumento» */}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: (1 - out * 0.65) * frameIn }}>
          <path
            d={`M ${polar(-70, ARC).x} ${polar(-70, ARC).y} A ${ARC} ${ARC} 0 0 1 ${polar(70, ARC).x} ${polar(70, ARC).y}`}
            fill="none" stroke={alpha(L.ink, 0.3)} strokeWidth={1.5}
          />
          <path d={`M ${CX - 13} ${CY - ARC + 8} L ${CX + 13} ${CY - ARC + 8} L ${CX} ${CY - ARC + 30} Z`} fill={L.accent} />
        </svg>

        {/* Numeri */}
        {NUMS.map((n, i) => {
          const s = numState(i, frame);
          if (s.op <= 0.002) return null;
          const a = numState(i, frame - 0.5);
          const b = numState(i, frame + 0.5);
          const isHero = i === HERO;
          const blurOut = isHero ? 0 : out * 6;
          const B = 360; // Box locale: il motion blur direzionale agisce solo vicino ai numeri
          return (
            <div key={i} style={{ position: 'absolute', left: s.x - B / 2, top: s.y - B / 2, width: B, height: B }}>
              <SpeedBlur vx={b.x - a.x} vy={b.y - a.y} amount={0.16} max={14}>
                <div style={{
                  position: 'absolute', left: B / 2, top: B / 2, width: `${SLOT_EM}em`, textAlign: 'center',
                  fontFamily: GROT, fontWeight: 700, fontSize: s.size, lineHeight: 1, letterSpacing: '-0.03em',
                  fontVariantNumeric: 'tabular-nums', color: L.ink, opacity: s.op,
                  transform: `translate(-50%,-50%) rotate(${s.rSelf.toFixed(3)}deg)`,
                  filter: blurOut > 0.05 ? `blur(${blurOut.toFixed(2)}px)` : undefined,
                  whiteSpace: 'nowrap',
                }}>
                  {n}
                </div>
              </SpeedBlur>
            </div>
          );
        })}

        {/* Titolo: il primo slot è lasciato al "5" che arriva in volo, le altre tre parole entrano parola per parola con blur e dissolvenza */}
        <div style={{
          position: 'absolute', left: TITLE_X0, top: TITLE_Y, transform: 'translateY(-50%)', display: 'flex', alignItems: 'center',
          fontFamily: GROT, fontWeight: 700, fontSize: TITLE_SIZE, lineHeight: 1, letterSpacing: '-0.03em', color: L.ink, whiteSpace: 'nowrap',
        }}>
          <span style={{ display: 'inline-block', width: `${SLOT_EM}em` }} />
          {WORDS.map((w, k) => {
            const p = ramp(frame, w.win[0], w.win[1] - w.win[0], EASE.out);
            const last = k === WORDS.length - 1;
            return (
              <span key={k} style={{
                display: 'inline-block', marginLeft: `${GAP_EM}em`, opacity: p,
                transform: `translateY(${((1 - p) * 0.12).toFixed(3)}em)`,
                filter: p < 0.999 ? `blur(${((1 - p) * 10).toFixed(2)}px)` : undefined,
                color: last ? `color-mix(in srgb, ${L.accent} ${(tint * 100).toFixed(1)}%, ${L.ink})` : undefined,
              }}>
                {w.text}
              </span>
            );
          })}
        </div>

        {/* Riga di comando */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: TITLE_Y + 130, display: 'flex', justifyContent: 'center',
          opacity: cmd, transform: `translateY(${(1 - cmd) * 24}px)`,
        }}>
          <div style={{
            fontFamily: FONT.mono, fontSize: 34, color: L.ink2, letterSpacing: '0.01em', padding: '14px 30px',
            border: `1.5px solid ${alpha(L.ink, 0.18)}`, borderRadius: 12, background: alpha('#ffffff', 0.35),
          }}>
            <span style={{ color: L.accent }}>$</span> npx skills add Vincentwei1021/video-shotcraft
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
