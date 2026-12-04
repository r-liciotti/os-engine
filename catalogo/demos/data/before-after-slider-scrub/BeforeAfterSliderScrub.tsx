// before-after-slider-scrub — cursore di confronto prima/dopo
// FakeDashboard, due versioni sovrapposte: before = maschera grigiastra a basso contrasto («prima del trattamento»), after = versione normale e nitida.
// Barra divisoria verticale con maniglia circolare: dall'8% a sinistra scatta veloce fino al 70% (overshoot al 76% e rimbalzo),
// poi torna lenta fino al 40% e si ferma. Dove passa la barra, after si rivela (clip-path inset segue la x della barra).
// Il contrasto tra strattone veloce e scansione lenta è la chiave del ritmo. Da f=110 tutto fermo (40f).
//
// Salto di qualità: before passa dalla versione autogol «scala di grigi + velo grigio» a uno stato non trattato credibile (leggero fuori fuoco + saturazione ridotta + nebbia a basso contrasto);
// le etichette d'angolo diventano vere capsule Before / After, ognuna nel proprio livello e ritagliata insieme alla linea di divisione; la barra diventa una linea bianca da 2px +
// contorno sottilissimo + ombra morbida ai lati; la maniglia è un pulsante bianco rotondo con luce interna + doppia freccia vettoriale; prima dello strattone c'è un richiamo preparatorio di 4f, e durante lo scatto la maniglia
// si stira in orizzontale in base alla velocità + motion blur direzionale, e torna a zero quando si ferma.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { G, FakeDashboard } from '../../_fixtures/Fixtures';
import { EASE, FONT, Grain, SpeedBlur, mix, ramp, softShadow, tracking, velocity } from '../../_fixtures/Polish';

export const BEFORE_AFTER_SLIDER_SCRUB_DURATION = 150; // 110f di azione + 40f di immobilità vera

// Timeline (la posizione della barra è espressa in percentuale della larghezza dell'immagine)
const PRE = 10; // Preparazione: 10→14 richiamo a sinistra dell'1.5% («caricamento» prima dello strattone)
const T0 = 14; // Punto di partenza dello strattone
const FLING = 26; // Strattone: 14→26 (12f fino al 76%)
const BOUNCE = 38; // Rimbalzo: 26→38 assestamento al 70%
const HOLD = 56; // Pausa per guardare bene
const SCRUB = 104; // Scansione lenta: 56→104 (48f fino al 40%) — velocità circa 1/5 dello strattone

const posAt = (f: number): number => {
  if (f < T0) return mix(8, 6.5, ramp(f, PRE, T0 - PRE, EASE.smooth));
  if (f < FLING) return mix(6.5, 76, ramp(f, T0, FLING - T0, EASE.out));
  if (f < BOUNCE) return mix(76, 70, ramp(f, FLING, BOUNCE - FLING, EASE.smooth));
  if (f < HOLD) return 70;
  return mix(70, 40, ramp(f, HOLD, SCRUB - HOLD, EASE.smooth));
};

const W = 1920;
const H = 1080;

// Capsule d'angolo: nello spazio vuoto a metà della barra superiore (non coprono titolo della scheda/barra laterale); before sfondo bianco testo scuro, after sfondo scuro testo bianco + puntino d'accento
const Tag: React.FC<{ label: string; x: number; accent?: boolean; muted?: boolean }> = ({ label, x, accent, muted }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: 15,
      height: 42,
      padding: '0 18px 0 15px',
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      borderRadius: 21,
      background: accent ? G.ink1 : 'rgba(255,255,255,0.88)',
      border: accent ? '1px solid rgba(255,255,255,0.08)' : `1px solid ${G.hairlineStrong}`,
      boxShadow: `inset 0 1px 0 rgba(255,255,255,${accent ? 0.12 : 0.9}), ${softShadow(accent ? 10 : 4)}`,
      fontFamily: FONT.sans,
      fontSize: 20,
      fontWeight: 600,
      letterSpacing: tracking(20, false),
      color: accent ? '#ffffff' : muted ? G.ink2 : G.ink1,
      whiteSpace: 'nowrap',
    }}
  >
    <span
      style={{
        width: 9,
        height: 9,
        borderRadius: 5,
        background: accent ? '#8f96f0' : G.ink3,
        boxShadow: accent ? '0 0 0 3px rgba(143,150,240,0.22)' : 'none',
      }}
    />
    {label}
  </div>
);

