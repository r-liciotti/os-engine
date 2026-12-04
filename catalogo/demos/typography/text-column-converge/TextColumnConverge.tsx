// text-column-converge — versione rifatta di raycast-teams (tratto 28–36s del materiale misurato):
// Misure del video originale (larghezza 1280): bordo sinistro di NEW inchiodato a x=412, bordo destro della parola di caratteristica inchiodato a x=867,
// i margini di schermo di sinistra e destra delle due parole sono uguali (412 vs 413), durante l'alternanza la distanza non si contrae affatto;
// solo dopo che la parola cambia in RAYCAST avviene l'unica chiusura — circa 1.2s di scorrimento continuo con ease-in-out
// (bordo sinistro 412→554 / bordo destro 867→725), "NEW RAYCAST" si ferma centrato sulla mezzeria dello schermo;
// circa 0.6s dopo la fermata, il corsivo "COMING 2026" compare sotto quasi con taglio netto.
// (Quanto sopra è il registro delle misure del video originale; il contenuto della demo è stato sostituito con video-shotcraft: alternanza di parole di caratteristica → chiusura in "NEW video-shotcraft",
//  il testo piccolo è la seconda metà della frase breve del marchio "CRAFT THE SHOT."; il punto di arrivo della chiusura è ricalcolato sul numero di caratteri del marchio.)
//
// Miglioramento della resa (ritmo/inchiodatura/unica chiusura restano tutti invariati):
// - la scena buia non è più il nero morto #050506: fondo scuro con tinta fredda + luce zenitale leggerissima sopra la mezzeria + vignettatura + grana soft-light.
// - nell'istante del cambio di parola 1 fotogramma di luminosità aumentata (la sensazione di cambio riga della macchina da scrivere del video originale, >1f si legge come un guasto, quindi solo 1f).
// - NEW durante l'alternanza è grigio secondario (come l'etichetta di una pagina di indice), durante la chiusura si illumina seguendo il progresso fino allo stesso colore della parola di caratteristica — le due metà diventano una frase.
// - lo scorrimento della chiusura aggiunge motion blur orizzontale in base alla velocità reale (le due parole in direzioni opposte), a riposo 0; dopo l'assestamento dietro si accende appena una luce morbida.
// - il piccolo testo in corsivo scende al terzo livello di colore, gerarchia chiara; aggiunta la costante di durata esportata (il banco di lavoro originale la deduceva a 16f, restava solo il mezzo secondo iniziale).
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'os-engine';
import { FONT, Grain, SpeedBlur, Vignette, ramp, EASE } from '../../_fixtures/Polish';

// Tabella di alternanza delle parole: numero di fotogrammi di permanenza non uniforme (ritmo da macchina), sempre inchiodate al bordo destro, senza contrazione della distanza
// Contenuto sostituito con video-shotcraft: otto parole di caratteristica che si alternano, l'ultima è il marchio tutto minuscolo video-shotcraft (norma del marchio: niente tutto maiuscolo)
const BRAND_WORD = 'video-shotcraft';
const STEPS: { word: string; dur: number }[] = [
  { word: 'SHOT RECIPE CARDS', dur: 16 },
  { word: 'PAGE CAPTURES', dur: 12 },
  { word: '2.5D CAMERA MOVES', dur: 9 },
  { word: 'BEAT-SYNCED CUTS', dur: 8 },
  { word: 'FILM-GRADE SFX', dur: 7 },
  { word: 'MOTION WORKBENCH', dur: 8 },
  { word: 'REMOTION RENDER', dur: 10 },
  { word: 'JIANYING EXPORT', dur: 12 },
  { word: BRAND_WORD, dur: 999 }, // L'ultima parola: dopo essersi fermata attiva l'unica chiusura
];

const START = 8; // Scena nera di apertura, fermo

// Conversione dalla larghezza 1280 del video originale a 1920 (×1.5)
const NEW_LEFT_EDGE = 618; // 412×1.5: bordo sinistro di NEW (= margine di schermo sinistro)
const WORD_RIGHT_EDGE = 1302; // 868×1.5: bordo destro della parola di caratteristica (= margine di schermo destro, 1920-1302=618 simmetrico)

const FS = 42; // Nel video originale il carattere è molto piccolo (a 720p cap ~20px → a 1080p ~30px → corpo ~42)
const LSP = 3; // letterSpacing
// Il punto di arrivo della chiusura si calcola sul passo reale di questo font (monospaziato del monitor: 0.6em + letterSpacing),
// garantendo che "NEW video-shotcraft" si incastri esattamente con uno spazio, l'intera riga sia centrata su 960 e non ci siano sovrapposizioni
const ADV = 0.6 * FS + LSP; // Passo per carattere
const LINE_W = (4 + BRAND_WORD.length) * ADV; // "NEW " + marchio, in tutto 19 caratteri
const MERGED_LEFT = 960 - LINE_W / 2; // Bordo sinistro di NEW dopo la chiusura
const MERGED_RIGHT = 960 + LINE_W / 2; // Bordo destro del marchio dopo la chiusura
const CONVERGE_DUR = 36; // Durata della chiusura: nel video originale ~1.2s ≈ 36 fotogrammi
const CONVERGE_DELAY = 10; // Dopo che il marchio si è fermato prima 10 fotogrammi fermi e poi la chiusura (video originale 32.4→32.7s)
const SUB_DELAY = 18; // ~0.6s dopo la fermata della chiusura compare il piccolo testo in corsivo

// 8f di scena nera + 82f di alternanza + 10f di fermata + 36f di chiusura + 18f di fermo immagine + 4f di testo piccolo + 22f di fermo = 180f (6.0s)
export const TEXT_COLUMN_CONVERGE_DURATION = 180;

