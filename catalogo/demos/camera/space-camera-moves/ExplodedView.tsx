// exploded-view | vista esplosa (seconda riprogettazione)
// Tecnica invariata: l'intera pagina con inclinazione 3D, i componenti si aprono sfalsati lungo l'asse Z, sospesi per un battito perché la parallasse tra gli strati faccia leggere la profondità, poi si ricompongono in ordine inverso con un colpo di martello.
//
// Scelte di progetto
// - look: porcelain (bianco freddo · blu cobalto). Il «te lo smonto davanti agli occhi» in stile presentazione Apple: la camera passa a un'assonometria a 3/4 (rotateX 54° +
//   rotateZ −32°), la pagina distesa come una scheda madre appoggiata sul tavolo, gli strati si impilano verso l'alto lungo la normale della pagina — più simile a un vero disegno esploso della
//   «fluttuazione» a leggera inclinazione frontale della versione originale.
// - Soggetto: il banco di lavoro di animazione di video-shotcraft: base-guscio → barra laterale (logo del marchio) → barra dei comandi → tre card di metriche di render →
//   grafico del volume di render → pannello dell'assistente AI, 6 strati, ciascuno è una vera UI (numeri grandi, grafico blu cobalto), sulla base restano gli alloggiamenti tratteggiati dei componenti.
// - Annotazioni: durante la sospensione, a destra una colonna di annotazioni numerate (callout in stile presentazione di lancio): ancora → linea guida a spezzata tracciata → titolo 44px + didascalia 30px
//   che salgono una a una; le ancore sono calcolate in tempo reale con la proiezione 3D, seguono l'orbita della camera.
// - Ricomposizione: prima si ritirano le annotazioni, gli strati tornano in ordine inverso con ease-in e si schiantano, il colpo di martello non usa la scossa dello schermo (Q3), ma un affondamento con rimbalzo di 8px di tutto il gruppo + l'ombra di contatto sulla base
//   che si stringe, dopo la ricomposizione un lampo di luce attraversa l'intera pagina (Q4: una sola volta, per il protagonista); alla fine in alto a sinistra compare il wordmark video-shotcraft + una riga di titolo, il fotogramma finale è un poster.
//
// Tabella dei tempi (30fps, in tutto 170f)
//   0–24    avvio: la pagina già ricomposta (0.56 volte), avvicinamento lentissimo + inizio dell'orbita; 18–24 preparazione (gli strati si premono giù di 6px tutti insieme, carica)
//   22–62   la camera si allontana 0.56→0.47 e scende, lasciando nel quadro lo spazio per la pila di strati che sale (nella ricomposizione 106–136 torna indietro)
//   24–62   apertura: 5 strati salgono con spring sfalsati (damping 15, un overshoot visibile), intervallo 5f, più lo strato è alto più arriva tardi
//   30–104  orbita in sospensione: rotateZ −32°→−22°, rotateX 54°→50° (smooth), la parallasse tra gli strati fa leggere la profondità
//   52–86   annotazioni: ciascuna 8f di tracciamento + 12f di salita, intervallo 6f; 86–104 hold
//   104–114 le annotazioni si ritirano (ease-in, sfalsate di 2f)
//   108–132 ricomposizione: ordine inverso ease-in 14f per strato, intervallo 3f; a 132f l'ultimo strato si posa
//   132–142 colpo di martello: tutto il gruppo affonda di 8px con rimbalzo smorzato, l'ombra di contatto si stringe; 136–160 un lampo di luce una volta
//   140–170 il wordmark compare in dissolvenza, il titolo «Built in layers.» sale parola per parola → hold, poster nel fotogramma finale
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { LOOKS, Sheen, Stage, TextReveal, alpha, springAt, type } from '../../_fixtures/Look';
import { EASE, FONT, mix, ramp } from '../../_fixtures/Polish';
import { BRAND, ShotcraftMark, ShotcraftWordmark } from '../../_fixtures/Brand';

export const EXPLODED_VIEW_DURATION = 170;

const L = LOOKS.porcelain;
const W = 1600;
const H = 1000;
const R = 26; // Raggio degli angoli della pagina
const PERSP = 2400;

