// Pulsazione del peso del carattere (font-weight-pump) — i tratti del titolo si ispessiscono al ritmo e tornano indietro, come se il testo ballasse seguendo la grancassa.
//
// Seconda riedizione (poster da locale notturno · pila di eco del testo):
// - look = aurora (notte viola profondo · neon viola-rosa). Il protagonista è «LOUDER» da 250px: a riposo è un carattere sottile di peso 250, con spazi tra una lettera e l'altra
//   (ogni lettera è inchiodata in uno slot impaginato sul peso 900), all'arrivo della grancassa i tratti riempiono di colpo lo slot diventando un carattere pieno nero, poi con un decadimento a potenza tornano sottili —
//   la «fessura che si chiude a ogni battito» è già di per sé il ritmo. Il testo non si sposta e non si riorganizza, si muovono solo le proprietà.
// - progressione del ritmo (128 BPM, 14f a battito, due battute + un drop):
//   la prima battuta ha solo la pulsazione della parola principale; nella seconda battuta sopra e sotto crescono una riga ciascuna di eco con contorno, che pulsano 2f dopo la parola principale e vengono spinte via dall'urto (seguono);
//   al 9° battito drop: la parola principale sale a 900 e non torna più sottile, ma si assesta al peso 780, si riempie con gradiente viola→rosa, le eco spinte via tornano in posizione,
//   una fascia di luce orizzontale la attraversa (Q4: solo al protagonista, una volta) — il fotogramma finale è un poster completo.
// - il rimbalzo è sfalsato «prima si chiude il centro, poi i lati» (finestra di decadimento 9f → 13f), si legge come un urto che si propaga dal centro verso i due lati;
//   il primo battito di ogni battuta è accentato: in più scaleX +6%, tinto di rosa. In basso un sequencer a passi di 8+1 celle fa da riferimento muto (quale cella si accende = a che battito siamo).
// - niente pompaggio/tremolio dell'intera immagine a ogni battito (caso di riferimento del tremolio ritmico): solo il testo, la luce morbida dietro il testo e le celle del sequencer si muovono con il battito.
//
// Tabella dei tempi (30fps, in tutto 165f):
//   0–15    preparazione: LOUDER sottile, celle vuote del sequencer, sopra-titolo (marchio video-shotcraft + logotipo) al loro posto, la luce dietro il testo respira lentissimamente
//   16–58   prima battuta 4 battiti (16/30/44/58), ogni battito finestra di decadimento 9–13f, distanza tra i battiti 14f > finestra di decadimento
//   64–72   le righe-eco entrano in dissolvenza, si allontanano sopra e sotto
//   72–114  seconda battuta 4 battiti, le eco seguono il battito 2f in ritardo, spinte via di 26px
//   128     drop: peso 900 + gradiente + fascia di luce, in ~12f ricade a 780 e si ferma; il sottotitolo (punto di forza di video-shotcraft) sale parola per parola
//   140–165 hold
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const FONT_WEIGHT_PUMP_DURATION = 165;

const L = LOOKS.aurora;

const BEATS = [16, 30, 44, 58, 72, 86, 100, 114];
const DROP = 128;
const DOWN = new Set([0, 4]); // Il primo battito di ogni battuta è accentato
const TEXT = 'LOUDER';
const SIZE = 240;
const CY = 505; // Centro della riga della parola principale (un po' sopra il centro dell'immagine, per lasciare spazio al sottotitolo e al sequencer sotto)
const W_REST = 250; // Peso a riposo (sottile)
const W_PEAK = 900;
const W_FINAL = 780; // Peso a cui ci si ferma dopo il drop
const DECAY = 9; // Finestra di decadimento della lettera centrale
const SPREAD = 1.6; // Per ogni lettera di distanza dal centro, la finestra di decadimento ha 1.6f in più
const ECHO_IN = 64;
const ECHO_DY = 0.85 * SIZE; // Distanza delle righe-eco
const LAG = 2; // L'eco è 2f in ritardo rispetto alla parola principale

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const hex = (c: string) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
const mixRgb = (a: string, b: string, k: number) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};

// Inviluppo con decadimento a potenza dopo il colpo: t=0 → 1, t>=decay → esattamente 0
const envAt = (frame: number, beat: number, decay: number) => {
  const t = frame - beat;
  if (t < 0 || t >= decay) return 0;
  return Math.pow(1 - t / decay, 0.8);
};
// Inviluppo massimo di un fotogramma + numero d'ordine del battito (distanza tra i battiti 14f > finestra di decadimento più lunga 13f, in ogni istante c'è un solo battito attivo)
const pulse = (frame: number, decay: number) => {
  let env = 0;
  let beat = -1;
  BEATS.forEach((b, i) => {
    const e = envAt(frame, b, decay);
    if (e > env) { env = e; beat = i; }
  });
  return { env, beat };
};
// drop: sale a 1 e poi ricade al valore di arresto (0.75 di 0→1 ≈ peso 780)
const dropEnv = (frame: number, decay: number) => {
  const t = frame - DROP;
  if (t < 0) return 0;
  const fin = (W_FINAL - W_REST) / (W_PEAK - W_REST);
  return fin + (1 - fin) * Math.pow(1 - clamp01(t / (decay + 4)), 1.4);
};

