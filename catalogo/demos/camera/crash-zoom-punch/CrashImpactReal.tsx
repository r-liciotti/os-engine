// crash-impact: spinta rapida con arresto d'urto (seconda riprogettazione) — come la spinta di crash-zoom, ma nell'istante di arrivo non rimbalza: si ferma di colpo con scossa dello schermo:
// tremolio ad alta frequenza + decadimento esponenziale in 6f, poi vera immobilità. Punto di confronto: senso di peso («è proprio questo») contro il senso di elasticità della variante con rimbalzo («guarda questo»).
//
// Scelte di progetto
// - look: lime (fondale scuro grafite + giallo-verde fluorescente). Per distinguersi dalla variante con rimbalzo della stessa scheda (ember · finestra del browser inclinata all'indietro · dati in stile editoriale):
//   questa è il linguaggio dell'«HUD tattico» — la vera pagina projects diventa un monitor visto di fronte, il palcoscenico è coperto da una griglia tenue;
//   un mirino fluorescente scansiona il campo largo (card1 → card5 → card4, salti snappy di cella), e solo dopo aver agganciato card4 parte la spinta rapida.
// - Il peso dell'arresto: nel fotogramma di arrivo un «fotogramma d'impatto» — fuori dalla card tutta l'area viene prima occupata dal giallo-verde fluorescente (1f), poi in 3f si comprime a quasi nero (come il lampo
//   di un oggetto pesante che cade a terra, non un'esposizione calda); due anelli di onda d'urto fluorescente si espandono dal bordo della card; scossa 14px·e^(−t/1.8), il primo colpo affonda nella direzione dell'impatto.
//   La card bersaglio non si solleva e non ha alone — è «schiantata», non «rimbalzata». In tutto il video questo è l'unico punto che agisce sull'intero quadro (R4).
// - Dopo l'assestamento: una linea di scansione attraversa una volta la superficie della card dall'alto in basso (Q4: l'unico effetto di luce, ritagliato negli angoli arrotondati), i dati HUD delle due colonne laterali arrivano sfalsati:
//   colonna sinistra con dati a spaziatura fissa TARGET / OWNER / STATE, colonna destra con «P0» fluorescente da 240px + didascalia. Il fotogramma finale è un poster completo.
// - La texture dello screenshot è conservata (Q1); card4 è coperta sul posto da una texture ad alta definizione 4x, il primo piano non sfoca il testo (Q2).
//
// Tabella dei tempi (30fps, 126f)
//   0–4    campo largo: il monitor è già nel quadro, griglia e segni angolari emergono, il palcoscenico parte da zoom 0.78 con avvicinamento lentissimo del 2%
//   4–30   scansione: il mirino si posa su card1 (4f) → a 10f salta su card5 → a 20f salta su card4 (ciascuno 8f snappy), a 28f si stringe e aggancia + etichetta LOCK
//   32–40  preparazione: zoom arretra di ~3% (smooth), il mirino si espande verso l'esterno di un respiro
//   40–46  spinta rapida 6f: ease-in forte nello spazio log 0.76→2.35, la posizione a schermo della card bersaglio converge monotona verso il centro del quadro; solo questo tratto ha motion blur a campionamento temporale
//   46     arresto: fotogramma d'impatto (46 fluorescenza / 47 bagliore residuo / 48 in poi quasi nero) + anelli di onda d'urto; 46–52 la scossa si esaurisce (tremolio nitido, senza blur)
//   52–68  la linea di scansione attraversa la card (16f); 54–84 i dati HUD sinistra/destra arrivano sfalsati (etichetta → valore, un battito ogni 3–4f)
//   84–125 hold 42f: avvicinamento lentissimo 1→1.012, il fotogramma finale si assesta pulito
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'os-engine';
import layout from '../../_textures/live-layout.json';
import { EASE, Grain, Vignette, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';

export const CRASHIMPACT_DUR = 126;

// La luce principale di lime diventa un grigio-verde tendente al freddo: la luce del palcoscenico non ruba la scena al colore di accento fluorescente (la fluorescenza va solo a mirino / impatto / P0)
const L = { ...LOOKS.lime, light: '#9aa58a' };
const LIME = L.accent;
const CARDS = layout.projects.cards;
const CARD = CARDS[3];
const TARGET = { cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2 }; // ≈ (960, 772) coordinate della pagina
const CARD_R = 8.5; // Raggio degli angoli della card nello screenshot (px della pagina)
// Inquadratura del monitor (coordinate della pagina): ritaglio centrato su card4, nel campo largo si vedono tre file di card
const CROP = { x: 395, y: 222, w: 1130, h: 1100 };
const CROP_C = { x: CROP.x + CROP.w / 2, y: CROP.y + CROP.h / 2 };
const SCREEN_R = 22; // Raggio degli angoli del monitor (px della pagina)

const PUSH = 40;
const HIT = 46;
const Z_WIDE = 0.78;
const Z_HIT = 2.35; // Ingrandimento finale: la card ≈ 840×733, occupa il 68% dell'altezza del quadro, ai lati restano ~540px ciascuno per i dati HUD

// Camera: zoom + posizione a schermo del centro della card bersaglio (si interpola la «posizione del bersaglio» e non il centro della camera: durante la spinta il bersaglio converge monotono verso il centro del quadro)
const camAt = (f: number) => {
  const creep = mix(Z_WIDE, Z_WIDE * 1.02, ramp(f, 0, 32, EASE.smooth));
  const wind = creep * mix(1, 0.97, ramp(f, 32, 8, EASE.smooth));
  const wideSx = 960 + (TARGET.cx - CROP_C.x) * wind;
  const wideSy = 540 + (TARGET.cy - CROP_C.y) * wind;
  if (f < PUSH) return { zoom: wind, sx: wideSx, sy: wideSy };
  const p = ramp(f, PUSH, HIT - PUSH, EASE.exit); // Si ferma appena arriva: nessun tratto di rimbalzo
  const zoom = Math.exp(mix(Math.log(wind), Math.log(Z_HIT), p)) * (1 + 0.012 * ramp(f, 84, 41, EASE.smooth));
  return { zoom, sx: mix(wideSx, 960, p), sy: mix(wideSy, 540, p) };
};

// Scossa d'urto (spazio dello schermo, deterministica): la fase iniziale con cos fa sì che il fotogramma 0 prenda il picco dell'inviluppo e punti verso il basso (continuando la direzione dell'impatto),
// la frequenza ~2.9 rad/f fa sì che i fotogrammi adiacenti abbiano quasi segno opposto — un «tremolio rigido» ad alta frequenza e non un'oscillazione a mano; ampiezza sull'asse x 0.55, micro-rotazione 0.025°/px
const shakeAt = (f: number) => {
  const t = f - HIT;
  if (t < 0) return { sx: 0, sy: 0, rot: 0 };
  const env = 14 * Math.exp(-t / 1.8);
  if (env < 0.15) return { sx: 0, sy: 0, rot: 0 };
  return { sx: env * 0.55 * Math.sin(t * 2.4 + 0.6), sy: env * Math.cos(t * 2.9), rot: env * 0.025 * Math.sin(t * 3.7 + 1.9) };
};

// Mirino di scansione: si posa in successione su card1 → card5 → card4 (centro e dimensioni in coordinate della pagina), salti di cella snappy
const HOPS = [
  { at: 4, c: CARDS[0] },
  { at: 10, c: CARDS[4] },
  { at: 20, c: CARD },
];
const reticleAt = (f: number) => {
  const box = (c: typeof CARD) => ({ x: c.x + c.w / 2, y: c.y + c.h / 2, w: c.w, h: c.h });
  let r = box(HOPS[0].c);
  for (let i = 1; i < HOPS.length; i++) {
    const u = ramp(f, HOPS[i].at, 8, EASE.snappy);
    const b = box(HOPS[i].c);
    r = { x: mix(r.x, b.x, u), y: mix(r.y, b.y, u), w: mix(r.w, b.w, u), h: mix(r.h, b.h, u) };
  }
  return r;
};

// L'intero mondo in una posa di camera (monitor + pagina + mirino + onde d'urto), riutilizzato dai sotto-fotogrammi del motion blur
const World: React.FC<{ f: number; frame: number }> = ({ f, frame }) => {
  const { zoom, sx, sy } = camAt(f);
  const tx = sx - TARGET.cx * zoom;
  const ty = sy - TARGET.cy * zoom;
  const px = (n: number) => n / zoom; // Px dello schermo → px della pagina (larghezza di linea costante)
  // Mirino
  const r = reticleAt(frame);
  const show = ramp(frame, 3, 6, EASE.out);
  const lock = ramp(frame, 28, 8, EASE.snappy);
  const breath = ramp(frame, 32, 8, EASE.smooth) * (1 - ramp(frame, PUSH, 5, EASE.exit));
  const pad = mix(26, 10, lock) + 16 * breath;
  const arm = px(30);
  const bx = r.x - r.w / 2 - pad, by = r.y - r.h / 2 - pad, bw = r.w + pad * 2, bh = r.h + pad * 2;
  // Arresto: fuori dalla card prima il fotogramma d'impatto (fluorescenza) → in 3f si comprime a quasi nero
  const t = frame - HIT;
  const crush = t >= 0;
  const impact = t < 0 ? 0 : t < 1 ? 0.8 : t < 2 ? 0.22 : 0; // Fotogramma d'impatto: 1f fluorescenza → 1f bagliore residuo → quasi nero
  const scrimColor = `rgba(${Math.round(mix(11, 198, impact))},${Math.round(mix(12, 244, impact))},${Math.round(mix(9, 50, impact))},${(t < 0 ? 0 : 1).toFixed(3)})`;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: layout.projects.pageH, transformOrigin: '0 0', transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${zoom.toFixed(5)})` }}>
      {/* Monitor: ritaglia il pezzo di pagina CROP; fuori dallo schermo c'è il palcoscenico */}
      <div style={{
        position: 'absolute', left: CROP.x, top: CROP.y, width: CROP.w, height: CROP.h, borderRadius: SCREEN_R, overflow: 'hidden',
        background: '#f9f6f1',
        boxShadow: `0 0 0 ${px(1.5)}px ${alpha(LIME, 0.35)}, 0 ${px(40)}px ${px(110)}px ${px(-10)}px rgba(0,0,0,0.85)`,
      }}>
        <div style={{ position: 'absolute', left: -CROP.x, top: -CROP.y, width: 1920, height: layout.projects.pageH }}>
          <Img src={staticFile('textures/live/projects-full.png')} style={{ position: 'absolute', width: 1920 }} />
          {/* Nel campo largo la pagina è leggermente attenuata di un gradino, per non scontrarsi con il palcoscenico scuro */}
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(12,14,10,0.1)' }} />
          {/* Croce di scansione: attraversa tutto il monitor, segue il centro del mirino */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: r.y, height: px(1.2), background: alpha('#2d3a00', 0.35 * show * (1 - lock * 0.6)) }} />
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: r.x, width: px(1.2), background: alpha('#2d3a00', 0.35 * show * (1 - lock * 0.6)) }} />
        </div>
      </div>
      {/* Oscuramento dell'arresto: fuori dalla card un'ombra con spread enorme fa da maschera (fotogramma d'impatto prima fluorescente e poi quasi nero) */}
      {crush && (
        <div style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: CARD_R, boxShadow: `0 0 0 6000px ${scrimColor}` }} />
      )}
      {/* Il «tavolo» dopo l'oscuramento: dietro la card una pozza di luce grigio freddo molto tenue, il fondale scuro non è un colore di fondo morto e piatto (non è un alone — la card stessa non emette luce) */}
      {crush && (
        <div style={{
          position: 'absolute', left: CARD.x - CARD.w * 1.6, top: CARD.y - CARD.h * 1.3, width: CARD.w * 4.2, height: CARD.h * 3.6,
          background: `radial-gradient(ellipse 50% 50% at 50% 46%, ${alpha('#c9d4b8', 0.09 * (1 - impact))}, ${alpha('#c9d4b8', 0)} 70%)`,
        }} />
      )}
      {/* Card bersaglio ad alta definizione che copre quella originale sul posto (Q2) */}
      <Img src={staticFile('textures/live/card4-hires.png')} style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: CARD_R }} />
      {/* Linea di scansione: dopo l'assestamento attraversa la superficie della card una sola volta dall'alto in basso, ritagliata negli angoli arrotondati (Q4) */}
      {frame >= 52 && frame <= 70 && (
        <div style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: CARD_R, overflow: 'hidden', pointerEvents: 'none' }}>
          {(() => {
            const y = mix(-0.12, 1.08, ramp(frame, 52, 16, EASE.swift)) * CARD.h;
            return (
              <>
                <div style={{ position: 'absolute', left: 0, right: 0, top: y - 60, height: 60, background: `linear-gradient(180deg, ${alpha(LIME, 0)}, ${alpha(LIME, 0.16)})` }} />
                <div style={{ position: 'absolute', left: 0, right: 0, top: y - px(1.5), height: px(3), background: alpha(LIME, 0.95), boxShadow: `0 0 ${px(14)}px ${alpha(LIME, 0.8)}` }} />
              </>
            );
          })()}
        </div>
      )}
      {/* Onda d'urto: due anelli ad angoli arrotondati si espandono dal bordo della card (coordinate della pagina, larghezza di linea costante a schermo) */}
      {t >= 0 && t < 20 && [0, 3].map((d, k) => {
        const u = ramp(frame, HIT + d, 16, EASE.snappy);
        const grow = mix(0, k ? 60 : 110, u);
        const op = (1 - u) * (k ? 0.6 : 1) * (frame >= HIT + d ? 1 : 0);
        return (
          <div key={k} style={{
            position: 'absolute', left: CARD.x - grow, top: CARD.y - grow, width: CARD.w + grow * 2, height: CARD.h + grow * 2,
            borderRadius: CARD_R + grow * 0.5, border: `${px(k ? 2 : 4)}px solid ${alpha(LIME, op)}`, boxSizing: 'border-box',
            boxShadow: `0 0 ${px(20)}px ${alpha(LIME, op * 0.5)}`,
          }} />
        );
      })}
      {/* Bordo della card: dopo l'assestamento un filo fluorescente sottile (lo stato «agganciato» del mirino) */}
      {t >= 0 && (
        <div style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: CARD_R, boxShadow: `0 0 0 ${px(2)}px ${alpha(LIME, 0.9)}`, pointerEvents: 'none' }} />
      )}
      {/* Segni angolari del mirino (coordinate della pagina; la larghezza di linea è ricavata a ritroso dallo zoom, costante a schermo a 4px) */}
      {show > 0 && (
        <svg width={bw + 80} height={bh + 80} viewBox={`${bx - 40} ${by - 40} ${bw + 80} ${bh + 80}`}
          style={{ position: 'absolute', left: bx - 40, top: by - 40, overflow: 'visible', opacity: show }}>
          <g fill="none" stroke={LIME} strokeWidth={px(4)} strokeLinecap="square">
            <path d={`M${bx} ${by + arm} V${by} H${bx + arm}`} />
            <path d={`M${bx + bw - arm} ${by} H${bx + bw} V${by + arm}`} />
            <path d={`M${bx + bw} ${by + bh - arm} V${by + bh} H${bx + bw - arm}`} />
            <path d={`M${bx + arm} ${by + bh} H${bx} V${by + bh - arm}`} />
          </g>
          {/* Mirino centrale a croce */}
          <g stroke={LIME} strokeWidth={px(2)} opacity={1 - lock}>
            <path d={`M${r.x - px(14)} ${r.y} H${r.x + px(14)} M${r.x} ${r.y - px(14)} V${r.y + px(14)}`} />
          </g>
        </svg>
      )}
    </div>
  );
};

// Sovrapposizione a pesi uguali nella finestra dell'otturatore: lo strato i ha opacità 1/(i+1), composto strato per strato con over dà esattamente la media aritmetica; distanza tra sotto-fotogrammi ≤8px, tetto 36
const SHUTTER = 0.55;
const edgeAt = (f: number) => {
  const a = camAt(f), b = camAt(f - SHUTTER);
  return Math.abs(a.zoom - b.zoom) * 1100 + Math.hypot(a.sx - b.sx, a.sy - b.sy);
};

// Dati HUD (spazio dello schermo): etichetta → valore, arrivo sfalsato
const Readout: React.FC<{ frame: number; at: number; label: string; children: React.ReactNode }> = ({ frame, at, label, children }) => {
  const a = ramp(frame, at, 12, EASE.snappy);
  return (
    <div style={{ marginBottom: 46 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, ...type(22, 600, { mono: true }), letterSpacing: '0.2em', color: LIME, opacity: a, textTransform: 'uppercase' }}>
        <span style={{ height: 2, width: mix(0, 28, a), background: LIME }} />
        {label}
      </div>
      <div style={{ marginTop: 12, opacity: ramp(frame, at + 3, 10, EASE.out), transform: `translateX(${((1 - ramp(frame, at + 3, 14, EASE.snappy)) * -24).toFixed(1)}px)` }}>{children}</div>
    </div>
  );
};

export const CrashImpactReal: React.FC = () => {
  const frame = useCurrentFrame();
  const { sx, sy, rot } = shakeAt(frame);
  const n = frame >= PUSH && frame <= HIT ? Math.max(1, Math.min(36, Math.ceil(edgeAt(frame) / 8))) : 1;
  const smear = n > 1 ? Math.min(4, (edgeAt(frame) / n) * 0.5 * Math.min(1, Math.max(0, (edgeAt(frame) - 60) / 200))) : 0;
  const wide = 1 - ramp(frame, PUSH, HIT - PUSH, EASE.exit);
  const vig = frame < HIT ? 0.35 + 0.25 * ramp(frame, PUSH, HIT - PUSH, EASE.exit) : mix(0.75, 0.4, ramp(frame, HIT, 16, EASE.out));
  // Etichetta del mirino (spazio dello schermo, segue il mirino nel campo largo; si ritira all'inizio della spinta)
  const cam = camAt(frame);
  const r = reticleAt(frame);
  const lock = ramp(frame, 28, 8, EASE.snappy);
  const tagX = cam.sx + (r.x - r.w / 2 - TARGET.cx) * cam.zoom - 12;
  const tagY = cam.sy + (r.y + r.h / 2 - TARGET.cy) * cam.zoom + 22; // L'etichetta è agganciata in basso a sinistra del mirino (la prima cella card1 è nella fila alta, agganciarla sul bordo superiore coprirebbe il titolo sullo schermo)
  const hop = frame < 10 ? '01' : frame < 20 ? '05' : '04';
  return (
    <AbsoluteFill style={{ background: L.bg[2], overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.5, y: -0.1 }} fill={{ x: 0.5, y: 1.1 }} intensity={0.6} breathe={0.4} vignette={0.2}>
        {/* Griglia del palcoscenico: segue il 30% dello zoom della camera per fare parallasse, dopo la spinta si nasconde nel fondale scuro */}
        <div style={{
          position: 'absolute', inset: -400, opacity: 0.55 * wide + 0.1,
          transform: `scale(${(1 + (cam.zoom / Z_WIDE - 1) * 0.3).toFixed(4)})`,
          backgroundImage: `linear-gradient(${alpha(LIME, 0.07)} 1.5px, transparent 1.5px), linear-gradient(90deg, ${alpha(LIME, 0.07)} 1.5px, transparent 1.5px)`,
          backgroundSize: '64px 64px', backgroundPosition: '400px 400px',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 60% at 50% 50%, #000 30%, transparent 80%)',
        }} />
      </Stage>

      {/* Strato della scossa: l'intera pagina + maschera + onde d'urto tremano insieme (a 2.35x la pagina supera di molto il quadro, il tremolio non scopre i bordi) */}
      <AbsoluteFill style={{ transform: `translate(${sx.toFixed(2)}px, ${sy.toFixed(2)}px) rotate(${rot.toFixed(4)}deg)` }}>
        {n > 1 ? (
          Array.from({ length: n }, (_, i) => (
            <AbsoluteFill key={i} style={{ opacity: 1 / (i + 1), filter: smear > 0.3 ? `blur(${smear.toFixed(2)}px)` : undefined }}>
              <World f={frame - (SHUTTER * i) / (n - 1)} frame={frame} />
            </AbsoluteFill>
          ))
        ) : (
          <World f={frame} frame={frame} />
        )}
      </AbsoluteFill>

      {/* HUD del campo largo: etichette a spaziatura fissa ai due angoli del bordo superiore del monitor + etichetta del mirino */}
      <AbsoluteFill style={{ opacity: wide, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', left: 960 - (CROP.w / 2) * cam.zoom, top: 540 - (CROP.h / 2) * cam.zoom - 50, display: 'flex', gap: 14, alignItems: 'center', ...type(22, 600, { mono: true }), letterSpacing: '0.18em', color: L.ink2, opacity: ramp(frame, 0, 8, EASE.out) }}>
          <span style={{ width: 10, height: 10, borderRadius: 5, background: LIME, boxShadow: `0 0 12px ${alpha(LIME, 0.8)}` }} />
          LIVE · /PROJECTS
        </div>
        <div style={{ position: 'absolute', right: 960 - (CROP.w / 2) * cam.zoom, top: 540 - (CROP.h / 2) * cam.zoom - 50, ...type(22, 600, { mono: true }), letterSpacing: '0.18em', color: L.ink3 }}>
          10 PROJECTS · SCANNING
        </div>
        {frame >= 4 && (
          <div style={{
            position: 'absolute', left: tagX, top: tagY, height: 34, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 10, borderRadius: 4,
            background: lock > 0.5 ? LIME : alpha('#0b0d06', 0.85), color: lock > 0.5 ? L.onAccent : LIME,
            border: `1.5px solid ${LIME}`, ...type(22, 700, { mono: true }), letterSpacing: '0.14em',
            opacity: ramp(frame, 4, 4, EASE.out), transform: `scale(${mix(1.25, 1, ramp(frame, 28, 6, EASE.snappy)).toFixed(3)})`, transformOrigin: '0 0',
          }}>
            {lock > 0.5 ? `LOCK ${hop}` : `SCAN ${hop}`}
          </div>
        )}
      </AbsoluteFill>

      {/* HUD dopo l'assestamento: colonna sinistra con dati a spaziatura fissa, colonna destra P0 */}
      {frame >= 52 && (
        <AbsoluteFill style={{ pointerEvents: 'none', transform: `translate(${(sx * 0.4).toFixed(2)}px, ${(sy * 0.4).toFixed(2)}px)` }}>
          <div style={{ position: 'absolute', left: 104, top: 262 }}>
            <Readout frame={frame} at={54} label="Target">
              <div style={{ ...type(64, 600, { mono: true }), color: L.ink }}>04<span style={{ color: L.ink3 }}>/10</span></div>
            </Readout>
            <Readout frame={frame} at={58} label="Owner">
              <div style={{ ...type(48, 600), color: L.ink }}>Yuki</div>
            </Readout>
            <Readout frame={frame} at={62} label="State">
              <div style={{ ...type(48, 600), color: L.ink, display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ width: 16, height: 16, borderRadius: 8, background: LIME, boxShadow: `0 0 16px ${alpha(LIME, 0.9)}` }} />
                Active
              </div>
            </Readout>
          </div>
          <div style={{ position: 'absolute', left: 1452, top: 258, width: 400 }}>
            <div style={{ ...type(22, 600, { mono: true }), letterSpacing: '0.2em', color: LIME, opacity: ramp(frame, 60, 10, EASE.out) }}>PRIORITY · THIS SPRINT</div>
            <div style={{ ...type(250, 800, { mono: true }), letterSpacing: '-0.04em', color: LIME, marginTop: 18, marginLeft: -12, textShadow: `0 0 60px ${alpha(LIME, 0.35)}` }}>
              <TextReveal text="P0" by="char" variant="rise" start={62} each={16} gap={3} />
            </div>
            <div style={{ height: 2, width: 360, marginTop: 28, background: alpha(L.ink, 0.18), transform: `scaleX(${ramp(frame, 70, 18, EASE.snappy).toFixed(4)})`, transformOrigin: '0 50%' }} />
            <div style={{ ...type(40, 500), color: L.ink, marginTop: 28 }}>
              <TextReveal text="7 open questions" by="word" variant="blur" start={74} each={14} gap={3} ease={EASE.out} />
            </div>
            <div style={{ ...type(32, 400), color: L.ink2, marginTop: 10 }}>
              <TextReveal text="Routing ships first." by="word" variant="blur" start={79} each={14} gap={3} ease={EASE.out} />
            </div>
          </div>
        </AbsoluteFill>
      )}
      <Vignette strength={vig} inner={0.4} color={L.shadow} cy={0.5} />
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