const EXPLODE = 24;
const STAGGER = 5;
const ASSEMBLE = 108;
const BACK = 3; // Sfalsamento della ricomposizione
const BACK_DUR = 14;

type Layer = {
  key: string; x: number; y: number; w: number; h: number; z: number; r: number; side: 'L' | 'R';
  label: { n: string; t: string; d: string };
};

// Strati (coordinate della pagina + altezza di apertura); order = indice dell'array (dal basso → in alto)
const LAYERS: Layer[] = [
  { key: 'side', x: 0, y: 0, w: 288, h: H, z: 150, r: R, side: 'L', label: { n: '01', t: 'Navigation', d: 'Every shot, one click away' } },
  { key: 'chart', x: 320, y: 410, w: 860, h: 558, z: 270, r: 22, side: 'L', label: { n: '02', t: 'Insights', d: 'Renders, timing and pace' } },
  { key: 'ai', x: 1204, y: 410, w: 364, h: 558, z: 400, r: 22, side: 'R', label: { n: '03', t: 'Assistant', d: 'Drafts shots you approve' } },
  { key: 'kpi', x: 320, y: 130, w: W - 352, h: 250, z: 520, r: 22, side: 'R', label: { n: '04', t: 'Live metrics', d: 'Updated every second' } },
  { key: 'top', x: 288, y: 0, w: W - 288, h: 100, z: 640, r: 0, side: 'R', label: { n: '05', t: 'Command bar', d: 'Add a shot in one line' } },
];
const N = LAYERS.length;

// ───────────── UI di ogni strato (nel sistema di coordinate della pagina, relativo all'angolo in alto a sinistra dello strato) ─────────────
const ink = (c: string, s: number, w: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ ...type(s, w), color: c, ...extra });

const SideUI: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, background: '#f6f8fc', borderRight: `2px solid ${L.line}` }}>
    <div style={{ position: 'absolute', left: 34, top: 32, display: 'flex', alignItems: 'center', gap: 14 }}>
      <ShotcraftMark size={44} tone="light" style={{ flex: 'none' }} />
      <div style={{ ...ink(L.ink, 32, 700), fontFamily: BRAND.font, letterSpacing: '0.03em' }}>{BRAND.short}</div>
    </div>
    {['Shots', 'Storyboard', 'Timeline', 'Sound', 'Renders', 'Settings'].map((n, i) => (
      <div key={n} style={{
        position: 'absolute', left: 20, right: 20, top: 120 + i * 70, height: 56, borderRadius: 14, display: 'flex', alignItems: 'center',
        padding: '0 18px', gap: 14, background: i === 0 ? alpha(L.accent, 0.1) : undefined,
      }}>
        <div style={{ width: 22, height: 22, borderRadius: 7, border: `3px solid ${i === 0 ? L.accent : L.ink3}`, boxSizing: 'border-box' }} />
        <div style={ink(i === 0 ? L.accent : L.ink2, 26, i === 0 ? 700 : 550)}>{n}</div>
        {i === 0 && <div style={{ marginLeft: 'auto', ...ink('#fff', 20, 700), background: L.accent, borderRadius: 999, padding: '2px 12px' }}>24</div>}
      </div>
    ))}
  </div>
);

const TopUI: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, background: '#ffffff', borderBottom: `2px solid ${L.line}`, display: 'flex', alignItems: 'center', padding: '0 32px', gap: 24 }}>
    <div style={{ flex: 1, height: 58, borderRadius: 16, background: L.surface2, boxShadow: `inset 0 0 0 2px ${L.line}`, display: 'flex', alignItems: 'center', padding: '0 22px', gap: 14 }}>
      <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={L.ink3} strokeWidth={2.4} strokeLinecap="round"><circle cx={11} cy={11} r={7} /><path d="M20 20l-4-4" /></svg>
      <div style={ink(L.ink3, 26, 500)}>Add a shot or search recipes…</div>
      <div style={{ marginLeft: 'auto', ...ink(L.ink3, 22, 600, { fontFamily: FONT.mono }), padding: '4px 12px', borderRadius: 8, boxShadow: `inset 0 0 0 2px ${L.line}` }}>⌘K</div>
    </div>
    <div style={{ width: 52, height: 52, borderRadius: 26, background: 'linear-gradient(135deg,#7aa2ff,#2f5bff)' }} />
  </div>
);

