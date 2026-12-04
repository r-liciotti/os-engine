// chip-grid-single-select-blackout — Single Select, lampo grigio di 1 fotogramma e inversione al nero
// Cinque chip di opzione disposti 3+2 al centro entrano con stagger; il cursore clicca: prima si inserisce 1 fotogramma di blocco di pressione grigio, subito dopo 5 fotogrammi di inversione lineare al nero (testo bianco) + rimbalzo leggerissimo 1→1.04→1,
// gli altri chip sfumano al 18% ma con la posizione bloccata; dopo circa 1.5s le opzioni restanti vanno a zero, il chip nero sale restringendosi e torna sulla linea mediana, e sotto sale il prezzo di riepilogo.
//
// Secondo giro di redesign (bianco porcellana · una «decisione» nella pagina di checkout):
// - look = porcelain (bianco freddo · nero blu inchiostro · blu cobalto). Riscritto con impaginazione nativa 1080p (non si ingrandiscono più le coordinate di progetto 480×270):
//   sopratitolo + domanda a 84px «How would you like to pay?», chip solidi alti 96px (testo a 36px, linea sottilissima + highlight interno in alto + due strati di ombra morbida),
//   il corpo principale occupa ~62% della larghezza. Il sopratitolo porta logo + nome di video-shotcraft: è la sua pagina di checkout.
// - I due livelli di stato della selezione recitati separatamente (il punto vitale di questa scheda, parametri invariati): 56f lampo grigio di un solo fotogramma (:active) → 57–62f inversione lineare al nero (:selected, senza easing)
//   + rimbalzo sin 0.04; gli altri chip abbassano solo l'opacità, transform sempre none. Aggiunto un cursore che dal basso a destra segue un arco e lo colpisce, la causalità è più esplicita.
// - Dopo la selezione sotto il chip nero si accende un leggerissimo alone di atterraggio blu cobalto (solo una volta, solo per il protagonista); alla chiusura sale + si riduce a 0.88 + torna sulla linea mediana in orizzontale,
//   l'ombra diventa più scura e più grande con il sollevamento (più staccata da terra).
// - La sezione del risultato diventa un riepilogo in caratteri grandi: prezzo attuale «$34.44» 180px tabular + «/mo», il prezzo originale «$42.00» compare prima e poi viene barrato da una linea e scolorito in grigio,
//   la capsula blu cobalto «Save 18%» esce per ultima con overshoot — il finale è un poster di prezzo completo.
//
// Tabella dei tempi (30fps, in tutto 165f):
//   0–14    la spaziatura del sopratitolo si stringe, la domanda sale parola per parola
//   8–28    i 5 chip salgono con stagger (intervallo 3f, snappy)
//   26–54   lettura della domanda: il cursore entra in quadro dal basso a destra, si sposta con arco swift verso «Annual billing» (la camera si avvicina lentissima dell'1.5%)
//   56      lampo grigio di un solo fotogramma (pressione)
//   57–62   inversione lineare al nero 5f; 57–66 rimbalzo; 57–66 le opzioni restanti scendono al 18% (outQuad), posizione bloccata
//   66–101  hold dello stato selezionato ~1.2s (l'alone di atterraggio respira); il cursore sfuma da 70f
//   101–119 chiusura: le opzioni restanti vanno a zero in 101–110; il chip nero sale / si riduce a 0.88 / torna sulla linea mediana (18f smooth in-out)
//   108–134 riepilogo: sale il prezzo originale → a 118f la barratura → sale il prezzo attuale (rise) → a 128f esce Save 18%
//   134–165 hold di assestamento 31f
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, mix, ramp, softShadow } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const CHIP_GRID_SINGLE_SELECT_BLACKOUT_DURATION = 165;

const L = LOOKS.porcelain;
const INK = '#0b1020'; // obiettivo dell'inversione al nero: nero blu inchiostro (non il puro #000)

const NAMES = ['Annual billing', 'Monthly billing', 'Two-year commitment', 'Student', 'Nonprofit rate'];
const WIDTHS = [346, 364, 476, 236, 330]; // larghezza fissa dei chip (misurata sul testo a 36px + padding interno di 44 a sinistra e a destra) — geometria determinata, nessuna misurazione a runtime
const TI = 0; // voce selezionata
const CHIP_H = 96;
const GAP = 22;
const ROW_Y = [452, 570]; // bordo superiore delle due righe di chip
const FS = 56; // fotogramma del lampo grigio
const COLLAPSE = 101; // inizio della chiusura (~1.5s dopo la selezione)
const COLLAPSE_DUR = 18;
const TARGET_Y = 330; // y del centro del chip nero dopo la chiusura
const TARGET_S = 0.88; // ridotto a 0.88 (il testo resta ≈32px, rispettando il limite minimo del testo ausiliario)

