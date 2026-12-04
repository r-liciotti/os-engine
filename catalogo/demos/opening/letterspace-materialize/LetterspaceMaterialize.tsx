// letterspace-materialize v3 — corretta secondo le osservazioni dell'utente del lotto 11 (screenshot superhuman, 4 immagini):
// ① Proporzioni dei glifi più larghe: la v2 era allungata in verticale (60x100); confrontando con lo screenshot dello stato finale, altezza del carattere ≈50 / larghezza ≈58 (rapporto ≈1.15),
//    la v3 ridisegna tutti i glifi scheletro in una cornice 78x64 (faccia 58x54), quadrati e leggermente larghi + tratto sottile + spaziatura larga;
// ② Tutte le lettere iniziano insieme e finiscono insieme: via lo sfalsamento lettera per lettera della v2 (PER/jitter), tutti i caratteri attaccano sullo stesso fotogramma,
//    e la normalizzazione di pathLength garantisce che lettere con tratti di lunghezza diversa chiudano insieme sullo stesso fotogramma (lo stato a metà con l'intera riga in parallelo degli screenshot 2/3).
// Resa v4: lo sfondo, da «tre macchie di colore sfocate», è rifatto come un lago al crepuscolo — gradiente del cielo a strati + due strati di creste di montagna procedurali (prospettiva aerea: lontano chiaro, vicino scuro)
//    + ampio bagliore dell'orizzonte (steso oltre il quadro, senza mostrare i due estremi della fascia di luce) + superficie dell'acqua (riflesso della luce del cielo + sottili scintillii che derivano lentamente) + riflesso del wordmark nell'acqua;
//    grana contro le bande del gradiente; lo sfondo si avvicina lentissimamente del 3% (montagne lontane/vicine a velocità diverse, lieve parallasse), il wordmark stesso non si sposta.
// Giro di brand: SUPERHUMAN → video-shotcraft (wordmark tutto minuscolo), la libreria di glifi passa a 13 glifi scheletro minuscoli geometrici (vedi GLYPHS),
//    ritmo del disegno, chiusura sincrona, sfondo e durata invariati.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { bezier, ramp, EASE, Grain, Vignette } from '../../_fixtures/Polish';

// Giro di brand: il wordmark passa a video-shotcraft (le norme del brand richiedono tutto minuscolo), i glifi scheletro sono ridisegnati come minuscolo geometrico a linea singola.
// Cornice unificata alta 64: linea di base y=59, altezza della x y=22, ascendente y=5 (alta quanto la faccia maiuscola originale), ogni glifo ha la propria larghezza w;
// al rendering l'insieme è ingrandito ×GLYPH_SCALE (l'altezza della x del minuscolo è più bassa del maiuscolo, dopo l'ingrandimento ha la stessa presenza del vecchio wordmark SUPERHUMAN e una larghezza complessiva simile),
// lo spessore del tratto è scalato in senso inverso, sullo schermo resta una linea sottile da 5.5px. Ordine dei sotto-tratti = ordine di disegno.
const GLYPHS: Record<string, { w: number; d: string }> = {
  v: { w: 42, d: 'M 4 22 L 21 59 L 38 22' },
  i: { w: 14, d: 'M 7 22 L 7 59 M 7 9.5 L 7 10' },
  d: { w: 46, d: 'M 41.5 40.5 A 18.5 18.5 0 0 0 4.5 40.5 A 18.5 18.5 0 0 0 41.5 40.5 M 41.5 5 L 41.5 59' },
  e: { w: 46, d: 'M 4.5 40.5 L 41.5 40.5 A 18.5 18.5 0 1 0 37.2 52.4' },
  o: { w: 46, d: 'M 23 22 A 18.5 18.5 0 0 0 23 59 A 18.5 18.5 0 0 0 23 22' },
  '-': { w: 28, d: 'M 5 41 L 23 41' },
  s: { w: 39, d: 'M 32.6 27.5 C 26.4 21.3, 7.9 20.6, 6.2 28.9 C 4.6 36.4, 14.1 38.4, 19.7 39.8 C 25.8 41.2, 34.8 43.9, 33.1 51.5 C 31.4 59, 9.6 60.4, 4 52.8' },
  h: { w: 41, d: 'M 5 5 L 5 59 M 5 38 C 5 27, 12 22, 20.5 22 C 30 22, 36 27, 36 37 L 36 59' },
  t: { w: 26, d: 'M 12 8 L 12 59 M 3 22 L 23 22' },
  c: { w: 42, d: 'M 37.2 28.6 A 18.5 18.5 0 1 0 37.2 52.4' },
  r: { w: 28, d: 'M 5 22 L 5 59 M 5 38 C 5 27, 13 22, 24 23' },
  a: { w: 46, d: 'M 41.5 40.5 A 18.5 18.5 0 0 0 4.5 40.5 A 18.5 18.5 0 0 0 41.5 40.5 M 41.5 22 L 41.5 59' },
  f: { w: 26, d: 'M 23 7 C 17 4, 11 6, 11 14 L 11 59 M 3 22 L 22 22' },
};

