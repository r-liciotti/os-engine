// doc-park-left-pill-deal — Doc Park, documento a sinistra + distribuzione lenta delle conclusioni (versione definitiva di motion-lab portata in Remotion nativo)
// Finita la scansione il documento non sfuma, ma scivola a sinistra lasciando visibile circa il 35% della larghezza e rimpicciolendosi a 0.92; a destra, al ritmo della voce narrante
// vengono distribuite lentamente tre pillole bianche con contorno (ingresso outBack), dopo l'assestamento di ciascuna sotto di essa scorre il sottotitolo che si scurisce parola per parola,
// prima dell'arrivo della successiva l'intera frase sfuma; il documento a sinistra scorre automaticamente in modo lentissimo per tutto il tempo mantenendo l'impressione di «sta venendo letto».
// Coordinate di progetto 480×270 (DesignStage ingrandisce in proporzione), impaginazione su tela fissa 440×240 centrata.
// Livello di matericità (rifacimento): il documento passa dalle barre scheletro al testo di un «brief del video promozionale» di video-shotcraft di qualità editoriale (titolo / metainformazioni / testo a sezioni);
// le tre pillole a destra sono le tre schede di ricetta di inquadratura raccomandate dall'agent in base a esso (Crash Zoom / Deck Deal / Logo Sting);
// lo scorrimento automatico diventa a velocità costante continua (la vecchia scrittura con modulo faceva saltare indietro l'intera pagina di 40px ogni 1/3 della durata); all'assestamento di ogni pillola, nel documento la corrispondente
// frase di riferimento viene evidenziata con l'evidenziatore e una sottile linea nel colore d'accento collega quella frase alla pillola («la conclusione cresce dal documento»), e sparisce insieme al sottotitolo;
// le pillole diventano facce bianche illuminate + filo sottile + due strati di ombra morbida + fondo dell'icona nel colore d'accento; fondo chiaro con luce morbida + grana.
import React from 'react';
import { AbsoluteFill } from 'os-engine';
import { DesignStage, E, lerp, seg, useT } from '../../_fixtures/Motion';
import { Backdrop, EASE, FONT, softShadow } from '../../_fixtures/Polish';

export const DOC_PARK_LEFT_PILL_DEAL_DURATION = 174; // 5800ms @30fps

