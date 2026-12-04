// Rimbalzo che chiede attenzione (attention-bounce) — linguaggio del Dock di macOS: l'icona salta sul posto per chiedere attenzione, ogni volta più in alto, e l'inquadratura ne è attratta.
//
// Seconda rielaborazione (luce di finestra del pomeriggio · un'icona del calendario):
// - look = sand (luce calda beige · accento terracotta). Sulla parete di fondo due strisce di luce di persiane in diagonale (il pomeriggio di uno stile di vita), il bordo inferiore dell'immagine è un
//   Dock di vetro smerigliato color crema che attraversa l'intera inquadratura, con le due estremità tagliate dal bordo; il protagonista è l'icona dell'app video-shotcraft da 360px — su fondo crema
//   un marchio «Jingke» (riquadro di inquadratura + taglio obliquo ambra), più riconoscibile di una campanella generica. Le icone vicine a sinistra e a destra (salvia / blu ardesia / sabbia /
//   nero carbone) sono tenute basse con colori poco saturi.
// - Il rimbalzo segue un vero moto balistico: 4 salti con altezza 0.35 → 0.6 → 0.85 → 1.2 volte l'altezza dell'icona, la durata di ogni salto ∝ √altezza (14 / 18 / 22 / 26f),
//   in aria si allunga in base alla velocità verticale, all'atterraggio 2f di contatto con schiacciamento (più salta più pesa, ultimo salto larghezza 1.2x altezza 0.8x), nel punto di caduta un'ondulazione di vetro + qualche schizzo.
// - «Essere attratti»: dal secondo salto le icone vicine perdono gradualmente il fuoco e sbiadiscono (rack focus, il mondo arretra), al salto più alto l'inquadratura fa zoom-in smooth dell'8%.
// - Assestamento: il rimbalzo smorzato si stabilizza → nello stesso fotogramma compare l'etichetta d'angolo, sotto il Dock si accende il puntino di app in esecuzione → il pannello funzione si apre con spring dall'angolo in alto a destra dell'icona
//   (prima arriva il genitore, le righe con 3f di ritardo sfalsate), il testo del pannello ≥32px, il fotogramma finale è un poster completo «New in Shotcraft» (la timeline dello storyboard di un video promozionale).
//
// Tabella dei tempi (30fps, in tutto 156f):
//   0–12    preparazione: l'immagine ha già il Dock e l'icona, zoom-in lentissimo dell'inquadratura; 6–12f un piccolo accovacciamento per accumulare energia
//   12–100  4 salti crescenti (partenze a 12 / 28 / 48 / 72f, l'ultimo salto atterra a 100f); le vicine perdono il fuoco a 30–96f; zoom-in dell'8% dell'inquadratura a 72–90f
//   100–110 rimbalzo di assestamento; l'etichetta d'angolo compare a 100f; si accende il puntino di esecuzione
//   106–132 il pannello si apre con spring (106f), le tre righe sfalsate da 114f
//   132–156 hold: zoom-in lentissimo + leggera deriva della luce della finestra, assestamento pulito
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, mix, ramp, softShadow } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, springAt, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const ATTENTION_BOUNCE_DURATION = 156; // 5.2s

const L = LOOKS.sand;
const ICON = 360; // Lato dell'icona (a livello di mezzo schermo)
const RAD = 82; // Angoli arrotondati squircle
const CX = 600; // x del centro dell'icona protagonista
const GROUND = 960; // y del bordo inferiore dell'icona quando è ferma (dentro il Dock)
const DOCK_TOP = GROUND - ICON - 30;

// 4 salti: fotogramma di partenza, durata in aria, altezza di picco (relativa all'altezza dell'icona); durata ∝ √altezza (moto balistico con la stessa gravità)
const JUMPS = [
  { start: 12, dur: 14, peak: 0.35 },
  { start: 28, dur: 18, peak: 0.6 },
  { start: 48, dur: 22, peak: 0.85 },
  { start: 72, dur: 26, peak: 1.2 },
];
const LAND = 100; // Fotogramma di atterraggio dell'ultimo salto (72 + 26 + 2f di margine di contatto)
const LAND_FINAL = JUMPS[3].start + JUMPS[3].dur; // 98

const hs = (n: number) => {
  const x = Math.sin(n * 91.345 + 47.853) * 43758.5453;
  return x - Math.floor(x);
};

