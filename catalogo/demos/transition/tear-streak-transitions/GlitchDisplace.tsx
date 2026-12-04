// glitch-displace｜strappo con spostamento a rumore — l'intera pagina viene tagliata in 16 strisce orizzontali di altezze disuguali, e ciascuna striscia ad alta velocità trema sfasandosi a destra e sinistra entro ±70px,
// nel momento di tremolio più violento si fa il taglio netto sulla pagina successiva, e dopo qualche altro fotogramma di tremolio si riallinea. Strappo a strisce: ogni striscia ha il contenuto integro, e si legge come «salto di segnale» e non come «la pagina è andata in pezzi».
//
// Seconda rielaborazione (console di rilascio su campo scuro · «il momento della messa online»):
// - look = midnight (notte blu profondo · blu elettrico · tocchi verde acqua), impaginato monospazio dal sapore tecnico. A/B sono due stati della stessa console di rilascio:
//   A scheda di avanzamento «Rolling out Shotcraft» al 99%, 17 caselle di zona su 18 accese, il log che scorre;
//   B «Shotcraft is live.» 18/18 tutte accese in verde acqua, grande numero della latenza p95, tre metriche di messa online. Le griglie delle due pagine sono identiche,
//   e quando lo strappo spazza lo schermo si legge come «lo stato del sistema salta all'istante» — la semantica di guasto serve esattamente il «cambio di messa online». La barra superiore è il
//   marchio dell'inquadratura di video-shotcraft + marchio-parola (nel ghosting a sagoma il marchio diventa monocromatico insieme alla pagina); il numero di versione 4.0.0 è solo un valore indicativo della console.
// - cura professionale dello strappo: strisce di altezze disuguali (la più stretta circa 1/3 della più larga); energia ripartita per striscia (circa due decimi ferme, tre decimi a piena ampiezza, le altre con un lieve tremito),
//   i valori di spostamento passano per un esponente che li spinge agli estremi; il ghosting diventa una doppia sagoma a due colori (copie monocromatiche verde acqua / blu elettrico dello stesso contenuto della pagina, sfalsate di ±12px, sovrapposte in screen),
//   appese dentro la striscia e sfasate insieme ad essa — più «segnale» del ghosting chiaroscuro in scala di grigi; linea luminosa di 1px sul bordo superiore della striscia sfasata = bordo di taglio dello strappo;
//   durante lo strappo ci sono anche 2 linee di scansione luminose a tutta larghezza che saltano di posizione a ogni fotogramma + grana di segnale; nel fotogramma del punto di taglio esposizione sollevata + ingrandimento d'impatto dell'1.6% su tutto lo schermo coprono il taglio netto.
// - preparazione: a 30–31f due strisce sottili tremano prima leggermente ±12px (presagio), mentre la barra di avanzamento resta ferma al 99% — lo spettatore prima «sente che c'è qualcosa che non va».
// - il fondo della pagina è un gradiente opaco + griglia di punti propri di ogni pagina (le strisce devono essere opache per non sovrapporsi come ombre residue); vignettatura e grana si disegnano una sola volta nel livello più alto.
//
// Tabella dei tempi (30fps, in tutto 135f):
//   0–40    stato A: avanzamento 86%→99% (ease-out sempre più lento), le caselle di zona si accendono una a una, tre righe di log salgono sfalsate; avanzamento lentissimo dell'intero schermo
//   30–31   presagio 2f
//   44–60   strappo 16f: 44–47 slancio out-cubic → plateau → 54 taglio netto su B (nascosto nel tremolio a piena ampiezza) → 54–60 dissipazione lineare e riallineamento
//   60      togliere la maschera: strisce / ghosting / linee di scansione smontati tutti condizionalmente, la B nuda esce diretta
//   58–100  onda lunga: sulle caselle di zona passa da sinistra a destra un'onda verde acqua (stagger), p95 conta da 58→41ms, tre metriche salgono sfalsate
//   100–135 hold 35f: avanzamento dell'intero schermo in chiusura, il punto di segnale Live fa un impulso ogni 40f
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, Grain, Vignette, ramp } from '../../_fixtures/Polish';
import { LOOKS, alpha, glow, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const GLITCH_DISPLACE_DURATION = 135; // A 44 + strappo 16 + onda lunga/fermo 75

const M = LOOKS.midnight;
const W = 1920;
const H = 1080;
const PAD = 120; // Margine di sicurezza
const STRIPS = 16;
const AMP = 70; // Sfasamento delle strisce al picco (livello di strappo visibile a colpo d'occhio)
const GHOST = 12; // Sfasamento della sagoma a due colori in px
const PRE = [30, 31]; // Fotogrammi del presagio
const TEAR_IN = 44;
const CUT = 54; // Taglio netto: nel pieno del tremolio a piena ampiezza
const TEAR_OUT = 60; // Togliere la maschera
const CELLS = 18;

// Pseudocasuale standard della libreria
const h = (n: number) => {
  const s = Math.sin(n * 127.3) * 43758.5453;
  return s - Math.floor(s);
};

// 16 strisce di altezze disuguali: pesi 0.45–1.35 normalizzati a 1080, l'ultima assorbe il resto
const BANDS = (() => {
  const w = Array.from({ length: STRIPS }, (_, i) => 0.45 + h(i * 13 + 5) * 0.9);
  const sum = w.reduce((a, b) => a + b, 0);
  let top = 0;
  return w.map((wi, i) => {
    const hh = i === STRIPS - 1 ? H - top : Math.round((wi / sum) * H);
    const band = { top, h: hh };
    top += hh;
    return band;
  });
})();

// «Energia» di ciascuna striscia: circa due decimi ferme, tre decimi a piena ampiezza, le altre con un lieve tremito (fissa, non cambia con i fotogrammi)
const ENERGY = BANDS.map((_, i) => {
  const r = h(i * 7 + 101);
  return r < 0.2 ? 0 : r > 0.68 ? 1 : 0.18 + r * 0.35;
});

// ───────────── Pagina (A / B due stati con la stessa griglia) ─────────────
// Quando tint è dato si disegna solo la sagoma del contenuto (monocromatica, fondo trasparente), da usare come ghosting dello strappo
type Tone = { bg: boolean; ink: string; ink2: string; ink3: string; accent: string; teal: string; line: string; cell: string };
const toneOf = (tint?: string): Tone =>
  tint
    ? { bg: false, ink: tint, ink2: tint, ink3: tint, accent: tint, teal: tint, line: tint, cell: 'transparent' }
    : { bg: true, ink: M.ink, ink2: M.ink2, ink3: M.ink3, accent: M.accent, teal: M.accent2, line: M.line, cell: M.surface2 };

const LOGS = [
  { mark: '✓', region: 'eu-west-2', state: 'healthy', ms: '38 ms' },
  { mark: '✓', region: 'ap-south-1', state: 'healthy', ms: '44 ms' },
  { mark: '◌', region: 'us-east-1', state: 'draining traffic…', ms: '' },
];
const STATS = [
  { v: '99.99%', l: 'uptime during rollout' },
  { v: '0', l: 'failed requests' },
  { v: '2m 14s', l: 'global propagation' },
];

// Dati della curva (0–1, più grande più alto)
const TRAFFIC = [0.02, 0.03, 0.05, 0.08, 0.14, 0.22, 0.33, 0.45, 0.58, 0.7, 0.8, 0.88, 0.93, 0.96, 0.98];
const LATENCY = [0.92, 0.9, 0.86, 0.88, 0.8, 0.72, 0.66, 0.56, 0.5, 0.42, 0.36, 0.3, 0.27, 0.25, 0.24];
const CH = { x: 820, y: 318, w: 560, h: 220 };
const linePath = (v: number[]) =>
  v.map((y, i) => `${i ? 'L' : 'M'} ${((i / (v.length - 1)) * CH.w).toFixed(1)} ${((1 - y) * CH.h).toFixed(1)}`).join(' ');

const Chart: React.FC<{ live: boolean; f: number; prog: number; T: Tone }> = ({ live, f, prog, T }) => {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const v = live ? LATENCY : TRAFFIC;
  const c = live ? T.teal : T.accent;
  // A disegnata fino al punto di avanzamento; B dopo il taglio si disegna per intero da sinistra in 24f
  const drawn = live ? 0.35 + 0.65 * ramp(f, CUT + 2, 24, EASE.out) : 0.25 + 0.75 * ((prog - 0.86) / 0.13);
  const d = linePath(v);
  const n = v.length - 1;
  const xi = drawn * n;
  const i0 = Math.min(n - 1, Math.floor(xi));
  const yEnd = v[i0] + (v[i0 + 1] - v[i0]) * (xi - i0);
  const ex = drawn * CH.w;
  const ey = (1 - yEnd) * CH.h;
  return (
    <svg width={CH.w + 40} height={CH.h + 40} viewBox={`-20 -20 ${CH.w + 40} ${CH.h + 40}`} style={{ position: 'absolute', left: CH.x - 20, top: CH.y - 20, overflow: 'visible' }}>
      <defs>
        <linearGradient id={`ga${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c} stopOpacity={T.bg ? 0.32 : 0} />
          <stop offset="1" stopColor={c} stopOpacity={0} />
        </linearGradient>
        <clipPath id={`gc${id}`}><rect x={-20} y={-20} width={ex + 20} height={CH.h + 40} /></clipPath>
      </defs>
      {[0, 0.5, 1].map((g) => (
        <line key={g} x1={0} x2={CH.w} y1={g * CH.h} y2={g * CH.h} stroke={T.bg ? alpha(M.ink2, 0.14) : T.line} strokeWidth={1.5} strokeDasharray="4 8" />
      ))}
      <g clipPath={`url(#gc${id})`}>
        <path d={`${d} L ${CH.w} ${CH.h} L 0 ${CH.h} Z`} fill={`url(#ga${id})`} />
        <path d={d} fill="none" stroke={c} strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" />
      </g>
      <circle cx={ex} cy={ey} r={9} fill={T.bg ? M.ink : c} stroke={c} strokeWidth={4} />
      {T.bg && <circle cx={ex} cy={ey} r={22} fill={alpha(c, 0.18)} />}
    </svg>
  );
};

const Page: React.FC<{ s: 'A' | 'B'; f: number; tint?: string }> = ({ s, f, tint }) => {
  const T = toneOf(tint);
  const live = s === 'B';
  // A: avanzamento 86 → 99 (ease-out sempre più lento, si ferma al 99)
  const prog = 0.86 + 0.13 * ramp(f, 0, 40, EASE.out);
  const lit = live ? CELLS : Math.min(CELLS - 1, Math.floor(prog * CELLS + 0.4));
  // B：p95 58 → 41ms
  const p95 = Math.round(58 - 17 * ramp(f, CUT + 4, 30, EASE.out));
  const ping = live ? ((f - CUT) % 40) / 40 : 0;
  const markC = live ? T.teal : T.accent;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {T.bg && (
        <>
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${M.bg[0]} 0%, ${M.bg[1]} 55%, ${M.bg[2]} 100%)` }} />
          {/* Luce principale: A grigio-blu freddo, B blu elettrico acceso */}
          <div style={{
            position: 'absolute', inset: 0,
            background: `radial-gradient(ellipse 62% 70% at 22% 18%, ${alpha(live ? M.light : '#3a4a72', live ? 0.42 : 0.3)} 0%, ${alpha(M.light, 0)} 70%), ` +
              `radial-gradient(ellipse 60% 34% at 70% 104%, ${alpha(live ? M.accent2 : '#2a3a60', live ? 0.2 : 0.14)} 0%, rgba(0,0,0,0) 72%)`,
          }} />
          {/* Griglia di punti: texture di sfondo ferma, quando le strisce si sfasano anche lo sfondo lascia leggere lo strappo */}
          <div style={{
            position: 'absolute', inset: 0, opacity: 0.55,
            backgroundImage: `radial-gradient(circle, ${alpha(M.ink2, 0.16)} 1.4px, rgba(0,0,0,0) 1.8px)`,
            backgroundSize: '40px 40px', backgroundPosition: '20px 20px',
          }} />
        </>
      )}

      {/* Barra superiore */}
      <div style={{ position: 'absolute', left: PAD, top: 76, display: 'flex', alignItems: 'center', gap: 20 }}>
        {/* Marchio del brand: nel film si usa la versione in bianco su fondo scuro; nel ghosting a sagoma (tint) viene disegnato monocromatico insieme alla pagina */}
        <ShotcraftMark size={48} tone="dark" frameColor={tint} cutColor={tint} />
        <span style={{ fontFamily: BRAND.font, fontSize: 38, fontWeight: 700, letterSpacing: '0.03em', color: T.ink }}>{BRAND.name}</span>
        <span style={{ ...type(34, 450), color: T.ink3 }}>/</span>
        <span style={{ ...type(34, 500), color: T.ink2 }}>Releases</span>
      </div>
      <div style={{
        position: 'absolute', right: PAD, top: 70, height: 58, padding: '0 26px', borderRadius: 29, display: 'flex', alignItems: 'center',
        border: `1.5px solid ${T.bg ? alpha(markC, 0.45) : T.line}`, background: T.bg ? alpha(markC, 0.1) : 'transparent',
        fontFamily: FONT.mono, fontSize: 30, fontWeight: 600, color: markC, gap: 18,
      }}>
        <span style={{ position: 'relative', width: 14, height: 14 }}>
          <span style={{ position: 'absolute', inset: 0, borderRadius: 7, background: markC }} />
          {live && T.bg && (
            <span style={{
              position: 'absolute', inset: 0, borderRadius: 7, border: `2px solid ${markC}`,
              transform: `scale(${1 + ping * 1.5})`, opacity: (1 - ping) * 0.8,
            }} />
          )}
        </span>
        {live ? 'LIVE · prod' : 'DEPLOYING · prod'}
      </div>

      {/* Sopratitolo + titolo principale */}
      <div style={{ position: 'absolute', left: PAD, top: 248, fontFamily: FONT.mono, fontSize: 30, fontWeight: 600, letterSpacing: '0.06em', color: markC }}>
        {live ? 'RELEASE 4.0.0 · 18 OF 18 REGIONS' : 'RELEASE 4.0.0 · BUILD 2047'}
      </div>
      <div style={{ position: 'absolute', left: PAD - 6, top: 298, ...type(132, 720), color: T.ink }}>
        {live ? 'Shotcraft' : 'Rolling out'}
        <br />
        <span style={{ color: live ? T.ink : T.ink2 }}>
          {live ? <>is <span style={{ color: T.teal, textShadow: T.bg ? glow(M.accent2, 0.5) : undefined }}>live.</span></> : 'Shotcraft'}
        </span>
      </div>

      {/* Curva della zona centrale: A salita del cambio di traffico (si disegna con l'avanzamento) / B discesa della latenza; riempie lo spazio vuoto tra il titolo e il grande numero */}
      <Chart live={live} f={f} prog={prog} T={T} />

      {/* Grande numero a destra: A avanzamento / B latenza p95 */}
      <div style={{ position: 'absolute', right: PAD, top: 300, textAlign: 'right' }}>
        <div style={{ fontFamily: FONT.mono, fontSize: 196, fontWeight: 600, letterSpacing: '-0.05em', lineHeight: 1, color: T.ink, fontVariantNumeric: 'tabular-nums' }}>
          {live ? <>{p95}<span style={{ fontSize: 84, color: T.ink2, letterSpacing: '-0.02em' }}>ms</span></> : <>{Math.floor(prog * 100)}<span style={{ fontSize: 84, color: T.ink2 }}>%</span></>}
        </div>
        <div style={{ ...type(34, 500), color: T.ink2, marginTop: 14 }}>{live ? 'p95 latency, global' : 'traffic shifted'}</div>
      </div>

      {/* 18 caselle di zona */}
      <div style={{ position: 'absolute', left: PAD, right: PAD, top: 628, display: 'flex', gap: 12 }}>
        {Array.from({ length: CELLS }, (_, i) => {
          const on = i < lit;
          const waiting = !live && i === lit;
          // B: un'onda verde acqua spazza da sinistra a destra
          const wave = live ? ramp(f, CUT + 6 + i * 1.3, 6, EASE.out) * (1 - ramp(f, CUT + 12 + i * 1.3, 16, EASE.out)) : 0;
          const c = live ? T.teal : T.accent;
          const blink = waiting ? 0.35 + 0.35 * Math.sin(f / 3.2) : 0;
          return (
            <div key={i} style={{
              flex: 1, height: 84, borderRadius: 12, boxSizing: 'border-box',
              background: T.bg ? (on ? `linear-gradient(180deg, ${alpha(c, 0.95)} 0%, ${alpha(c, 0.72)} 100%)` : T.cell) : on ? c : 'transparent',
              border: on ? 'none' : `1.5px solid ${T.bg ? alpha(M.accent, 0.18 + blink) : T.line}`,
              boxShadow: T.bg && on ? `inset 0 1px 0 rgba(255,255,255,0.35), 0 0 ${18 + wave * 40}px ${alpha(c, 0.25 + wave * 0.5)}` : undefined,
              filter: wave > 0.01 ? `brightness(${1 + wave * 0.6})` : undefined,
            }} />
          );
        })}
      </div>

      {/* Parte bassa: A log / B tre metriche */}
      {!live ? (
        <div style={{ position: 'absolute', left: PAD, right: PAD, top: 772 }}>
          {LOGS.map((l, i) => {
            const k = ramp(f, 4 + i * 9, 14, EASE.snappy);
            return (
              <div key={i} style={{
                display: 'flex', gap: 28, height: 52, alignItems: 'center', fontFamily: FONT.mono, fontSize: 32, fontWeight: 500,
                color: T.ink2, opacity: k, transform: `translateY(${(1 - k) * 18}px)`,
              }}>
                <span style={{ width: 30, color: l.mark === '✓' ? T.accent : T.ink3 }}>{l.mark}</span>
                <span style={{ width: 300, color: T.ink }}>{l.region}</span>
                <span style={{ flex: 1, color: l.ms ? T.ink2 : T.ink3 }}>{l.state}</span>
                <span style={{ color: T.ink3 }}>{l.ms}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ position: 'absolute', left: PAD, right: PAD, top: 790, display: 'flex', gap: 48 }}>
          {STATS.map((st, i) => {
            const k = ramp(f, CUT + 10 + i * 5, 20, EASE.snappy);
            return (
              <div key={i} style={{ flex: 1, borderTop: `2px solid ${T.bg ? alpha(M.accent2, 0.5) : T.line}`, paddingTop: 22, opacity: k, transform: `translateY(${(1 - k) * 26}px)` }}>
                <div style={{ fontFamily: FONT.mono, fontSize: 72, fontWeight: 600, letterSpacing: '-0.04em', color: T.ink, lineHeight: 1 }}>{st.v}</div>
                <div style={{ ...type(32, 500), color: T.ink2, marginTop: 12 }}>{st.l}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Piè di pagina: piccolo testo di texture */}
      <div style={{
        position: 'absolute', left: PAD, right: PAD, bottom: 64, display: 'flex', justifyContent: 'space-between',
        fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.08em', color: T.ink3, opacity: 0.8,
      }}>
        <span>{BRAND.name} 4.0.0 · SHA 9F3C2E1</span>
        <span>{live ? 'ROLLOUT COMPLETE' : 'CANARY → GLOBAL'}</span>
      </div>
    </div>
  );
};

export const GlitchDisplace: React.FC = () => {
  const frame = useCurrentFrame();
  const s: 'A' | 'B' = frame >= CUT ? 'B' : 'A';
  const precursor = PRE.includes(frame);
  const tearing = frame >= TEAR_IN && frame < TEAR_OUT;

  // Avanzamento lentissimo dell'intero schermo 1 → 1.018 (in-out simmetrico, senza scatti di velocità all'inizio e alla fine) + ingrandimento d'impatto 1.6% nel punto di taglio (rientra in 5f)
  const push = 1 + 0.018 * ramp(frame, 0, 135, EASE.smooth);
  const kick = frame >= CUT ? 0.016 * (1 - ramp(frame, CUT, 6, EASE.out)) : 0.006 * ramp(frame, TEAR_IN, CUT - TEAR_IN, EASE.exit);
  const zoom = push + kick;

  // Inviluppo dell'ampiezza: 44–47 slancio out-cubic → plateau → 54–60 dissipazione lineare
  const rise = ramp(frame, TEAR_IN, 3, (t) => 1 - Math.pow(1 - t, 3));
  const decay = 1 - ramp(frame, CUT, TEAR_OUT - CUT, EASE.linear);
  const env = tearing ? Math.min(rise, decay) : 0;
  const exposure = frame === CUT ? 1.28 : frame === CUT + 1 ? 1.12 : 1;

  const strips = BANDS.map((b, i) => {
    let dx = 0;
    if (precursor) {
      dx = i === 5 || i === 12 ? (h(i * 31 + frame * 7) > 0.5 ? 12 : -12) : 0;
    } else if (tearing) {
      const r = h(i * 31 + frame * 7) * 2 - 1;
      dx = Math.sign(r) * Math.pow(Math.abs(r), 0.6) * AMP * ENERGY[i] * env;
    }
    return { ...b, dx, ghost: tearing ? Math.min(1, Math.abs(dx) / 36) * env : 0 };
  });
  const active = precursor || tearing;

  // Linee di scansione luminose: durante lo strappo, a ogni fotogramma 2 linee sottili a tutta larghezza di altezza casuale
  const scans = tearing
    ? [0, 1].map((k) => ({ y: Math.floor(h(frame * 13 + k * 71) * H), a: (0.25 + 0.55 * h(frame * 5 + k)) * env, w: 1 + Math.floor(h(frame + k * 9) * 3) }))
    : [];

  return (
    <AbsoluteFill style={{ background: M.bg[2], overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', inset: 0, transform: `scale(${zoom.toFixed(5)})`,
        filter: exposure > 1 ? `brightness(${exposure})` : undefined,
      }}>
        {/* Fondo: la pagina intera (le strisce ferme lasciano vedere direttamente questa; dopo aver tolto la maschera resta solo lei) */}
        <Page s={s} f={frame} />

        {active &&
          strips.map((st, i) =>
            Math.abs(st.dx) < 0.5 ? null : (
              <div key={i} style={{ position: 'absolute', top: st.top, left: 0, width: W, height: st.h, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 0, top: -st.top, width: W, height: H, transform: `translateX(${st.dx.toFixed(1)}px)` }}>
                  <Page s={s} f={frame} />
                  {st.ghost > 0.04 && (
                    <>
                      <div style={{ position: 'absolute', inset: 0, transform: `translateX(${GHOST}px)`, opacity: 0.55 * st.ghost, mixBlendMode: 'screen' }}>
                        <Page s={s} f={frame} tint={M.accent2} />
                      </div>
                      <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-GHOST}px)`, opacity: 0.6 * st.ghost, mixBlendMode: 'screen' }}>
                        <Page s={s} f={frame} tint={M.accent} />
                      </div>
                    </>
                  )}
                </div>
                {/* Bordo di taglio: linea luminosa sul bordo superiore, linea scura sul bordo inferiore */}
                <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 1.5, background: alpha('#dfe8ff', 0.5), opacity: Math.max(0, Math.min(1, (Math.abs(st.dx) - 25) / 30)) }} />
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, background: 'linear-gradient(180deg, rgba(0,2,10,0) 0%, rgba(0,2,10,0.75) 100%)', opacity: Math.min(1, Math.abs(st.dx) / 30) }} />
              </div>
            ),
          )}

        {scans.map((sc, k) => (
          <div key={k} style={{
            position: 'absolute', left: 0, right: 0, top: sc.y, height: sc.w,
            background: `linear-gradient(90deg, ${alpha(M.accent2, 0)} 0%, ${alpha(M.accent2, sc.a)} 30%, ${alpha('#ffffff', sc.a)} 60%, ${alpha(M.accent, 0)} 100%)`,
            boxShadow: `0 0 12px ${alpha(M.accent2, sc.a * 0.6)}`,
          }} />
        ))}
      </div>

      <Vignette strength={0.5} color={M.shadow} inner={0.45} />
      <Grain opacity={0.08 + 0.14 * env} step={tearing ? 1 : 2} blend="soft-light" />
    </AbsoluteFill>
  );
};
