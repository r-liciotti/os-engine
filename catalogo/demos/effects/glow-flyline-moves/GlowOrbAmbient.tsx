// glow-orb-ambient｜respiro delle macchie di luce su scena scura — tre grandi macchie derivano in modo organico, il bordo della card centrale si illumina quando la macchia più vicina si avvicina.
//
// Seconda rielaborazione (maree dell'oceano profondo · card di vetro smerigliato):
// - look = custom «abyss»: fondo nero oceano profondo con tinta turchese, tre macchie di luce = turchese marea (luce principale) / blu oceano profondo / una piccola macchia corallo (l'unico tocco caldo).
//   Le macchie non sono più grumi grigi con blur(100px), ma gradienti radiali a più stadi da 1200 / 1000 / 760px (sovrapposizione screen, senza blur in tempo reale).
// - Il protagonista è una card di vetro smerigliato 1100×600 (blur del backdrop + saturazione aumentata): quando le macchie passano dietro la card, il colore filtra davvero attraverso il vetro
//   e tinge la superficie della card — card e macchie «si riconoscono» e non solo con il bagliore esterno. Il bagliore del bordo prende il colore e la distanza della macchia più vicina, e in più una
//   luce di contorno direzionale dello spessore di una linea sottile, con l'angolo che segue la macchia dominante e si accende solo sul lato illuminato.
// - Il contenuto è la card di anteprima del video finito di video-shotcraft (il giro di brand l'ha sostituita all'app per il sonno «Nocta»): marchio Jingke + wordmark, titolo da 160px
//   «Launch film», testo dei punti di forza da 36px, 64 barre di forma d'onda di una traccia audio che si alzano e abbassano lentamente con la marea + tempo residuo monospazio da 64px (salta una volta al secondo) —
//   l'immagine respira, ma sono tutti movimenti lenti.
// - Ritmo: ingresso rapido, respiro lungo, convergenza lenta. La card sale da trasparente a piena in 8–34f (snappy), il testo segue riga per riga; le macchie e la forma d'onda condividono un unico
//   «tempo di marea», che converge con decelerazione out-sine in 115–145f (pendenza iniziale = 1, velocità continua), poi vera immobilità per 25f.
//
// Tabella dei tempi (30fps, in tutto 170f):
//   0–24     le macchie si accendono dal buio (già al fotogramma 1 c'è un bagliore tenue)
//   8–34     la card sale: translateY 48→0, scale 0.96→1, dissolvenza in entrata
//   18–56    testo nella card: titolo rivelato con blur carattere per carattere (da 18f) → spiegazione (32f) → le barre della forma d'onda crescono da sinistra a destra (36–60f)
//   0–115    deriva a velocità normale (periodi 96–150f incrociati e diversi, ampiezza complessiva ≥ 260px)
//   115–145  il tempo di marea converge e si congela con out-sine; l'inquadratura con zoom-in lentissimo 1→1.03 si assesta in sincrono
//   145–170  hold di vera immobilità
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, Grain, Vignette, ramp } from '../../_fixtures/Polish';
import { TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const GLOW_ORB_AMBIENT_DURATION = 170; // ~5.7s: accensione → deriva → convergenza 115–145f → ultimi 25f di vera immobilità

// Look personalizzato «abyss»: nero-turchese oceano profondo + turchese marea / blu oceano profondo / corallo
const C = {
  bg: ['#071a1e', '#041114', '#02090b'],
  ink: '#eefaf7', ink2: '#a3c2bd', ink3: '#5f807b',
  teal: '#1fd1b2', blue: '#2f6bff', coral: '#ff7059',
};

const W = 1920;
const H = 1080;
const CX = W / 2;
const CY = H / 2 + 10;
const CARD_W = 1100;
const CARD_H = 600;

const h = (n: number) => {
  const s = Math.sin(n * 127.3) * 43758.5453;
  return s - Math.floor(s);
};
const TAU = Math.PI * 2;

type Orb = { size: number; peak: number; c: string; bx: number; by: number; p1: number; p2: number; ax: number; ay: number; seed: number };
const ORBS: Orb[] = [
  { size: 1200, peak: 0.55, c: C.teal, bx: 560, by: 360, p1: 118, p2: 150, ax: 300, ay: 200, seed: 1 },
  { size: 1000, peak: 0.5, c: C.blue, bx: 1420, by: 660, p1: 132, p2: 96, ax: 280, ay: 190, seed: 2 },
  { size: 760, peak: 0.42, c: C.coral, bx: 1240, by: 220, p1: 104, p2: 142, ax: 300, ay: 160, seed: 3 },
];

const orbPos = (o: Orb, t: number) => {
  const f1 = h(o.seed * 7 + 1) * TAU, f2 = h(o.seed * 7 + 2) * TAU, f3 = h(o.seed * 7 + 3) * TAU, f4 = h(o.seed * 7 + 4) * TAU;
  return {
    x: o.bx + o.ax * (0.62 * Math.sin((TAU * t) / o.p1 + f1) + 0.38 * Math.sin((TAU * t) / o.p2 + f2)),
    y: o.by + o.ay * (0.6 * Math.sin((TAU * t) / o.p2 + f3) + 0.4 * Math.sin((TAU * t) / o.p1 + f4)),
  };
};

// Tempo di marea: 0–115 alla stessa velocità dei fotogrammi; 115–145 decelerazione out-sine (A = 60/π rende la pendenza iniziale = 1, velocità continua); poi congelato
const T0 = 115, TS = 30;
const tide = (f: number) => (f <= T0 ? f : T0 + (2 * TS / Math.PI) * Math.sin((Math.PI / 2) * Math.min(1, (f - T0) / TS)));

// Altezza delle barre della forma d'onda (funzione pura del tempo di marea → si fermano insieme alla convergenza)
const BARS = 64;
const barH = (i: number, t: number) => {
  const x = i / (BARS - 1);
  const env = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, x * 1.05)) ** 0.8;
  const w = 0.5 + 0.28 * Math.sin(i * 0.42 + t / 9) + 0.16 * Math.sin(i * 1.13 - t / 14) + 0.06 * Math.sin(i * 2.7 + t / 5);
  return Math.max(0.08, env * w);
};


