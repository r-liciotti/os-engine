// draw-svg-trace —— cerchiatura a tratto che cresce (secondo giro di riprogettazione · stile editoriale carta e inchiostro)
// Tecnica invariata: una linea d'inchiostro con punta corre una volta attorno al contorno di un elemento «disegnandolo» → nell'istante della chiusura si scurisce e ingrossa (su fondo bianco non si usa il bagliore) →
// il tratto passa il testimone al bordo dell'elemento stesso, il contenuto «prende inchiostro» → lo stesso schema in versione breve traccia una sottolineatura sotto la parola chiave.
//
// Decisioni di progetto
// - look = paper (carta bianco caldo · inchiostro · vermiglio). Il soggetto ingrandito a 1120×660 (58% della larghezza dell'immagine), il contenuto è una scheda di rapporto di rendering video-shotcraft di qualità editoriale:
//   soprattitolo in mono, titolo grande in due parti «Cuts on the beat / 100%» (100% con carattere nero da 188px, la parola chiave di tutta l'inquadratura), spiegazione da 32px,
//   a destra 12 barre di energia per inquadratura (le ultime tre vermiglio), riga di firma (marchio video-shotcraft + wordmark).
// - dall'apertura c'è già qualcosa: fondo a punti da carta da disegno + prima crescono ai quattro angoli i crocini di taglio (linee di registro di stampa) — lo spettatore sa subito che «qui verrà disegnato qualcosa», poi la penna percorre il contorno.
// - punta della penna: linea principale a inchiostro da 6px + tre brevi dash via via più sottili + punta piena (posizionata con precisione sulla lunghezza d'arco del rettangolo arrotondato, con ombra portata);
//   velocità del tracciamento in-out (partenza e arresto «respirano»), la punta rallenta naturalmente ai quattro angoli arrotondati (la parametrizzazione per lunghezza d'arco di per sé non rallenta, dipende dalla curva in-out complessiva).
// - chiusura: 2f di scatto al nero puro + ingrossamento da 6 a 11px, 6f di ritorno; contemporaneamente i crocini di taglio «saltano» verso l'esterno e poi escono di scena.
// - presa d'inchiostro: il contenuto passa da sfocato a nitido dall'alto verso il basso con stagger di 3f + leggera salita; le barre crescono dalla linea di base (stagger di 1.5f, le ultime tre per ultime, vermiglio); la scheda si solleva da terra (cresce l'ombra).
// - secondo uso: sotto 100% un tratto di sottolineatura a pennarello vermiglio disegnata a mano (percorso con una leggera curvatura, out-cubic di 18f, la punta lo segue), resta in scena una volta finita.
//
// Tabella dei tempi (30fps, in tutto 132f)
//   0–12    i crocini di taglio crescono dai quattro angoli (snappy, stagger di 2f)
//   10–50   tracciamento del contorno 40f (in-out cubic), punta visibile
//   50–58   lampo di chiusura: 50–52 scatto al nero e ingrossamento, 52–58 ritorno; i crocini di taglio schizzano all'esterno e sfumano
//   50–74   presa d'inchiostro: fondo della scheda + contenuto blocco per blocco (stagger di 3f), crescita del grafico a barre, la scheda si solleva
//   56–66   il tratto sfuma → il filo sottile proprio della scheda compare in dissolvenza
//   74–92   sottolineatura di 100% in 18f
//   92–132  hold di 40f: zoom lentissimo dello 0.9%
import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'os-engine';
import { EASE, FONT, ramp, softShadow } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const DRAW_SVG_TRACE_DURATION = 132;

const L = LOOKS.paper;
const CW = 1120;
const CH = 660;
const CX = (1920 - CW) / 2; // 400
const CY = (1080 - CH) / 2; // 210
const RX = 28; // Coincide con gli angoli arrotondati della scheda (nel passaggio di testimone la forma non è sbagliata)
const PEN = 0.04; // Lunghezza del dash della punta (proporzione sull'intero giro)
const INK = L.ink;
const TRACE0 = 10, TRACE1 = 50;