const CHARS = TEXT.split('');
const CENTER = (CHARS.length - 1) / 2;
const GRAD = (i: number) => mixRgb(L.accent, L.accent2, i / (CHARS.length - 1)); // Gradiente viola→rosa dopo il drop (colore preso lettera per lettera)

// Una riga di testo: ogni lettera inchiodata in uno slot a peso 900 si ispessisce sul posto
const Row: React.FC<{ frame: number; lag?: number; outline?: boolean; opacity?: number }> = ({ frame, lag = 0, outline = false, opacity = 1 }) => {
  const f = frame - lag;
  const drop = clamp01(f - DROP + 1) > 0;
  return (
    <div style={{ display: 'flex', whiteSpace: 'pre', ...type(SIZE, W_REST), letterSpacing: '-0.01em', lineHeight: 1, opacity }}>
      {CHARS.map((ch, i) => {
        const decay = DECAY + Math.max(0, Math.abs(i - CENTER) - 0.5) * SPREAD;
        const { env: e0, beat } = pulse(f, decay);
        const de = dropEnv(f, decay);
        const e = Math.max(e0, de);
        const weight = Math.round(W_REST + (W_PEAK - W_REST) * e);
        const down = beat >= 0 && DOWN.has(beat);
        const hitCol = down ? L.accent2 : L.accent;
        const tint = drop ? 1 : Math.min(1, e0 * 1.25);
        const col = drop ? GRAD(i) : mixRgb(L.ink, hitCol === L.accent2 ? L.accent2 : '#c9b8ff', tint);
        const shine = drop ? 0.35 + 0.65 * Math.pow(1 - clamp01((f - DROP) / 24), 2) : e0;
        return (
          <span key={i} style={{ position: 'relative', display: 'inline-block' }}>
            <span style={{ visibility: 'hidden', fontWeight: W_PEAK }}>{ch}</span>
            <span style={{
              position: 'absolute', left: '50%', top: 0, transform: 'translateX(-50%)', fontWeight: weight,
              color: outline ? 'transparent' : col,
              WebkitTextStroke: outline ? `2px ${alpha(drop ? L.accent : L.ink, 0.55)}` : undefined,
              textShadow: !outline && shine > 0.05
                ? `0 0 ${(18 * shine).toFixed(1)}px ${alpha(drop ? GRAD(i) : hitCol, 0.5 * shine)}, 0 0 ${(70 * shine).toFixed(1)}px ${alpha(drop ? GRAD(i) : hitCol, 0.35 * shine)}`
                : 'none',
            }}>
              {ch}
            </span>
          </span>
        );
      })}
    </div>
  );
};

