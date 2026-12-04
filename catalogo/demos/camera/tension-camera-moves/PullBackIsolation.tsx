// Chiusura con allontanamento che isola (pull-back-isolation) — pull-back shot.
// Scale del contenitore della camera 2.2→0.62 (0–110f, Easing.out(cubic)): all'inizio è incollata sul primo piano
// «99.9%» della card principale, si allontana lentamente rivelando intorno le 8 card sorelle. Dal fotogramma 30 le card sorelle, dalla più vicina alla più lontana dalla principale,
// si spengono sfalsate (una ogni 8f, opacity→0 + brightness abbassata);
// lo sfondo da 60–110f sprofonda da un campo luminoso a un campo profondo con tinta #111216; l'alone bianco della card principale compare in dissolvenza a 60–100f.
// Fotogrammi 110–150 completamente fermi: al centro del fondale scuro resta sospesa una piccola card luminosa — l'intero video esiste solo per questo numero.
//
// Punti della revisione: la card principale passa da «velo bianco appoggiato su una card segnaposto» a card di metrica di livello editoriale (etichetta + numero grande +
// banda di disponibilità a 90 giorni + piè di pagina); la camera è impaginata a 2.2 volte (CSS zoom) e poi rimpicciolita, il testo del primo piano iniziale è
// nitido (criterio estetico Q2); le card sorelle quando si spengono affondano leggermente (scale 0.97) + perdono fuoco, invece di diventare grigie sul posto;
// lo sfondo passa in dissolvenza incrociata da un fondo chiaro di luce morbida al campo profondo, l'alone ha una tinta fredda, il bordo superiore illuminato della card emerge con il fondale scuro.
import React from 'react';
import { useCurrentFrame, interpolate, Easing, AbsoluteFill } from 'os-engine';
import { Card, G } from '../../_fixtures/Fixtures';
import { Backdrop, EASE, FONT, Grain, mix, softShadow } from '../../_fixtures/Polish';

export const PULL_BACK_ISOLATION_DURATION = 150; // 110f di allontanamento + 40f di sospensione immobile

// 8 card sorelle: scostamento rispetto al centro della card principale (960,540) + dimensioni + seed
const SIBS = [
  { dx: -620, dy: -330, w: 360, h: 240, seed: 3 },
  { dx: 10, dy: -390, w: 420, h: 220, seed: 4 },
  { dx: 620, dy: -320, w: 380, h: 260, seed: 5 },
  { dx: -680, dy: 20, w: 340, h: 230, seed: 6 },
  { dx: 700, dy: 40, w: 360, h: 250, seed: 7 },
  { dx: -600, dy: 360, w: 400, h: 240, seed: 8 },
  { dx: 40, dy: 400, w: 440, h: 220, seed: 9 },
  { dx: 640, dy: 350, w: 370, h: 250, seed: 10 },
].map((s) => ({ ...s, dist: Math.hypot(s.dx, s.dy) }));

// Classifica per distanza dalla card principale → ordine di spegnimento sfalsato (le più vicine si spengono prima)
const RANKED = SIBS.map((s, i) => i).sort((a, b) => SIBS[a].dist - SIBS[b].dist);
const FADE_START = RANKED.reduce<number[]>((acc, idx, rank) => {
  acc[idx] = 30 + rank * 8;
  return acc;
}, []);
const FADE_DUR = 16;

const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

// Scala di impaginazione della camera = scala del primo piano iniziale: rasterizzata a 2.2 volte, poi solo riduzione
const Z = 2.2;

// Banda del tasso di successo dei render a 90 giorni: deterministica, quasi tutta verde, 2 giorni degradati (per rendere credibile il 99.9%)
const DAYS = Array.from({ length: 45 }, (_, i) => (i === 17 ? 1 : i === 33 ? 2 : 0));

