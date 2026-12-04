// list-stack-press —— le schede di una lista salgono una per una dal fondo e si accumulano in pila, a ogni atterraggio l'intera pila viene schiacciata e rimbalza, il contatore salta di una tacca in sincronia
// «L'impilamento ha un peso»: a ogni nuova scheda che atterra, l'intera pila già assestata viene schiacciata e rimbalza — dal riscontro fisico si legge
// «questa è roba accumulata davvero». L'implementazione di riferimento è estratta da template ScenePapers:
// battuta di preparazione (il contatore si accende e si rimpicciolisce 4–6f prima della prima scheda, portando lo sguardo sull'area della pila); 5 schede con ritmo a intervalli uguali di 12f
// salgono da 600px sotto (inclinazione alternata ±2° che si raddrizza + scale 1.06→1); quando arriva la scheda successiva l'intera pila si abbassa di
// 6px e rimbalza in 8f (impulso stackPress — il tratto chiave del «peso»); dopo l'atterraggio la barra di evidenziazione cresce con 2–4f di ritardo;
// in chiusura una passata di glaze scorre sull'intera pila; il contatore DigitRoll nello spazio schermo scorre di una tacca a ogni scheda atterrata.
// Camera frontale (le inquadrature di pile/liste devono essere frontali, Q6), la camera segue la pila verso il basso.
// Livello di matericità (rifacimento):
// · la camera passa da 5 tratti di keyframe (ciascuno con proprio ease-in-out, velocità nulla sui keyframe) a un'unica curva continua alimentata fotogramma per fotogramma a PageCam2D
// · le schede in volo hanno motion blur verticale in base alla velocità; l'ombra diventa a due strati che variano con l'altezza da terra (ombra di contatto + ombra ambientale)
// · la barra di evidenziazione, misurata sullo screenshot, è allineata alla riga del nome del progetto «relativo al progetto», multiply sotto il testo (evidenziatore), senza più coprire il corpo del testo
// · il glaze ora passa dopo l'assestamento dell'ultima scheda ed è ritagliato dentro gli angoli arrotondati di ogni scheda (Q4)
// · le cifre del contatore usano esplicitamente il sans-serif di sistema + tabular-nums (prima ricadevano sul serif predefinito del browser), con scia verticale durante lo scorrimento
import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, Easing } from 'os-engine';
import { PageCam2D, CamKey2D } from '../../_fixtures/PageCam2D';
import { FONT, SpeedBlur, bezier, softShadow, velocity } from '../../_fixtures/Polish';
import layout from '../../_textures/live-layout.json';

export const LIST_STACK_PRESS_DURATION = 88; // 18–88f dentro lo shot a offset 0

const cards = layout.papers.cards;
const PAGE_H = layout.papers.pageH;
const MONO = FONT.mono;
const AMBER = 'oklch(52% 0.115 65)';
const FILES = ['paper1.png', 'paper2.png', 'paper3.png', 'paper4.png', 'paper5.png'];
// Misurato sullo screenshot: in ogni scheda la riga del nome del progetto «relativo al progetto» (px di pagina, coordinate dentro la scheda) — la barra di evidenziazione copre solo questa riga
const HL_TOP = 156, HL_H = 20, HL_LEFT = 16;
const HL_W = [187, 244, 247, 240, 191];

const CUES = [6, 18, 30, 42, 54]; // Prima della prima scheda si lasciano 6f per la battuta di preparazione (anticipation) del contatore
const DUR = 22;
const FLY_EASE = Easing.bezier(0.45, 0.05, 0.25, 1.12);
const TILTS = [2, -2, 2, -2, 2];

// Battuta di preparazione: il contatore si accende prima della prima scheda + leggera riduzione (0.96→1), portando lo sguardo sull'area della pila (una volta a livello di sequenza)
const ANTICIPATE_START = 0;
const ANTICIPATE_END = 6;

// Camera: un'unica curva continua (primo piano dell'intestazione di pagina 1.35 → panoramica dell'intera pila 0.86), segue la pila verso il basso;
// la posizione verticale parte per prima, zoom/dolly chiude un po' dopo, dopo 82f resta ferma lasciando spazio alla passata di luce e all'assestamento del conteggio
const CAM_END = 82;
const CY_EASE = bezier(0.42, 0, 0.2, 1);
const Z_EASE = bezier(0.3, 0, 0.18, 1);
const camAt = (f: number) => {
  const u = Math.min(1, Math.max(0, f / CAM_END));
  return { cx: 960, cy: 270 + (815 - 270) * CY_EASE(u), zoom: 1.35 + (0.86 - 1.35) * Z_EASE(u) };
};
// Keyframe fotogramma per fotogramma + interpolazione lineare = consegnare la curva continua così com'è a PageCam2D (il suo easing a tratti si fermerebbe sui keyframe)
const CAM_KEYS: CamKey2D[] = Array.from({ length: LIST_STACK_PRESS_DURATION }, (_, f) => ({ frame: f, ...camAt(f) }));
const LINEAR = (t: number) => t;

