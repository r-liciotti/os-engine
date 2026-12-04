// Riempimento di colore da karaoke che segue la lettura (karaoke-fill-sync) — la parola che la voce narrante sta leggendo viene riempita e illuminata da sinistra a destra.
// Slogan centrato su due righe "FRAME MOTION / CRAFT SHOTS" (versione a quattro parole della frase breve di video-shotcraft Frame motion. Craft the shot.),
// ogni parola ha due strati dello stesso testo sovrapposti: strato inferiore con il testo non ancora letto in inchiostro a bassa opacità,
// lo strato superiore viene svelato con una mask in modo lineare secondo il progresso interno alla parola (strati indipendenti parola per parola, la percentuale di rivelazione è il progresso interno alla parola, senza bisogno di misurare la larghezza della parola;
// il fronte di rivelazione ha un bordo morbido di ±4% e non un taglio netto). La parola in lettura si riempie di colore d'accento, finita la lettura in 10f torna al colore principale dell'inchiostro —
// il colore d'accento appartiene solo al «momento presente». La tabella dei tempi a livello di parola simula il ritmo del parlato: FRAME 20–38, MOTION 42–75 (parola lunga, lettura lenta),
// CRAFT 85–103, SHOTS 107–130, pause tra le parole (respiro).
// Segno di lettura: sotto la parola che si sta riempiendo una sottolineatura con angoli arrotondati di colore d'accento da 8px, il cui bordo destro segue il fronte di riempimento; finita la lettura viene ritirata da sinistra a destra (6f), senza lasciare linea.
// In basso una forma d'onda della narrazione fa da riferimento per l'anteprima muta: sale e scende dentro la parola, ricade ai respiri, la parte già riprodotta è colorata.
// 0–19f hold; 130–149f davvero fermo (l'ultimo ritorno di colore / ritiro della linea si completa prima di f140).
import React from 'react';
import { useCurrentFrame, interpolate } from 'os-engine';
import { G } from '../../_fixtures/Fixtures';
import { Backdrop, EASE, FONT, ramp, tracking } from '../../_fixtures/Polish';

export const KARAOKE_FILL_SYNC_DURATION = 150;

type Word = { text: string; start: number; end: number };

const LINES: Word[][] = [
  [
    { text: 'FRAME', start: 20, end: 38 },
    { text: 'MOTION', start: 42, end: 75 },
  ],
  [
    { text: 'CRAFT', start: 85, end: 103 },
    { text: 'SHOTS', start: 107, end: 130 },
  ],
];
const ALL = LINES.flat();
const SIZE = 150;
const FEATHER = 4; // Bordo morbido del fronte di rivelazione (%)
const ACC = [91, 99, 211]; // G.accent
const INK = [23, 24, 28]; // G.ink1

const rgbMix = (a: number[], b: number[], k: number) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;

const KaraokeWord: React.FC<{ word: Word; frame: number }> = ({ word, frame }) => {
  // Progresso del riempimento linear dentro la parola, il clamp garantisce che a lettura finita resti così (segue il ritmo del parlato, senza easing)
  const p = interpolate(frame, [word.start, word.end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const edge = p * (100 + FEATHER * 2) - FEATHER; // Centro del bordo morbido (%), con p=0/1 completamente nascosto / completamente scoperto
  const mask = `linear-gradient(90deg, #000 ${(edge - FEATHER).toFixed(2)}%, transparent ${(edge + FEATHER).toFixed(2)}%)`;
  const settle = ramp(frame, word.end, 10, EASE.out); // Finita la lettura torna al colore principale dell'inchiostro
  const fillColor = rgbMix(ACC, INK, settle);
  // Segno di lettura: durante la lettura segue il fronte, finita la lettura in 6f viene ritirato da sinistra a destra
  const retract = ramp(frame, word.end, 6, EASE.swift);
  const showLine = frame >= word.start && retract < 1;
  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      {/* Strato inferiore: testo non ancora letto in inchiostro a bassa opacità */}
      <span style={{ color: 'rgba(23,24,28,0.13)' }}>{word.text}</span>
      {/* Strato superiore: svelato da sinistra a destra con bordo morbido secondo il progresso */}
      {p > 0 && (
        <span style={{
          position: 'absolute', inset: 0, color: fillColor,
          WebkitMaskImage: mask, maskImage: mask,
        }}>
          {word.text}
        </span>
      )}
      {/* Sottolineatura del segno di lettura: il bordo destro segue il fronte di riempimento, finita la lettura si ritira da sinistra */}
      {showLine && (
        <span style={{
          position: 'absolute', bottom: -6, height: 8, borderRadius: 4,
          left: `${(retract * p * 100).toFixed(2)}%`,
          width: `${(Math.max(0, p - retract * p) * 100).toFixed(2)}%`,
          background: G.accent, boxShadow: '0 2px 10px rgba(91,99,211,0.35)',
        }} />
      )}
    </span>
  );
};

// Forma d'onda della narrazione: 48 barre verticali, l'inviluppo è dato da «in questo istante si sta leggendo una parola?», con un hash deterministico per le variazioni
const BARS = 48;
const WAVE_W = 560;
const WAVE_T0 = 14;
const WAVE_T1 = 136;
const h = (n: number) => {
  const s = Math.sin(n * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
};
const speechAt = (f: number) => {
  let e = 0.06;
  for (const w of ALL) {
    const fadeIn = ramp(f, w.start - 2, 3, EASE.out);
    const fadeOut = 1 - ramp(f, w.end - 2, 4, EASE.out);
    e = Math.max(e, fadeIn * fadeOut);
  }
  return e;
};

export const KaraokeFillSync: React.FC = () => {
  const frame = useCurrentFrame();
  const playhead = (frame - WAVE_T0) / (WAVE_T1 - WAVE_T0);
  return (
    <div style={{ width: 1920, height: 1080, position: 'relative', overflow: 'hidden', fontFamily: FONT.sans }}>
      <Backdrop tone="light" light={{ x: 0.5, y: 0.22 }} accent="#5b63d3" />

      {/* Slogan: due righe centrate */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 0, bottom: 60,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        fontSize: SIZE, fontWeight: 800, letterSpacing: tracking(SIZE, true), lineHeight: 1.18,
      }}>
        {LINES.map((words, li) => (
          <div key={li} style={{ display: 'flex', gap: 56 }}>
            {words.map((w) => (
              <KaraokeWord key={w.text} word={w} frame={frame} />
            ))}
          </div>
        ))}
      </div>

      {/* Forma d'onda della narrazione: la parte già riprodotta in colore d'accento, quella non ancora riprodotta in inchiostro tenue */}
      <div style={{
        position: 'absolute', left: 960 - WAVE_W / 2, top: 860, width: WAVE_W, height: 56,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        {Array.from({ length: BARS }, (_, i) => {
          const u = i / (BARS - 1);
          const at = WAVE_T0 + u * (WAVE_T1 - WAVE_T0); // L'istante della narrazione corrispondente a questa barra
          const env = speechAt(at);
          const amp = 0.12 + env * (0.35 + 0.65 * h(i * 3 + 1));
          const played = u <= playhead;
          return (
            <div key={i} style={{
              width: 4, height: `${(amp * 100).toFixed(1)}%`, borderRadius: 2,
              background: played ? G.accent : 'rgba(23,24,28,0.16)',
              opacity: played ? 0.9 : 1,
            }} />
          );
        })}
      </div>
    </div>
  );
};
