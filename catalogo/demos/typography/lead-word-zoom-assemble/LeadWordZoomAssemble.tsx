// lead-word-zoom-assemble — la prima parola si spinge in avanti, si posiziona e compone la frase
// La prima parola occupa il centro del quadro con un corpo di 2.3 volte, durante l'hold continua a spingersi verso lo spettatore del 6%, poi un'unica curva compie insieme
// il «ritorno al corpo finale» e lo «scorrimento a sinistra dell'intera riga fino alla disposizione finale», le parole successive vengono spinte dentro da 0.5em fuori dal proprio slot sul lato destro;
// nella stessa finestra in cui l'intera riga sale, compare la riga secondaria, dopo una pausa l'intera scena fa un crash-zoom con sfocatura e passa il testimone all'inquadratura successiva.
//
// Il punto vitale della sensazione è il perno: transform-origin fissato in orizzontale al **centro della prima parola** e in verticale alla **linea di base** —
// questi due punti sono gli unici ancoraggi che per tutto il tempo non devono muoversi, misurati una volta sola al montaggio (la linea di base si legge con l'
// offsetTop di un inline-block di dimensione zero), altrimenti durante la scala il testo fa tremare la linea di base fotogramma per fotogramma.
// I parametri sono tarati su 1920×1080.
// Livello di resa (revisione): la mesh a quattro colori ridotta a un fondo a basso contrasto «luce principale indaco + un bagliore residuo di colore caldo» + grana + vignettatura;
// la prima parola entra con una sfocatura da 8px→0 (negli stessi 6f della dissolvenza); nel tratto del ritorno si applica una sfocatura istantanea in base alla velocità di scala (≤3.5px, a riposo torna a zero),
// la scala grande non è più un «restringimento secco»; la salita dell'intera riga anticipata a f32–46, la riga del marchio ferma 26f e poi crash; il colore d'accento unificato sull'indaco del lotto.
import React, { Fragment, useEffect, useRef, useState } from 'react';
import { Grain, Vignette } from '../../_fixtures/Polish';
import { AbsoluteFill, continueRender, delayRender, Easing, getRemotionEnvironment, interpolate, useCurrentFrame, useVideoConfig } from 'os-engine';

export const LEAD_WORD_ZOOM_ASSEMBLE_DURATION = 84; // 2.8s @30fps

// ---- Costanti di coreografia ----
const TEXT = 'Introducing video-shotcraft';
const HIGHLIGHT_WORD = 'video-shotcraft'; // Le parole che corrispondono esattamente prendono il colore d'accento: il momento in cui la parola del marchio si assesta porta già l'evidenziazione
const FONT_SIZE = 96;
const INITIAL_SCALE = 2.3; // Moltiplicatore di ingrandimento di partenza della prima parola
const INTRO_DURATION = 6; // f: dissolvenza in entrata della prima parola
const HOLD_DURATION = 12; // f: la prima parola resta al picco (lo zoom-in avviene in questo tratto)
const PUSH_SCALE = 1.06; // Moltiplicatore con cui continua lo zoom-in durante l'hold
const RECEDE_DURATION = 12; // f: ritorno al corpo finale
const ASSEMBLE_DURATION = 24; // f: scorrimento a sinistra dell'intera riga fino alla posizione
const WORD_DELAY = 6; // f: la seconda parola comincia a essere spinta dentro dopo il punto di partenza del ritorno
const WORD_STAGGER = 4; // f: sfalsamento tra le parole successive
const WORD_DURATION = 12; // f: percorso della spinta in ingresso della singola parola
const WORD_PUSH = 0.5; // em: a che distanza a destra del proprio slot sta la posizione iniziale delle parole successive
const WORD_FADE = 2; // f: dissolvenza delle parole successive (volutamente brevissima — vengono spinte dentro, non entrano in dissolvenza)
const LETTER_SPACING = '-0.03em';

