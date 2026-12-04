// Orbita bullet-time a tempo congelato (bullet-time-freeze-orbit) — il bullet time di The Matrix: il tempo si ferma, ma la camera si muove.
//
// Seconda riprogettazione (midnight · notte blu profondo + blu elettrico):
// - Il soggetto è un pannello dati di vetro sospeso nel fondale scuro (1180×640): 7 barre crescono sfalsate per settimana, dalla cima di ogni barra schizza verso l'alto una scia di
//   «scintille di dati» (particelle deterministiche ×140, con vera profondità z da -300 a +600px), in alto a destra un contatore a rulli di sei cifre da 120px che scatta insieme.
// - Doppio orologio (punto decisivo): tutti i contenuti seguono eff (orologio dei contenuti), la camera segue il fotogramma reale. eff non è uno stop secco, ma una rampa di velocità di 8f
//   che «frena di colpo» nel congelamento (40–48f), congela per 52 fotogrammi, poi una rampa di 8f per ripartire (100–108f) — come la variazione di velocità della ripresa in slow motion.
//   Durante il congelamento: le barre restano nella forma ondulata a metà strada, le scintille restano sospese a mezz'aria con la scia conservata (la lunghezza della scia è calcolata sulla velocità dell'orologio dei contenuti, quindi ciò che si congela è
//   «l'istante in movimento» e non un'immagine statica), anche il motion blur di scorrimento delle cifre basse del contatore si congela.
// - Orbita: vera scena 3D (preserve-3d) — pannello, scintille, pavimento a griglia prospettica, parete di punti lontana, ciascuno alla propria profondità.
//   La camera rotateY 0→-52° (26f, smooth) → deriva lenta al vertice 12f → ritorno a 0 (22f, swift), contemporaneamente rotateX alzato di 6°,
//   avvicinamento di 160px. La parallasse tra scintille e pannello, tra pavimento e parete di fondo spiega bene che «la camera sta girando».
// - Ripartenza: le barre finiscono di crescere, le scintille si esauriscono, le etichette dei valori in cima alle barre escono una a una con rimbalzo, la barra protagonista (domenica) è blu elettrico + bagliore, le altre blu ardesia.
//
// Tabella dei tempi (30fps, in tutto 170f):
//   0–40    tempo normale: le barre crescono sfalsate (ciascuna 5f dopo), le scintille schizzano in alto, il contatore scatta
//   40–48   la rampa di velocità frena fino all'arresto (velocità di eff 1→0)
//   48–100  congelamento: la camera 46–72 gira fino a -52°, 72–84 deriva lenta al vertice, 84–106 torna in asse (avvicinamento / sollevamento in sincronia)
//   100–108 la rampa di velocità riparte
//   108–140 coda: le barre finiscono di crescere, le scintille si esauriscono, le etichette dei valori escono (guidate da eff)
//   140–170 hold: respiro lentissimo della luce, il poster si assesta
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, springAt, type } from '../../_fixtures/Look';
import { ShotcraftMark } from '../../_fixtures/Brand';

export const BULLET_TIME_FREEZE_ORBIT_DURATION = 170;

const L = LOOKS.midnight;
const PANEL = { w: 1180, h: 640 };
const CH = { x: 90, y: 250, w: 1000, h: 300 }; // Area del grafico (coordinate dentro il pannello)
const BARS = [0.46, 0.58, 0.52, 0.7, 0.64, 0.82, 1.0];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BAR_W = 96;
const BAR_GAP = (CH.w - BARS.length * BAR_W) / (BARS.length - 1);
const GROW = 40; // Durata di crescita di ogni barra (orologio dei contenuti)
const startOf = (i: number) => 2 + i * 5; // Al congelamento (eff≈40) le cime delle barre formano esattamente un'onda dall'alto al basso
const TOTAL = 184920;

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// —— Orologio dei contenuti: la rampa di velocità entra ed esce dal congelamento ——
const speedAt = (f: number) =>
  f < 40 ? 1 : f < 48 ? 1 - EASE.smooth((f - 40) / 8) : f < 100 ? 0 : f < 108 ? EASE.smooth((f - 100) / 8) : 1;
const EFF: number[] = (() => {
  const out = [0];
  let e = 0;
  for (let f = 0; f < 200; f++) {
    for (let s = 0; s < 4; s++) e += speedAt(f + (s + 0.5) / 4) / 4;
    out.push(e);
  }
  return out;
})();
const effAt = (f: number) => {
  const i = Math.max(0, Math.min(EFF.length - 2, Math.floor(f)));
  return mix(EFF[i], EFF[i + 1], f - i);
};