const INK = '#eeeef2';
const INK_NEW = '#8a8c96'; // Grigio secondario di NEW durante l'alternanza
const INK_SUB = '#a3a5ae';

// Progresso della chiusura (con il fotogramma come variabile indipendente, per ricavare la velocità)
const LAST_START = START + STEPS.slice(0, -1).reduce((a, s) => a + s.dur, 0);
const cvAt = (frame: number) =>
  interpolate(frame - LAST_START - CONVERGE_DELAY, [0, CONVERGE_DUR], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

// Semplice miscela di colori hex (NEW si illumina dal grigio secondario al colore principale)
const mixHex = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, k) => Math.round(v + (pb[k] - v) * t)).join(',')})`;
};

export const TextColumnConverge: React.FC = () => {
  const f = useCurrentFrame();
  const t = f - START;

  // Individua il passo corrente
  let acc = 0;
  let idx = 0;
  let stepStart = 0;
  for (let i = 0; i < STEPS.length; i++) {
    if (t >= acc) { idx = i; stepStart = acc; }
    acc += STEPS[i].dur;
  }
  const cur = STEPS[idx];
  const isLast = idx === STEPS.length - 1;
  const local = t - stepStart;

  // L'unica chiusura: dopo CONVERGE_DELAY fotogrammi dalla fermata del marchio, scorrimento continuo con ease-in-out
  const cvT = isLast ? local - CONVERGE_DELAY : -1;
  const cv = interpolate(cvT, [0, CONVERGE_DUR], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Bordo sinistro di NEW: 618 → 692; bordo destro della parola di caratteristica: 1302 → 1228
  const newLeft = interpolate(cv, [0, 1], [NEW_LEFT_EDGE, MERGED_LEFT]);
  const wordRight = interpolate(cv, [0, 1], [WORD_RIGHT_EDGE, MERGED_RIGHT]);

  const converged = cv >= 1;

  // Piccolo testo in corsivo: SUB_DELAY fotogrammi dopo il fermo immagine della chiusura, quasi taglio netto (dissolvenza rapida di 4 fotogrammi, senza spostamento)
  const subT = converged ? cvT - CONVERGE_DUR - SUB_DELAY : -1;
  const subOp = interpolate(subT, [0, 4], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  const visible = t >= 0;

  const font: React.CSSProperties = {
    fontFamily: FONT.mono,
    fontWeight: 500,
    fontSize: FS,
    letterSpacing: LSP,
    color: INK,
    whiteSpace: 'nowrap',
    lineHeight: 1,
  };

  // Nell'istante del cambio di parola 1 fotogramma di luminosità aumentata (la prima parola non lampeggia)
  const flash = local === 0 && idx > 0 ? 1 : 0;
  const wordColor = flash ? '#ffffff' : INK;
  const wordGlow = flash ? '0 0 14px rgba(200,210,255,0.35)' : 'none';

  // Velocità della chiusura (px/fotogramma) → motion blur orizzontale; le due parole si muovono l'una verso l'altra
  const span = MERGED_LEFT - NEW_LEFT_EDGE;
  const v = (cvAt(f + 0.5) - cvAt(f - 0.5)) * span;
  // Luce morbida dietro dopo l'assestamento
  const glow = ramp(cvT, CONVERGE_DUR - 6, 24, EASE.out);

  return (
    <AbsoluteFill style={{ background: '#08090c', overflow: 'hidden' }}>
      {/* Fondo scuro freddo + luce zenitale leggerissima sopra la mezzeria */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 60% 55% at 50% 40%, rgba(120,130,170,0.10), rgba(120,130,170,0) 70%), ' +
            'linear-gradient(180deg, #0d0e12 0%, #08090c 60%, #060709 100%)',
        }}
      />
      {/* Dopo l'assestamento della chiusura la luce morbida dietro si accende leggermente */}
      <div
        style={{
          position: 'absolute', left: 960 - 520, top: 540 - 150, width: 1040, height: 300,
          background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(170,180,230,0.10), rgba(170,180,230,0) 70%)',
          opacity: glow,
        }}
      />
      {visible && (
        <div style={{ position: 'absolute', inset: 0 }}>
          {/* NEW: posizionato dal bordo sinistro (durante l'alternanza inchiodato al margine di schermo sinistro); con la chiusura si illumina dal grigio secondario */}
          <SpeedBlur vx={v} amount={0.35} max={4}>
            <div style={{
              ...font, position: 'absolute',
              left: newLeft, top: 519,
              color: mixHex(INK_NEW, INK, ramp(cvT, 0, CONVERGE_DUR * 0.8, EASE.smooth)),
            }}>
              NEW
            </div>
          </SpeedBlur>
          {/* Parola di caratteristica: posizionata dal bordo destro (parola lunga o corta, il bordo destro non si muove) */}
          <SpeedBlur vx={-v} amount={0.35} max={4}>
            <div style={{
              ...font, position: 'absolute',
              right: 1920 - wordRight, top: 519,
              color: wordColor, textShadow: wordGlow,
            }}>
              {cur.word}
            </div>
          </SpeedBlur>

          {/* Piccolo testo in corsivo: dopo la chiusura compare esattamente sotto l'intera riga, con lo stesso bordo sinistro dell'intera riga */}
          <div style={{
            ...font,
            fontStyle: 'italic',
            color: INK_SUB,
            position: 'absolute',
            left: MERGED_LEFT, top: 519 + FS + 14,
            opacity: subOp,
          }}>
            CRAFT THE SHOT.
          </div>
        </div>
      )}
      <Vignette strength={0.5} inner={0.45} color="#000000" />
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
