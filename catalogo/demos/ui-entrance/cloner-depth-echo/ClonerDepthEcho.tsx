// cloner-depth-echo — colonna di cloni (secondo giro di riprogettazione · fondo scuro lime acido · dispiegamento ai margini)
// Tecnica invariata: una scheda principale «fotocopia» 7 cloni che si allineano a distanza uguale in profondità formando una fila → una battuta di sosta perché lo spettatore conti → tutti insieme accelerano in sincronia e vengono risucchiati nell'originale → l'unione rimbalza.
//
// Decisioni di progetto
// - look = lime (nero grafite + giallo-verde fluorescente). La protagonista è una scheda di rendering video-shotcraft «launch-film» (barra superiore con il marchio video-shotcraft):
//   grande lettura a 30fps + linea spezzata verde limone + in basso 8 slot di inquadratura. Il significato passa da «più copie» a un punto di forza concreto: un prompt = 8 inquadrature che escono insieme.
// - profondità: vera prospettiva 3D (perspective 1500), punto di fuga in alto a sinistra — i cloni fanno solo translateZ all'indietro e si dispongono da soli verso l'alto a sinistra,
//   si aggiunge un po' di dx/dy perché la colonna si apra; più sono lontani più sono pallidi, sfocati, «solo contorno» (il riempimento sbiadisce, resta il contorno verde limone), come un'eco in wireframe di C4D Cloner.
//   la barra superiore di ogni clone riporta il proprio numero di inquadratura (S02 / S03 …) — stessa ricetta, inquadrature diverse.
// - impaginazione: scheda principale a destra a metà altezza (circa 36% della larghezza dell'immagine), la colonna si estende verso l'alto a sinistra; in basso a sinistra il contatore di tutto il video «×8» (260px verde limone tabular),
//   a ogni clone che spunta scorre di una cifra; dopo l'unione nello spazio libero in alto a sinistra sale il titolo «One prompt. / Eight shots.», l'ultimo fotogramma è un poster.
// - unione: gli 8 slot di inquadratura si accendono tutti nello stesso fotogramma in cui arriva il risucchio (i cloni «tornano» nell'originale), la scheda principale 1→1.06→1 con un impulso singolo + un'unica luce di contorno verde limone (Q4 solo alla protagonista, una volta).
//
// Tabella dei tempi (30fps, in tutto 138f)
//   0–16    ingresso: la scheda principale sale da 40px sotto + da vago a nitido (snappy), il contenuto nella scheda con stagger di 2f; contatore ×1 già in basso a sinistra
//   16–24   preparazione: la scheda principale viene premuta a 0.96, contorno schiarito («tasto fotocopia premuto»)
//   24–44   apertura: 7 cloni con spring sfalsati di 2.2f ciascuno schizzano in profondità (damping 15, un leggero overshoot), a ogni clone che spunta il conteggio +1, contemporaneamente affiora il numero di inquadratura nella barra superiore
//   44–76   sosta di 32f: la camera si avvicina lentissimo del 2%, la colonna nel suo insieme ha una lieve deriva di parallasse — si riesce a contare «ce ne sono tanti»
//   76–86   risucchio di 10f: tutti in sincronia con ease-in forte (sempre più veloce), motion blur di scia lungo la direzione della profondità in base alla velocità
//   86–104  unione: slot di inquadratura tutti accesi, impulso singolo 1.06 della scheda principale, luce di contorno una volta; il contatore nello stesso fotogramma un rimbalzo di scale
//   92–118  il titolo sale parola per parola da sotto la linea (in alto a sinistra), la riga secondaria compare in dissolvenza
//   118–138 hold di 20f: respiro della luce + zoom lentissimo dello 0.6%, assestamento pulito
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, Dust, TextReveal, alpha, glow, springAt, type } from '../../_fixtures/Look';
import { ShotcraftMark } from '../../_fixtures/Brand';

export const CLONER_DEPTH_ECHO_DURATION = 138;

const L = LOOKS.lime;
const N = 7; // Numero di cloni
const GAP_Z = 250; // Intervallo in profondità tra cloni vicini (px)
const SPREAD = 24; // Fotogramma di partenza dell'apertura
const EACH = 2.2; // Stagger dei cloni (fotogrammi/clone)
const MERGE = 76; // Fotogramma di partenza del risucchio
const MERGE_DUR = 10;
const LAND = MERGE + MERGE_DUR; // Fotogramma di unione 86