const growth = (i: number, e: number) => ramp(e, startOf(i), GROW, EASE.swift);
const barTop = (i: number, e: number) => CH.y + CH.h - CH.h * BARS[i] * growth(i, e); // y dentro il pannello
const barCx = (i: number) => CH.x + i * (BAR_W + BAR_GAP) + BAR_W / 2;

// —— Scintille: 12 per barra, nascono sulla cima della barra (la cima al momento della nascita), si disperdono verso l'alto rallentando, con profondità z ——
const SPARKS = BARS.flatMap((_, i) =>
  Array.from({ length: 20 }, (_, k) => {
    const r = (n: number) => hash(i * 97.1 + k * 13.7 + n);
    return {
      bar: i, born: startOf(i) + 1 + k * 1.9 + r(1) * 2,
      dx: (r(2) - 0.5) * BAR_W * 1.1, vx: (r(3) - 0.5) * 5,
      v0: 12 + r(4) * 14, tau: 8 + r(5) * 9, z: (r(6) - 0.35) * 900,
      size: 4 + r(7) * 7, life: 30 + r(8) * 22, hot: r(9) < 0.35,
    };
  }),
);

// —— Contatore a rulli: per ogni cifra una striscia di numeri, con blur verticale in base alla velocità di rotazione dell'orologio dei contenuti ——
const valueAt = (e: number) => TOTAL * ramp(e, 4, 68, EASE.out);
const digitPos = (v: number, k: number) => {
  const p10 = Math.pow(10, k);
  if (k === 0) return v % 10;
  const d = Math.floor(v / p10) % 10;
  const lower = v % p10;
  return d + Math.min(1, Math.max(0, lower - (p10 - 1)));
};
const STRIP = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

