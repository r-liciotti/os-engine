// jump-cut-punch-in a tre livelli (jump-cut-punch-in) — montaggio ritmico｜jump cut di Godard / punch-in da documentario.
// FakeDashboard composizione fissa A, il centro dell'ingrandimento è inchiodato al centro della scheda centrale della 2ª riga (Deploys)
// (1071px, 817px). Tre tagli netti senza interpolazione ingrandiscono a gradini: il salto stesso è volutamente a zero interpolate,
// il fotogramma di passaggio arriva in un colpo solo. A ogni fotogramma di salto si sovrappongono 2f di impulso di scurimento brightness 0.92 a tutta immagine come tick.
// Fotogrammi chiave: 0–34 scale 1.0 → al fotogramma 35 salta direttamente a 1.6 (35–36 impulso di scurimento) → al fotogramma 70 salta direttamente a 2.6
// (70–71 impulso di scurimento) → ultima marcia 86–134 tutta ferma (49f ≥45f).
// Resa: l'ingrandimento usa CSS zoom (scala a livello di layout, Chromium rasterizza alla dimensione ingrandita, a 2.6x i bordi del testo restano nitidi, Q2);
// dentro ciascuna delle prime due marce c'è una deriva lentissima di spinta dello 0.8% (in-out, nessun salto di velocità in partenza e arrivo) perché il fermo non sia morto, il salto resta un taglio netto;
// dopo che l'ease-out di 16f dell'ultima marcia si è concluso, vera immobilità. La scheda bersaglio ha il vero «stato selezionato» della UI (sottile anello color accento + alone morbido),
// al terzo salto «è questo» l'anello di selezione si accentua di un gradino; la vignettatura si stringe a ogni marcia e spinge lo sguardo sul bersaglio, grana del 4.5% in tutto il video.
import React from 'react';
import { AbsoluteFill, Freeze, useCurrentFrame } from 'os-engine';
import { G, FakeDashboard } from '../../_fixtures/Fixtures';
import { EASE, Grain, Vignette, mix, ramp } from '../../_fixtures/Polish';

export const JUMP_CUT_PUNCH_IN_DURATION = 135; // 35f campo lungo + 35f piano medio + 65f ultima marcia (inclusi 49f di vera immobilità)

// geometria della scheda bersaglio (scheda centrale della 2ª riga della griglia 3×2):
// barra laterale 220 + margine interno 36; larghezza scheda (1920-220-72-56)/3 = 524.67, altezza scheda (1080-72-72-28)/2 = 454
const CARD_L = 220 + 36 + 524.67 + 28; // ≈808.67
const CARD_T = 72 + 36 + 454 + 28; // 590
const CARD_W = 524.67;
const CARD_H = 454;
const ORIGIN_X = CARD_L + CARD_W / 2; // ≈1071
const ORIGIN_Y = CARD_T + CARD_H / 2; // 817

const JUMP_1 = 35;
const JUMP_2 = 70;
const STEPS = [1.0, 1.6, 2.6]; // differenza tra marce ≥1.5×, altrimenti si legge come un'immagine che trema per un attimo

// marce dei tre tagli netti (zero interpolazione)
const stepAt = (f: number): number => (f < JUMP_1 ? 0 : f < JUMP_2 ? 1 : 2);

// deriva dentro la marcia: le prime due marce spingono dello 0.8% in-out nell'arco di 35f (inquadratura viva), l'ultima spinge dello 0.8% con ease-out in 16f e poi si ferma
const driftAt = (f: number): number => {
  const st = stepAt(f);
  if (st === 0) return mix(1, 1.008, ramp(f, 0, JUMP_1, EASE.smooth));
  if (st === 1) return mix(1, 1.008, ramp(f, JUMP_1, JUMP_2 - JUMP_1, EASE.smooth));
  return mix(1, 1.008, ramp(f, JUMP_2, 16, EASE.out));
};

// impulso di scurimento di 2f sul fotogramma di jump cut (brightness 0.92 a tutta immagine)
const pulseAt = (f: number): number =>
  (f >= JUMP_1 && f <= JUMP_1 + 1) || (f >= JUMP_2 && f <= JUMP_2 + 1) ? 0.92 : 1;

export const JumpCutPunchIn: React.FC = () => {
  const frame = useCurrentFrame();
  const st = stepAt(frame);
  const s = STEPS[st]; // moltiplicatore della marcia: usa CSS zoom (a livello di layout, cambia una sola volta per marcia)
  const drift = driftAt(frame); // deriva dentro la marcia: usa transform (liscio a livello di sub-pixel, non innesca il reflow)
  const b = pulseAt(frame);

  // anello di selezione: nelle prime due marce è presente in silenzio, dal terzo salto «è questo» si accentua di un gradino con ease-out di 8f (livello di elemento, non anima l'immagine)
  const lock = ramp(frame, JUMP_2, 8, EASE.out);
  const ringA = mix(0.42, 0.85, lock);
  const haloA = mix(0.07, 0.14, lock);

  return (
    <AbsoluteFill style={{ background: G.canvas, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          filter: b < 1 ? `brightness(${b})` : undefined,
          transform: `scale(${drift})`,
          transformOrigin: `${ORIGIN_X}px ${ORIGIN_Y}px`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            // lo zoom ingrandisce anche i propri left/top: left = O/s − O ⇒ il centro dell'ingrandimento O non si muove sullo schermo (jump cut con lo stesso origin)
            left: ORIGIN_X / s - ORIGIN_X,
            top: ORIGIN_Y / s - ORIGIN_Y,
            width: 1920,
            height: 1080,
            zoom: s,
          }}
        >
          <FakeDashboard variant="A" />
          {/* stato selezionato della scheda bersaglio: sottile anello da 1.5px color accento + alone morbido, ingrandito insieme alla composizione */}
          <div
            style={{
              position: 'absolute',
              left: CARD_L - 5,
              top: CARD_T - 5,
              width: CARD_W + 10,
              height: CARD_H + 10,
              borderRadius: 19,
              border: `1.5px solid rgba(91,99,211,${ringA.toFixed(3)})`,
              boxShadow: `0 0 0 5px rgba(91,99,211,${haloA.toFixed(3)}), 0 18px 48px -18px rgba(91,99,211,${(haloA * 1.6).toFixed(3)})`,
              boxSizing: 'border-box',
              pointerEvents: 'none',
            }}
          />
        </div>
      </div>
      {/* vignettatura dell'inquadratura: più la marcia è vicina più pesa, spinge lo sguardo sulla scheda bersaglio */}
      <Vignette strength={[0.1, 0.14, 0.18][st]} inner={0.52} color="#1a1c24" cx={ORIGIN_X / 1920} cy={0.56} />
      {/* la grana si congela quando l'ultima marcia finisce di spingere (86f), nella coda dell'ultima marcia vera immobilità a livello di pixel */}
      <Freeze frame={JUMP_2 + 16} active={frame >= JUMP_2 + 16}>
        <Grain opacity={0.045} />
      </Freeze>
    </AbsoluteFill>
  );
};