// Geometria della scheda principale (px dello schermo, piano z=0)
const CW = 660;
const CH = 420;
const CX = 1130; // Angolo in alto a sinistra
const CY = 352;
// Prospettiva: il punto di fuga è in alto a sinistra, i cloni arretrando si dispongono verso l'alto a sinistra
const PERSP = 1500;
const VP = { x: 360, y: 120 };

const TYPE_H1 = 112; // Corpo del titolo (nella fascia h1 leggermente ridotto, due righe nello spazio in alto a sinistra)

const REGIONS = ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08']; // Numero di inquadratura (mantiene il nome della variabile originale)
const SPARK = [0.62, 0.58, 0.66, 0.52, 0.55, 0.44, 0.48, 0.36, 0.4, 0.3, 0.33, 0.26, 0.3, 0.22];

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

// Progresso di apertura del clone idx (1..N): molla fisica, sfalsata di EACH fotogrammi
const spreadOf = (f: number, idx: number) => (f < SPREAD + (idx - 1) * EACH ? 0 : springAt(f, SPREAD + (idx - 1) * EACH, { damping: 15, stiffness: 150, mass: 0.9 }));
// Risucchio: tutti in sincronia con ease-in forte
const mergeOf = (f: number) => ramp(f, MERGE, MERGE_DUR, EASE.exit);
// Posizione in profondità del clone (0 = piano dell'originale, 1 = posizione aperta)
const depthOf = (f: number, idx: number) => spreadOf(f, idx) * (1 - mergeOf(f));