// Stato del corpo del protagonista: altezza da terra y, velocità verticale (normalizzata), entità dello schiacciamento da contatto
const body = (f: number) => {
  let y = 0, v = 0, squash = 0;
  JUMPS.forEach((j, ji) => {
    const t = (f - j.start) / j.dur;
    if (t > 0 && t < 1) {
      y = j.peak * ICON * 4 * t * (1 - t);
      v = 1 - 2 * t; // +1 partenza più veloce → 0 vertice → -1 atterraggio più veloce
    }
    // Contatto all'atterraggio 2f: l'entità dello schiacciamento cresce con l'altezza del salto (ultimo salto 0.2 = larghezza 1.2x altezza 0.8x)
    const land = j.start + j.dur;
    const q = 0.1 + 0.1 * (ji / 3);
    if (ji < 3 && f >= land && f < land + 2) squash = q * (1 - (f - land) / 2) + q * 0.4;
  });
  // Accovacciamento prima della partenza
  if (f >= 6 && f < 12) squash = 0.08 * EASE.out((f - 6) / 6);
  // Atterraggio dell'ultimo salto: schiacciamento → ritorno → stabilizzazione (coseno smorzato)
  if (f >= LAND_FINAL) {
    const k = f - LAND_FINAL;
    squash = 0.2 * Math.exp(-k * 0.38) * Math.cos(k * 0.72);
  }
  return { y, v, squash };
};

// Elenco dei fotogrammi di atterraggio (per ondulazioni / schizzi)
const LANDINGS = JUMPS.map((j, i) => ({ at: j.start + j.dur, k: i }));

// ───────────── Icona ─────────────

// Icona dell'app video-shotcraft: squircle crema + marchio «Jingke» in versione per fondo chiaro (il marchio stesso non ha luce / ombra, la luce morbida copre la superficie dell'icona)
const ShotcraftIcon: React.FC<{ size: number }> = ({ size }) => (
  <div style={{
    position: 'absolute', inset: 0, borderRadius: RAD * (size / ICON), overflow: 'hidden',
    background: 'linear-gradient(180deg, #fffaf2 0%, #f6ecdd 100%)',
    boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.95), inset 0 -6px 14px rgba(120,80,40,0.12), inset 0 0 0 1px rgba(70,45,20,0.08)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }}>
    {/* Il contorno visibile del marchio va da x 16–120 / 128, con centro spostato a destra di 4 unità: lo sposto a sinistra nel centro esatto dell'icona */}
    <ShotcraftMark size={size * 0.62} tone="light" style={{ transform: `translateX(${(-size * 0.62 * 4 / 128).toFixed(2)}px)` }} />
    {/* Luce morbida in alto */}
    <div style={{
      position: 'absolute', inset: 0,
      background: 'radial-gradient(ellipse closest-side at 38% 0%, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 100%)',
    }} />
  </div>
);

// Icone vicine: blocchi di colore poco saturi + semplici glifi
const Neighbor: React.FC<{ kind: number }> = ({ kind }) => {
  const bgs = [
    'linear-gradient(180deg, #9db59a 0%, #6f8f70 100%)',
    'linear-gradient(180deg, #6b7e9c 0%, #44567a 100%)',
    'linear-gradient(180deg, #e9dcc4 0%, #cdb894 100%)',
    'linear-gradient(180deg, #4a4741 0%, #2b2925 100%)',
  ];
  const ink = kind === 2 ? '#6d5d4c' : '#fbf6ef';
  return (
    <div style={{
      position: 'absolute', inset: 0, borderRadius: RAD, overflow: 'hidden', background: bgs[kind],
      boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.35), inset 0 -6px 14px rgba(0,0,0,0.12)',
    }}>
      <svg width={ICON} height={ICON} viewBox="0 0 360 360" style={{ position: 'absolute', inset: 0 }}>
        <g fill="none" stroke={ink} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round">
          {kind === 0 && <path d="M110 250 C 110 150, 190 100, 260 100 C 260 190, 210 250, 110 250 Z M110 250 L 200 160" />}
          {kind === 1 && <g><rect x={90} y={120} width={180} height={130} rx={18} /><path d="M95 130 L180 195 L265 130" /></g>}
          {kind === 2 && <g><rect x={95} y={130} width={170} height={120} rx={22} /><circle cx={180} cy={190} r={36} /><path d="M140 130 L150 108 L210 108 L220 130" /></g>}
          {kind === 3 && <g><path d="M150 240 L150 110 L250 92 L250 222" /><circle cx={128} cy={242} r={24} fill={ink} /><circle cx={228} cy={224} r={24} fill={ink} /></g>}
        </g>
      </svg>
    </div>
  );
};

// ───────────── Pannello ─────────────

// Contenuto del pannello: la timeline dello storyboard di un video promozionale (timecode / inquadratura / tecnica)
const SLOTS = [
  { time: '00:00', title: 'Hero push-in', meta: '2.5D', c: '#3d5a80' },
  { time: '00:04', title: 'Beat-synced cuts', meta: '12 cuts', c: '#7d9a7e' },
  { time: '00:09', title: 'Logo sting', meta: '+ SFX', c: L.accent },
];