// Punto del contorno del rettangolo arrotondato alla proporzione di lunghezza d'arco u∈[0,1] (coerente con punto di partenza/direzione del path dell'<rect> SVG: dal lato superiore (x+rx, y) in senso orario)
const rrPoint = (u: number, x: number, y: number, w: number, h: number, r: number): [number, number] => {
  const sx = w - 2 * r, sy = h - 2 * r, arc = (Math.PI * r) / 2;
  const Ltot = 2 * sx + 2 * sy + 4 * arc;
  let s = (((u % 1) + 1) % 1) * Ltot;
  const segs: Array<[number, (k: number) => [number, number]]> = [
    [sx, (k) => [x + r + k * sx, y]],
    [arc, (k) => [x + w - r + r * Math.sin((k * Math.PI) / 2), y + r - r * Math.cos((k * Math.PI) / 2)]],
    [sy, (k) => [x + w, y + r + k * sy]],
    [arc, (k) => [x + w - r + r * Math.cos((k * Math.PI) / 2), y + h - r + r * Math.sin((k * Math.PI) / 2)]],
    [sx, (k) => [x + w - r - k * sx, y + h]],
    [arc, (k) => [x + r - r * Math.sin((k * Math.PI) / 2), y + h - r + r * Math.cos((k * Math.PI) / 2)]],
    [sy, (k) => [x, y + h - r - k * sy]],
    [arc, (k) => [x + r - r * Math.cos((k * Math.PI) / 2), y + r - r * Math.sin((k * Math.PI) / 2)]],
  ];
  for (const [len, f] of segs) {
    if (s <= len) return f(len > 0 ? s / len : 0);
    s -= len;
  }
  return [x + r, y];
};

const BARS = [34, 40, 37, 48, 45, 54, 58, 56, 66, 74, 81, 96];
const MONTHS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L']; // Inquadrature A–L (mantiene i nomi delle variabili originali)

// Sottolineatura: tratto disegnato a mano con una leggera curvatura (coordinate locali, larghezza 300)
const UL_PATH = 'M4,14 C70,6 150,18 230,9 S290,10 300,8';