export const GlowOrbAmbient: React.FC = () => {
  const f = useCurrentFrame();
  const t = tide(f);

  const orbIn = 0.35 + 0.65 * ramp(f, 0, 24, EASE.out);
  const cardIn = ramp(f, 8, 26, EASE.snappy);
  const cam = 1 + 0.03 * ramp(f, 0, 145, EASE.smooth);

  const pos = ORBS.map((o) => orbPos(o, t));

  // Bordo della card: distanza dalla macchia più vicina → intensità del bagliore (max pesato in base ai picchi); la macchia dominante decide direzione e colore della luce di contorno
  let glowK = 0, lead = 0;
  ORBS.forEach((o, i) => {
    const d = Math.hypot(pos[i].x - CX, pos[i].y - CY);
    const p = Math.min(1, Math.max(0, (760 - d) / 520));
    const g = p * (o.peak / 0.55);
    if (g > glowK) { glowK = g; lead = i; }
  });
  const leadC = ORBS[lead].c;
  const lp = pos[lead];
  const ang = (Math.atan2(lp.x - CX, -(lp.y - CY)) * 180) / Math.PI;
  const gAng = (ang + 180).toFixed(1); // Il gradiente 0% cade sul lato rivolto verso la luce

  // Tempo residuo: salta una volta al secondo (un video di lancio di ~45s, dopo la convergenza si ferma a 00:38)
  const secs = 42 - Math.floor(Math.min(f, 145) / 30);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');

  const barsIn = (i: number) => ramp(f, 36 + i * 0.36, 14, EASE.snappy);

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.bg[0]} 0%, ${C.bg[1]} 55%, ${C.bg[2]} 100%)`, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: `${CX}px ${CY}px` }}>
        {/* Macchie di luce: gradienti radiali a più stadi (senza blur in tempo reale), sovrapposizione screen */}
        {ORBS.map((o, i) => (
          <div key={i} style={{
            position: 'absolute', left: pos[i].x - o.size / 2, top: pos[i].y - o.size / 2, width: o.size, height: o.size, borderRadius: '50%',
            background: `radial-gradient(circle closest-side, ${alpha(o.c, o.peak)} 0%, ${alpha(o.c, o.peak * 0.62)} 22%, ${alpha(o.c, o.peak * 0.3)} 48%, ${alpha(o.c, o.peak * 0.1)} 72%, ${alpha(o.c, 0)} 100%)`,
            opacity: orbIn, mixBlendMode: 'screen',
          }} />
        ))}
        {/* Fitta griglia di punti sullo sfondo lontano (spinta insieme all'inquadratura, dà un riferimento alla profondità) */}
        <div style={{
          position: 'absolute', inset: -40, opacity: 0.5,
          backgroundImage: `radial-gradient(circle, ${alpha('#cffff4', 0.12)} 1.2px, transparent 1.6px)`, backgroundSize: '40px 40px',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, #000 20%, transparent 85%)', maskImage: 'radial-gradient(ellipse 70% 70% at 50% 50%, #000 20%, transparent 85%)',
        }} />

        {/* Protagonista: card di vetro smerigliato */}
        <div style={{
          position: 'absolute', left: CX - CARD_W / 2, top: CY - CARD_H / 2, width: CARD_W, height: CARD_H, borderRadius: 44,
          // Attenzione: gli antenati della card di vetro non devono avere filter / opacity<1 (diventerebbero backdrop root e nel vetro non si vedrebbero le macchie) —
          // l'opacità d'ingresso va messa sul layer di vetro stesso, il livello esterno fa solo transform
          transform: `translateY(${(1 - cardIn) * 48}px) scale(${0.96 + 0.04 * cardIn})`,
          boxShadow: `0 0 ${(90 * glowK).toFixed(1)}px ${(8 * glowK).toFixed(1)}px ${alpha(leadC, 0.32 * glowK)}, 0 50px 120px -30px rgba(0,0,0,0.85)`,
        }}>
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 44, overflow: 'hidden', opacity: Math.min(1, cardIn * 1.3),
            background: 'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.035) 45%, rgba(255,255,255,0.05) 100%)',
            backdropFilter: 'blur(44px) saturate(1.5)', WebkitBackdropFilter: 'blur(44px) saturate(1.5)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.10), inset 0 1.5px 0 rgba(255,255,255,0.18)',
          }}>
            {/* Bagliore residuo sulla superficie della card: sul lato della direzione della macchia dominante */}
            <div style={{ position: 'absolute', inset: 0, opacity: 0.7 * glowK, background: `linear-gradient(${gAng}deg, ${alpha(leadC, 0.16)} 0%, ${alpha(leadC, 0)} 55%)` }} />

            {/* Barra superiore */}
            <div style={{ position: 'absolute', left: 64, right: 64, top: 56, display: 'flex', alignItems: 'center', gap: 18, opacity: ramp(f, 14, 14, EASE.out) }}>
              <ShotcraftMark size={56} tone="dark" />
              <div style={{ ...type(36, 650), fontFamily: BRAND.font, letterSpacing: '0.03em', color: C.ink }}>{BRAND.name}</div>
              <div style={{
                marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 22px', borderRadius: 40,
                background: 'rgba(255,255,255,0.07)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)', ...type(32, 550), color: C.ink2,
              }}>
                <div style={{ width: 12, height: 12, borderRadius: 6, background: C.teal, boxShadow: `0 0 12px ${C.teal}` }} />
                Now playing
              </div>
            </div>

            {/* Titolo + spiegazione */}
            <div style={{ position: 'absolute', left: 60, top: 150 }}>
              <TextReveal text="Launch film" by="char" variant="blur" start={18} each={20} gap={2.2} style={{ ...type(160, 650), letterSpacing: '-0.045em', color: C.ink }} />
            </div>
            <div style={{ position: 'absolute', left: 66, top: 334 }}>
              <TextReveal text="Beat-synced cuts · film-grade SFX" by="word" variant="blur" start={32} each={16} gap={2.5} style={{ ...type(36, 450), color: C.ink2 }} />
            </div>

            {/* Barre della forma d'onda + tempo residuo */}
            <div style={{ position: 'absolute', left: 66, bottom: 64, width: 700, height: 96, display: 'flex', alignItems: 'center', gap: 5 }}>
              {Array.from({ length: BARS }, (_, i) => {
                const k = barsIn(i);
                const played = i < 22;
                return (
                  <div key={i} style={{
                    width: 6, height: Math.max(6, 96 * barH(i, t) * k), borderRadius: 3,
                    background: played ? C.ink : alpha(C.ink, 0.28), opacity: k,
                  }} />
                );
              })}
            </div>
            <div style={{ position: 'absolute', right: 64, bottom: 58, textAlign: 'right', opacity: ramp(f, 40, 16, EASE.out) }}>
              <div style={{ fontFamily: FONT.mono, fontSize: 64, fontWeight: 500, color: C.ink, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                {mm}:{ss}
              </div>
              <div style={{ ...type(28, 500, { caps: true }), letterSpacing: '0.14em', color: C.ink3, marginTop: 12 }}>Remaining</div>
            </div>
          </div>
          {/* Luce di contorno direzionale: bordo a gradiente dello spessore di una linea sottile, si accende solo sul lato rivolto verso la macchia dominante */}
          <div style={{
            position: 'absolute', inset: 0, borderRadius: 44, padding: 1.5, boxSizing: 'border-box', pointerEvents: 'none', opacity: cardIn,
            background: `linear-gradient(${gAng}deg, ${alpha(leadC, 0.2 + 0.75 * glowK)} 0%, rgba(255,255,255,${(0.14 * glowK).toFixed(3)}) 35%, rgba(255,255,255,0) 62%)`,
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude',
          }} />
        </div>
      </AbsoluteFill>
      <Vignette strength={0.5} inner={0.4} color="#010506" />
      <Grain opacity={0.1} blend="soft-light" />
    </AbsoluteFill>
  );
};