export const FontWeightPump: React.FC = () => {
  const frame = useCurrentFrame();
  const { env, beat } = pulse(frame, DECAY);
  const dEnv = frame >= DROP ? Math.pow(1 - clamp01((frame - DROP) / 16), 1.2) : 0;
  const down = beat >= 0 && DOWN.has(beat);
  const scaleX = 1 + 0.06 * (down ? env : 0) + 0.08 * dEnv; // Battito accentato / drop si allarga in orizzontale (transform senza cambiare l'impaginazione)
  const intro = ramp(frame, 0, 12, EASE.out);
  // Eco: da 64f entra in dissolvenza e si allontana; a ogni battito 2f in ritardo viene spinta via di 26px; il drop la spinge di 60px e poi torna in posizione
  const echoIn = ramp(frame, ECHO_IN, 10, EASE.snappy);
  const { env: eEnv } = pulse(frame - LAG, DECAY + 2);
  const eDrop = frame >= DROP + LAG ? Math.pow(1 - clamp01((frame - DROP - LAG) / 18), 1.6) : 0;
  const echoPush = mix(-40, 0, echoIn) + 26 * eEnv * echoIn + 60 * eDrop;
  const breathe = 0.5 + 0.5 * Math.sin(frame / 9);
  const glowA = 0.1 + 0.05 * breathe * (1 - clamp01(frame / 16)) + 0.3 * env * (down ? 1.3 : 1) + 0.4 * dEnv + (frame >= DROP ? 0.12 : 0);
  // Fascia di luce orizzontale: una volta sola da sinistra a destra al drop
  const streak = ramp(frame, DROP, 16, EASE.out);
  const bar = frame >= BEATS[4] ? 2 : 1;

  const label: React.CSSProperties = { ...type(30, 600, { caps: true }), letterSpacing: '0.16em' };

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.5 }} fill={{ x: 0.85, y: 0.15 }} intensity={0.7} />

      {/* Luce morbida dietro il testo: chiara e scura con il battito, solo dietro il titolo */}
      <div style={{
        position: 'absolute', left: 260, right: 260, top: CY - 240, height: 480, borderRadius: '50%',
        background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(down || frame >= DROP ? L.accent2 : L.accent, Math.min(0.6, glowA))} 0%, ${alpha(L.accent, 0)} 100%)`,
        mixBlendMode: 'screen',
      }} />

      {/* Sopra-titolo */}
      <div style={{ position: 'absolute', left: 120, top: 92, display: 'flex', alignItems: 'center', gap: 14, opacity: intro }}>
        <ShotcraftMark size={46} tone="dark" />
        {/* Marchio tutto minuscolo, non passa per lo stile caps del sopra-titolo */}
        <span style={{ ...type(30, 700), fontFamily: BRAND.font, letterSpacing: '0.03em', color: L.ink }}>{BRAND.name}</span>
      </div>
      <div style={{ position: 'absolute', right: 120, top: 96, ...label, color: L.ink2, opacity: intro, fontVariantNumeric: 'tabular-nums' }}>
        128 BPM <span style={{ color: L.ink3, marginLeft: 18 }}>{`BAR ${bar} / 2`}</span>
      </div>

      {/* Righe-eco (contorno): una riga sopra e una sotto */}
      {[-1, 1].map((s) => (
        <div key={s} style={{
          position: 'absolute', left: 0, right: 0, top: CY - SIZE / 2 + s * (ECHO_DY + echoPush), display: 'flex', justifyContent: 'center',
          opacity: echoIn, transform: `scaleX(${(1 + (scaleX - 1) * 0.5).toFixed(4)})`,
        }}>
          <Row frame={frame} lag={LAG} outline opacity={0.75} />
        </div>
      ))}

      {/* Parola principale */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: CY - SIZE / 2, display: 'flex', justifyContent: 'center',
        transform: `scaleX(${scaleX.toFixed(4)})`,
      }}>
        <Row frame={frame} />
      </div>

      {/* Fascia di luce del drop: una volta, attraversa la parola principale */}
      {streak > 0 && streak < 1 && (
        <div style={{
          position: 'absolute', left: mix(-600, 1920, streak), top: CY - 4, width: 600, height: 6, borderRadius: 3,
          background: `linear-gradient(90deg, ${alpha('#ffffff', 0)} 0%, ${alpha('#ffffff', 0.9)} 70%, ${alpha('#ffffff', 0)} 100%)`,
          boxShadow: `0 0 30px ${alpha(L.accent2, 0.8)}`, opacity: 1 - streak * 0.6, mixBlendMode: 'screen',
        }} />
      )}

      {/* Sottotitolo: dopo il drop sale parola per parola */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', ...type(40, 500), color: L.ink2 }}>
        <TextReveal text="Beat-synced cuts, right on the drop." by="word" variant="rise" start={DROP + 8} each={14} gap={2.5} />
      </div>

      {/* Sequencer a passi: 8 battiti + drop */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 944, display: 'flex', justifyContent: 'center', gap: 16, opacity: intro }}>
        {[...BEATS, DROP].map((b, i) => {
          const isDrop = i === BEATS.length;
          const e = isDrop ? dEnv : envAt(frame, b, DECAY);
          const passed = frame >= b;
          const dn = DOWN.has(i) || isDrop;
          const col = dn ? L.accent2 : L.accent;
          return (
            <div key={i} style={{
              width: isDrop ? 132 : 54, height: 54, borderRadius: 12, position: 'relative', marginLeft: i === 4 || isDrop ? 22 : 0,
              background: alpha(L.ink, 0.05), boxShadow: `inset 0 0 0 1.5px ${alpha(dn ? L.accent2 : L.ink, dn ? 0.35 : 0.14)}`,
              transform: `scale(${(1 + 0.12 * e).toFixed(3)})`,
            }}>
              <div style={{
                position: 'absolute', inset: 0, borderRadius: 12, background: col,
                opacity: e > 0.02 ? Math.max(isDrop ? 0.9 : 0, 0.35 + 0.65 * e) : passed ? (isDrop ? 0.9 : 0.28) : 0,
                boxShadow: e > 0.02 ? `0 0 ${(30 * e).toFixed(1)}px ${alpha(col, 0.8)}` : 'none',
              }} />
              {isDrop && (
                <span style={{
                  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  ...type(22, 800, { caps: true }), letterSpacing: '0.2em', color: passed ? L.onAccent : L.ink3,
                }}>
                  Drop
                </span>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
