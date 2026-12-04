// logo-shrink-wordmark-lockup — Shrink & Lockup: l'icona si stringe e si posiziona (versione definitiva di motion-lab portata in Remotion nativo)
// Il grande anello neon con la tacca si riduce in fretta con easeInOut in una piccola O bianca piena al centro; nel momento del freno con overshoot finale la O viene sostituita dal marchio video-shotcraft «Jingke»,
// poi l'icona si sposta a sinistra per fare spazio, e le lettere del wordmark video-shotcraft scivolano dentro da sinistra a destra una a una con opacity + 8px completando il lockup,
// lo slogan in colore d'accento chiude con una dissolvenza ritardata dell'intera riga. Coordinate di design 480×270 (DesignStage ingrandisce in proporzione, rasterizzazione con zoom per mantenere nitidi i bordi del testo).
// Salto di qualità della resa: lo sfondo diventa un campo scuro con tinta + un alone di energia viola che collassa insieme alla convergenza del grande anello; durante la convergenza il doppio arco ruota mentre si riduce
// (rotazione in decelerazione di 150°), nel tratto ad alta velocità si trascinano due strati di immagini residue in scala a fare da motion blur; nell'istante del freno di arrivo parte un sottile anello d'urto (una sola volta);
// l'ingresso delle lettere ha un blur di messa a fuoco da 2.5px→0; lo slogan è passato a un viola freddo della stessa famiglia del neon, non più un rosso in contrasto stridente.
import React from 'react';
import { AbsoluteFill } from 'os-engine';
import { DesignStage, E, lerp, seg, useT } from '../../_fixtures/Motion';
import { FONT, Grain, Vignette } from '../../_fixtures/Polish';
import { BRAND, PITCH, ShotcraftMark } from '../../_fixtures/Brand';

export const LOGO_SHRINK_WORDMARK_LOCKUP_DURATION = 132; // 4400ms @30fps

const ACCENT = '#9d94ff'; // Colore d'accento dello slogan: stessa tonalità dell'alone neon, più chiaro e meno saturo
const WORDMARK = BRAND.name; // Wordmark tutto minuscolo
const ICON = 30; // Dimensione di riferimento dell'icona (px)
const MARK = 32; // Dimensione del marchio: l'entità del mirino ≈ 0.81×MARK ≈ 26px, copre esattamente l'anello dopo la rimarginazione
const WORD_W = 172; // Larghezza misurata della riga del wordmark (22px / 700, 15 caratteri; misurata sul fotogramma renderizzato)
const GAP = 9; // Distanza tra icona e wordmark
// Lo scostamento della posizione sinistra del lockup dell'icona è accoppiato al bordo sinistro della riga di lettere: l'intero gruppo (icona + distanza + wordmark) è centrato nel quadro
const SHIFT = -(ICON + GAP + WORD_W) / 2 + ICON / 2;
const ROW_LEFT = SHIFT + ICON / 2 + GAP; // Bordo sinistro della riga di lettere rispetto alla linea centrale del quadro
const STAGGER = (0.7 - 0.46) / WORDMARK.length; // Molte lettere: l'intervallo si ricalcola come (0.7-0.46)/n, per garantire che tutte partano prima di 0.7
const DT = 1 / 131; // Incremento di t corrispondente a un fotogramma (132f)

// Path ad arco di cerchio (angoli in gradi, sweep in senso orario)
const arcPath = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
};

// Gruppo a doppio arco: a0-a1 e il suo opposto (+180°), due archi di cerchio — un anello con tacca e apertura
const Arcs: React.FC<{ a0: number; a1: number; col: string; w: number; blur: number; opacity: number; stroke?: string }> = ({
  a0,
  a1,
  col,
  w,
  blur,
  opacity,
  stroke,
}) => (
  <g opacity={opacity}>
    {[
      [a0, a1],
      [a0 + 180, a1 + 180],
    ].map(([b0, b1], i) => (
      <path
        key={i}
        d={arcPath(15, 15, 10.5, b0, b1)}
        fill="none"
        stroke={stroke ?? col}
        strokeWidth={w}
        strokeLinecap="round"
        style={blur ? { filter: `blur(${blur}px)` } : undefined}
      />
    ))}
  </g>
);

