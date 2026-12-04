// reticle-lock-on — aggancio del mirino (HUD di Iron Man / il gioco di Ender)
// FakeDashboard a riposo. Un'inquadratura formata da quattro angolari a L vola dentro dal fuori campo (inquadratura grande),
// supera il bersaglio e rimbalza, poi si contrae fino ad aderire ai quattro angoli della card bersaglio e con uno «scatto» si aggancia e si ferma; nel fotogramma di aggancio la card si illumina leggermente +
// sopra compare una riga di piccola etichetta. L'immagine non si congela, è una cattura in movimento.
// f0–14 pannello a riposo; f14–24 ingresso in volo; f20–46 contrazione (con overshoot e rimbalzo); f46 aggancio;
// etichetta f48–58 compare; poi immobile ≥30f (lunghezza totale 90f).
//
// Miglioramento della resa: aggiunta la durata di esportazione (il workbench la deduceva dal sorgente come 24f e mostrava solo metà dell'ingresso in volo); il riquadro bersaglio usa la geometria reale della fixture
// della card (524×454, l'altezza originale 425 era sbagliata di 29px e non agganciava il bordo inferiore); gli angolari passano da blocchi neri pieni da 10px a tratti con terminazioni arrotondate da 5px nel colore di accento
// + base di contorno bianco (leggibili su qualsiasi fondo) + tacche a croce al centro; il tratto di ingresso in volo ha un motion blur obliquo in base alla velocità;
// la contrazione si sovrappone all'ingresso in volo, con un overshoot continuo e un easing asimmetrico (non si ferma più a ogni keyframe); nel fotogramma di aggancio gli angolari fanno uno «scatto» di
// stringimento a impulso, il bersaglio si illumina leggermente con un gradiente chiaro in alto tagliato sugli angoli arrotondati + contorno nel colore di accento, il resto dell'immagine si scurisce leggermente per mettere a fuoco; l'etichetta diventa una
// capsula scura da livello editoriale (punto di stato + nome della card + numero di aggancio monospazio); l'intera ripresa si spinge lentissimamente verso il bersaglio, «indicare mentre il flusso continua».
import React from 'react';
import { useCurrentFrame, interpolate, Easing } from 'os-engine';
import { G, FakeDashboard } from '../../_fixtures/Fixtures';
import { EASE, FONT, Grain, SpeedBlur, mix, ramp } from '../../_fixtures/Polish';

export const RETICLE_LOCK_ON_DURATION = 90; // 3s: ingresso in volo → aggancio → etichetta → immobile ≥1s

// Bersaglio: la 2ª card della griglia della variante A (al centro della prima riga). Geometria della fixture: card 524×454 @ x=808, y=108
const CARD_X = 808;
const CARD_Y = 108;
const CARD_W = 524;
const CARD_H = 454;
const PAD = 16; // Distanza di respiro tra angolari e card dopo l'aggancio

const TCX = CARD_X + CARD_W / 2;
const TCY = CARD_Y + CARD_H / 2;

const FLY_IN = 14; // Inizio dell'ingresso in volo
const FLY_END = 24; // Fine dell'ingresso in volo (l'inquadratura grande è a posto)
const SHRINK0 = 20; // Inizio della contrazione (si sovrappone di 4f con la coda dell'ingresso in volo, azione continua senza pause)
const UNDER = 40; // Istante in cui supera il bersaglio (0.94×)
const LOCK_END = 46; // Fotogramma di aggancio
const LABEL0 = LOCK_END + 2;
const LABEL_END = LOCK_END + 12;

const ARM = 58; // Lunghezza del braccio della L
const THICK = 5; // Spessore del tratto della L
const INK = G.accent; // Colore degli angolari: l'unico colore di accento

const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

// Spostamento d'ingresso in volo (px): l'intera inquadratura si lancia dentro dal fuori campo in basso a destra, ease-out cubic
const flyAt = (f: number) => {
  const t = interpolate(f, [FLY_IN, FLY_END], [0, 1], { easing: Easing.out(Easing.cubic), ...clamp });
  return { x: (1 - t) * 1100, y: (1 - t) * 620 };
};
// Moltiplicatore di contrazione: 2.2 → 0.94 (swift con easing asimmetrico, supera il bersaglio) → 1 (rimbalzo ease-out e assestamento)
const shrinkAt = (f: number) =>
  f < UNDER ? mix(2.2, 0.94, ramp(f, SHRINK0, UNDER - SHRINK0, EASE.swift)) : mix(0.94, 1, ramp(f, UNDER, LOCK_END - UNDER, EASE.out));

