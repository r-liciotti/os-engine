// outline-word-fill — Outline→Solid Fill accensione istantanea della parola vuota
// La parola vuota si contrae rapido-lento da circa 3.2 volte e si posiziona al centro; dietro, un grande cerchio tratteggiato si contrae di continuo da fuori quadro fino a circondare la parola ruotando lentamente, le linee tratteggiate orizzontali ai due lati dal bordo del
// quadro si estendono verso l'interno fino al cerchio («puntamento»); il contorno prima si preriscalda e si illumina, poi la parola piena si accende con taglio netto in un solo fotogramma (senza scansione lenta), un lampo di bagliore e poi si ferma.
//
// Seconda riedizione (HUD da disegno tecnico · accensione bianco incandescente):
// - look = ember (nero caldo · arancio). Riscritto in coordinate native 1920 (non passa più per DesignStage 480×270): Helvetica Neue 220px / 500
//   parola vuota (contorno 2px grigio caldo), cerchio tratteggiato r=410 + anello interno di 72 tacche (una tacca lunga ogni 30°, rotazione lenta inversa) + quattro tacche di registro, le linee tratteggiate orizzontali ai due lati con letture mono
//   «BEFORE 1 week» / «AFTER 4 hrs» — raccontano il «più veloce» come una coppia di dati prima/dopo (a mano una settimana contro un pomeriggio con video-shotcraft per uscire con il video), e il processo di puntamento acquista un contenuto.
// - accensione: al fotogramma 54 taglio netto in parola piena bianco incandescente (#fff5ee), nello stesso fotogramma il cerchio e le linee orizzontali si «agganciano» diventando arancioni, la lettura a destra 4 hrs diventa arancione;
//   il bagliore (due strati bianco + arancio) decade in 8f; un anello d'urto si espande dal bordo del cerchio e si dissolve in 14f (una sola volta); la luce principale della scena pulsa in sincrono una volta e poi ricade.
// - la rotazione dell'anello principale si ferma di colpo nell'istante dell'accensione («aggancio»), l'anello interno di tacche continua a ruotare lentamente in senso inverso.
// - curve: la parola si contrae in 11f (EASE.snappy, sfocatura istantanea in base alla velocità di scala), il cerchio si contrae lentamente in 44f (EASE.out, il respiro più lento di tutto il video),
//   il contrasto lento/veloce è il ritmo di questa scheda; le linee orizzontali si estendono con ease-out in 18f e si fermano a 28px oltre il bordo del cerchio.
// - la parola vuota deve usare un font statico (Helvetica Neue): i glifi dei font variabili SF hanno contorni sovrapposti all'interno, e text-stroke traccerebbe le linee di sovrapposizione interne di a/e.
//
// Tabella dei tempi (30fps, in tutto 90f):
//   0–2    luce di scena e pulviscolo già presenti (il fotogramma 1 non è vuoto)
//   2–13   parola vuota si contrae 3.2→1 (2–8 dissolvenza in entrata)
//   8–52   cerchio tratteggiato 2.8→1 si contrae lentamente + ruota (8–18 dissolvenza in entrata)
//   28–46  le linee tratteggiate orizzontali ai due lati si estendono, le letture entrano in dissolvenza
//   44–53  preriscaldamento del contorno: grigio caldo → arancio-bianco luminoso
//   54     accensione con taglio netto + aggancio (l'anello principale si ferma); 54–62 decadimento del bagliore; 54–68 anello d'urto
//   56–70  sopra-titolo / riga secondaria salgono dentro il cerchio
//   70–90  hold 20f (avanzamento lentissimo 1.5%)
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, mix, ramp } from '../../_fixtures/Polish';
import { Dust, LOOKS, Stage, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const OUTLINE_WORD_FILL_DURATION = 90; // 3.0s @30fps

const L = LOOKS.ember;
const CX = 960;
const CY = 540;
const R = 410; // Raggio del cerchio tratteggiato
const WORD = 'Faster';
const SIZE = 220;
const POP = 54; // Fotogramma di accensione con taglio netto
const STATIC_SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

const lerpColor = (a: [number, number, number], b: [number, number, number], t: number) =>
  `rgb(${Math.round(mix(a[0], b[0], t))},${Math.round(mix(a[1], b[1], t))},${Math.round(mix(a[2], b[2], t))})`;
const GREY: [number, number, number] = [138, 118, 104]; // Contorno grigio caldo / linee da disegno tecnico
const HOT: [number, number, number] = [255, 196, 150]; // Arancio-bianco luminoso dopo il preriscaldamento
const ORANGE: [number, number, number] = [255, 107, 44];

const wordScaleAt = (f: number) => mix(3.2, 1, ramp(f, 2, 11, EASE.snappy));

export const OutlineWordFill: React.FC = () => {
  const frame = useCurrentFrame();

  const born = ramp(frame, 2, 6, EASE.out);
  const ws = wordScaleAt(frame);
  const zoomBlur = Math.min(6, Math.abs(wordScaleAt(frame + 0.5) - wordScaleAt(frame - 0.5)) * 9);
  const cin = ramp(frame, 8, 10, EASE.out);
  const shrink = ramp(frame, 8, 44, EASE.out);
  const ext = ramp(frame, 28, 18, EASE.out);
  const warm = ramp(frame, 44, 9, EASE.swift);
  const lit = frame >= POP ? 1 : 0; // Taglio netto: non esiste uno stato intermedio
  const flash = lit * (1 - ramp(frame, POP, 8, EASE.out));
  const lock = lit * (0.55 + 0.45 * flash); // Dopo l'aggancio resta per metà arancione
  const shock = ramp(frame, POP, 14, EASE.out);
  // La rotazione dell'anello principale si «blocca» nell'istante dell'accensione (scivola ancora di 6° e si ferma); l'anello interno di tacche continua a ruotare lentamente in senso inverso, nella fase di hold l'immagine continua a respirare
  const rot = 0.22 * Math.min(frame, POP) + (frame > POP ? 6 * ramp(frame, POP, 14, EASE.out) : 0);
  const rotIn = -0.14 * frame;
  const sub = (d: number) => ramp(frame, 56 + d, 14, EASE.snappy);
  const push = 1 + 0.015 * ramp(frame, 0, OUTLINE_WORD_FILL_DURATION, EASE.swift);

  const strokeC = lerpColor(GREY, HOT, warm);
  const lineC = lit ? lerpColor([150, 120, 100], ORANGE, lock) : lerpColor(GREY, [150, 120, 100], warm);
  const lineEnd = CX - R - 28; // Le linee orizzontali si fermano a 28px oltre il bordo del cerchio

  return (
    <AbsoluteFill style={{ background: L.bg[1] }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.5 }} fill={{ x: 0.5, y: 1.1 }} intensity={0.45 + 0.5 * flash + 0.15 * lit} grain={0.09} vignette={0.6}>
        <Dust look={L} count={22} seed={3} drift={0.12} opacity={0.4} />
      </Stage>

      <AbsoluteFill style={{ transform: `scale(${push.toFixed(5)})` }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Anello d'urto: nell'istante dell'accensione si espande dal bordo del cerchio e si dissolve (una sola volta) */}
          {lit > 0 && shock < 1 && (
            <circle cx={CX} cy={CY} r={R + shock * 160} fill="none" stroke={alpha('#ff8a4c', 0.55 * (1 - shock))} strokeWidth={2 + 10 * (1 - shock)} />
          )}
          <g transform={`translate(${CX} ${CY}) scale(${mix(2.8, 1, shrink).toFixed(5)})`} opacity={cin}>
            {/* Cerchio tratteggiato principale (rotazione) */}
            <g transform={`rotate(${rot.toFixed(3)})`}>
              <circle r={R} fill="none" stroke={lineC} strokeWidth={2} strokeDasharray="22 18" />
              {[0, 90, 180, 270].map((a) => (
                <line key={a} x1={0} y1={-R - 22} x2={0} y2={-R + 10} stroke={lineC} strokeWidth={2.5} strokeLinecap="round" transform={`rotate(${a})`} />
              ))}
            </g>
            {/* Anello interno di tacche (rotazione lenta inversa, luminosità ridotta: livello texture) */}
            <g transform={`rotate(${rotIn.toFixed(3)})`}>
              <circle r={R - 34} fill="none" stroke={lineC} strokeWidth={1} opacity={0.35} />
              {Array.from({ length: 72 }, (_, i) => {
                const major = i % 6 === 0;
                return (
                  <line key={i} x1={0} y1={-(R - 34)} x2={0} y2={-(R - (major ? 58 : 44))} stroke={lineC}
                    strokeWidth={major ? 2 : 1.2} opacity={major ? 0.7 : 0.32} transform={`rotate(${i * 5})`} />
                );
              })}
            </g>
          </g>
          {/* Linee tratteggiate orizzontali ai due lati: dal bordo del quadro si estendono verso l'interno fino oltre il bordo del cerchio */}
          <line x1={0} y1={CY} x2={lineEnd * ext} y2={CY} stroke={lineC} strokeWidth={2} strokeDasharray="14 12" opacity={ext} />
          <line x1={1920} y1={CY} x2={1920 - lineEnd * ext} y2={CY} stroke={lineC} strokeWidth={2} strokeDasharray="14 12" opacity={ext} />
          {/* Punto a mirino all'estremità della linea */}
          <circle cx={lineEnd * ext} cy={CY} r={5} fill={lineC} opacity={ext} />
          <circle cx={1920 - lineEnd * ext} cy={CY} r={5} fill={lineC} opacity={ext} />
        </svg>

        {/* Letture: sopra la linea orizzontale, sinistra = valore vecchio (debole), destra = valore nuovo (diventa arancione all'accensione) */}
        <div style={{ position: 'absolute', left: 120, top: CY - 74, opacity: ext, transform: `translateX(${((1 - ext) * -30).toFixed(2)}px)`, ...type(30, 500, { mono: true }), letterSpacing: '0.12em', color: L.ink3 }}>
          BEFORE <span style={{ color: L.ink2 }}>1 week</span>
        </div>
        <div style={{ position: 'absolute', right: 120, top: CY - 74, opacity: ext, transform: `translateX(${((1 - ext) * 30).toFixed(2)}px)`, ...type(30, 500, { mono: true }), letterSpacing: '0.12em', color: L.ink3, textAlign: 'right' }}>
          AFTER <span style={{ color: lit ? L.accent : L.ink2, textShadow: lit && flash > 0.02 ? `0 0 ${(18 * flash).toFixed(1)}px ${alpha(L.accent, 0.8)}` : undefined }}>4 hrs</span>
        </div>

        {/* Sopra-titolo / riga secondaria: dentro il cerchio, sopra e sotto la parola */}
        {/* Sopra-titolo = firma del marchio: piccolo marchio in negativo + video-shotcraft tutto minuscolo (norma del marchio: niente tutto maiuscolo) */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: CY - 200, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, opacity: sub(0), transform: `translateY(${((1 - sub(0)) * 16).toFixed(2)}px)`, ...type(28, 600, { mono: true }), letterSpacing: '0.16em', color: L.ink2 }}>
          <ShotcraftMark size={40} tone="dark" />
          <span>{BRAND.name}</span>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: CY + 128, textAlign: 'center', opacity: sub(3), transform: `translateY(${((1 - sub(3)) * 16).toFixed(2)}px)`, ...type(40, 450), letterSpacing: '-0.01em', color: L.ink2 }}>
          One prompt to a finished promo.
        </div>

        {/* Parola a doppio strato: strato inferiore contorno vuoto, strato superiore pieno bianco incandescente (taglio netto) */}
        <div style={{
          position: 'absolute', left: CX, top: CY, fontFamily: STATIC_SANS, fontSize: SIZE, fontWeight: 500, letterSpacing: '0.005em', lineHeight: 1,
          opacity: born, transform: `translate(-50%, -54%) scale(${ws.toFixed(5)})`, whiteSpace: 'nowrap',
        }}>
          <div style={{
            color: 'transparent', WebkitTextStroke: `2px ${strokeC}`, opacity: 1 - lit,
            filter: zoomBlur > 0.05 ? `blur(${(zoomBlur / ws).toFixed(2)}px)` : warm > 0.01 ? `drop-shadow(0 0 ${(10 * warm).toFixed(1)}px ${alpha('#ff9a5c', 0.5 * warm)})` : undefined,
          }}>
            {WORD}
          </div>
          <div style={{
            position: 'absolute', inset: 0, color: '#fff5ee', opacity: lit,
            textShadow: flash > 0.01 ? `0 0 ${(14 * flash).toFixed(1)}px rgba(255,255,255,${(0.7 * flash).toFixed(3)}), 0 0 ${(60 * flash).toFixed(1)}px ${alpha(L.accent, 0.65 * flash)}` : `0 0 40px ${alpha(L.accent, 0.18)}`,
          }}>
            {WORD}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