const KPIS = [
  { k: 'Avg. render time', v: '1m 42s', d: '−31%' },
  { k: 'Shots rendered', v: '2,184', d: '+12%' },
  { k: 'Cuts on the beat', v: '98.2%', d: '+0.6' },
];
const KpiUI: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: 24 }}>
    {KPIS.map((k, i) => (
      <div key={k.k} style={{ flex: 1, borderRadius: 22, background: '#fff', boxShadow: `inset 0 0 0 2px ${L.line}`, padding: '34px 36px', boxSizing: 'border-box' }}>
        <div style={ink(L.ink2, 26, 600)}>{k.k}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 22 }}>
          <div style={ink(L.ink, 68, 780, { whiteSpace: 'nowrap' })}>{k.v}</div>
          <div style={ink(i === 0 ? L.accent2 : L.accent, 28, 700)}>{k.d}</div>
        </div>
      </div>
    ))}
  </div>
);

const VOL = [30, 34, 31, 42, 48, 45, 56, 61, 52, 66, 72, 69, 80, 76, 88];
const ChartUI: React.FC = () => {
  const cw = 860 - 72;
  const ch = 330;
  const pts = VOL.map((v, i) => [(i / (VOL.length - 1)) * cw, ch - (v / 100) * ch] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: 22, background: '#fff', boxShadow: `inset 0 0 0 2px ${L.line}`, padding: '34px 36px', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
        <div style={ink(L.ink, 36, 750)}>Render volume</div>
        <div style={ink(L.ink3, 24, 550)}>Last 14 days</div>
      </div>
      <svg width={cw} height={ch + 10} style={{ position: 'absolute', left: 36, top: 150, overflow: 'visible' }}>
        <defs>
          <linearGradient id="xv-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={L.accent} stopOpacity={0.22} />
            <stop offset="1" stopColor={L.accent} stopOpacity={0} />
          </linearGradient>
        </defs>
        {[0, 0.33, 0.66, 1].map((g) => <line key={g} x1={0} x2={cw} y1={ch * g} y2={ch * g} stroke={L.line} strokeWidth={2} />)}
        <path d={`${line} L${cw},${ch} L0,${ch} Z`} fill="url(#xv-area)" />
        <path d={line} fill="none" stroke={L.accent} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={11} fill="#fff" stroke={L.accent} strokeWidth={6} />
      </svg>
    </div>
  );
};

