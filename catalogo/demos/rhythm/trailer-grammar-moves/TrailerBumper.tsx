// trailer-bumper｜trailer con montaggio rapido in apertura
// La struttura è tutto: tre tagli rapidi da 9f di fila (A pagina intera / B pagina intera / A scheda Top pages della colonna centrale a 2.2x in primissimo piano) → 6f di respiro a nero puro
// → l'apertura vera e propria, il grande titolo in dissolvenza in entrata + leggero sollevamento per 16f e poi fermo. Dentro ogni inquadratura del montaggio rapido c'è una leggera spinta 1→1.04.
// Chiusura con vera immobilità: dopo che la spaziatura delle lettere del titolo si è raccolta in 30f (63f) tutte le animazioni finiscono, fermo per 77f (>40f).
// Resa: le tre composizioni sono ben distinte (campo lungo / campo lungo con cambio pagina / primo piano), l'ingrandimento del primo piano usa CSS zoom e viene rasterizzato alla dimensione finale (Q2);
// le tre inquadrature hanno la stessa vignettatura + grana, come se le avesse girate la stessa macchina da presa; il nero è un vero fotogramma vuoto di nero puro (un battito di silenzio);
// la scheda di apertura è un titolo da prodotto finito: fondo a luce morbida + sopratitolo + titolo principale (wordmark tutto minuscolo di video-shotcraft) + sottotitolo (tagline del marchio); mentre il titolo principale appare in dissolvenza e si solleva, la spaziatura delle lettere va da
// 0.05em a −0.012em in lento raccoglimento (il «respiro» del titolo del trailer), il sottotitolo segue 6f dopo, dopo 63f l'intera immagine si congela.
import React from 'react';
import { AbsoluteFill, Freeze, useCurrentFrame, interpolate, Easing } from 'os-engine';
import { G, FakeDashboard } from '../../_fixtures/Fixtures';
import { Backdrop, EASE, FONT, Grain, Vignette, mix, ramp, tracking } from '../../_fixtures/Polish';
import { BRAND, PITCH } from '../../_fixtures/Brand';

export const TRAILER_BUMPER_DURATION = 140; // montaggio rapido 27f + nero 6f + ingresso del titolo 30f + fermo 77f

// linea temporale (fotogrammi)
const CUT_1 = 0; // inquadratura 1: variant A pagina intera
const CUT_2 = 9; // inquadratura 2: variant B pagina intera
const CUT_3 = 18; // inquadratura 3: variant A scheda della colonna centrale a 2.2x in primissimo piano
const BLACK = 27; // silenzio a nero puro
const TITLE = 33; // apertura vera e propria
const TITLE_IN = 16; // durata della dissolvenza in entrata + leggero sollevamento del titolo
const SETTLED = TITLE + 30; // raccoglimento della spaziatura completato = l'ultimo fotogramma di animazione di tutto il video

// leggera spinta dentro l'inquadratura del montaggio rapido: dentro l'inquadratura local 0→9f, scale 1→1.04 (velocità costante: un lento strisciare a velocità costante in 9f, attraverso i punti di taglio si legge come un unico respiro)
const push = (frame: number, start: number) =>
  interpolate(frame, [start, start + 9], [1, 1.04], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

// punto di messa a fuoco dell'inquadratura 3: centro della scheda superiore Top pages della colonna centrale (righe come /changelog) → spinta fino al centro dello schermo
const FOCUS_X = 1071;
const FOCUS_Y = 335;
const CLOSE = 2.2;

const Shot: React.FC<{ children: React.ReactNode; s: number }> = ({ children, s }) => (
  <AbsoluteFill style={{ background: G.canvas, overflow: 'hidden' }}>
    <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: '50% 50%' }}>{children}</AbsoluteFill>
    <Vignette strength={0.18} inner={0.5} color="#1a1c24" />
    <Grain opacity={0.05} />
  </AbsoluteFill>
);

export const TrailerBumper: React.FC = () => {
  const frame = useCurrentFrame();

  // — tratti 1–3: tre tagli rapidi di fila —
  if (frame < BLACK) {
    if (frame < CUT_2) {
      // inquadratura 1: A pagina intera + leggera spinta
      return (
        <Shot s={push(frame, CUT_1)}>
          <FakeDashboard variant="A" />
        </Shot>
      );
    }
    if (frame < CUT_3) {
      // inquadratura 2: B pagina intera + leggera spinta
      return (
        <Shot s={push(frame, CUT_2)}>
          <FakeDashboard variant="B" />
        </Shot>
      );
    }
    // inquadratura 3: A scheda della colonna centrale a 2.2x in primissimo piano (ingrandimento a livello di layout con CSS zoom), con la stessa leggera spinta sovrapposta
    return (
      <Shot s={push(frame, CUT_3)}>
        <div
          style={{
            position: 'absolute',
            // lo zoom ingrandisce anche i propri left/top: left = 960/s − cx ⇒ il punto di messa a fuoco cade al centro dello schermo
            left: 960 / CLOSE - FOCUS_X,
            top: 540 / CLOSE - FOCUS_Y,
            width: 1920,
            height: 1080,
            zoom: CLOSE,
          }}
        >
          <FakeDashboard variant="A" />
        </div>
      </Shot>
    );
  }

  // — tratto 4: silenzio a nero puro 6f, deve essere nero puro senza niente dentro —
  if (frame < TITLE) {
    return <AbsoluteFill style={{ background: '#000000' }} />;
  }

  // — tratto 5: apertura vera e propria — la scheda del titolo in dissolvenza in entrata + leggero sollevamento 16f, spaziatura delle lettere in lento raccoglimento per 30f e poi fermo —
  const opacity = interpolate(frame, [TITLE, TITLE + TITLE_IN], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  const rise = interpolate(frame, [TITLE, TITLE + TITLE_IN], [44, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const track = mix(0.05, -0.012, ramp(frame, TITLE, SETTLED - TITLE, EASE.out));
  const eyebrow = ramp(frame, TITLE + 2, 16, EASE.out);
  const sub = ramp(frame, TITLE + 6, 18, EASE.out);
  // il fondo dell'apertura si «accende» dal nero: lo sfondo passa in 12f dal nero al fondo a luce morbida (dopo il nero non si salta bruscamente a un grande bianco)
  const lightUp = ramp(frame, TITLE, 12, EASE.out);

  return (
    <AbsoluteFill style={{ background: '#000000', overflow: 'hidden', fontFamily: FONT.sans }}>
      <Freeze frame={SETTLED} active={frame >= SETTLED}>
        <AbsoluteFill style={{ opacity: lightUp }}>
          <Backdrop tone="light" light={{ x: 0.5, y: 0.36 }} vignette={0.2} />
        </AbsoluteFill>
      </Freeze>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transform: `translateY(${rise}px)`,
          }}
        >
          <div
            style={{
              opacity: eyebrow,
              fontSize: 34,
              fontWeight: 600,
              letterSpacing: '0.18em',
              color: G.accent,
              marginBottom: 30,
            }}
          >
            INTRODUCING
          </div>
          <div
            style={{
              opacity,
              fontFamily: BRAND.font,
              fontWeight: 800,
              fontSize: 176,
              lineHeight: 1,
              color: G.ink1,
              letterSpacing: `${track.toFixed(4)}em`,
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            {BRAND.name}
          </div>
          <div
            style={{
              opacity: sub,
              marginTop: 38,
              fontSize: 40,
              fontWeight: 500,
              color: G.ink2,
              letterSpacing: tracking(40),
            }}
          >
            {PITCH.en.taglines[1]}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
