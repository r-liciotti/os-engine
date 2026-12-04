// document-typewriter-reveal — un documento a pagina intera con vera impaginazione si «scrive» da solo dietro il cursore, la barra laterale segue, le voci della cronologia cadono una a una nella pista
// (secondo giro di riprogettazione · fondo scuro aurora · finestra di app sospesa)
// Tecnica invariata: i blocchi di contenuto a coppie vengono «scritti» a ritmo (la maschera del colore di fondo della pagina si restringe ancorata a destra, la punta nel colore d'accento cavalca il fronte di rivelazione, c'è sempre una sola punta);
// dopo aver scritto il titolo con il nome cresce il fondo nel colore d'accento; le due colonne a sinistra e a destra vengono poi scoperte dall'alto verso il basso; nel tratto finale 6 rapporti settimanali storici cadono uno a uno nella colonna di sinistra.
//
// Decisioni di progetto
// - look = aurora (notte viola + luce viola/rosa). Il vero screenshot della pagina del rapporto settimanale è conservato (Q1), ma non riempie più tutto lo schermo: è una finestra di
//   applicazione sospesa sul palcoscenico di notte viola — angoli arrotondati, bordo sottile luminoso, un anello di retroilluminazione viola dietro, una lunga ombra proiettata ai piedi; la carta bianco caldo nella notte viola fredda sembra una lampada.
// - camera (spline di Hermite monotona, nessuno scatto di velocità a inizio e fine): in apertura 1.42x obliqua di lato (rotY −18°) primo piano sul titolo, l'angolo in alto a sinistra della finestra e la luce del palcoscenico entrano in quadro insieme;
//   mentre la punta scrive verso il basso la camera arretra per tutto il tempo restringendo l'angolo obliquo, fino all'intera finestra (le due colonne interamente in quadro, Q10); infine leggermente dall'alto e verso l'alto per lasciare in basso lo spazio per una riga di slogan.
// - punta: caret viola scuro da 3px + lo stesso alone morbido; il fondo di enfasi del titolo con il nome diventa viola aurora multiply (tinge la carta senza lavare il testo).
// - slogan finale «From screenshot / to showreel.» (frase promozionale di video-shotcraft: lo screenshot vero diventa inquadratura) — la seconda parte nel colore d'accento, in basso allineata al bordo sinistro della finestra.
//   la texture dello screenshot e le voci della cronologia sono il documento stesso ripreso (allineate con le voci incorporate nella texture), restano invariate.
//
// Tabella dei tempi (30fps, in tutto 150f)
//   0–8     primo piano del titolo già in scena (finestra + luce), la punta è all'inizio del titolo
//   8–58    scrittura: 20 blocchi a coppie, cue della coppia g = 8 + 4.4g, ogni blocco 9f (in-out), l'ultima coppia finisce di scriversi a ~57f
//   0–64    la camera arretra: 1.42x obliqua → 0.86x intera finestra
//   54/62   la colonna sinistra / destra viene scoperta dall'alto verso il basso (10f) + la linea di enfasi sul bordo interno cresce e poi svanisce
//   66–100  6 rapporti settimanali storici cadono uno a uno nella colonna sinistra (uno ogni 5f, 9f di leggero rimbalzo + ombra in aria)
//   70–104  la camera leggermente dall'alto sale alla posizione da poster (0.74x)
//   100–126 lo slogan sale parola per parola
//   126–150 hold: zoom lentissimo dello 0.8%, respiro della luce
import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, Easing } from 'os-engine';
import { EASE, FONT, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, Dust, TextReveal, alpha, type } from '../../_fixtures/Look';
import layout from '../../_textures/live-layout.json';

export const DOCUMENT_TYPEWRITER_REVEAL_DURATION = 150;

const L = LOOKS.aurora;
type Block = { x: number; y: number; w: number; h: number; tag: string };
const blocks = layout.wbr.blocks as Block[];
const leftRail = layout.wbr.leftRail;
const rightRail = layout.wbr.rightRail;
const PAGE_W = 1920;
const PAGE_H = layout.wbr.pageH;