const WORD = 'video-shotcraft';
const GLYPH_SCALE = 1.3; // Fattore di ingrandimento cornice → schermo
const GLYPH_H = 64 * GLYPH_SCALE; // Altezza della riga di testo (px dello schermo)
const TRACK = 30; // Spaziatura (px dello schermo): la spaziatura larga è l'identità di questa scheda
const START = 16;   // Fotogramma di inizio del disegno uguale per tutti i caratteri (senza sfalsamento)
const DUR = 52;     // Numero di fotogrammi di completamento uguale per tutti i caratteri (pathLength normalizzato → chiusura sullo stesso fotogramma)
export const LETTERSPACE_MATERIALIZE_DURATION = 105; // Quiete 16f + disegno 52f + hold finale 37f (>1s, R1)

const HORIZON = 640; // y della linea acqua-cielo
const MARK_Y = 470; // y del centro del wordmark (cade nella zona del bagliore, sopra la linea acqua-cielo)
// Curva del disegno: attacco lento, centro veloce, stacco un po' più lungo (appoggio → corsa → stacco della scrittura a mano)
const strokeEase = bezier(0.5, 0, 0.3, 1);

// Creste di montagna procedurali: contorni deterministici dalla sovrapposizione di diverse sinusoidi (nessuna fonte di casualità)
const ridge = (seed: number, base: number, amp: number) => {
  const pts: string[] = [];
  for (let x = -60; x <= 1980; x += 20) {
    const y =
      base -
      amp * (0.55 * Math.sin(x / 233 + seed) + 0.3 * Math.sin(x / 97 + seed * 2.1) + 0.15 * Math.sin(x / 41 + seed * 3.7) + 0.6);
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M -60 ${HORIZON + 2} L ${pts.join(' L ')} L 1980 ${HORIZON + 2} Z`;
};
const FAR_RIDGE = ridge(1.3, HORIZON, 70);
const NEAR_RIDGE = ridge(4.1, HORIZON + 2, 34);

// Sottili scintillii sull'acqua: alcune brevi linee luminose orizzontali deterministiche, che derivano lentamente a destra e a sinistra
const GLINTS = Array.from({ length: 22 }, (_, i) => {
  const s = Math.sin(i * 91.7) * 43758.5453;
  const r = s - Math.floor(s);
  const s2 = Math.sin(i * 47.3 + 5) * 24634.6345;
  const r2 = s2 - Math.floor(s2);
  const depth = (i + 0.5) / 22; // 0 = vicino alla linea acqua-cielo, 1 = vicino al fondo del quadro
  return {
    y: HORIZON + 8 + depth * depth * 400,
    x: 960 + (r - 0.5) * (500 + depth * 1100),
    w: 40 + r2 * 120 + depth * 160,
    a: 0.05 + (1 - depth) * 0.12,
    ph: r * 6.28,
  };
});

const Word: React.FC<{ e: number; glowAmt: number }> = ({ e, glowAmt }) => (
  <div style={{ display: 'flex', gap: TRACK, alignItems: 'center' }}>
    {WORD.split('').map((ch, li) => {
      const g = GLYPHS[ch];
      return (
        <svg key={li} width={g.w * GLYPH_SCALE} height={GLYPH_H} viewBox={`0 0 ${g.w} 64`} style={{ overflow: 'visible', display: 'block' }}>
          {e > 0 && (
            <path
              d={g.d}
              fill="none"
              stroke="#f6f3fa"
              strokeWidth={5.5 / GLYPH_SCALE}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - e}
              style={{
                filter: `drop-shadow(0 0 ${(5 + glowAmt * 10) / GLYPH_SCALE}px rgba(245,225,240,${0.3 + glowAmt * 0.38}))`,
              }}
            />
          )}
        </svg>
      );
    })}
  </div>
);

export const LetterspaceMaterialize: React.FC = () => {
  const frame = useCurrentFrame();

  // Tutti i caratteri condividono lo stesso progresso: iniziano insieme, finiscono insieme
  const e = ramp(frame, START, DUR, strokeEase);
  // Appena finito il disegno, una lieve schiarita che ricade (chiusura della cristallizzazione) — accade sullo stesso fotogramma per tutti i caratteri; negli ultimi 30% prima dello stacco si accumula gradualmente la luminosità
  const rise = ramp(frame, START + DUR * 0.7, DUR * 0.3, EASE.swift);
  const fall = 1 - ramp(frame, START + DUR, 14, EASE.out);
  const glowAmt = e >= 1 ? fall : rise;

  // Avvicinamento lentissimo dello sfondo: montagne lontane 1→1.02, primo piano/acqua 1→1.035 (lieve parallasse); il wordmark non si muove
  const push = ramp(frame, 0, LETTERSPACE_MATERIALIZE_DURATION, EASE.smooth);
  const sFar = 1 + 0.02 * push;
  const sNear = 1 + 0.035 * push;
  // Il bagliore sale appena con la cristallizzazione (il wordmark «accende» il bordo del cielo)
  const dawn = 0.85 + 0.15 * ramp(frame, START + DUR * 0.5, DUR, EASE.out);

  return (
    <AbsoluteFill style={{ background: '#120f24', overflow: 'hidden' }}>
      {/* Cielo + montagne lontane (strato lontano) */}
      <AbsoluteFill style={{ transform: `scale(${sFar})`, transformOrigin: `50% ${HORIZON}px` }}>
        <AbsoluteFill
          style={{
            background:
              `linear-gradient(180deg, #17153a 0%, #24204f 24%, #3a2f63 42%, #5f4270 53%, #8a5878 ${((HORIZON - 14) / 1080) * 100}%, #1c1838 ${(HORIZON / 1080) * 100}%, #0b0a17 100%)`,
          }}
        />
        {/* Ampio bagliore dell'orizzonte: un'ellisse stesa oltre il quadro, senza interruzioni ai due estremi */}
        <div
          style={{
            position: 'absolute', left: -480, right: -480, top: HORIZON - 260, height: 520, opacity: dawn,
            background: 'radial-gradient(ellipse 50% 50% at 54% 50%, rgba(246,168,170,0.42) 0%, rgba(214,130,160,0.2) 35%, rgba(140,100,170,0.06) 65%, rgba(0,0,0,0) 80%)',
          }}
        />
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="lm-far" x1="0" y1={HORIZON - 120} x2="0" y2={HORIZON} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#5a4473" />
              <stop offset="1" stopColor="#3e3260" />
            </linearGradient>
          </defs>
          {/* Montagne lontane: più chiare, tendenti al colore del bagliore (prospettiva aerea) */}
          <path d={FAR_RIDGE} fill="url(#lm-far)" opacity={0.75} style={{ filter: 'blur(1.2px)' }} />
        </svg>
      </AbsoluteFill>

      {/* Montagne vicine + acqua (strato vicino, si avvicina più in fretta) */}
      <AbsoluteFill style={{ transform: `scale(${sNear})`, transformOrigin: `50% ${HORIZON}px` }}>
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <path d={NEAR_RIDGE} fill="#271f43" />
        </svg>
        {/* Acqua: riflesso della luce del cielo (il bagliore si allunga e sbiadisce nell'acqua) + sempre più scura fino al fondo del quadro */}
        <div
          style={{
            position: 'absolute', left: 0, right: 0, top: HORIZON, bottom: 0,
            background:
              'radial-gradient(ellipse 46% 40% at 54% 0%, rgba(230,150,165,0.22) 0%, rgba(150,105,160,0.08) 50%, rgba(0,0,0,0) 80%), ' +
              'linear-gradient(180deg, #2a2346 0%, #18142e 30%, #0d0b1a 100%)',
          }}
        />
        {/* Un bordo luminoso sottilissimo sulla linea acqua-cielo */}
        <div
          style={{
            position: 'absolute', left: 0, right: 0, top: HORIZON - 1, height: 2,
            background: 'linear-gradient(90deg, rgba(255,200,210,0) 8%, rgba(255,200,210,0.35) 54%, rgba(255,200,210,0) 92%)',
          }}
        />
        {/* Sottili scintillii: derivano lentamente */}
        {GLINTS.map((g, i) => (
          <div
            key={i}
            style={{
              position: 'absolute', top: g.y, height: 1.5, borderRadius: 1, width: g.w,
              left: g.x - g.w / 2 + Math.sin(frame / 38 + g.ph) * 14,
              background: `linear-gradient(90deg, rgba(255,215,225,0), rgba(255,215,225,${(g.a * (0.75 + 0.25 * Math.sin(frame / 23 + g.ph))).toFixed(3)}), rgba(255,215,225,0))`,
            }}
          />
        ))}
      </AbsoluteFill>

      {/* Riflesso del wordmark nell'acqua: specchiato con la linea acqua-cielo come asse, bassa opacità + lieve sfocatura + sfuma verso il basso */}
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: 2 * HORIZON - MARK_Y - GLYPH_H / 2, height: GLYPH_H,
          display: 'flex', justifyContent: 'center',
          transform: 'scaleY(-1)', opacity: 0.12, filter: 'blur(2.4px)',
          WebkitMaskImage: 'linear-gradient(0deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.2) 100%)',
          maskImage: 'linear-gradient(0deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.2) 100%)',
        }}
      >
        <Word e={e} glowAmt={glowAmt * 0.5} />
      </div>

      {/* Wordmark a spaziatura larga: tutti i caratteri disegnati in parallelo e in modo continuo */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: MARK_Y - GLYPH_H / 2, height: GLYPH_H, display: 'flex', justifyContent: 'center' }}>
        <Word e={e} glowAmt={glowAmt} />
      </div>

      <Vignette strength={0.45} inner={0.5} color="#05040c" cy={0.5} />
      <Grain opacity={0.08} blend="soft-light" />
    </AbsoluteFill>
  );
};