export const BeforeAfterSliderScrub: React.FC = () => {
  const frame = useCurrentFrame();
  const p = posAt(frame); // Posizione della barra in %
  const x = (p / 100) * W;

  // Velocità (px/fotogramma): guida stiramento della maniglia e motion blur, 0 da fermo
  const vx = velocity((f) => (posAt(f) / 100) * W, frame);
  const speed = Math.abs(vx);
  const squish = 1 + Math.min(speed / 110, 1) * 0.18; // Picco 1.18
  const press = 1 - 0.06 * Math.sin(Math.PI * ramp(frame, PRE, FLING - PRE, EASE.linear)); // Durante lo strattone la maniglia viene «pizzicata» e si restringe leggermente

  return (
    <AbsoluteFill style={{ background: G.bg, overflow: 'hidden' }}>
      {/* before: «prima del trattamento» credibile — leggero fuori fuoco + saturazione ridotta + basso contrasto, con sopra un velo di nebbia grigio caldo */}
      <div style={{ position: 'absolute', inset: 0, filter: 'blur(1.6px) saturate(0.18) contrast(0.72) brightness(1.04)' }}>
        <FakeDashboard variant="A" />
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(214,212,206,0.30), rgba(196,194,188,0.38))' }} />
      <Tag label="Before" x={1372} muted />

      {/* after: versione normale e nitida, rivelata a sinistra della barra; l'etichetta After sta in questo livello e viene ritagliata insieme alla linea di divisione */}
      <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${W - x}px 0 0)` }}>
        <FakeDashboard variant="A" />
        {/* x si sposta a destra insieme al breadcrumb (video-shotcraft › Overview), diventato più lungo con il branding di FakeDashboard; ai due lati (selettore del periodo / barra divisoria nel fermo immagine) restano ~20px liberi */}
        <Tag label="After" x={646} accent />
      </div>

      {/* Bordo di rivelazione: sul lato di after un'ombra di contatto leggerissima di 24px, per dare ai due livelli un rapporto davanti/dietro (ritagliata dentro after) */}
      <div
        style={{
          position: 'absolute',
          left: x - 24,
          top: 0,
          width: 24,
          height: H,
          background: 'linear-gradient(90deg, rgba(16,18,26,0), rgba(16,18,26,0.07))',
        }}
      />

      {/* Barra divisoria + maniglia circolare: durante lo strattone la maniglia si stira in orizzontale in base alla velocità, e barra e maniglia ricevono insieme un motion blur direzionale */}
      <SpeedBlur vx={vx} amount={0.12} max={14}>
        {/* Barra divisoria: linea bianca da 2px + contorno sottilissimo + ombra morbida ai lati */}
        <div
          style={{
            position: 'absolute',
            left: x - 1,
            top: 0,
            width: 2,
            height: H,
            background: '#ffffff',
            boxShadow: '0 0 0 1px rgba(16,18,26,0.10), 0 0 22px rgba(16,18,26,0.22)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: x - 38,
            top: H / 2 - 38,
            width: 76,
            height: 76,
            borderRadius: 38,
            background: 'linear-gradient(180deg, #ffffff, #f4f4f2)',
            border: `1px solid ${G.hairlineStrong}`,
            boxShadow: `inset 0 1px 0 #ffffff, ${softShadow(14 + Math.min(speed / 8, 18))}`,
            transform: `scale(${press * squish}, ${press})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
          }}
        >
          <svg width={36} height={20} viewBox="0 0 36 20" style={{ display: 'block' }}>
            <path d="M11 3 L4 10 L11 17" fill="none" stroke={G.ink2} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M25 3 L32 10 L25 17" fill="none" stroke={G.ink2} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </SpeedBlur>

      <Grain opacity={0.04} />
    </AbsoluteFill>
  );
};