const AiUI: React.FC = () => (
  <div style={{
    position: 'absolute', inset: 0, borderRadius: 22, padding: '30px 28px', boxSizing: 'border-box',
    background: `linear-gradient(180deg, #ffffff 0%, ${alpha(L.accent, 0.06)} 100%)`, boxShadow: `inset 0 0 0 2px ${alpha(L.accent, 0.35)}`,
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 30, height: 30, borderRadius: 10, background: `linear-gradient(135deg, #7aa2ff, ${L.accent})` }} />
      <div style={ink(L.ink, 30, 750)}>Assistant</div>
    </div>
    <div style={{ marginTop: 26, borderRadius: 18, background: L.surface2, padding: '18px 20px', ...ink(L.ink2, 24, 500), lineHeight: 1.35 }}>
      Hero shot lands 6f late. Snap the cut to the kick?
    </div>
    <div style={{ marginTop: 16, borderRadius: 18, background: '#fff', boxShadow: `inset 0 0 0 2px ${L.line}`, padding: '18px 20px', ...ink(L.ink, 24, 550), lineHeight: 1.35 }}>
      “Moved the crash zoom to f240, right on the beat, and…”
    </div>
    <div style={{ position: 'absolute', left: 28, right: 28, bottom: 28, display: 'flex', gap: 12 }}>
      <div style={{ flex: 1, height: 58, borderRadius: 16, background: L.accent, ...ink('#fff', 24, 700), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Approve</div>
      <div style={{ flex: 1, height: 58, borderRadius: 16, boxShadow: `inset 0 0 0 2px ${L.line}`, ...ink(L.ink2, 24, 650), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Edit</div>
    </div>
  </div>
);

const LAYER_UI: Record<string, React.FC> = { side: SideUI, top: TopUI, kpi: KpiUI, chart: ChartUI, ai: AiUI };

// ───────────── Camera e proiezione ─────────────
type Cam = { rx: number; rz: number; s: number; cx: number; cy: number };
const camAt = (f: number): Cam => {
  const orbit = ramp(f, 30, 74, EASE.smooth);
  const push = ramp(f, 0, 170, EASE.smooth);
  const outro = ramp(f, 132, 30, EASE.smooth); // Dopo la ricomposizione la camera si sposta a destra, per lasciare spazio al titolo in alto a sinistra
  // La camera segue l'altezza della pila di strati: all'apertura tutto il gruppo scende, così anche lo strato più alto resta nel quadro; dopo la ricomposizione risale
  const tall = ramp(f, 22, 40, EASE.smooth) * (1 - ramp(f, 106, 30, EASE.smooth));
  return {
    rx: mix(54, 50, orbit),
    rz: mix(-34, -32, ramp(f, 0, 30, EASE.out)) + 10 * orbit,
    s: mix(0.56, 0.47, tall) * mix(1, 1.04, push), // All'apertura si allontana per lasciare nel quadro la pila di strati, dopo la ricomposizione torna indietro
    cx: mix(-20, 190, outro),
    cy: mix(40, 180, tall) + 70 * outro,
  };
};
// Punto della pagina (px,py,pz) → coordinate dello schermo: la stessa matrice del CSS transform `translate(cx,cy) scale(s) rotateX(rx) rotateZ(rz)` +
// perspective(PERSP) (origin = centro della pagina = centro dello schermo)
const project = (c: Cam, px: number, py: number, pz: number) => {
  const X = px - W / 2, Y = py - H / 2;
  const a = (c.rz * Math.PI) / 180, b = (c.rx * Math.PI) / 180;
  const x1 = X * Math.cos(a) - Y * Math.sin(a);
  const y1 = X * Math.sin(a) + Y * Math.cos(a);
  const y2 = y1 * Math.cos(b) - pz * Math.sin(b);
  const z2 = y1 * Math.sin(b) + pz * Math.cos(b);
  const x4 = x1 * c.s + c.cx, y4 = y2 * c.s + c.cy;
  const k = PERSP / (PERSP - z2);
  return { x: 960 + x4 * k, y: 540 + y4 * k };
};

// Avanzamento dell'apertura di ogni strato: salita a spring × ricomposizione ease-in in ordine inverso
const layerP = (f: number, i: number) => {
  const up = springAt(f, EXPLODE + i * STAGGER, { damping: 15, stiffness: 120 });
  const down = ramp(f, ASSEMBLE + (N - 1 - i) * BACK, BACK_DUR, EASE.exit);
  return up * (1 - down);
};
const CLOSE = ASSEMBLE + (N - 1) * BACK + BACK_DUR; // Fotogramma di appoggio della ricomposizione = 134

export const ExplodedView: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camAt(f);
  // Preparazione: gli strati si premono giù tutti insieme; colpo di martello: tutto il gruppo affonda e rimbalza
  const crouch = -6 * (ramp(f, 18, 6, EASE.out) * (1 - ramp(f, EXPLODE, 6, EASE.out)));
  const since = f - CLOSE;
  const thud = since >= 0 ? 8 * Math.exp(-since / 3) * Math.cos(since * 0.9) : 0;
  const spread = ramp(f, EXPLODE, 30, EASE.out) * (1 - ramp(f, ASSEMBLE, CLOSE - ASSEMBLE, EASE.exit));
  const sheen = ramp(f, CLOSE + 4, 24, EASE.swift);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', fontFamily: FONT.sans }}>
      <Stage look={L} keyLight={{ x: 0.36, y: 0.05 }} fill={{ x: 0.85, y: 0.9 }} />

      <AbsoluteFill style={{ perspective: PERSP }}>
        <div style={{
          position: 'absolute', left: 960 - W / 2, top: 540 - H / 2, width: W, height: H, transformStyle: 'preserve-3d',
          transform: `translate(${cam.cx}px, ${cam.cy + thud}px) scale(${cam.s}) rotateX(${cam.rx}deg) rotateZ(${cam.rz}deg)`,
        }}>
          {/* Ombra di contatto sul piano: grande ombra morbida dell'intera pagina appoggiata sul piano (si attenua all'apertura, si stringe al colpo di martello) */}
          <div style={{
            position: 'absolute', left: -20, top: 10, width: W + 40, height: H + 40, borderRadius: R + 20,
            background: alpha(L.shadow, 0.28 - 0.08 * spread + 0.06 * Math.max(0, thud / 8)),
            filter: `blur(${40 - 10 * Math.max(0, thud / 8)}px)`, transform: 'translateZ(-30px) translate(30px, 40px)',
          }} />
          {/* Spessore della base */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: R, background: '#c9d3e6', transform: 'translateZ(-14px)' }} />
          {/* Base: sfondo della pagina + alloggiamenti tratteggiati dei componenti */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: R, overflow: 'hidden', background: `linear-gradient(160deg, #f3f6fb 0%, ${L.bg[2]} 100%)`, boxShadow: `inset 0 0 0 2px ${L.line}` }}>
            {LAYERS.map((ly) => (
              <div key={ly.key} style={{
                position: 'absolute', left: ly.x + 10, top: ly.y + 10, width: ly.w - 20, height: ly.h - 20, borderRadius: Math.max(10, ly.r - 6),
                border: `3px dashed ${alpha(L.accent, 0.28)}`, background: alpha(L.accent, 0.03), boxSizing: 'border-box', opacity: Math.min(1, spread * 2),
              }} />
            ))}
            {/* Lampo di luce: una volta dopo la ricomposizione (ritagliato negli angoli arrotondati della base) */}
            <Sheen progress={sheen} color="#ffffff" strength={0.6} width={0.18} />
          </div>
          {/* Ombra proiettata dallo strato sulla base: scende con l'altezza, si sfoca, si schiarisce (luce principale in alto a sinistra → ombra in basso a destra) */}
          {LAYERS.map((ly, i) => {
            const p = Math.max(0, layerP(f, i));
            if (p < 0.01) return null;
            const h = ly.z * p;
            return (
              <div key={`sh-${ly.key}`} style={{
                position: 'absolute', left: ly.x + h * 0.18, top: ly.y + h * 0.26, width: ly.w, height: ly.h, borderRadius: ly.r,
                background: alpha(L.shadow, 0.3), filter: `blur(${(10 + h * 0.09).toFixed(1)}px)`, opacity: Math.min(1, p * 1.5) * (0.8 - h / 1400),
                transform: 'translateZ(1px)',
              }} />
            );
          })}
          {/* Strato mobile: sale lungo la normale; dietro un bordo di spessore (grigio-blu cobalto) */}
          {LAYERS.map((ly, i) => {
            const p = layerP(f, i);
            const z = ly.z * p + 2;
            const UI = LAYER_UI[ly.key];
            const box: React.CSSProperties = { position: 'absolute', left: ly.x, top: ly.y, width: ly.w, height: ly.h, borderRadius: ly.r };
            const lifted = Math.min(1, Math.max(0, p) * 4);
            return (
              <React.Fragment key={ly.key}>
                {lifted > 0.02 && <div style={{ ...box, background: '#b9c6de', transform: `translateZ(${Math.max(2.5, z - 8 + crouch).toFixed(2)}px)` }} />}
                <div style={{
                  ...box, overflow: 'hidden', transform: `translateZ(${(z + crouch).toFixed(2)}px)`,
                  boxShadow: lifted > 0.02 ? `0 0 0 2px ${alpha('#ffffff', 0.9 * lifted)}` : undefined,
                }}>
                  <UI />
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* Annotazione: ancora (proiezione 3D del punto medio del bordo destro dello strato) → linea guida a spezzata → numero + titolo + didascalia */}
      <Callouts f={f} cam={cam} />

      {/* Titolo di chiusura */}
      <div style={{ position: 'absolute', left: 120, top: 104 }}>
        <div style={{ opacity: ramp(f, 140, 14, EASE.out) }}><ShotcraftWordmark size={30} tone="light" markScale={1.6} gap={14} /></div>
        <div style={{ ...type(96, 780), color: L.ink, marginTop: 18 }}>
          <TextReveal text="Built in layers." by="word" variant="rise" start={144} each={18} gap={5} />
        </div>
        <div style={{ ...type(36, 450), color: L.ink2, marginTop: 22, opacity: ramp(f, 156, 14, EASE.out), transform: `translateY(${(1 - ramp(f, 156, 14, EASE.out)) * 16}px)` }}>
          Every shot, tuned in one place.
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Le annotazioni sono divise in due colonne sinistra/destra: la colonna sinistra si attacca all'angolo più a sinistra dello strato, la destra all'angolo più a destra, la linea guida esce in orizzontale e fa una piega davanti alla colonna
const COL = { L: 470, R: 1450 }; // Linea di allineamento a destra della colonna sinistra / linea di allineamento a sinistra della colonna destra
const Callouts: React.FC<{ f: number; cam: Cam }> = ({ f, cam }) => {
  const items = LAYERS.map((ly, i) => {
    const z = ly.z * layerP(f, i) + 2;
    const cs = [[ly.x, ly.y], [ly.x + ly.w, ly.y], [ly.x, ly.y + ly.h], [ly.x + ly.w, ly.y + ly.h]].map(([x, y]) => project(cam, x, y, z));
    // Ancora: dei due angoli sul lato esterno si prende il punto medio (cioè il punto medio del bordo esterno), si legge come «questo strato»
    cs.sort((u, v) => (ly.side === 'L' ? u.x - v.x : v.x - u.x));
    const a = { x: (cs[0].x + cs[1].x) / 2, y: (cs[0].y + cs[1].y) / 2 };
    return { ly, i, a };
  });
  const placed: { it: (typeof items)[number]; y: number }[] = [];
  (['L', 'R'] as const).forEach((sd) => {
    const col = items.filter((it) => it.ly.side === sd).sort((u, v) => u.a.y - v.a.y);
    const ys: number[] = [];
    col.forEach((it, k) => { ys[k] = k === 0 ? Math.max(150, it.a.y) : Math.max(ys[k - 1] + 140, it.a.y); });
    const over = (ys[ys.length - 1] ?? 0) - 940;
    col.forEach((it, k) => placed.push({ it, y: ys[k] - Math.max(0, over) }));
  });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {placed.map(({ it, y: ly }) => {
        const start = 52 + it.i * 6;
        const draw = ramp(f, start, 8, EASE.out);
        const rise = ramp(f, start + 6, 12, EASE.snappy);
        const out = ramp(f, 104 + (N - 1 - it.i) * 2, 8, EASE.exit);
        if (draw <= 0 || out >= 1) return null;
        const L_ = it.ly.side === 'L';
        const ax = it.a.x, ay = it.a.y;
        const ex = L_ ? COL.L + 24 : COL.R - 24; // Punto finale della linea guida
        const kx = L_ ? Math.min(ax - 40, ex + 70) : Math.max(ax + 40, ex - 70); // Punto di piega: 70px davanti alla colonna
        const len = Math.abs(kx - ax) + Math.hypot(ex - kx, ly - ay);
        const lab = it.ly.label;
        return (
          <React.Fragment key={it.ly.key}>
            <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: 1 - out }}>
              <path d={`M${ax},${ay} L${kx},${ay} L${ex},${ly}`} fill="none" stroke={L.accent} strokeWidth={2.5}
                strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - draw)} strokeLinejoin="round" />
              <circle cx={ax} cy={ay} r={9 * Math.min(1, draw * 3)} fill={L.accent} stroke="#fff" strokeWidth={4} />
            </svg>
            <div style={{
              position: 'absolute', top: ly - 34, opacity: rise * (1 - out),
              ...(L_ ? { right: 1920 - COL.L, textAlign: 'right' as const } : { left: COL.R }),
              transform: `translateY(${(1 - rise) * 22 + out * -10}px)`,
            }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, justifyContent: L_ ? 'flex-end' : 'flex-start' }}>
                <span style={{ ...type(26, 700, { mono: true }), color: L.accent }}>{lab.n}</span>
                <span style={{ ...type(44, 760), color: L.ink }}>{lab.t}</span>
              </div>
              <div style={{ ...type(30, 450), color: L.ink2, marginTop: 6, whiteSpace: 'nowrap' }}>{lab.d}</div>
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