// angolo in alto a sinistra dei chip disposti 3+2 al centro (posizione bloccata per tutta la durata)
const chipPos = (i: number) => {
  const row = i < 3 ? 0 : 1;
  const ids = row === 0 ? [0, 1, 2] : [3, 4];
  const total = ids.reduce((a, k) => a + WIDTHS[k], 0) + GAP * (ids.length - 1);
  let x = (1920 - total) / 2;
  for (const k of ids) {
    if (k === i) break;
    x += WIDTHS[k] + GAP;
  }
  return { x, y: ROW_Y[row] };
};

const lin = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const outQuad = (t: number) => 1 - (1 - t) * (1 - t);
const h2r = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const mixC = (p: number, a: string, b: string) => {
  const A = h2r(a), B = h2r(b), q = Math.max(0, Math.min(1, p));
  return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * q)).join(',')})`;
};

const Cursor: React.FC<{ frame: number }> = ({ frame }) => {
  const p0 = chipPos(TI);
  const tx = p0.x + WIDTHS[TI] * 0.62, ty = p0.y + CHIP_H * 0.58;
  const p = ramp(frame, 26, FS - 2 - 26, EASE.swift);
  const x = mix(1500, tx, p);
  const y = mix(960, ty, p) - Math.sin(Math.PI * p) * 60;
  const press = frame >= FS - 1 && frame < FS + 6 ? 1 - 0.16 * Math.sin((Math.PI * (frame - FS + 1)) / 7) : 1;
  const show = ramp(frame, 24, 8, EASE.out) * (1 - ramp(frame, 70, 12, EASE.out));
  return (
    <svg width={46} height={50} viewBox="0 0 20 22" style={{
      position: 'absolute', left: x, top: y, transform: `scale(${press.toFixed(3)})`, transformOrigin: '4px 2px', opacity: show,
      filter: `drop-shadow(0 3px 5px ${alpha(L.shadow, 0.28)})`,
    }}>
      <path d="M2 1 L2 17 L6.5 13.2 L9.4 20 L12.4 18.7 L9.5 12 L15 11.6 Z" fill={L.ink} stroke="#ffffff" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
};

export const ChipGridSingleSelectBlackout: React.FC = () => {
  const frame = useCurrentFrame();

  // ── i due livelli di stato della selezione ──
  const flash = frame === FS ? 1 : 0; // un solo fotogramma
  const bk = lin(frame, FS + 1, FS + 6); // inversione lineare al nero 5f (volutamente senza easing)
  const pr = lin(frame, FS + 1, FS + 10);
  const pulse = 1 + Math.sin(pr * Math.PI) * 0.04 * (pr > 0 ? 1 : 0);
  const fade = outQuad(lin(frame, FS + 1, FS + 10));
  const gone = outQuad(lin(frame, COLLAPSE, COLLAPSE + 9));
  const lift = ramp(frame, COLLAPSE, COLLAPSE_DUR, EASE.smooth);

  const p0 = chipPos(TI);
  const c0x = p0.x + WIDTHS[TI] / 2, c0y = p0.y + CHIP_H / 2;
  const dx = (960 - c0x) * lift, dy = (TARGET_Y - c0y) * lift;

  // camera: avvicinamento lentissimo nella fase di lettura, dopo la chiusura torna a posto
  const cam = 1 + 0.015 * ramp(frame, 20, 60, EASE.smooth) - 0.015 * ramp(frame, COLLAPSE, 30, EASE.smooth);

  // la domanda cede il posto con la chiusura (sale e sfuma), lasciando il palcoscenico al risultato
  const titleOut = ramp(frame, COLLAPSE - 4, 16, EASE.exit);

  // ── riepilogo ──
  const oldIn = ramp(frame, 108, 14, EASE.snappy);
  const strike = ramp(frame, 118, 8, EASE.swift);
  const saveIn = ramp(frame, 128, 14, EASE.overshoot);

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden', fontFamily: FONT.sans }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.12 }} fill={null} />

      <AbsoluteFill style={{ transform: `scale(${cam.toFixed(4)})`, transformOrigin: '50% 50%' }}>
        {/* sopratitolo + domanda */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 168, textAlign: 'center', opacity: 1 - titleOut, transform: `translateY(${(-30 * titleOut).toFixed(2)}px)` }}>
          {/* sopratitolo: logo + nome del marchio in minuscolo (non segue l'animazione della spaziatura) + etichetta caps (spaziatura che si stringe) */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, opacity: ramp(frame, 0, 10, EASE.out) }}>
            <ShotcraftMark size={32} tone="light" />
            <span style={{ ...type(26, 680), letterSpacing: '0.01em', color: L.ink }}>{BRAND.name}</span>
            <span style={{
              ...type(22, 650, { caps: true }), color: L.accent,
              letterSpacing: `${(0.24 + 0.3 * (1 - ramp(frame, 0, 18, EASE.snappy))).toFixed(3)}em`,
            }}>· Billing cycle</span>
          </div>
          <div style={{ marginTop: 22 }}>
            <TextReveal text="How would you like to pay?" by="word" variant="rise" start={3} each={16} gap={2.5}
              style={{ ...type(84, 700), color: L.ink }} />
          </div>
        </div>

        {/* chip */}
        {NAMES.map((n, i) => {
          const { x, y } = chipPos(i);
          const inP = ramp(frame, 8 + i * 3, 16, EASE.snappy);
          const sel = i === TI;
          if (!sel) {
            const op = inP * mix(1, 0.18, fade) * (1 - gone);
            return (
              <div key={i} style={{
                position: 'absolute', left: x, top: y + (1 - inP) * 30, width: WIDTHS[i], height: CHIP_H, boxSizing: 'border-box',
                borderRadius: CHIP_H / 2, background: `linear-gradient(180deg, #ffffff, ${L.surface2})`,
                border: `1px solid ${L.line}`, boxShadow: `inset 0 1px 0 #ffffff, ${softShadow(6, { color: L.shadow, strength: 1.1 })}`,
                display: 'grid', placeItems: 'center', opacity: op, transform: 'none',
                ...type(36, 560), color: L.ink,
              }}>{n}</div>
            );
          }
          const elev = 6 + 10 * bk + 26 * lift;
          return (
            <div key={i} style={{
              position: 'absolute', left: x, top: y + (1 - inP) * 30, width: WIDTHS[i], height: CHIP_H, opacity: inP,
              transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${(pulse * mix(1, TARGET_S, lift)).toFixed(4)})`,
            }}>
              {/* alone di atterraggio: si accende sotto il chip dopo la selezione, solo una volta per il protagonista */}
              <div style={{
                position: 'absolute', left: -120, right: -120, top: CHIP_H * 0.35, height: CHIP_H * 1.3,
                background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.accent, 0.2 * bk * (1 - 0.5 * lift))} 0%, transparent 70%)`,
                filter: 'blur(6px)',
              }} />
              <div style={{
                position: 'absolute', inset: 0, boxSizing: 'border-box', borderRadius: CHIP_H / 2, overflow: 'hidden',
                background: bk > 0 ? `linear-gradient(180deg, ${mixC(bk, '#ffffff', '#1d2438')}, ${mixC(bk, '#f3f6fb', INK)})` : `linear-gradient(180deg, #ffffff, ${L.surface2})`,
                border: `1px solid ${bk > 0 ? alpha(INK, 0.1 + 0.9 * bk) : L.line}`,
                boxShadow: `inset 0 1px 0 ${alpha('#ffffff', 1 - 0.85 * bk)}, ${softShadow(elev, { color: L.shadow, strength: 1.1 + 0.9 * bk })}`,
                display: 'grid', placeItems: 'center', ...type(36, 600), color: mixC(bk, L.ink, '#ffffff'),
              }}>
                {/* blocco di pressione grigio: 1 fotogramma */}
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(120,128,146,0.5)', opacity: flash }} />
                <span style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14 }}>
                  <svg width={30} height={30} viewBox="0 0 18 18" style={{ marginLeft: -12 * bk, width: 30 * bk, opacity: bk }}>
                    <path d="M3.5 9.5 L7.3 13 L14.5 5" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {n}
                </span>
              </div>
            </div>
          );
        })}

        {/* ── riepilogo: prezzo originale barrato → prezzo attuale → Save 18% ── */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 452, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 44 }}>
          {/* nascosto prima della partenza: la cima dei caratteri del «$42.00» non ancora salito (la punta del $, il bordo superiore delle cifre) lascerebbe affiorare alcune sottili tracce dal fondo della cornice di maschera da 82px, sovrapposte al lato sinistro del chip della seconda riga */}
          <div style={{ height: 82, overflow: 'hidden', marginBottom: 0, opacity: frame >= 108 ? 1 : 0 }}>
            <div style={{ position: 'relative', transform: `translateY(${((1 - oldIn) * 110).toFixed(1)}%)`, ...type(60, 500), color: mixC(strike, L.ink2, L.ink3) }}>
              $42.00
              <div style={{
                position: 'absolute', left: -4, top: '54%', height: 4, borderRadius: 2, background: L.ink3,
                width: `calc(${(strike * 100).toFixed(1)}% + ${(8 * strike).toFixed(1)}px)`,
              }} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <TextReveal text="$34.44" by="char" variant="rise" start={116} each={14} gap={1.2}
              style={{ ...type(180, 750), letterSpacing: '-0.05em', color: L.ink }} />
            <span style={{ ...type(48, 500), color: L.ink2, opacity: ramp(frame, 124, 10, EASE.out) }}>/mo</span>
          </div>
        </div>
        <div style={{
          position: 'absolute', left: 0, right: 0, top: 690, display: 'flex', justifyContent: 'center',
        }}>
          <div style={{
            padding: '12px 26px', borderRadius: 99, background: L.accent, color: L.onAccent, ...type(32, 650),
            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.3), 0 10px 26px -10px ${alpha(L.accent, 0.8)}`,
            opacity: Math.min(1, saveIn * 1.5), transform: `translateY(${((1 - saveIn) * 16).toFixed(2)}px) scale(${(0.8 + 0.2 * saveIn).toFixed(3)})`,
          }}>Save 18% · billed $413.28 yearly</div>
        </div>

        <Cursor frame={frame} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