const PAPER = '#fefcf9'; // Colore misurato della carta della texture
const CARET = '#7a4dff'; // Viola aurora di un livello più scuro: deve vedersi sulla carta bianco caldo
const WASH = 'rgba(196,170,255,0.4)';
const SANS = 'ui-sans-serif, system-ui, -apple-system, sans-serif';

// ───────────── Camera ─────────────
type Cam = { cx: number; cy: number; zoom: number; rotX: number; rotY: number; sx: number; sy: number };
type Key = Cam & { frame: number };
const ANCHORS: Key[] = [
  { frame: 0, cx: 690, cy: 320, zoom: 1.42, rotX: 8, rotY: -18, sx: 0, sy: 0 },
  { frame: 26, cx: 770, cy: 390, zoom: 1.24, rotX: 6, rotY: -13, sx: 0, sy: 0 },
  { frame: 64, cx: 960, cy: 540, zoom: 0.86, rotX: 4, rotY: -6, sx: 0, sy: -10 },
  { frame: 104, cx: 960, cy: 540, zoom: 0.74, rotX: 9, rotY: -3, sx: 0, sy: -78 },
  { frame: 150, cx: 960, cy: 540, zoom: 0.746, rotX: 9, rotY: -3, sx: 0, sy: -80 },
];
const PARAMS: (keyof Cam)[] = ['cx', 'cy', 'zoom', 'rotX', 'rotY', 'sx', 'sy'];
const hermite = (xs: number[], ys: number[]) => {
  const n = xs.length;
  const d = xs.slice(0, -1).map((x, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - x));
  const m = xs.map((_, i) => (i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
};
const CURVES = Object.fromEntries(PARAMS.map((p) => [p, hermite(ANCHORS.map((k) => k.frame), ANCHORS.map((k) => k[p]))])) as Record<keyof Cam, (x: number) => number>;
const camAt = (f: number): Cam => Object.fromEntries(PARAMS.map((p) => [p, CURVES[p](f)])) as Cam;
// Livello camera: lo zoom usa lo zoom a livello di layout (Q2), porta il punto di pagina (cx,cy) sullo schermo a (960+sx, 540+sy)
const PERSP = 2200;

// ───────────── Ritmo di scrittura ─────────────
const REVEAL_EASE = Easing.bezier(0.4, 0, 0.6, 1);
const cueFor = (i: number) => 8 + Math.floor(i / 2) * 4.4;
const WIPE = 9;

const PAST_WEEKS = [
  { week: '2026 第 27 周', date: '7月3日', title: '2026-W27 · Shotcraft Weekly' },
  { week: '2026 第 26 周', date: '6月26日', title: '2026-W26 · Shotcraft Weekly' },
  { week: '2026 第 25 周', date: '6月19日', title: '2026-W25 · Shotcraft Weekly' },
  { week: '2026 第 24 周', date: '6月12日', title: '2026-W24 · Shotcraft Weekly' },
  { week: '2026 第 23 周', date: '6月5日', title: '2026-W23 · Shotcraft Weekly' },
  { week: '2026 第 22 周', date: '5月29日', title: '2026-W22 · Shotcraft Weekly' },
];
const WEEK_Y0 = 228;
const WEEK_H = 56;
const WEEK_CUE = (i: number) => 66 + i * 5;
const WEEK_DROP = Easing.bezier(0.2, 1.15, 0.3, 1);

// Dopo che il titolo con il nome del membro (tag=h2, saltando il primo titolo di sintesi «Jackie's Download») è scritto cresce il fondo di enfasi
const memberH2 = new Set<number>();
{
  let seenH2 = 0;
  blocks.forEach((b, i) => {
    if (b.tag === 'h2' && seenH2++ > 0) memberH2.add(i);
  });
}

export const DocumentTypewriterReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = camAt(frame);

  // Una sola punta: segue il blocco più recente ancora in scrittura
  let caretIdx = -1;
  blocks.forEach((_, i) => {
    if (frame >= cueFor(i) && frame <= cueFor(i) + WIPE + 2) caretIdx = i;
  });
  // Nei primi 8f della apertura la punta lampeggia in attesa all'inizio del titolo
  const idleBlink = frame < cueFor(0) ? (Math.floor(frame / 4) % 2 === 0 ? 1 : 0.25) : 0;

  const tagIn = ramp(frame, 100, 20, EASE.out);

  return (
    <AbsoluteFill style={{ fontFamily: FONT.sans, overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.02 }} fill={{ x: 0.88, y: 0.95 }} horizon={0.9} breathe={0.7} intensity={0.9}>
        <Dust look={L} count={24} seed={9} drift={0.16} opacity={0.4} />
      </Stage>

      {/* Camera 3D */}
      <AbsoluteFill style={{ transform: `translate(${cam.sx.toFixed(2)}px, ${cam.sy.toFixed(2)}px)` }}>
        <div style={{ position: 'absolute', inset: 0, perspective: `${(PERSP * cam.zoom).toFixed(2)}px`, perspectiveOrigin: '960px 540px' }}>
          <div
            style={{
              position: 'absolute', width: PAGE_W, height: PAGE_H, zoom: cam.zoom,
              transform: `translate(${(960 / cam.zoom - cam.cx).toFixed(3)}px, ${(540 / cam.zoom - cam.cy).toFixed(3)}px) rotateY(${cam.rotY.toFixed(3)}deg) rotateX(${cam.rotX.toFixed(3)}deg)`,
              transformOrigin: `${cam.cx.toFixed(2)}px ${cam.cy.toFixed(2)}px`,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Retroilluminazione: un anello di luce viola dietro la finestra (spazio di pagina, ha la prospettiva insieme alla finestra) */}
            <div
              style={{
                position: 'absolute', left: -220, top: -180, width: PAGE_W + 440, height: PAGE_H + 400, pointerEvents: 'none',
                background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.accent, 0.34)} 0%, ${alpha(L.accent2, 0.1)} 55%, transparent 72%)`,
                transform: 'translateZ(-40px)',
              }}
            />
            {/* Finestra di app: vero screenshot + maschera di scrittura + colonne + voci della cronologia, tutto ritagliato dentro gli angoli arrotondati */}
            <div
              style={{
                position: 'absolute', left: 0, top: 0, width: PAGE_W, height: PAGE_H, borderRadius: 26, overflow: 'hidden',
                background: PAPER,
                boxShadow: `0 0 0 1.5px ${alpha('#ffffff', 0.35)}, 0 70px 160px -20px ${alpha(L.shadow, 0.95)}, 0 20px 60px ${alpha('#000000', 0.55)}`,
              }}
            >
              <Img src={staticFile('textures/live/wbr-full.png')} style={{ position: 'absolute', width: PAGE_W, height: PAGE_H }} />

              {blocks.map((p, i) => {
                const cue = cueFor(i);
                const coverT = interpolate(frame, [cue, cue + WIPE], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: REVEAL_EASE });
                const bx = p.tag === 'li' ? p.x - 28 : p.x - 4;
                const by = p.y - 3;
                const bw = p.w + (p.tag === 'li' ? 34 : 10) + (p.tag === 'li' ? 24 : 120);
                const bh = p.h + 6;
                const caretX = bx + bw * (1 - coverT);
                const caretH = Math.min(22, p.h - 2);
                const nameCue = cue + WIPE + 4;
                const nameGrow = memberH2.has(i)
                  ? interpolate(frame, [nameCue, nameCue + 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.3, 0, 0.2, 1) })
                  : 0;
                // La punta durante la scrittura cavalca solo dentro la larghezza effettiva del testo (il tratto vuoto coperto in più a destra della maschera non fa camminare la punta)
                const textRight = p.x + p.w + 6;
                return (
                  <React.Fragment key={i}>
                    {nameGrow > 0 ? (
                      <div style={{ position: 'absolute', left: p.x - 4, top: p.y - 1, width: (p.w + 10) * nameGrow, height: p.h + 2, background: WASH, borderRadius: 4, mixBlendMode: 'multiply' }} />
                    ) : null}
                    {coverT > 0 ? (
                      <div style={{ position: 'absolute', left: bx, top: by, width: bw, height: bh, overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: `${coverT * 100}%`, background: PAPER }} />
                      </div>
                    ) : null}
                    {i === caretIdx ? (
                      <div
                        style={{
                          position: 'absolute', left: Math.min(caretX, textRight), top: p.y + (p.h - caretH) / 2, width: 3, height: caretH, background: CARET, borderRadius: 2,
                          boxShadow: `0 0 8px ${alpha(CARET, 0.6)}, 0 0 20px ${alpha(L.accent, 0.45)}`,
                          opacity: coverT > 0 ? 1 : interpolate(frame, [cue + WIPE, cue + WIPE + 2], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
                        }}
                      />
                    ) : null}
                  </React.Fragment>
                );
              })}
              {/* Punta di attesa all'apertura */}
              {idleBlink > 0 ? (
                <div style={{ position: 'absolute', left: blocks[0].x - 4, top: blocks[0].y + 3, width: 3, height: 22, background: CARET, borderRadius: 2, opacity: idleBlink, boxShadow: `0 0 8px ${alpha(CARET, 0.6)}` }} />
              ) : null}

              {/* Scoperta delle due colonne: la toppa di carta viene ritirata dall'alto verso il basso, la linea di enfasi sul bordo interno cresce con la rivelazione e poi svanisce */}
              {[
                { rail: leftRail, cue: 54, inner: 'right' as const },
                { rail: rightRail, cue: 62, inner: 'left' as const },
              ].map(({ rail, cue, inner }, i) => {
                const t = interpolate(frame, [cue, cue + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.3, 0, 0.2, 1) });
                const lineFade = interpolate(frame, [cue + 10, cue + 24], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
                return (
                  <React.Fragment key={`rail${i}`}>
                    {t < 1 ? <div style={{ position: 'absolute', left: rail.x, top: rail.y + rail.h * t, width: rail.w, height: rail.h * (1 - t), background: PAPER }} /> : null}
                    {frame >= cue && lineFade > 0 ? (
                      <div style={{ position: 'absolute', left: inner === 'right' ? rail.x + rail.w - 2 : rail.x, top: rail.y, width: 2, height: rail.h * t, background: CARET, opacity: lineFade, boxShadow: `0 0 10px ${alpha(L.accent, 0.6)}` }} />
                    ) : null}
                  </React.Fragment>
                );
              })}

              {/* Rapporti settimanali storici: cadono uno a uno dall'alto nella colonna sinistra */}
              {PAST_WEEKS.map((w, i) => {
                const cue = WEEK_CUE(i);
                if (frame < cue) return null;
                const t = interpolate(frame, [cue, cue + 9], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: WEEK_DROP });
                const appear = interpolate(frame, [cue, cue + 3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
                const air = Math.max(0, 1 - t);
                return (
                  <div
                    key={w.week}
                    style={{
                      position: 'absolute', left: 4, top: WEEK_Y0 + i * WEEK_H, width: leftRail.w - 8, height: WEEK_H,
                      transform: `translateY(${-48 * air}px)`, opacity: appear,
                      boxShadow: air > 0.02 ? `0 ${12 * air}px ${24 * air}px rgba(40,20,60,${0.2 * air})` : 'none',
                      background: PAPER, borderBottom: '1px solid rgba(31,41,55,0.07)', padding: '8px 10px 0', boxSizing: 'border-box', fontFamily: SANS,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: '#1f2937' }}>{w.week}</span>
                      <span style={{ fontSize: 10, color: '#9ca3af' }}>{w.date}</span>
                    </div>
                    <div style={{ marginTop: 2, fontSize: 11, color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{w.title}</div>
                  </div>
                );
              })}
              {/* Luce sul bordo superiore della finestra: un leggerissimo riflesso in alto (sensazione di vetro) */}
              <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 3, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9), transparent)' }} />
            </div>
          </div>
        </div>
      </AbsoluteFill>

      {/* Slogan finale: in basso, allineato al bordo sinistro della finestra */}
      <div style={{ position: 'absolute', left: 250, top: 930, display: 'flex', alignItems: 'baseline', gap: 0, ...type(84, 760), color: L.ink, opacity: tagIn > 0 ? 1 : 0 }}>
        <TextReveal text="From screenshot" by="word" variant="rise" start={100} each={16} gap={3} />
        <TextReveal text="to showreel." by="word" variant="rise" start={108} each={16} gap={3} style={{ color: L.accent, marginLeft: '0.26em' }} />
      </div>
    </AbsoluteFill>
  );
};