// ---- Grandezze condivise della scheda (palette minimale svizzera grigio chiaro, coordinata con i token della fixture di Phase 0) ----
const SANS = FONT.sans;
const TXT = '#17181c'; // Testo del corpo quasi nero (con tono freddo)
const DIM = '#c4c6cc'; // Testo segnaposto grigio chiaro
const INK2 = '#5d5f66';
const INK3 = '#9b9da3';
const LINE = 'rgba(20,22,28,0.09)'; // Tratto sottile
const ACCENT = '#5b63d3';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const h2r = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// Interpolazione di colore: mix(p,'#C9C9CE','#111')
const mix = (p: number, a: string, b: string) => {
  const A = h2r(a), B = h2r(b), q = clamp01(p);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * q)},${Math.round(A[1] + (B[1] - A[1]) * q)},${Math.round(A[2] + (B[2] - A[2]) * q)})`;
};

// Semplici icone lineari segnaposto (solo SVG, zero dipendenze), tratto nel colore d'accento
// zoom = angoli di inquadratura di uno zoom in avanti, deck = una pila di schede, sting = stella a raggi (colpo del logo di chiusura)
const Icon: React.FC<{ k: 'zoom' | 'deck' | 'sting'; size: number }> = ({ k, size }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke={ACCENT} strokeWidth={1.35} strokeLinecap="round" strokeLinejoin="round">
    {k === 'zoom' && (
      <>
        <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
        <circle cx={8} cy={8} r={1.6} />
      </>
    )}
    {k === 'deck' && (
      <>
        <rect x={4.5} y={2.5} width={9} height={7} rx={1.4} />
        <path d="M2.5 6.2v5.9c0 .8.6 1.4 1.4 1.4h7.4" />
      </>
    )}
    {k === 'sting' && (
      <>
        <path d="M8 2.2 9.3 6.7 13.8 8 9.3 9.3 8 13.8 6.7 9.3 2.2 8 6.7 6.7Z" />
      </>
    )}
  </svg>
);

// Sottotitolo con scurimento parola per parola (grammatica comune a tutta la serie): segnaposto grigio chiaro → scurimento parola per parola fino al nero → ritorno parola per parola al grigio chiaro → l'intera riga si azzera
// innP: progresso dello scurimento in ingresso; outP: progresso in uscita (se >0 sovrascrive colore e opacità dell'intera riga); showV: opacità di base della riga
const Caption: React.FC<{
  text: string;
  left: number;
  top: number;
  size: number;
  showV: number;
  innP: number;
  outP: number;
}> = ({ text, left, top, size, showV, innP, outP }) => {
  const words = text.split(' ');
  const n = words.length;
  const st = 0.78 / n, win = st * 1.5; // Ingresso con parole sfalsate
  const stw = 0.55 / n;                // Uscita con parole sfalsate
  const rowOpacity = outP > 0 ? clamp01(1 - (outP - 0.7) / 0.3) : showV;
  return (
    <div
      style={{
        position: 'absolute',
        display: 'flex',
        alignItems: 'baseline',
        whiteSpace: 'nowrap',
        left,
        top,
        opacity: rowOpacity,
      }}
    >
      {words.map((w, i) => {
        const q = clamp01((innP - i * st) / win);
        let color = mix(q, DIM, TXT);
        if (outP > 0) {
          const p = clamp01((outP - i * stw) / (stw * 1.4));
          color = mix(1 - p, DIM, TXT);
        }
        return (
          <span
            key={i}
            style={{
              font: `600 ${size}px/1.25 ${SANS}`,
              color,
              letterSpacing: (-0.03 * (1 - q)).toFixed(4) + 'em',
              marginRight: i === n - 1 ? 0 : 4.5,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

// ---- Documento: scheda cliente di qualità editoriale (coordinate del contenuto, larghezza DW; si vede solo circa il 35% a destra, le fini riga devono riempire) ----
const DW = 250, DH = 190;
type Line = { y: number; kind: 'title' | 'meta' | 'h' | 'p'; text: string; mark?: number };
const DOC: Line[] = [
  { y: 17, kind: 'title', text: 'Launch film brief · video-shotcraft' },
  { y: 30, kind: 'meta', text: 'Prepared by the Shotcraft agent  ·  Oct 2  ·  12 captures' },
  { y: 53, kind: 'h', text: 'PRODUCT' },
  { y: 63, kind: 'p', text: 'Agent skill for Claude Code and Codex, rendered with Remotion.' },
  { y: 73, kind: 'p', text: 'Takes a frontend repo, real page captures and a one-line prompt.' },
  { y: 83, kind: 'p', text: 'Ships a 1080p promo with beat-synced cuts and film-grade SFX.' },
  { y: 97, kind: 'h', text: 'OPENER' },
  { y: 107, kind: 'p', text: 'Wants a bold opener that hits the hero number on the first beat.', mark: 0 },
  { y: 117, kind: 'p', text: 'Asked twice for camera moves instead of static slide transitions.' },
  { y: 127, kind: 'p', text: 'The hook has to read in two seconds on a muted autoplay feed.' },
  { y: 141, kind: 'h', text: 'MIDDLE' },
  { y: 151, kind: 'p', text: 'The shot recipe library is the proof point viewers remember.', mark: 1 },
  { y: 161, kind: 'p', text: 'Cards should pour in fast enough to feel like a full catalogue.' },
  { y: 171, kind: 'p', text: 'Keep the 2.5D camera moving; no frame should sit dead for long.' },
  { y: 185, kind: 'h', text: 'ENDING' },
  { y: 195, kind: 'p', text: 'Every cut should resolve on the Frame Chisel mark at the close.', mark: 2 },
  { y: 205, kind: 'p', text: 'Hold the final lockup for a full second before the music tails.' },
  { y: 215, kind: 'p', text: 'The wordmark stays lowercase; amber is the only accent colour.' },
  { y: 229, kind: 'h', text: 'AUDIO' },
  { y: 239, kind: 'p', text: 'Track runs at 120 bpm; cuts snap to the downbeat of each bar.' },
  { y: 249, kind: 'p', text: 'A whoosh on every camera move, one heavy hit on the logo sting.' },
  { y: 259, kind: 'p', text: 'Voiceover optional; on-screen captions carry the story on mute.' },
  { y: 273, kind: 'h', text: 'NEXT STEPS' },
  { y: 283, kind: 'p', text: 'Render the crash zoom, deck deal and logo sting as a first cut.' },
  { y: 293, kind: 'p', text: 'Open the workbench to tune timing and swap shots beat by beat.' },
  { y: 303, kind: 'p', text: 'Export a JianYing draft for the final pass with the team.' },
];
// Corsa totale dello scorrimento automatico (px di progetto): pari alla velocità dei 3 periodi originali × 40 (≈0.7px/f), resa continua a velocità costante, senza salti indietro
const SCROLL = 120;
// Coordinate del contenuto del documento → coordinate della tela (stesso sistema del transform del riquadro del documento: left 34 / top 25 / origin al centro del bordo sinistro)
const DOC_LEFT = 34, DOC_TOP = (240 - DH) / 2;

const ITEMS: { n: string; ic: 'zoom' | 'deck' | 'sting'; cap: string }[] = [
  { n: 'Crash Zoom', ic: 'zoom', cap: 'Zoom lands the hero number' },
  { n: 'Deck Deal', ic: 'deck', cap: 'Deal shows off the shot library' },
  { n: 'Logo Sting', ic: 'sting', cap: 'Sting ends on the brand mark' },
];
const PX = 214, PY = 54, PH = 34, PG = 14;
const T0 = [0.26, 0.48, 0.70]; // Punti di partenza della distribuzione delle tre pillole

export const DocParkLeftPillDeal: React.FC = () => {
  const t = useT();
  // Il documento sosta a sinistra: scivola lasciando visibile circa il 35% della larghezza + lieve riduzione a 0.92
  const park = seg(t, 0.06, 0.24, E.inOutCubic);
  const tx = lerp(park, 0, -0.55 * DW);
  const sc = lerp(park, 1, 0.92);
  // Scorrimento automatico lentissimo: velocità costante continua (senza modulo, per evitare che l'intera pagina salti indietro)
  const scrollY = -t * SCROLL;
  const toCanvas = (xd: number, yd: number) => ({
    x: DOC_LEFT + tx + sc * xd,
    y: DOC_TOP + DH / 2 + sc * (yd - DH / 2),
  });

  return (
    <AbsoluteFill>
      <Backdrop tone="light" light={{ x: 0.6, y: 0.24 }} accent={ACCENT} grain={0.05} vignette={0.12} />
      <DesignStage bg="transparent">
        {/* Pagina + tela fissa 440×240 (centrata) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            fontFamily: SANS,
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'absolute', left: '50%', top: '50%', width: 440, height: 240, margin: '-120px 0 0 -220px' }}>
            {/* Riquadro del documento a sinistra: sosta a sinistra + lieve riduzione, origin inchiodato al centro del bordo sinistro */}
            <div
              style={{
                position: 'absolute',
                left: DOC_LEFT,
                top: DOC_TOP,
                width: DW,
                height: DH,
                transformOrigin: '0% 50%',
                transform: `translateX(${tx.toFixed(2)}px) scale(${sc.toFixed(4)})`,
              }}
            >
              {/* Scheda del documento: faccia bianca + filo sottile + luce interna + due strati di ombra morbida */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: DW,
                  height: DH,
                  background: '#fff',
                  border: `0.5px solid ${LINE}`,
                  borderRadius: 10,
                  boxShadow: `inset 0 0.5px 0 rgba(255,255,255,1), ${softShadow(6, { strength: 0.7 })}`,
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 330, transform: `translateY(${scrollY.toFixed(2)}px)` }}>
                  <div style={{ position: 'absolute', left: 14, right: 14, top: 41.5, height: 0.5, background: LINE }} />
                  {DOC.map((l, i) => {
                    const st: React.CSSProperties =
                      l.kind === 'title'
                        ? { fontSize: 8.6, fontWeight: 650, color: TXT, letterSpacing: '-0.015em' }
                        : l.kind === 'meta'
                          ? { fontSize: 5.4, fontWeight: 500, color: INK3, letterSpacing: '0.01em' }
                          : l.kind === 'h'
                            ? { fontSize: 5, fontWeight: 650, color: INK3, letterSpacing: '0.1em' }
                            : { fontSize: 6.3, fontWeight: 450, color: INK2, letterSpacing: '0' };
                    // Evidenziatore sulla frase di riferimento: dopo l'assestamento della pillola corrispondente passa da sinistra a destra
                    const mk = l.mark !== undefined ? seg(t, T0[l.mark] + 0.06, T0[l.mark] + 0.13, EASE.out) : 0;
                    return (
                      <div key={i} style={{ position: 'absolute', left: 14, width: DW - 28, top: l.y - 5, height: 10, lineHeight: '10px', whiteSpace: 'nowrap', ...st }}>
                        {mk > 0 && (
                          <div
                            style={{
                              position: 'absolute',
                              left: -2,
                              top: 1.2,
                              height: 7.6,
                              width: `calc(${(mk * 100).toFixed(1)}% + 4px)`,
                              borderRadius: 2,
                              background: 'rgba(91,99,211,0.14)',
                            }}
                          />
                        )}
                        <span style={{ position: 'relative', color: mk > 0 ? mix(mk, '#5d5f66', '#2c3190') : undefined }}>{l.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Linea di collegamento al riferimento: dall'estremo destro della frase di riferimento del documento → bordo sinistro della pillola, draw-on dopo l'assestamento della pillola, sfuma insieme al sottotitolo */}
            <svg width={440} height={240} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
              {ITEMS.map((_, k) => {
                const f = T0[k];
                const ce = k < 2 ? T0[k + 1] - 0.03 : 0.98;
                const draw = seg(t, f + 0.04, f + 0.11, EASE.out);
                const fade = 1 - seg(t, ce - 0.06, ce - 0.01, EASE.out);
                if (draw <= 0 || fade <= 0) return null;
                const line = DOC.find((l) => l.mark === k)!;
                const a = toCanvas(DW - 6, line.y + scrollY);
                const b = { x: PX - 3, y: PY + k * (PH + PG) + PH / 2 };
                const mx = (a.x + b.x) / 2;
                return (
                  <g key={k} opacity={(0.9 * fade).toFixed(3)}>
                    <path
                      d={`M${a.x.toFixed(2)},${a.y.toFixed(2)} C${mx.toFixed(2)},${a.y.toFixed(2)} ${mx.toFixed(2)},${b.y.toFixed(2)} ${b.x.toFixed(2)},${b.y.toFixed(2)}`}
                      fill="none"
                      stroke={ACCENT}
                      strokeWidth={0.75}
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray="1 1"
                      strokeDashoffset={(1 - draw).toFixed(4)}
                    />
                    <circle cx={a.x} cy={a.y} r={1.6} fill={ACCENT} opacity={Math.min(1, draw * 3)} />
                  </g>
                );
              })}
            </svg>

            {/* Tre pillole a destra + sottotitolo parola per parola, distribuzione lenta con il ritmo T0 */}
            {ITEMS.map((it, k) => {
              const f = T0[k];
              const o = seg(t, f, f + 0.035, E.outQuad);
              const b = seg(t, f, f + 0.062, E.outBack);
              // Sottotitolo: scurimento da +3 fotogrammi dopo l'assestamento, sfuma prima dell'ingresso della successiva
              const cs = f + 0.05, ce = k < 2 ? T0[k + 1] - 0.03 : 0.98;
              const showV = seg(t, cs, cs + 0.02);
              const innP = seg(t, cs, cs + (ce - cs) * 0.7);
              const outP = seg(t, ce - 0.05, ce, E.outQuad);
              // Prima dell'assestamento l'ombra è più alta e sfocata (sensazione di volo), dopo l'assestamento si riduce a ombra di riposo
              const lift = lerp(clamp01(b), 14, 4);
              return (
                <React.Fragment key={k}>
                  <div
                    style={{
                      position: 'absolute',
                      left: PX,
                      top: PY + k * (PH + PG),
                      width: 172,
                      height: PH,
                      borderRadius: PH / 2,
                      background: 'linear-gradient(180deg, #ffffff 0%, #fbfbfa 100%)',
                      border: `0.5px solid ${LINE}`,
                      boxSizing: 'border-box',
                      boxShadow: `inset 0 0.5px 0 rgba(255,255,255,1), ${softShadow(lift, { strength: 0.75 })}`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '0 12px 0 7px',
                      opacity: o,
                      transform: `translateY(${lerp(b, 14, 0).toFixed(2)}px) scale(${lerp(b, 0.94, 1).toFixed(4)})`,
                    }}
                  >
                    <div
                      style={{
                        width: 21,
                        height: 21,
                        borderRadius: 11,
                        background: 'rgba(91,99,211,0.10)',
                        border: '0.5px solid rgba(91,99,211,0.16)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flex: 'none',
                      }}
                    >
                      <Icon k={it.ic} size={12} />
                    </div>
                    <div style={{ font: `600 12.5px/1 ${SANS}`, color: TXT, letterSpacing: '-.012em' }}>{it.n}</div>
                    <div style={{ flex: 1 }} />
                    <div style={{ font: `500 8px/1 ${SANS}`, color: INK3, letterSpacing: '0.02em', fontVariantNumeric: 'tabular-nums' }}>
                      {['92%', '88%', '95%'][k]}
                    </div>
                  </div>
                  <Caption
                    text={it.cap}
                    left={PX + 4}
                    top={PY + k * (PH + PG) + PH + 7}
                    size={11}
                    showV={showV}
                    innP={innP}
                    outP={outP}
                  />
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </DesignStage>
    </AbsoluteFill>
  );
};