export const AttentionBounce: React.FC = () => {
  const f = useCurrentFrame();
  const { y, v, squash } = body(f);
  const stretch = Math.abs(v) * 0.1 * (y > 0 ? 1 : 0);
  const sx = 1 + squash - stretch * 0.5;
  const sy = 1 - squash + stretch;
  const lift = y / (1.2 * ICON); // 0 a terra → 1 massimo

  // Inquadratura: in apertura zoom-in lentissimo 1→1.015; al salto più alto smooth zoom-in fino a 1.08; nel tratto di hold un altro 1%
  const zoom = 1 + 0.015 * ramp(f, 0, 72, EASE.smooth) + 0.065 * ramp(f, 72, 18, EASE.smooth) + 0.012 * ramp(f, 110, 46, EASE.smooth);
  const focus = { x: CX + 120, y: 700 };

  // Le vicine perdono il fuoco (rack focus)
  const defocus = ramp(f, 30, 66, EASE.swift);

  // Etichetta d'angolo, puntino di esecuzione, pannello
  const badge = f >= LAND ? springAt(f, LAND, { damping: 11, stiffness: 260 }) : 0;
  const dot = ramp(f, LAND + 2, 8, EASE.out);
  const panel = f >= 106 ? springAt(f, 106, { damping: 17, stiffness: 150 }) : 0;
  const row = (i: number) => ramp(f, 114 + i * 3, 16, EASE.snappy);

  // Leggera deriva della luce della finestra
  const shaft = Math.sin(f / 70) * 14;

  return (
    <AbsoluteFill style={{ background: L.bg[1] }}>
      <Stage look={L} keyLight={{ x: 0.3, y: 0.05 }} fill={{ x: 0.85, y: 0.2 }} style={{ background: 'linear-gradient(180deg, #e6d9c6 0%, #dccdb8 60%, #d3c3ac 100%)' }}>
        {/* Luce di persiane: due fasce di luce oblique cadono sulla parete di fondo */}
        <div style={{
          position: 'absolute', left: -400 + shaft, top: -200, width: 2800, height: 1500, transform: 'rotate(-24deg)', transformOrigin: '0 0',
          background: `repeating-linear-gradient(90deg, transparent 0px, transparent 250px, ${alpha('#fffaf0', 0.85)} 280px, ${alpha('#fff6e6', 0.7)} 400px, transparent 430px, transparent 620px)`,
          filter: 'blur(6px)', opacity: 0.9, mixBlendMode: 'soft-light',
          WebkitMaskImage: 'linear-gradient(180deg, #000 0%, #000 45%, transparent 75%)', maskImage: 'linear-gradient(180deg, #000 0%, #000 45%, transparent 75%)',
        }} />
      </Stage>

      {/* Layer dell'inquadratura */}
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${focus.x}px ${focus.y}px` }}>
        {/* Dock: striscia di vetro smerigliato color crema che attraversa l'intera inquadratura, con le due estremità tagliate dal bordo */}
        <div style={{
          position: 'absolute', left: -80, right: -80, top: DOCK_TOP, height: ICON + 64, borderRadius: 72,
          background: 'linear-gradient(180deg, rgba(255,251,244,0.72) 0%, rgba(250,242,230,0.6) 100%)',
          boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.95), inset 0 0 0 1px rgba(70,45,20,0.07), ${softShadow(30, { color: L.shadow, strength: 1.1 })}`,
        }} />

        {/* Icone vicine (sfocate e sbiadite) */}
        {[CX - 420, CX + 420, CX + 840, CX + 1260].map((x, i) => (
          <div key={i} style={{
            position: 'absolute', left: x - ICON / 2, top: GROUND - ICON, width: ICON, height: ICON,
            filter: `blur(${(defocus * 7).toFixed(2)}px) saturate(${1 - 0.3 * defocus})`, opacity: 1 - 0.4 * defocus,
            boxShadow: softShadow(8, { color: L.shadow }), borderRadius: RAD,
          }}>
            <Neighbor kind={i === 0 ? 0 : i} />
          </div>
        ))}

        {/* Ondulazione nel punto di caduta + schizzi */}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {LANDINGS.map(({ at, k }) => {
            const t = (f - at) / 18;
            if (t <= 0 || t >= 1) return null;
            const e = EASE.snappy(t);
            const strength = 0.5 + k * 0.17;
            return (
              <g key={at}>
                <ellipse cx={CX} cy={GROUND + 6} rx={mix(ICON * 0.48, ICON * (0.85 + 0.15 * k), e)} ry={mix(14, 34 + 6 * k, e)}
                  fill="none" stroke={L.ink2} strokeWidth={mix(10, 3, e)} opacity={(1 - t) * strength * 0.3} style={{ filter: 'blur(2.5px)' }} />
                {Array.from({ length: 4 }, (_, i) => {
                  const side = i % 2 ? 1 : -1;
                  const dx = side * (ICON * 0.5 + (40 + 60 * hs(k * 7 + i)) * e * (0.7 + k * 0.25));
                  const dy = -(30 + 40 * hs(k * 11 + i)) * 4 * t * (1 - t) * (0.6 + k * 0.2);
                  return <circle key={i} cx={CX + dx} cy={GROUND - 4 + dy} r={4 + 3 * hs(i + k)} fill={L.ink3} opacity={(1 - t) * 0.7} />;
                })}
              </g>
            );
          })}
        </svg>

        {/* Ombra di contatto: vicino a terra piccola e nitida (sbiadisce rapidamente con l'altezza) + lontano da terra grande e sfocata */}
        <div style={{
          position: 'absolute', left: CX - ICON * 0.42 * sx * (1 - lift * 0.4), width: ICON * 0.84 * sx * (1 - lift * 0.4),
          top: GROUND - 10, height: 22, borderRadius: '50%', background: alpha(L.shadow, 0.34), filter: 'blur(7px)', opacity: Math.max(0, 1 - lift * 1.8),
        }} />
        <div style={{
          position: 'absolute', left: CX - ICON * 0.52 * (1 - lift * 0.25), width: ICON * 1.04 * (1 - lift * 0.25),
          top: GROUND - 16, height: 46, borderRadius: '50%', background: alpha(L.shadow, 0.16), filter: 'blur(16px)', opacity: 1 - lift * 0.6,
        }} />

        {/* Puntino di esecuzione */}
        <div style={{
          position: 'absolute', left: CX - 7, top: GROUND + 16, width: 14, height: 14, borderRadius: 7,
          background: L.ink2, opacity: dot, transform: `scale(${dot})`,
        }} />

        {/* Icona protagonista (schiacciata e allungata rispetto al centro del bordo inferiore) */}
        <div style={{
          position: 'absolute', left: CX - ICON / 2, top: GROUND - ICON - y, width: ICON, height: ICON,
          transform: `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`, transformOrigin: '50% 100%',
          borderRadius: RAD, boxShadow: softShadow(10 + lift * 40, { color: L.shadow, strength: 1.2 }),
        }}>
          <ShotcraftIcon size={ICON} />
          {/* Etichetta d'angolo */}
          {badge > 0 && (
            <div style={{
              position: 'absolute', right: -34, top: -34, width: 104, height: 104, borderRadius: 52,
              background: 'linear-gradient(180deg, #e0603a 0%, #c4452a 100%)', color: '#fff8f0',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              ...type(56, 700), letterSpacing: '-0.02em',
              boxShadow: `0 0 0 7px ${L.bg[0]}, 0 10px 22px ${alpha('#7a2a10', 0.35)}`, transform: `scale(${badge})`,
            }}>1</div>
          )}
        </div>

        {/* Pannello funzione: si apre con spring dall'angolo in alto a destra dell'icona */}
        {panel > 0.001 && (
          <div style={{
            position: 'absolute', left: 880, top: 148, width: 860, height: 392, boxSizing: 'border-box',
            transform: `translate(${(1 - panel) * -120}px, ${(1 - panel) * 260}px) scale(${mix(0.2, 1, panel)})`, transformOrigin: '0% 100%',
            opacity: Math.min(1, panel * 2.5),
            background: 'linear-gradient(180deg, #fffdf9 0%, #fbf5ec 100%)', borderRadius: 36, padding: '36px 46px',
            boxShadow: `inset 0 1.5px 0 rgba(255,255,255,1), inset 0 0 0 1px rgba(70,45,20,0.08), ${softShadow(44, { color: L.shadow, strength: 1.25 })}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ ...type(24, 700, { caps: true }), letterSpacing: '0.16em', color: L.accent }}>New in {BRAND.short}</div>
              <div style={{ flex: 1, height: 1.5, background: L.line }} />
            </div>
            <div style={{ ...type(68, 700), color: L.ink, marginTop: 18 }}>Every shot, tuned.</div>
            <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SLOTS.map((s, i) => {
                const r = row(i);
                return (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 24, height: 58, opacity: r, transform: `translateY(${(1 - r) * 22}px)`,
                  }}>
                    <div style={{ fontFamily: FONT.mono, fontSize: 32, color: L.ink3, width: 112, fontVariantNumeric: 'tabular-nums' }}>{s.time}</div>
                    <div style={{ width: 8, height: 50, borderRadius: 4, background: s.c }} />
                    <div style={{ ...type(36, 600), color: L.ink }}>{s.title}</div>
                    <div style={{ marginLeft: 'auto', ...type(32, 450), color: L.ink2 }}>{s.meta}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