// odometer digit column — contachilometri continuo, senza rimontare: `pos` è la posizione continua sulla fascia di cifre
// (0→5), ogni scheda atterrata fa scorrere pos di una tacca in più. Lo scorrimento della singola tacca deve essere più breve dell'intervallo di 12f tra le schede,
// e l'ultima tacca deve fermarsi prima della fine dell'inquadratura — la scrittura con key che rimonta e riscorre 22f da 0 inciampa in entrambe
// (la tacca precedente non finisce mai di scorrere, l'ultimo fotogramma si ferma a 4).
const DIGITS = '0123456789';
const ROLL_DUR = 8; // Fotogrammi di scorrimento della singola tacca, < 12f dell'intervallo tra le schede
const ROLL_EASE = Easing.bezier(0.25, 0.8, 0.25, 1);
const rollAt = (frame: number) => {
  let pos = 0;
  for (const c of CUES) {
    pos += interpolate(frame, [c + DUR, c + DUR + ROLL_DUR], [0, 1], {
      extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ROLL_EASE,
    });
  }
  return pos;
};
const DigitRoll: React.FC<{ pos: number; lineH: number; color: string; blur: number }> = ({ pos, lineH, color, blur }) => (
  <span style={{ display: 'inline-flex', overflow: 'hidden', height: lineH, verticalAlign: 'bottom' }}>
    <span style={{ display: 'inline-block', height: lineH }}>
      <span style={{ display: 'block', transform: `translateY(${-pos * lineH}px)`, filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined }}>
        {(DIGITS + DIGITS).split('').map((d, j) => (
          <span
            key={j}
            style={{
              display: 'block', fontFamily: FONT.sans, fontWeight: 500, fontSize: 104, letterSpacing: '-0.04em',
              lineHeight: `${lineH}px`, color, fontVariantNumeric: 'tabular-nums',
            }}
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  </span>
);

// Progresso del volo (compreso l'overshoot) e spostamento verticale, come funzione pura del fotogramma — il motion blur di velocità va valutato su fotogrammi adiacenti
const flyT = (i: number, f: number) =>
  interpolate(f, [CUES[i], CUES[i] + DUR], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: FLY_EASE });
const flyY = (i: number, f: number) => 600 * (1 - flyT(i, f));

export const ListStackPress: React.FC = () => {
  const frame = useCurrentFrame();
  // Posizione continua del contatore: a ogni scheda atterrata (cue+DUR) avanza di una tacca, si ferma in 8f.
  // L'ultima scheda atterra a f76, si ferma a f84, prima di f88 in cui finisce l'inquadratura.
  const rollPos = rollAt(frame);
  const rollV = Math.abs(velocity(rollAt, frame)); // tacche/fotogramma

  // Battuta di preparazione: il contatore da 0→6f torna da scale 0.96 a 1 e si accende, lo sguardo viene portato prima sull'area della pila
  const antT = interpolate(frame, [ANTICIPATE_START, ANTICIPATE_END], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad),
  });
  const counterScale = 0.96 + 0.04 * antT;
  const counterOpacity = 0.3 + 0.7 * antT;

  // when a *later* card enters, the settled stack gets pressed down 6px then
  // springs back over ~8 frames
  const stackPress = (settledIndex: number) => {
    let press = 0;
    for (let j = settledIndex + 1; j < CUES.length; j++) {
      const cue = CUES[j];
      const p = interpolate(frame, [cue, cue + 4, cue + 8], [0, 6, 0], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin),
      });
      press = Math.max(press, p);
    }
    return press;
  };

  // glaze: dopo l'assestamento dell'ultima scheda a f76 passa dall'alto a sinistra sull'intera pila (coordinate di pagina), visibile solo dentro gli angoli arrotondati delle schede
  const glazeX = interpolate(frame, [74, 87], [-500, 2300], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.45, 0, 0.35, 1),
  });
  const glazeVis = interpolate(frame, [74, 77, 84, 87], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#faf7f2' }}>
      <PageCam2D src="textures/live/papers-full.png" pageH={PAGE_H} keys={CAM_KEYS} ease={LINEAR}>
        {/* cover the printed cards so blank slots stack in */}
        {cards.map((c, i) => (
          <div
            key={`slot-${i}`}
            style={{
              position: 'absolute', left: c.x - 12, top: c.y - 10,
              width: c.w + 24, height: c.h + 20, background: '#faf7f2',
              opacity: frame >= CUES[i] + DUR - 2 ? 0 : 1,
            }}
          />
        ))}

        {cards.map((c, i) => {
          const cue = CUES[i];
          const t = flyT(i, frame);
          if (t <= 0) return null;
          const settled = t >= 0.999;
          const dy = flyY(i, frame) + (settled ? stackPress(i) : 0);
          const rot = TILTS[i] * (1 - t);
          const scale = 1.06 - 0.06 * t;
          // Altezza da terra: nel tratto di volo mappa 0–56px sulla corsa residua, assestata 3px (più aderente a terra quando viene schiacciata)
          const elev = settled ? 3 - stackPress(i) * 0.3 : 3 + 53 * Math.min(1, Math.max(0, 1 - t));
          const vy = settled ? 0 : velocity((f) => flyY(i, f), frame);

          // Barra di evidenziazione: cresce 3f dopo l'atterraggio; l'ultima scheda dista dal punto di taglio solo 12f, ritmo compresso a 5f di crescita + 4f di dissolvenza
          const lastCard = i === CUES.length - 1;
          const hlStart = cue + DUR + (lastCard ? 2 : 3);
          const hlLen = lastCard ? 5 : 7;
          const hlGrow = interpolate(frame, [hlStart, hlStart + hlLen], [0, 1], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.3, 0, 0.2, 1),
          });
          const hlFade = interpolate(frame, [hlStart + hlLen, hlStart + hlLen + (lastCard ? 4 : 5)], [1, 0], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          });

          const card = (
            <div
              style={{
                position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h,
                transform: `translateY(${dy.toFixed(3)}px) rotate(${rot.toFixed(4)}deg) scale(${scale.toFixed(5)})`,
                transformOrigin: 'center center', borderRadius: 12,
                boxShadow: softShadow(elev, { color: '#3c2d1e', strength: 1.15 }),
              }}
            >
              <div style={{ position: 'absolute', inset: 0, borderRadius: 12, overflow: 'hidden' }}>
                <Img src={staticFile(`textures/live/${FILES[i]}`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
                {hlGrow > 0 && hlFade > 0 ? (
                  // Evidenziatore: multiply sotto il testo, il testo mantiene la sua profondità originale
                  <div
                    style={{
                      position: 'absolute', left: HL_LEFT, top: HL_TOP, height: HL_H,
                      width: HL_W[i] * hlGrow, borderRadius: 3,
                      background: 'oklch(90% 0.075 82)', mixBlendMode: 'multiply', opacity: 0.85 * hlFade,
                      pointerEvents: 'none',
                    }}
                  />
                ) : null}
                {/* glaze: una luce morbida obliqua, passa in modo continuo sull'intera pila secondo le coordinate di pagina, ritagliata dagli angoli arrotondati di ogni scheda */}
                {glazeVis > 0 && (
                  <div
                    style={{
                      position: 'absolute', top: -200, height: c.h + 400, left: glazeX - c.x - (c.y - 200) * 0.25, width: 360,
                      transform: 'rotate(14deg)', opacity: glazeVis * 0.55, mixBlendMode: 'soft-light',
                      background: 'linear-gradient(90deg, rgba(255,236,200,0), rgba(255,226,170,0.95) 45%, rgba(255,226,170,0.95) 55%, rgba(255,236,200,0))',
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </div>
              {/* Bordo luminoso da 1px in alto + filo sottile (la scheda dello screenshot ha già un leggero contorno, qui si aggiunge solo la luce) */}
              <div style={{ position: 'absolute', inset: 0, borderRadius: 12, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)', pointerEvents: 'none' }} />
            </div>
          );
          return Math.abs(vy) > 1 ? (
            <SpeedBlur key={FILES[i]} vx={0} vy={vy} amount={0.22} max={14}>
              {card}
            </SpeedBlur>
          ) : (
            <React.Fragment key={FILES[i]}>{card}</React.Fragment>
          );
        })}
      </PageCam2D>

      {/* screen-space counter, top-right — lands one digit per card */}
      <div
        style={{
          position: 'absolute', top: 70, right: 96, textAlign: 'right',
          pointerEvents: 'none', opacity: counterOpacity,
          transform: `scale(${counterScale})`, transformOrigin: 'top right',
        }}
      >
        <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 500, letterSpacing: '0.18em', color: 'oklch(48% 0.008 82)', textTransform: 'uppercase' }}>
          Paper Radar
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
          <DigitRoll pos={rollPos} lineH={104 * 1.12} color={AMBER} blur={Math.min(6, rollV * 30)} />
        </div>
        <div style={{ height: 1, background: 'oklch(80% 0.01 82)', margin: '8px 0 10px auto', width: 220 }} />
        <div style={{ fontFamily: MONO, fontSize: 19, letterSpacing: '0.14em', color: 'oklch(52% 0.008 82)', textTransform: 'uppercase' }}>
          Of 31 Fetched Today
        </div>
      </div>
    </AbsoluteFill>
  );
};