// ───────────── Scheda istanza ─────────────
const InstanceCard: React.FC<{ region: string; clone: number; lit: number; frame: number; inP: number }> = ({ region, clone, lit, frame, inP }) => {
  // clone: 0 = originale, >0 più grande è più è lontano — più è lontano più il riempimento è pallido, resta solo il contorno
  const c = clone / N;
  const fill = clone === 0 ? 1 : mix(0.55, 0.06, c);
  const rise = (k: number) => {
    const p = clone === 0 ? ramp(frame, 4 + k * 2, 14, EASE.snappy) : 1;
    return { opacity: p * inP + (1 - inP) * 0, transform: `translateY(${((1 - p) * 16).toFixed(2)}px)` };
  };
  const pts = SPARK.map((v, i) => `${(i / (SPARK.length - 1)) * 576},${(v * 120).toFixed(1)}`).join(' ');
  return (
    <div
      style={{
        position: 'absolute', inset: 0, borderRadius: 30, overflow: 'hidden',
        background: `linear-gradient(160deg, ${alpha('#20241a', fill)} 0%, ${alpha(L.surface, fill)} 60%, ${alpha('#0f110c', fill)} 100%)`,
        border: `1.5px solid ${clone === 0 ? alpha('#ffffff', 0.12) : alpha(L.accent, mix(0.55, 0.85, c))}`,
        boxShadow: clone === 0
          ? `inset 0 1px 0 ${alpha('#ffffff', 0.1)}, 0 40px 90px -30px ${alpha('#000000', 0.9)}, 0 12px 30px ${alpha('#000000', 0.5)}`
          : `0 0 ${(18 + 20 * c).toFixed(0)}px ${alpha(L.accent, 0.12 + 0.1 * c)}`,
        fontFamily: FONT.sans, color: L.ink,
      }}
    >
      {/* Luce sulla parte alta della faccia della scheda: una leggerissima luce interna verde limone (solo l'originale) */}
      {clone === 0 && (
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 70% 50% at 30% 0%, ${alpha(L.accent, 0.1)} 0%, transparent 70%)` }} />
      )}
      <div style={{ position: 'absolute', left: 42, right: 42, top: 36, display: 'flex', alignItems: 'center', gap: 14, ...rise(0) }}>
        {/* Marchio video-shotcraft (versione negativa per fondo scuro); sui cloni sbiadisce insieme alla scheda */}
        <ShotcraftMark size={34} tone="dark" style={{ margin: '-4px 0' }} />
        <div style={{ ...type(32, 600, { mono: true }), color: clone === 0 ? L.ink : alpha(L.ink, 0.85) }}>launch-film</div>
        <div style={{ flex: 1 }} />
        <div
          style={{
            ...type(26, 700, { mono: true }), height: 44, padding: '0 16px', borderRadius: 22, display: 'flex', alignItems: 'center',
            background: clone === 0 ? L.accent : alpha(L.accent, 0.14), color: clone === 0 ? L.onAccent : L.accent,
            border: clone === 0 ? 'none' : `1.5px solid ${alpha(L.accent, 0.6)}`,
          }}
        >
          {region}
        </div>
      </div>
      {/* Lettura: uscita a 30fps — sui cloni scende a testo in contorno (texture), solo l'originale è pieno */}
      <div style={{ position: 'absolute', left: 40, top: 104, display: clone === 0 ? 'flex' : 'none', alignItems: 'baseline', gap: 16, ...rise(1) }}>
        <div
          style={{
            ...type(132, 750), letterSpacing: '-0.05em',
            color: clone === 0 ? L.ink : 'transparent',
            WebkitTextStroke: clone === 0 ? undefined : `1.5px ${alpha(L.accent, 0.7)}`,
          }}
        >
          30<span style={{ fontSize: 72, letterSpacing: '-0.02em', color: clone === 0 ? L.ink2 : 'transparent' }}>fps</span>
        </div>
        <div style={{ ...type(26, 500, { caps: true }), color: L.ink3, letterSpacing: '0.12em', opacity: clone === 0 ? 1 : 0 }}>1080p</div>
      </div>
      {/* Linea spezzata */}
      <svg width={576} height={130} style={{ position: 'absolute', left: 42, top: 246, overflow: 'visible', ...rise(2) }}>
        {clone === 0 && (
          <polygon points={`0,130 ${pts} 576,130`} fill={`url(#cdeFill)`} opacity={0.9} />
        )}
        <defs>
          <linearGradient id="cdeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={L.accent} stopOpacity={0.22} />
            <stop offset="1" stopColor={L.accent} stopOpacity={0} />
          </linearGradient>
        </defs>
        <polyline points={pts} fill="none" stroke={L.accent} strokeWidth={clone === 0 ? 4 : 2.5} strokeLinejoin="round" strokeLinecap="round" opacity={clone === 0 ? 1 : 0.8} />
      </svg>
      {/* Slot di inquadratura: 8 celle sul fondo dell'originale, all'unione si accendono tutte */}
      {clone === 0 && (
        <div style={{ position: 'absolute', left: 42, right: 42, bottom: 30, display: 'flex', gap: 8, ...rise(3) }}>
          {REGIONS.map((r, i) => {
            const on = i === 0 ? 1 : lit;
            return (
              <div
                key={r}
                style={{
                  flex: 1, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  ...type(18, 600, { mono: true }),
                  background: alpha(L.accent, 0.06 + 0.84 * on),
                  color: on > 0.5 ? L.onAccent : L.ink3,
                  border: `1px solid ${alpha(L.accent, 0.18 + 0.5 * on)}`,
                }}
              >
                {r}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ───────────── Contatore: ogni cifra sale scorrendo dal basso ─────────────
const Counter: React.FC<{ value: number; tickAge: number; punch: number }> = ({ value, tickAge, punch }) => {
  // tickAge: quanti fotogrammi sono passati dall'ultimo +1 (scorrimento 5f); punch: rimbalzo dell'unione 0..1..0
  const roll = ramp(tickAge, 0, 5, EASE.snappy);
  const size = 260;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', transform: `scale(${(1 + 0.06 * punch).toFixed(4)})`, transformOrigin: '0% 70%' }}>
      <span style={{ ...type(size * 0.62, 500), color: alpha(L.accent, 0.55), marginTop: size * 0.2, marginRight: 8 }}>×</span>
      {/* Non si usa il ritaglio con overflow (taglierebbe il glow a riquadro): la cifra uscente sale e sfuma, quella entrante sale dal basso e compare in dissolvenza */}
      <div style={{ position: 'relative', height: size * 1.02, width: size * 0.62 }}>
        {[value - 1, value].map((v, k) => {
          if (v < 1) return null;
          const y = k === 0 ? -roll * 45 : (1 - roll) * 45;
          // Durante lo scorrimento entrambe le cifre sono sfocate in verticale in base alla velocità (0 da ferme)
          const spd = roll < 1 ? 1 - roll : 0;
          return (
            <div
              key={k}
              style={{
                position: 'absolute', left: 0, top: 0, ...type(size, 800), letterSpacing: '-0.04em', color: L.accent,
                transform: `translateY(${y.toFixed(2)}%)`, textShadow: glow(L.accent, 0.35 + 0.5 * punch),
                opacity: k === 0 ? clamp01(1 - roll * 1.6) : clamp01(roll * 1.6),
                filter: spd > 0.05 ? `blur(${(spd * 6).toFixed(2)}px)` : undefined,
              }}
            >
              {v}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ClonerDepthEcho: React.FC = () => {
  const frame = useCurrentFrame();

  // Ingresso della scheda principale / pressione di preparazione / impulso di unione
  const enter = ramp(frame, 0, 16, EASE.snappy);
  const press = ramp(frame, 16, 8, EASE.swift) * (1 - ramp(frame, SPREAD, 10, EASE.overshoot));
  const popT = clamp01((frame - LAND) / 16);
  const pop = frame >= LAND ? Math.sin(popT * Math.PI) * Math.pow(1 - popT, 0.6) : 0;
  const heroScale = (1 - 0.04 * press) * (1 + 0.06 * pop) * mix(0.94, 1, enter);
  const rimFlash = frame >= LAND ? Math.max(0, 1 - (frame - LAND) / 14) : 0;
  const lit = ramp(frame, LAND - 1, 5, EASE.snappy);

  // Conteggio: quando ogni clone è spuntato oltre il 30% si fa +1; si registra il fotogramma dell'ultimo +1 per lo scorrimento
  let count = 1;
  let lastTick = -99;
  for (let idx = 1; idx <= N; idx++) {
    const f0 = SPREAD + (idx - 1) * EACH + 2;
    if (frame >= f0) { count++; lastTick = f0; }
  }
  const counterPunch = frame >= LAND ? Math.sin(clamp01((frame - LAND) / 12) * Math.PI) : 0;

  // Camera: zoom lentissimo nel tratto di sosta; dopo l'unione avanza ancora lentissimo; la colonna ha una lieve deriva di parallasse nel tratto di sosta
  const dolly = 1 + 0.02 * ramp(frame, 40, 40, EASE.smooth) + 0.006 * ramp(frame, 100, 38, EASE.smooth);
  const drift = 14 * ramp(frame, 40, 40, EASE.smooth) * (1 - mergeOf(frame));

  // Titolo e etichetta del contatore
  const labelIn = ramp(frame, 6, 16, EASE.out);

  return (
    <AbsoluteFill style={{ fontFamily: FONT.sans, overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.62, y: 0.42 }} fill={{ x: 0.1, y: 0.95 }} breathe={0.6} intensity={0.45}>
        <Dust look={L} count={26} seed={5} drift={0.18} opacity={0.35} color={L.accent} />
        {/* Luce verde limone a terra ai piedi della scheda principale */}
        <div
          style={{
            position: 'absolute', left: CX - 160, top: CY + CH - 40, width: CW + 320, height: 220,
            background: `radial-gradient(ellipse 50% 50% at 50% 40%, ${alpha(L.accent, 0.14 + 0.12 * rimFlash)} 0%, transparent 70%)`,
            opacity: enter,
          }}
        />
      </Stage>

      {/* Livello camera: lo zoom ha come ancora il centro della scheda principale */}
      <AbsoluteFill style={{ transform: `scale(${dolly.toFixed(5)})`, transformOrigin: `${CX + CW / 2}px ${CY + CH / 2}px` }}>
        <AbsoluteFill style={{ perspective: PERSP, perspectiveOrigin: `${VP.x}px ${VP.y}px` }}>
          <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d' }}>
            {/* Colonna di cloni: renderizzata dal lontano al vicino, occlusione corretta */}
            {Array.from({ length: N }, (_, k) => N - k).map((idx) => {
              const d = depthOf(frame, idx);
              const sp = spreadOf(frame, idx);
              const op = (1 - (idx / N) * 0.72) * clamp01(sp * 2.5) * (1 - mergeOf(frame) * 0.4);
              if (op <= 0.005 || d <= 0.002) return null;
              const z = -GAP_Z * idx * d;
              const dx = (-58 * idx - drift * idx * 0.4) * d;
              const dy = -6 * idx * d;
              // Velocità → motion blur di scia (nella direzione dello schermo lungo la profondità, approssimato con un piccolo blur isotropo + stiramento direzionale)
              const v = Math.abs(depthOf(frame + 0.5, idx) - depthOf(frame - 0.5, idx)) * GAP_Z * idx;
              const blur = Math.min(10, v * 0.06);
              // Lampo di nascita: nei primi 8 fotogrammi dopo la comparsa il contorno è più luminoso (il «clic» di una fotocopia)
              const born = clamp01(1 - (frame - (SPREAD + (idx - 1) * EACH)) / 8);
              return (
                <div
                  key={idx}
                  style={{
                    position: 'absolute', left: CX, top: CY, width: CW, height: CH,
                    transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, ${z.toFixed(2)}px)`,
                    opacity: op,
                    filter: `blur(${(blur + (idx / N) * 1.6).toFixed(2)}px)${born > 0 ? ` drop-shadow(0 0 ${(14 * born).toFixed(1)}px ${alpha(L.accent, 0.7 * born)})` : ''}`,
                  }}
                >
                  <InstanceCard region={REGIONS[idx]} clone={idx} lit={0} frame={frame} inP={1} />
                </div>
              );
            })}

            {/* Originale */}
            <div
              style={{
                position: 'absolute', left: CX, top: CY, width: CW, height: CH,
                transform: `translate3d(0px, ${((1 - enter) * 40).toFixed(2)}px, 0px) scale(${heroScale.toFixed(4)})`,
                opacity: clamp01(enter * 1.4),
                filter: enter < 1 ? `blur(${((1 - enter) * 10).toFixed(2)}px)` : undefined,
              }}
            >
              <InstanceCard region={REGIONS[0]} clone={0} lit={lit} frame={frame} inP={1} />
              {/* Luce di contorno dell'unione (una volta, ritagliata dentro gli angoli arrotondati) */}
              <div
                style={{
                  position: 'absolute', inset: 0, borderRadius: 30, pointerEvents: 'none',
                  border: `2px solid ${alpha(L.accent, 0.25 * press + 0.9 * rimFlash)}`,
                  boxShadow: `0 0 ${(50 * rimFlash).toFixed(1)}px ${alpha(L.accent, 0.45 * rimFlash)}, inset 0 0 ${(40 * rimFlash).toFixed(1)}px ${alpha(L.accent, 0.18 * rimFlash)}`,
                }}
              />
            </div>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>

      {/* In alto a sinistra: titolo che sale dopo l'unione */}
      <div style={{ position: 'absolute', left: 140, top: 168, ...type(TYPE_H1, 780), color: L.ink }}>
        <TextReveal text={'One prompt.'} by="word" variant="rise" start={92} each={16} gap={4} />
        <br />
        <TextReveal text={'Eight shots.'} by="word" variant="rise" start={98} each={16} gap={4} unitStyle={(i) => (i === 1 ? { color: L.accent } : {})} />
      </div>

      {/* In basso a sinistra: contatore */}
      <div style={{ position: 'absolute', left: 128, top: 622, opacity: labelIn, transform: `translateY(${((1 - labelIn) * 20).toFixed(2)}px)` }}>
        <Counter value={count} tickAge={frame - lastTick} punch={counterPunch} />
      </div>
      <div
        style={{
          position: 'absolute', left: 140, top: 900, display: 'flex', alignItems: 'center', gap: 16,
          opacity: labelIn, ...type(32, 600, { mono: true }), color: L.ink2, letterSpacing: '0.04em',
        }}
      >
        <span style={{ width: 40, height: 2, background: L.accent }} />
        {count === 1 ? 'shot rendered' : 'shots rendered · one prompt'}
      </div>
    </AbsoluteFill>
  );
};