export const ReticleLockOn: React.FC = () => {
  const frame = useCurrentFrame();

  const fly = flyAt(frame);
  const fly0 = flyAt(frame - 0.5);
  const fly1 = flyAt(frame + 0.5);
  const shrink = shrinkAt(frame);
  // «Scatto» dell'aggancio: nell'istante del blocco gli angolari si stringono ancora di 6px verso l'interno e poi rimbalzano (4f)
  const bite = interpolate(frame, [LOCK_END, LOCK_END + 1, LOCK_END + 5], [0, 1, 0], clamp);
  const hw = (CARD_W / 2 + PAD) * shrink - 6 * bite;
  const hh = (CARD_H / 2 + PAD) * shrink - 6 * bite;

  // Fotogramma di aggancio: la card si illumina leggermente (flash rapido a 0.55 e poi si ferma a 0.28; tagliato sugli angoli arrotondati della card)
  const glow = interpolate(frame, [LOCK_END, LOCK_END + 3, LOCK_END + 10], [0, 0.55, 0.28], clamp);
  // Messa a fuoco: fuori dal bersaglio leggero oscuramento (entro 10f dal blocco arriva a 0.10)
  const focus = interpolate(frame, [LOCK_END - 2, LOCK_END + 10], [0, 1], { easing: Easing.out(Easing.cubic), ...clamp });

  // Etichetta: dopo l'aggancio compare sopra l'angolare in alto a sinistra (scale back con overshoot + dissolvenza in entrata)
  const labelT = interpolate(frame, [LABEL0, LABEL_END], [0, 1], { easing: Easing.out(Easing.back(1.8)), ...clamp });

  // Camera: per tutto il tempo si spinge lentissimamente verso il bersaglio (1 → 1.035), smooth in-out, senza scatti di velocità all'inizio e alla fine
  const cam = mix(1, 1.035, ramp(frame, 0, RETICLE_LOCK_ON_DURATION - 1, EASE.smooth));

  const showReticle = frame >= FLY_IN;
  const locked = frame >= LOCK_END;
  const reticleOp = interpolate(frame, [FLY_IN, FLY_IN + 3], [0, 1], clamp);

  // I quattro angoli a L: posizione = centro ± (hw, hh), ciascuno speculare
  const corners = [
    { x: TCX - hw, y: TCY - hh, sx: 1, sy: 1 },
    { x: TCX + hw, y: TCY - hh, sx: -1, sy: 1 },
    { x: TCX - hw, y: TCY + hh, sx: 1, sy: -1 },
    { x: TCX + hw, y: TCY + hh, sx: -1, sy: -1 },
  ];
  // Tratto della L: base bianca (espansa di 2px) + nucleo nel colore di accento, terminazioni arrotondate
  const stroke = (w: number, h: number, under: boolean): React.CSSProperties => ({
    position: 'absolute', left: under ? -2 : 0, top: under ? -2 : 0,
    width: w + (under ? 4 : 0), height: h + (under ? 4 : 0), borderRadius: 4,
    background: under ? 'rgba(255,255,255,0.92)' : INK,
    boxShadow: under ? '0 2px 6px rgba(16,18,40,0.18)' : 'none',
  });

  return (
    <div style={{ width: 1920, height: 1080, background: G.bg, overflow: 'hidden', position: 'relative' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${cam})`, transformOrigin: `${TCX}px ${TCY}px` }}>
        <FakeDashboard variant="A" />
        {/* Oscuramento di messa a fuoco: un enorme box-shadow attorno alla card bersaglio (vuoto sul bersaglio, angoli arrotondati coerenti) */}
        {focus > 0 && (
          <div style={{
            position: 'absolute', left: CARD_X, top: CARD_Y, width: CARD_W, height: CARD_H, borderRadius: 14,
            boxShadow: `0 0 0 3000px rgba(16,18,28,${(0.1 * focus).toFixed(3)})`, pointerEvents: 'none',
          }} />
        )}
        {/* Strato di leggera illuminazione dell'aggancio: renderizzato in modo condizionale, non esiste prima del blocco; gradiente chiaro in alto e tenue in basso tagliato sugli angoli arrotondati + sottile contorno nel colore di accento */}
        {locked && (
          <div style={{
            position: 'absolute', left: CARD_X, top: CARD_Y, width: CARD_W, height: CARD_H, borderRadius: 14,
            overflow: 'hidden', pointerEvents: 'none',
            boxShadow: `0 0 0 1.5px rgba(91,99,211,${(0.55 * focus).toFixed(3)}), 0 18px 48px -16px rgba(91,99,211,${(0.35 * focus).toFixed(3)})`,
          }}>
            <div style={{
              position: 'absolute', inset: 0, opacity: glow,
              background: 'linear-gradient(180deg, rgba(255,255,255,1) 0%, rgba(255,255,255,0.55) 60%, rgba(255,255,255,0.35) 100%)',
            }} />
          </div>
        )}
        {showReticle && (
          <SpeedBlur vx={fly1.x - fly0.x} vy={fly1.y - fly0.y} amount={0.3} max={22}>
            <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${fly.x}px, ${fly.y}px)`, opacity: reticleOp }}>
              {corners.map((c, i) => (
                <div key={i} style={{ position: 'absolute', left: c.x, top: c.y, transform: `scale(${c.sx}, ${c.sy})`, transformOrigin: '0 0' }}>
                  {/* Angolare a L: braccio orizzontale + braccio verticale (prima la base, poi il nucleo) */}
                  <div style={stroke(ARM, THICK, true)} />
                  <div style={stroke(THICK, ARM, true)} />
                  <div style={stroke(ARM, THICK, false)} />
                  <div style={stroke(THICK, ARM, false)} />
                </div>
              ))}
              {/* Tacca a croce al centro: visibile durante il volo, sfuma dopo il blocco (passaggio semantico da mirino a inquadratura) */}
              {[0, 1].map((k) => (
                <div key={k} style={{
                  position: 'absolute', left: TCX - (k ? 1.5 : 14), top: TCY - (k ? 14 : 1.5), width: k ? 3 : 28, height: k ? 28 : 3,
                  borderRadius: 2, background: INK, opacity: 0.8 * (1 - focus), boxShadow: '0 0 0 2px rgba(255,255,255,0.85)',
                }} />
              ))}
            </div>
          </SpeedBlur>
        )}
        {/* Piccola etichetta: compare proprio sopra l'angolare in alto a sinistra (cade nello spazio vuoto della barra superiore, non copre il titolo della card vicina) */}
        {frame >= LABEL0 && (
          <div style={{
            position: 'absolute', left: TCX - hw + 2, top: TCY - hh - 70,
            transform: `scale(${labelT})`, transformOrigin: '0 100%', opacity: Math.min(1, labelT * 1.5),
            display: 'flex', alignItems: 'center', gap: 14, whiteSpace: 'nowrap',
            background: 'linear-gradient(180deg, #23252c 0%, #17181d 100%)', color: '#fff', fontFamily: FONT.sans,
            padding: '10px 16px 10px 14px', borderRadius: 12,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.10), 0 0 0 1px rgba(0,0,0,0.25), 0 2px 4px rgba(16,18,24,0.18), 0 16px 32px -10px rgba(16,18,24,0.45)',
          }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: '#8a91ff', boxShadow: '0 0 0 4px rgba(138,145,255,0.22)' }} />
            <span style={{ fontSize: 30, fontWeight: 600, letterSpacing: '-0.015em' }}>Top pages</span>
            <span style={{
              fontFamily: FONT.mono, fontSize: 18, fontWeight: 500, letterSpacing: '0.08em', color: 'rgba(255,255,255,0.55)',
              padding: '4px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.07)',
            }}>LOCK 02</span>
          </div>
        )}
      </div>
      <Grain opacity={0.035} />
    </div>
  );
};