const Odometer: React.FC<{ e: number }> = ({ e }) => {
  const v = valueAt(e);
  const v2 = valueAt(e + 0.5);
  const v1 = valueAt(e - 0.5);
  const cols = 6;
  return (
    <div style={{ display: 'flex', ...type(112, 700), letterSpacing: 0, color: L.ink, lineHeight: 1 }}>
      {Array.from({ length: cols }, (_, ci) => {
        const k = cols - 1 - ci;
        const pos = digitPos(v, k);
        const speed = Math.abs(digitPos(v2, k) - digitPos(v1, k));
        const sp = speed > 5 ? 10 - speed : speed; // Correzione al passaggio 9→0
        const blur = Math.min(9, sp * 112 * 0.1);
        const lit = v >= Math.pow(10, k) || k === 0;
        return (
          <React.Fragment key={ci}>
            {ci === 3 && <span style={{ width: '0.28em', textAlign: 'center', color: lit ? L.ink2 : L.ink3 }}>,</span>}
            <div style={{
              position: 'relative', width: '0.62em', height: '1.24em', margin: '-0.12em 0', overflow: 'hidden',
              // La finestra del rullo sfuma in alto e in basso: la striscia di numeri sfocata e congelata non lascia bordi netti
              WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 16%, #000 84%, transparent 100%)',
              maskImage: 'linear-gradient(180deg, transparent 0%, #000 16%, #000 84%, transparent 100%)',
            }}>
              <div style={{
                position: 'absolute', left: 0, top: '0.12em', width: '100%', transform: `translateY(${(-pos).toFixed(4)}em)`,
                filter: blur > 0.3 ? `blur(${(blur * 0.35).toFixed(2)}px)` : undefined,
                color: lit ? L.ink : L.ink3,
              }}>
                {STRIP.map((c, i) => (
                  <div key={i} style={{ height: '1em', textAlign: 'center', opacity: blur > 0.3 ? 1 - Math.min(0.45, blur / 30) : 1 }}>{c}</div>
                ))}
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const BulletTimeFreezeOrbit: React.FC = () => {
  const frame = useCurrentFrame();
  const e = effAt(frame);
  const frozen = 1 - speedAt(frame);

  // —— Camera (orologio reale) ——
  const out = ramp(frame, 46, 26, EASE.smooth);
  const back = ramp(frame, 84, 22, EASE.swift);
  const drift = ramp(frame, 72, 12, EASE.linear);
  const orbit = out * (1 - back); // 0→1→0
  const ry = -52 * out * (1 - back) - 3 * drift * (1 - back);
  const rx = -3 - 6 * orbit;
  const dolly = 160 * orbit;
  const breathe = 1 + 0.05 * Math.sin(frame / 26);

  // L'aria durante il congelamento: la luce fredda si schiarisce appena, i dintorni si restringono
  const chill = ramp(frame, 40, 10, EASE.out) * (1 - ramp(frame, 98, 12, EASE.smooth));

  return (
    <AbsoluteFill style={{ overflow: 'hidden', fontFamily: FONT.sans }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.04 }} fill={{ x: 0.5, y: 1.0 }} breathe={0.5} intensity={1 + 0.25 * chill} />

      <AbsoluteFill style={{ perspective: 1800, perspectiveOrigin: '50% 46%' }}>
        <div style={{
          position: 'absolute', left: 960, top: 520, width: 0, height: 0, transformStyle: 'preserve-3d',
          transform: `translateZ(${dolly.toFixed(2)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`,
        }}>
          {/* Parete di punti lontana */}
          <div style={{
            position: 'absolute', left: -2600, top: -1500, width: 5200, height: 3000,
            transform: 'translateZ(-1200px)',
            backgroundImage: `radial-gradient(circle at 3px 3px, ${alpha(L.accent, 0.35)} 2px, transparent 3px)`,
            backgroundSize: '64px 64px',
            WebkitMaskImage: 'radial-gradient(ellipse 40% 42% at 50% 50%, #000 0%, transparent 100%)',
            maskImage: 'radial-gradient(ellipse 40% 42% at 50% 50%, #000 0%, transparent 100%)',
            opacity: 0.55,
          }} />
          {/* Pavimento a griglia prospettica (70px sotto il bordo inferiore del pannello) */}
          <div style={{
            position: 'absolute', left: -1800, top: PANEL.h / 2 + 70 - 1800, width: 3600, height: 3600,
            transform: 'rotateX(90deg)',
            backgroundImage:
              `radial-gradient(ellipse 22% 14% at 50% 50%, ${alpha(L.accent, 0.32)} 0%, transparent 100%),` +
              `linear-gradient(${alpha(L.accent, 0.22)} 2px, transparent 2px), linear-gradient(90deg, ${alpha(L.accent, 0.22)} 2px, transparent 2px)`,
            backgroundSize: '100% 100%, 120px 120px, 120px 120px',
            backgroundPosition: '0 0, -1px -1px, -1px -1px',
            WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 0%, transparent 46%)',
            maskImage: 'radial-gradient(circle at 50% 50%, #000 0%, transparent 46%)',
          }} />

          {/* Pannello */}
          <div style={{
            position: 'absolute', left: -PANEL.w / 2, top: -PANEL.h / 2, width: PANEL.w, height: PANEL.h, boxSizing: 'border-box',
            borderRadius: 32, overflow: 'hidden',
            background: `linear-gradient(180deg, ${alpha('#1a2440', 0.94)} 0%, ${alpha(L.surface, 0.96)} 100%)`,
            border: `1.5px solid ${alpha('#a0beff', 0.18)}`,
            boxShadow: `inset 0 1.5px 0 ${alpha('#ffffff', 0.12)}, 0 50px 120px -30px ${alpha('#000208', 0.9)}`,
          }}>
            {/* Intestazione: pannello di render di video-shotcraft (logo + sopratitolo + nome della metrica) */}
            <div style={{ position: 'absolute', left: 64, top: 52 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <ShotcraftMark size={40} tone="dark" style={{ margin: '-6px -2px -6px -5px' }} />
                <div style={{ ...type(26, 650, { caps: true }), letterSpacing: '0.2em', color: L.accent }}>Render farm · promo</div>
              </div>
              <div style={{ ...type(52, 700), color: L.ink, marginTop: 14 }}>Frames rendered</div>
            </div>
            <div style={{ position: 'absolute', right: 64, top: 46 }}><Odometer e={e} /></div>

            {/* Tacche */}
            {[0, 1, 2, 3].map((g) => (
              <div key={g} style={{ position: 'absolute', left: CH.x, width: CH.w, top: CH.y + (CH.h / 3) * g, height: 1, background: g === 3 ? alpha(L.ink, 0.25) : L.line }} />
            ))}
            {/* Barre */}
            {BARS.map((b, i) => {
              const top = barTop(i, e);
              const hgt = CH.y + CH.h - top;
              const hero = i === BARS.length - 1;
              const lk = springAt(e, startOf(i) + GROW - 2, { damping: 15, stiffness: 200 });
              return (
                <React.Fragment key={i}>
                  <div style={{
                    position: 'absolute', left: barCx(i) - BAR_W / 2, top, width: BAR_W, height: hgt, borderRadius: '14px 14px 4px 4px',
                    background: hero
                      ? `linear-gradient(180deg, #8fb0ff 0%, ${L.accent} 30%, #2f55d8 100%)`
                      : `linear-gradient(180deg, #3a4b74 0%, #253252 100%)`,
                    boxShadow: hero
                      ? `inset 0 2px 0 rgba(255,255,255,0.5), 0 0 40px ${alpha(L.accent, 0.55)}`
                      : `inset 0 2px 0 rgba(255,255,255,0.18)`,
                  }} />
                  {/* Bordo luminoso in cima alla barra (il «filo del coltello» durante la crescita) */}
                  {growth(i, e) < 1 && growth(i, e) > 0 && (
                    <div style={{ position: 'absolute', left: barCx(i) - BAR_W / 2 - 6, top: top - 3, width: BAR_W + 12, height: 6, borderRadius: 3, background: '#dfe8ff', boxShadow: `0 0 18px ${alpha(L.accent, 0.9)}` }} />
                  )}
                  <div style={{
                    position: 'absolute', left: barCx(i) - 80, width: 160, top: CH.y + CH.h - CH.h * b - 54, textAlign: 'center',
                    ...type(36, 700), color: hero ? '#bcd0ff' : L.ink2, opacity: Math.min(1, lk * 1.4),
                    transform: `translateY(${((1 - lk) * 14).toFixed(2)}px) scale(${(0.8 + 0.2 * lk).toFixed(3)})`,
                  }}>
                    {Math.round(b * 31.4)}k
                  </div>
                  <div style={{ position: 'absolute', left: barCx(i) - 80, width: 160, top: CH.y + CH.h + 18, textAlign: 'center', ...type(26, 550), color: hero ? L.ink : L.ink3 }}>
                    {DAYS[i]}
                  </div>
                </React.Fragment>
              );
            })}
            {/* Luce fredda sulla superficie del pannello durante il congelamento (ritagliata negli angoli arrotondati, trasla con l'angolo della camera) */}
            <div style={{
              position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.5 * orbit,
              background: `linear-gradient(105deg, transparent ${(30 + 50 * orbit).toFixed(1)}%, ${alpha('#cfdcff', 0.16)} ${(45 + 50 * orbit).toFixed(1)}%, transparent ${(60 + 50 * orbit).toFixed(1)}%)`,
            }} />
          </div>

          {/* Scintille (vera profondità z, durante il congelamento restano sospese e conservano la scia) */}
          {SPARKS.map((s, idx) => {
            const age = e - s.born;
            if (age < 0 || age > s.life) return null;
            const birthTop = barTop(s.bar, s.born);
            const k = 1 - Math.exp(-age / s.tau);
            const x = barCx(s.bar) + s.dx + s.vx * age - PANEL.w / 2;
            const y = birthTop - s.v0 * s.tau * k - PANEL.h / 2;
            const z = s.z * k;
            const v = s.v0 * Math.exp(-age / s.tau); // Velocità nell'orologio dei contenuti
            const len = s.size + v * 3.2;
            const fade = Math.min(1, age / 3) * (1 - Math.pow(age / s.life, 2));
            const c = s.hot ? '#ffffff' : '#9cb8ff';
            return (
              <div key={idx} style={{
                position: 'absolute', left: x - s.size / 2, top: y, width: s.size, height: len, borderRadius: s.size,
                transform: `translateZ(${z.toFixed(1)}px)`,
                background: `linear-gradient(180deg, ${c} 0%, ${alpha(c, 0)} 100%)`,
                boxShadow: `0 0 ${(s.size * 2).toFixed(1)}px ${alpha(L.accent, 0.8)}`,
                opacity: fade * (0.85 + 0.15 * breathe),
              }} />
            );
          })}
        </div>
      </AbsoluteFill>

      {/* Vignettatura che si restringe durante il congelamento (spazio dello schermo) */}
      {frozen > 0.001 || chill > 0.001 ? (
        <AbsoluteFill style={{
          pointerEvents: 'none', opacity: chill,
          background: `radial-gradient(ellipse 64% 64% at 50% 48%, ${alpha('#050a1c', 0)} 50%, ${alpha('#050a1c', 0.55)} 100%)`,
        }} />
      ) : null}
    </AbsoluteFill>
  );
};