// Curva principale di convergenza: scale 5.4→1 (easeInOut), in coda un leggero freno con overshoot a 1.06
const scaleAt = (t: number) => {
  const k = seg(t, 0.02, 0.28, E.inOutCubic);
  const brake = Math.sin(seg(t, 0.26, 0.37) * Math.PI) * 0.06;
  return lerp(k, 5.4, 1) * (1 + brake);
};
// Rotazione propria durante la convergenza: rallenta ruotando di 150° (la tacca si «avvita» mentre si riduce), dopo la rimarginazione non è visibile a occhio
const spinAt = (t: number) => -150 * seg(t, 0.0, 0.3, E.outCubic);

export const LogoShrinkWordmarkLockup: React.FC = () => {
  const t = useT();
  const s = scaleAt(t);
  const spin = spinAt(t);
  // Spostamento a sinistra per fare spazio: dopo l'arrivo, t 0.34-0.47
  const shift = seg(t, 0.34, 0.47, E.inOutCubic) * SHIFT;
  // Stato neon con tacca → O bianca piena, dissolvenza incrociata (durante la convergenza)
  const heal = seg(t, 0.10, 0.28, E.inOutQuad);
  // O bianca → marchio video-shotcraft: nell'istante del freno di arrivo (sullo stesso beat dell'onda d'urto) la sostituzione con incrocio dal marchio; al momento dello scambio è già alla dimensione finale
  const markIn = seg(t, 0.24, 0.32, E.inOutQuad);
  // Immagini residue di scala: l'intensità segue la variazione di scala per fotogramma, da fermo è 0
  const ds = Math.abs(scaleAt(t) - scaleAt(t - DT));
  const trail = Math.min(1, ds / 0.35);
  // Onda d'urto: nell'istante del rimbalzo del freno (t≈0.28) parte un sottile anello che si espande e si dissolve
  const wave = seg(t, 0.28, 0.46, E.outCubic);
  // Alone di energia: all'apertura copre il grande anello, collassa e si riduce insieme alla convergenza, dopo l'arrivo ricade in un debole bagliore dietro l'icona
  const haloR = lerp(seg(t, 0.02, 0.3, E.inOutCubic), 150, 34);
  const haloA = 0.5 - 0.32 * seg(t, 0.3, 0.5, E.outCubic);

  // Lo strato esterno si occupa solo di spostamento + scala; l'anello ruota nello strato interno — il marchio in sé non ruota mai (regola del marchio: l'angolo del taglio obliquo non cambia)
  const icon = (sc: number, rot: number, opacity: number, ghost = false) => (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: ICON,
        height: ICON,
        margin: `${-ICON / 2}px 0 0 ${-ICON / 2}px`,
        transform: `translateX(${shift}px) scale(${sc})`,
        opacity,
      }}
    >
      <svg viewBox="0 0 30 30" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', transform: `rotate(${rot}deg)` }}>
        {/* Alone neon (con tacca) */}
        <Arcs a0={-32} a1={122} col="rgba(118,96,255,.62)" w={6.5} blur={2.5} opacity={1 - heal} />
        {/* Nucleo neon: passa al bianco puro dopo metà di heal */}
        {!ghost && (
          <Arcs a0={-32} a1={122} col="#dfe9ff" w={3.4} blur={0} opacity={(1 - heal * 0.75) * (1 - markIn)} stroke={heal > 0.5 ? '#fff' : '#dfe9ff'} />
        )}
        {/* O bianca piena dopo la rimarginazione (stato di transizione, al freno cede il posto al marchio) */}
        {!ghost && <circle cx={15} cy={15} r={10.5} fill="none" stroke="#fff" strokeWidth={5.5} opacity={heal * (1 - markIn)} />}
      </svg>
      {/* Stato standard dopo la rimarginazione: marchio video-shotcraft (versione in negativo, senza bagliore) */}
      {!ghost && markIn > 0 && (
        <ShotcraftMark size={MARK} tone="dark" style={{ position: 'absolute', left: (ICON - MARK) / 2, top: (ICON - MARK) / 2, opacity: markIn }} />
      )}
    </div>
  );

  // Calibrazione del colore di fondo: l'mp4 del video di esempio originale (yuv420p, senza metadati di colore) decodifica #05060a in rgb(3,5,9); qui si usa invece un campo scuro con tinta
  return (
    <AbsoluteFill>
    <DesignStage bg="#06070c" raster="zoom">
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        {/* Campo scuro: sfumatura verticale fredda, un po' più chiara in alto */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #0d0f17 0%, #07080d 60%, #05060a 100%)' }} />
        {/* Alone di energia (collassa insieme al grande anello) */}
        <div
          style={{
            position: 'absolute',
            left: `calc(50% + ${shift}px - ${haloR}px)`,
            top: `calc(50% - ${haloR}px)`,
            width: haloR * 2,
            height: haloR * 2,
            borderRadius: '50%',
            opacity: haloA,
            background: 'radial-gradient(circle, rgba(110,92,255,0.42) 0%, rgba(110,92,255,0.12) 38%, rgba(110,92,255,0) 70%)',
          }}
        />
        {/* Onda d'urto: anello sottile e luminoso + luce morbida esterna, mentre si espande diventa più sottile e più tenue */}
        {wave > 0 && wave < 1 && (
          <div
            style={{
              position: 'absolute',
              left: `calc(50% - ${lerp(wave, 16, 70)}px)`,
              top: `calc(50% - ${lerp(wave, 16, 70)}px)`,
              width: lerp(wave, 32, 140),
              height: lerp(wave, 32, 140),
              borderRadius: '50%',
              boxSizing: 'border-box',
              border: `${lerp(wave, 0.9, 0.25)}px solid rgba(214,220,255,${(0.55 * (1 - wave)).toFixed(3)})`,
              boxShadow: `0 0 ${lerp(wave, 4, 10)}px rgba(130,112,255,${(0.45 * (1 - wave)).toFixed(3)})`,
            }}
          />
        )}
        {/* Immagini residue di scala (compaiono solo nel tratto ad alta velocità): scala e angolo di 1f e 2f prima */}
        {trail > 0.02 && icon(scaleAt(t - 2 * DT), spinAt(t - 2 * DT), 0.16 * trail, true)}
        {trail > 0.02 && icon(scaleAt(t - DT), spinAt(t - DT), 0.3 * trail, true)}
        {/* Icona: anello SVG a doppio arco con tacca (stato di scena) → durante la convergenza la tacca si rimargina e c'è una dissolvenza incrociata verso il marchio video-shotcraft (stato standard) */}
        {icon(s, spin, 1)}
        {/* Riga di lettere (a destra dell'icona): stagger da sinistra a destra, opacity 0→1 + translateX 8px→0 + blur di messa a fuoco */}
        <div
          style={{
            position: 'absolute',
            left: `calc(50% + ${ROW_LEFT}px)`,
            top: '50%',
            height: ICON,
            marginTop: -ICON / 2,
            display: 'flex',
            alignItems: 'center',
            gap: 0,
          }}
        >
          {[...WORDMARK].map((ch, i) => {
            const lk = seg(t, 0.46 + i * STAGGER, 0.46 + i * STAGGER + 0.10, E.outCubic);
            return (
              <span
                key={i}
                style={{
                  color: '#f3f5fb',
                  font: `700 22px/1 ${BRAND.font}`,
                  letterSpacing: 0.66, // Wordmark +0.03em
                  whiteSpace: 'pre',
                  opacity: lk,
                  transform: `translateX(${lerp(lk, 8, 0)}px)`,
                  filter: lk < 0.999 ? `blur(${lerp(lk, 2.5, 0).toFixed(2)}px)` : undefined,
                  textShadow: '0 0 12px rgba(150,140,255,0.18)',
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
        {/* Slogan in colore d'accento (frase breve del marchio, motto): dissolvenza ritardata dell'intera riga, nello stesso tempo si posa salendo di 3px */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 'calc(50% + 34px)',
            textAlign: 'center',
            color: ACCENT,
            font: `600 12.5px/1 ${FONT.sans}`,
            letterSpacing: 2.6, // 29 caratteri: spaziatura tra lettere 4.6→2.6, larghezza proporzionata al lockup
            opacity: seg(t, 0.72, 0.84, E.outQuad),
            transform: `translateY(${lerp(seg(t, 0.72, 0.86, E.outCubic), 3, 0)}px)`,
          }}
        >
          {PITCH.en.motto.toUpperCase()}
        </div>
      </div>
    </DesignStage>
    {/* Vignettatura e grana sono fuori dalle coordinate di design, stese in pixel nativi 1920, così la grana non viene ingrandita dallo zoom in blocchi di colore */}
    <Vignette strength={0.55} inner={0.4} color="#000000" />
    <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