const HeroCard: React.FC<{ rim: number }> = ({ rim }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      borderRadius: 18,
      background: 'linear-gradient(180deg, #ffffff 0%, #fbfbfa 100%)',
      border: '1px solid rgba(20,22,28,0.08)',
      boxSizing: 'border-box',
      padding: '30px 34px 26px',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: FONT.sans,
      overflow: 'hidden',
      boxShadow: `inset 0 1px 0 rgba(255,255,255,${0.9 + rim * 0.1})`,
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 9, height: 9, borderRadius: 5, background: '#2fa36b', boxShadow: '0 0 0 4px rgba(47,163,107,0.14)' }} />
      <div style={{ fontSize: 17, fontWeight: 600, color: G.ink1, letterSpacing: '-0.01em' }}>Render success</div>
      <div style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 550, color: G.ink2, padding: '3px 9px', borderRadius: 7, background: G.fill, boxShadow: `inset 0 0 0 1px ${G.hairline}` }}>
        90 days
      </div>
    </div>
    <div
      style={{
        marginTop: 18,
        fontSize: 128,
        fontWeight: 700,
        lineHeight: 0.96,
        letterSpacing: '-0.045em',
        color: G.ink1,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      99.9<span style={{ fontSize: '0.56em', fontWeight: 600, color: G.ink2, marginLeft: '0.04em' }}>%</span>
    </div>
    <div style={{ marginTop: 'auto', display: 'flex', gap: 3, height: 30, alignItems: 'stretch' }}>
      {DAYS.map((d, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            borderRadius: 2,
            background: d === 0 ? 'rgba(47,163,107,0.78)' : d === 1 ? '#e2a23b' : 'rgba(47,163,107,0.4)',
          }}
        />
      ))}
    </div>
    <div style={{ marginTop: 10, display: 'flex', fontSize: 13, color: G.ink3, fontVariantNumeric: 'tabular-nums' }}>
      <span>90 days ago</span>
      <span style={{ marginLeft: 'auto' }}>Today</span>
    </div>
  </div>
);

export const PullBackIsolation: React.FC = () => {
  const frame = useCurrentFrame();

  // Allontanamento della camera: 2.2 (primissimo piano in faccia) → 0.62 (grande campo largo sospeso)
  const scale = interpolate(frame, [0, 110], [2.2, 0.62], {
    easing: Easing.out(Easing.cubic),
    ...clamp,
  });

  // Lo sfondo sprofonda nel buio (60–110f): fondo di luce morbida chiara → campo profondo con tinta, dissolvenza incrociata
  const bgT = interpolate(frame, [60, 110], [0, 1], { easing: Easing.inOut(Easing.quad), ...clamp });

  // L'alone della card principale compare in dissolvenza (60–100f)
  const glow = interpolate(frame, [60, 100], [0, 1], { easing: Easing.inOut(Easing.quad), ...clamp });

  return (
    <AbsoluteFill style={{ background: G.dark, overflow: 'hidden' }}>
      <Backdrop tone="light" light={{ x: 0.5, y: 0.3 }} grain={0} />
      <AbsoluteFill style={{ opacity: bgT }}>
        <Backdrop tone="dark" light={{ x: 0.5, y: 0.5 }} accent="#5b63d3" grain={0} vignette={0.6} />
      </AbsoluteFill>

      {/* Contenitore della camera: impaginato alla scala Z, poi con origine nel centro della card principale (centro del quadro) scale(scale/Z) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1920 * Z,
          height: 1080 * Z,
          transformOrigin: `${960 * Z}px ${540 * Z}px`,
          transform: `translate(${960 - 960 * Z}px, ${540 - 540 * Z}px) scale(${scale / Z})`,
        }}
      >
        <div style={{ position: 'relative', width: 1920, height: 1080, zoom: Z }}>
          {/* Card sorelle: si spengono sfalsate dalla più vicina alla più lontana, quando si spengono affondano leggermente */}
          {SIBS.map((s, i) => {
            const t0 = FADE_START[i];
            const k = interpolate(frame, [t0, t0 + FADE_DUR], [0, 1], clamp);
            // L'opacità procede per prima (ease-out), l'oscuramento dopo (k²): il processo di spegnimento non si ferma su un fondo chiaro come una lastra grigia
            const op = 1 - EASE.out(k);
            const dk = k * k;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: 960 + s.dx - s.w / 2,
                  top: 540 + s.dy - s.h / 2,
                  opacity: op,
                  // Oscuramento + leggera perdita di fuoco: come affondare nel buio
                  filter: k > 0.001 ? `brightness(${mix(1, 0.3, dk).toFixed(3)}) blur(${(k * 5).toFixed(2)}px)` : undefined,
                  transform: `scale(${mix(1, 0.97, k)})`,
                }}
              >
                <Card w={s.w} h={s.h} seed={s.seed} />
              </div>
            );
          })}

          {/* Card principale: 520×340 al centro; dopo essere entrata nel fondale scuro, alone esterno bianco freddo */}
          <div
            style={{
              position: 'absolute',
              left: 960 - 260,
              top: 540 - 170,
              width: 520,
              height: 340,
              borderRadius: 18,
              boxShadow:
                `${softShadow(18, { strength: 1 - glow * 0.6 })}, ` +
                `0 0 70px rgba(214,222,255,${(glow * 0.32).toFixed(3)}), 0 0 180px rgba(150,162,240,${(glow * 0.2).toFixed(3)})`,
            }}
          >
            <HeroCard rim={glow} />
          </div>
        </div>
      </div>
      <Grain opacity={mix(0.05, 0.09, bgT)} blend={bgT > 0.5 ? 'soft-light' : 'overlay'} />
    </AbsoluteFill>
  );
};