export const DrawSvgTrace: React.FC = () => {
  const frame = useCurrentFrame();

  const p = interpolate(frame, [TRACE0, TRACE1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });

  // Lampo di chiusura: 50–52 scatto di picco, 52–58 ritorno (nero puro + ingrossamento, senza bagliore)
  const flash = frame < 52 ? ramp(frame, 50, 2, EASE.linear) : 1 - ramp(frame, 52, 6, EASE.out);
  const strokeW = 6 + flash * 5;
  const strokeColor = flash > 0.5 ? '#000000' : INK;

  const traceOp = 1 - ramp(frame, 56, 10, EASE.linear);
  const borderOp = 1 - traceOp;
  const lift = ramp(frame, 50, 22, EASE.out);
  const inkIn = (k: number) => ramp(frame, 52 + k * 3, 12, EASE.out);
  const rise = (k: number): React.CSSProperties => {
    const t = inkIn(k);
    return { opacity: t, transform: `translateY(${((1 - t) * 14).toFixed(2)}px)`, filter: t < 1 ? `blur(${((1 - t) * 6).toFixed(2)}px)` : undefined };
  };

  const penOp = interpolate(p, [0, 0.02, 0.97, 0.995], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const [nx, ny] = rrPoint(p, 0, 0, CW, CH, RX);

  // Crocini di taglio: 0–12 crescono, alla chiusura schizzano all'esterno + sfumano
  const marksIn = (k: number) => ramp(frame, k * 2, 12, EASE.snappy);
  const marksPop = ramp(frame, 50, 10, EASE.out);
  const marksOp = 1 - ramp(frame, 52, 12, EASE.out);

  // Sottolineatura
  const up = interpolate(frame, [74, 92], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const upenOp = interpolate(up, [0, 0.04, 0.92, 0.99], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const push = 1 + 0.009 * ramp(frame, 60, 72, EASE.smooth);

  return (
    <AbsoluteFill style={{ fontFamily: FONT.sans, overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.42, y: 0.12 }} fill={{ x: 0.9, y: 0.9 }}>
        {/* Punti da carta da disegno: punti d'inchiostro su griglia da 48px, nitidi al centro e svaniti ai bordi — la «tavola da disegno» della fase di tracciamento, che dà anche un fondo al fotogramma 1 */}
        <div
          style={{
            position: 'absolute', inset: 0,
            backgroundImage: `radial-gradient(circle, ${alpha(L.ink, 0.24)} 2px, transparent 2.4px)`,
            backgroundSize: '48px 48px', backgroundPosition: '24px 18px',
            WebkitMaskImage: 'radial-gradient(ellipse 62% 66% at 50% 50%, #000 30%, transparent 100%)',
            maskImage: 'radial-gradient(ellipse 62% 66% at 50% 50%, #000 30%, transparent 100%)',
          }}
        />
      </Stage>

      <AbsoluteFill style={{ transform: `scale(${push.toFixed(5)})`, transformOrigin: '960px 540px' }}>
        {/* Fondo della scheda: dopo la chiusura prende inchiostro e si solleva da terra */}
        <div
          style={{
            position: 'absolute', left: CX, top: CY, width: CW, height: CH, borderRadius: RX,
            background: `linear-gradient(180deg, #fffefb 0%, ${L.surface} 100%)`,
            boxShadow: `inset 0 1px 0 #ffffff, ${softShadow(4 + lift * 26, { color: L.shadow, strength: 0.9 })}`,
            opacity: ramp(frame, 50, 10, EASE.out),
          }}
        />

        {/* Contenuto della scheda */}
        <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, padding: '52px 64px 46px', boxSizing: 'border-box' }}>
          {/* Riga del soprattitolo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...rise(0) }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: L.accent }} />
            <div style={{ ...type(26, 600, { mono: true }), letterSpacing: '0.14em', color: L.ink2 }}>LAUNCH FILM · RENDER</div>
            <div style={{ flex: 1 }} />
            <div style={{ ...type(26, 500, { mono: true }), color: L.ink3 }}>v3 · 1080p30</div>
          </div>

          {/* Colonna sinistra: titolo grande in due parti + spiegazione */}
          <div style={{ position: 'absolute', left: 64, top: 128, width: 560 }}>
            <div style={{ ...type(72, 650), color: L.ink2, ...rise(1) }}>Cuts on the beat</div>
            <div style={{ position: 'relative', display: 'inline-block', marginTop: 2, ...rise(2) }}>
              {/* Le quattro cifre sono più larghe del «38%» originale: corpo 212→188 per lasciare respiro al grafico a barre della colonna destra */}
              <div style={{ ...type(188, 820), letterSpacing: '-0.055em', color: L.ink, lineHeight: 0.92 }}>100%</div>
              {/* Secondo uso: sotto la parola chiave un tratto di sottolineatura a pennarello vermiglio */}
              {up > 0.001 && (
                <svg width={300} height={24} viewBox="0 0 300 24" style={{ position: 'absolute', left: 6, bottom: -26, width: 'calc(100% - 12px)', overflow: 'visible' }} preserveAspectRatio="none">
                  <path d={UL_PATH} fill="none" stroke={L.accent} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - up} opacity={0.92} />
                  {upenOp > 0 && (
                    <path d={UL_PATH} fill="none" stroke={L.accent} strokeWidth={16} strokeLinecap="round" pathLength={1}
                      strokeDasharray={`${0.06} ${0.94}`} strokeDashoffset={0.06 - up} opacity={upenOp} />
                  )}
                </svg>
              )}
            </div>
            <div style={{ marginTop: 44, ...type(32, 450), lineHeight: 1.35, color: L.ink2, ...rise(3) }}>
              Every cut snaps to the downbeat. Rendered by video-shotcraft.
            </div>
          </div>

          {/* Colonna destra: barre di energia per inquadratura (crescono dalla linea di base, le ultime tre vermiglio) */}
          <div style={{ position: 'absolute', left: 680, top: 150, width: 376, height: 300, display: 'flex', alignItems: 'flex-end', gap: 10, opacity: inkIn(3) > 0 ? 1 : 0 }}>
            {BARS.map((v, i) => {
              const g = ramp(frame, 56 + i * 1.5, 14, EASE.snappy);
              const hot = i >= 9;
              return (
                <div key={i} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
                  <div
                    style={{
                      width: '100%', height: `${(v * g).toFixed(2)}%`, borderRadius: 8,
                      background: hot ? `linear-gradient(180deg, #f2674f 0%, ${L.accent} 100%)` : alpha(L.ink, 0.1),
                      opacity: hot ? 0.6 + (i - 9) * 0.2 : 1,
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div style={{ position: 'absolute', left: 680, top: 462, width: 376, display: 'flex', gap: 10, ...rise(4) }}>
            {MONTHS.map((m, i) => (
              <div key={i} style={{ flex: 1, textAlign: 'center', ...type(20, 600, { mono: true }), color: i >= 9 ? L.accent : L.ink3 }}>{m}</div>
            ))}
          </div>
          <div style={{ position: 'absolute', left: 680, top: 128, ...type(22, 600, { mono: true }), letterSpacing: '0.1em', color: L.ink3, ...rise(4) }}>ENERGY · PER SHOT</div>

          {/* Riga di firma: marchio video-shotcraft + wordmark (su fondo chiaro si usa la versione light) */}
          <div style={{ position: 'absolute', left: 64, right: 64, bottom: 44, display: 'flex', alignItems: 'center', gap: 16, ...rise(5) }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: -26, height: 1, background: L.line }} />
            <ShotcraftMark size={52} tone="light" />
            <div style={{ ...type(28, 700), fontFamily: BRAND.font, letterSpacing: '0.03em', color: L.ink }}>{BRAND.name}</div>
            <div style={{ ...type(28, 450), color: L.ink3 }}>agent · rendered 2m ago</div>
          </div>
        </div>

        {/* Filo sottile proprio della scheda: prende il testimone quando il tratto sfuma */}
        <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, borderRadius: RX, border: `1.5px solid ${alpha(L.ink, 0.14)}`, boxSizing: 'border-box', opacity: borderOp }} />

        {/* Crocini di taglio (linee di registro di stampa): all'esterno dei quattro angoli */}
        {marksOp > 0.001 && (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: marksOp }}>
            {[[CX, CY, -1, -1], [CX + CW, CY, 1, -1], [CX + CW, CY + CH, 1, 1], [CX, CY + CH, -1, 1]].map(([x, y, sx, sy], k) => {
              const t = marksIn(k);
              const off = 26 + 22 * marksPop;
              const len = 54 * t;
              const ox = x + sx * off, oy = y + sy * off;
              return (
                <g key={k} stroke={L.ink2} strokeWidth={2.5} strokeLinecap="round">
                  <line x1={ox} y1={oy} x2={ox - sx * len} y2={oy} opacity={t} />
                  <line x1={ox} y1={oy} x2={ox} y2={oy - sy * len} opacity={t} />
                  <circle cx={ox} cy={oy} r={3.5} fill={L.accent} stroke="none" opacity={t} />
                </g>
              );
            })}
          </svg>
        )}

        {/* Livello di crescita del tratto: linea principale + punta via via più sottile + punta circolare */}
        {traceOp > 0.001 && (
          <svg width={CW} height={CH} style={{ position: 'absolute', left: CX, top: CY, overflow: 'visible', opacity: traceOp }}>
            <rect x={0} y={0} width={CW} height={CH} rx={RX} fill="none" stroke={strokeColor} strokeWidth={strokeW}
              pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} strokeLinecap="round" />
            {penOp > 0 &&
              [
                { len: PEN, w: 6.4 },
                { len: PEN * 0.6, w: 8 },
                { len: PEN * 0.28, w: 9.6 },
              ].map(({ len, w }, k) => (
                <rect key={k} x={0} y={0} width={CW} height={CH} rx={RX} fill="none" stroke={INK} strokeWidth={w} opacity={penOp}
                  pathLength={1} strokeDasharray={`${len} ${1 - len}`} strokeDashoffset={len - p} strokeLinecap="round" />
              ))}
            {penOp > 0 && (
              <g opacity={penOp}>
                <circle cx={nx + 1.5} cy={ny + 4} r={10} fill={alpha(L.shadow, 0.16)} />
                <circle cx={nx} cy={ny} r={7.5} fill={INK} />
                <circle cx={nx - 2.2} cy={ny - 2.4} r={2} fill="rgba(255,255,255,0.4)" />
              </g>
            )}
          </svg>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