// ---- Livello di scena ----
const LIFT: [number, number] = [32, 46]; // f: salita dell'intera riga + comparsa della riga secondaria nello stesso fotogramma (si sovrappone di 4f alla coda dello scorrimento a sinistra, si legge come un fiato solo)
const LIFT_DISTANCE = -56; // px
const SUBLINE = 'One shot card, one motion recipe — copy, paste, render.';
const CRASH_FRAMES = 12; // f: numero di fotogrammi di chiusura occupati dal crash-zoom a fine tratto
const CRASH_SCALE = 0.2;
const CRASH_BLUR = 9;

const INK = '#1d1d1f';
const INK_DIM = '#6e6f76';
const ACCENT = '#5b63d3';
// Prima lo stack di font Display di sistema (-apple-system in Chrome headless spesso non si risolve e ripiega su PingFang), per il cinese ripiego su PingFang
const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", "PingFang SC", Inter, Arial, sans-serif';
const MESH_BG =
  'radial-gradient(56% 50% at 26% 24%, rgba(91,99,211,0.16) 0%, rgba(91,99,211,0) 72%),' +
  'radial-gradient(50% 46% at 80% 82%, rgba(255,180,120,0.10) 0%, rgba(255,180,120,0) 72%),' +
  'radial-gradient(70% 60% at 50% 46%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%),' +
  'linear-gradient(180deg, #f6f6f8 0%, #efeff2 100%)';

/** La prima parola va alla deriva verso lo spettatore: prima veloce e poi si ferma, appesa al picco */
const PUSH_EASE = Easing.bezier(0.25, 1, 0.5, 1);
/** Ritorno e scorrimento a sinistra condividono la stessa curva — le due azioni devono leggersi come un solo movimento, non ognuna per la sua strada */
const ZOOM_EASE = Easing.bezier(0.5, 0, 0.05, 1);
/** Le parole successive spinte nello slot: partenza rapida, atterraggio lungo e morbido */
const WORD_EASE = Easing.bezier(0.22, 0.8, 0.36, 1);

// scale dell'intera riga: zoom-in dell'hold + ritorno, i due tratti sommati (tra i due tratti non c'è alcuna discontinuità di velocità)
const lineScale = (f: number) =>
  interpolate(f, [0, HOLD_DURATION], [INITIAL_SCALE, INITIAL_SCALE * PUSH_SCALE], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: PUSH_EASE,
  }) +
  interpolate(f, [HOLD_DURATION, HOLD_DURATION + RECEDE_DURATION], [0, 1 - INITIAL_SCALE * PUSH_SCALE], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ZOOM_EASE,
  });

const TextReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();

  // Larghezza dell'intera riga, proporzione del centro della prima parola, posizione della linea di base: misurati una volta sola al montaggio, il rendering è sospeso fino alla misura
  const lineRef = useRef<HTMLSpanElement>(null);
  const leadRef = useRef<HTMLSpanElement>(null);
  const baselineRef = useRef<HTMLSpanElement>(null);
  const [handle] = useState(() => delayRender('lead-word-zoom-assemble: measure line'));
  const [metrics, setMetrics] = useState<{
    lineWidth: number;
    leadRatio: number;
    baseline: number;
  } | null>(null);

  useEffect(() => {
    const line = lineRef.current;
    const lead = leadRef.current;
    if (!line || !lead) {
      continueRender(handle);
      return;
    }
    setMetrics({
      lineWidth: line.offsetWidth,
      leadRatio: (lead.offsetLeft + lead.offsetWidth / 2) / line.offsetWidth,
      baseline: baselineRef.current?.offsetTop ?? line.offsetHeight * 0.8,
    });
  }, [handle]);

  useEffect(() => {
    if (metrics) continueRender(handle);
  }, [metrics, handle]);

  const words = TEXT.split(' ').filter(Boolean);
  const ready = metrics !== null;
  const leadRatio = metrics?.leadRatio ?? 0.14;
  const lineWidth = metrics?.lineWidth ?? width * 0.5;
  const baseline = metrics?.baseline ?? FONT_SIZE * 0.88;

  const zoomStart = HOLD_DURATION;
  // La prima parola va dal «centro esatto del quadro» alla «propria posizione nella riga», lo spostamento è questa distanza di eccentricità
  const slideDistance = lineWidth * (0.5 - leadRatio);
  // Sfocatura all'ingresso della prima parola: 0 8px→0 in sincrono con la dissolvenza di 6f (unità prima di scale, segue l'ingrandimento di 2.3×)
  const introBlur = interpolate(frame, [0, INTRO_DURATION], [8 / INITIAL_SCALE, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <span
        ref={lineRef}
        style={{
          position: 'relative',
          display: 'inline-block',
          fontSize: FONT_SIZE,
          fontWeight: 600,
          color: INK,
          letterSpacing: LETTER_SPACING,
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
          fontFamily: SANS,
          transformOrigin: `${leadRatio * 100}% ${baseline}px`,
          scale: lineScale(frame),
          // Sfocatura istantanea del tratto di ritorno: data in base alla velocità di scala (picco circa 0.3/fotogramma → ≈3px), a riposo 0
          filter: (() => {
            const v = Math.abs(lineScale(frame + 0.5) - lineScale(frame - 0.5));
            const b = Math.min(3.5, v * 10) + introBlur;
            return b > 0.05 ? `blur(${b.toFixed(2)}px)` : undefined;
          })(),
          translate: `${interpolate(
            frame,
            [zoomStart, zoomStart + ASSEMBLE_DURATION],
            [slideDistance, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ZOOM_EASE },
          )}px`,
          opacity: ready ? 1 : 0,
          textRendering: 'geometricPrecision',
          ...(getRemotionEnvironment().isRendering ? null : { willChange: 'transform' as const }),
        }}
      >
        {words.map((word, i) => {
          const isLead = i === 0;
          const pushStart = zoomStart + WORD_DELAY + (i - 1) * WORD_STAGGER;
          const opacity = isLead
            ? interpolate(frame, [0, INTRO_DURATION], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            : interpolate(frame, [pushStart, pushStart + WORD_FADE], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
          return (
            <Fragment key={i}>
              <span
                ref={isLead ? leadRef : undefined}
                style={{
                  display: 'inline-block',
                  opacity,
                  color: word === HIGHLIGHT_WORD ? ACCENT : undefined,
                  translate: isLead
                    ? undefined
                    : `${interpolate(
                        frame,
                        [pushStart, pushStart + WORD_DURATION],
                        [WORD_PUSH * FONT_SIZE, 0],
                        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: WORD_EASE },
                      )}px`,
                }}
              >
                {word}
              </span>
              {/* Lo spazio tra le parole deve stare fuori dall'inline-block — se segue dentro la parola viene tagliato dal line box e le parole si appiccicano */}
              {i < words.length - 1 ? ' ' : null}
            </Fragment>
          );
        })}
        {/* Righello della linea di base: inline-block di dimensione zero, il suo offsetTop è la linea di base */}
        <span ref={baselineRef} style={{ display: 'inline-block', width: 0, height: 0 }} />
      </span>
    </AbsoluteFill>
  );
};

export const LeadWordZoomAssemble: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const lift = interpolate(frame, LIFT, [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const crash = interpolate(
    frame,
    [durationInFrames - CRASH_FRAMES, durationInFrames - 1],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) },
  );

  return (
    <AbsoluteFill style={{ background: MESH_BG, fontFamily: SANS }}>
      <AbsoluteFill
        style={{
          transform: `scale(${1 + crash * CRASH_SCALE})`,
          filter: crash > 0.01 ? `blur(${crash * CRASH_BLUR}px)` : undefined,
          opacity: 1 - crash * 0.55,
        }}
      >
        <AbsoluteFill style={{ transform: `translateY(${lift * LIFT_DISTANCE}px)` }}>
          <TextReveal />
        </AbsoluteFill>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '50%',
            marginTop: 62,
            textAlign: 'center',
            fontSize: 34,
            fontWeight: 400,
            letterSpacing: '-0.005em',
            color: INK_DIM,
            opacity: lift,
            transform: `translateY(${(1 - lift) * 16}px)`,
          }}
        >
          {SUBLINE}
        </div>
      </AbsoluteFill>
      <Vignette strength={0.12} inner={0.5} color="#2a2c36" />
      <Grain opacity={0.05} />
    </AbsoluteFill>
  );
};
