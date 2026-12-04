// tape-scroll-fixed-pointer — nastro che scorre con indice fisso (il mondo si muove, l'ago no: la grandezza del valore = una distanza di spostamento visibile)
//
// Secondo giro di redesign (strumento di precisione in porcellana bianca · grammatica del nastro di velocità avionico):
// - look = porcelain (bianco freddo + blu cobalto). Il protagonista è un nastro graduato verticale che attraversa tutta l'altezza dell'immagine e sfuma uscendo in alto e in basso (una tacca ogni 10, una tacca grande ogni 50 +
//   numeri da 64px), finestra di lettura blu cobalto + tacca dell'indice inchiodate alla linea centrale dell'immagine: nella finestra c'è la lettura bianca da 128px, il nastro scorre da dietro la finestra.
//   Non è più un righello in una scatolina — il nastro stesso è il «mondo» dell'immagine.
// - Narrazione: salita lenta fino al vecchio limite (la linea tratteggiata "Old limit" (140k) si trova subito sopra la finestra, la lettura è compressa e si ferma a 122) → l'upgrade entra in vigore,
//   la linea del vecchio limite si spezza e sfuma → breve richiamo preparatorio → il nastro scatta (picco ~100px/f, motion blur verticale in base alla velocità) → supera 444 →
//   la frenata a molla oscilla indietro fino a 416 → si assesta a 420, il marcatore del nuovo limite (bug triangolare blu cobalto) si ferma esattamente nell'indice.
// - Impaginazione a sinistra: titolino di brand (video-shotcraft · frames / hour) + titolo da 124px "Throughput", dopo l'assestamento sale in blu cobalto la seconda riga "tripled."
//   (la conclusione arriva dopo i dati), poi compare la capsula "▲ 200%" + il riepilogo a spaziatura fissa "140k → 420k".
//
// Tabella dei tempi (30fps, in tutto 150f):
//   0–14    preparazione: palcoscenico, nastro fermo a 60, sale la prima riga del titolo
//   10–48   salita lenta 60→122 (swift: partenza che accelera, rallenta vicino al limite — «tiene botta», la linea del limite si appoggia esattamente sul bordo superiore della finestra di lettura)
//   48–56   ferma sotto il limite; a 52f la linea del vecchio limite si spezza e sfuma (l'upgrade entra in vigore)
//   56–61   preparazione: richiamo 122→117 (anticip)
//   61–83   scatto 117→444 (22f, bezier .55,0,.25,1), il nastro si sfoca in verticale in base alla velocità
//   83–110  frenata a molla: 444→416→420 (~16%, un'oscillazione di ritorno ben visibile), dopo 110f costante bloccata
//   96–124  onda residua: sale "tripled." (98f), esce la capsula (108f), il riepilogo entra in dissolvenza (114f)
//   110–150 hold: avvicinamento lentissimo dell'insieme 1.0→1.025, l'ultimo fotogramma è il poster completo della conclusione
import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame } from 'os-engine';
import { EASE, FONT, SpeedBlur, bezier, mix, ramp, velocity } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND } from '../../_fixtures/Brand';

export const TAPE_SCROLL_FIXED_POINTER_DURATION = 150;

const L = LOOKS.porcelain;
const PXU = 5; // px / unità: una tacca ogni 10 unità = 50px
const CY = 540; // Linea centrale dell'indice (y dello schermo)
const TAPE_X = 1000; // Bordo sinistro del nastro
const TAPE_W = 520;
const TICK_R = TAPE_X + TAPE_W - 40; // Estremità destra delle tacche (si allungano verso sinistra)
const NUM_R = TAPE_X + 310; // Linea di allineamento a destra dei numeri
const WIN_X = TAPE_X - 30; // Finestra di lettura
const WIN_W = 400;
const WIN_H = 150;
const OLD_LIMIT = 140; // Vecchio limite 140k ×3 = nuovo limite 420k (▲200%)
const NEW_LIMIT = 420;

const SPRINT = bezier(0.55, 0, 0.25, 1); // Scatto: accelerazione violenta, frenata lunga
// Molla di ritorno: 444 → 420, oscillazione di ritorno fino a 416 (superamento 4/24 ≈ 17%) → smorzamento ricavato a ritroso
const SET_STIFF = 140;
const SET_DAMP = (() => {
  const lp = Math.log(4 / 24);
  return 2 * (-lp / Math.sqrt(Math.PI * Math.PI + lp * lp)) * Math.sqrt(SET_STIFF);
})();

// Timeline della lettura (funzione pura del fotogramma, tutto con clamp)
const valueAt = (f: number): number => {
  if (f <= 10) return 60;
  if (f <= 48) return mix(60, 122, ramp(f, 10, 38, EASE.swift));
  if (f <= 56) return 122;
  if (f <= 61) return mix(122, 117, ramp(f, 56, 5, EASE.smooth));
  if (f <= 83) return mix(117, 444, SPRINT((f - 61) / 22));
  if (f >= 110) return NEW_LIMIT;
  return mix(444, NEW_LIMIT, spring({ frame: f - 83, fps: 30, config: { stiffness: SET_STIFF, damping: SET_DAMP, mass: 1 } }));
};

export const TapeScrollFixedPointer: React.FC = () => {
  const frame = useCurrentFrame();
  const v = valueAt(frame);
  const vy = velocity((f) => valueAt(f) * PXU, frame); // Velocità del nastro (px/fotogramma)
  const speed = Math.abs(vy);
  const yOf = (u: number) => CY + (v - u) * PXU; // y dello schermo dell'unità u (i numeri grandi stanno in alto)

  // Tacche (si disegnano solo quelle nel campo visivo)
  const ticks: React.ReactNode[] = [];
  const uMin = Math.floor((v - 130) / 10) * 10;
  for (let u = Math.max(0, uMin); u <= v + 130; u += 10) {
    const y = yOf(u);
    const major = u % 50 === 0;
    ticks.push(
      <div key={`t${u}`} style={{
        position: 'absolute', left: TICK_R - (major ? 150 : 70), top: y - (major ? 2 : 1), width: major ? 150 : 70, height: major ? 4 : 2,
        borderRadius: 2, background: major ? L.ink : alpha(L.ink, 0.32),
      }} />,
    );
    if (major) {
      // I numeri sfumano prima di scivolare dietro la finestra di lettura (non spuntano a metà dal bordo della finestra)
      const near = Math.min(1, Math.max(0, (Math.abs(y - CY) - WIN_H / 2 - 36) / 30));
      ticks.push(
        <div key={`n${u}`} style={{ opacity: near,
          position: 'absolute', left: NUM_R - 260, width: 260, top: y - 40, height: 80, lineHeight: '80px', textAlign: 'right',
          ...type(64, 600), letterSpacing: '-0.03em', color: alpha(L.ink, 0.82),
        }}>{u}</div>,
      );
    }
  }

  // Linea del vecchio limite: a 52f si spezza e sfuma (le due metà scivolano ciascuna verso l'esterno)
  const brk = ramp(frame, 52, 14, EASE.out);
  const oldY = yOf(OLD_LIMIT);
  // Bug del nuovo limite: scorre con il nastro, dopo l'assestamento si accende quando il bug coincide con l'indice
  const newY = yOf(NEW_LIMIT);
  const locked = ramp(frame, 104, 10, EASE.out);

  const head = ramp(frame, 0, 20, EASE.snappy);
  const push = 1 + 0.025 * ramp(frame, 90, 60, EASE.smooth);
  const readBlur = Math.min(6, speed * 0.06);
  const chip = ramp(frame, 108, 14, EASE.overshoot);
  const recap = ramp(frame, 114, 16, EASE.out);
  const glowK = Math.min(1, speed / 60); // Bagliore esterno blu cobalto della finestra di lettura durante lo scatto

  return (
    <AbsoluteFill style={{ fontFamily: FONT.sans, overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.68, y: 0.3 }} fill={null} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(4)})`, transformOrigin: '62% 50%' }}>
        {/* ── Livello mondo: il nastro graduato (si muove tutto insieme) ── */}
        <div style={{
          position: 'absolute', left: TAPE_X, top: 0, width: TAPE_W, height: 1080,
          WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)',
          maskImage: 'linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)',
        }}>
          {/* Superficie del nastro: leggero gradiente di bianco + linee sottilissime a destra e a sinistra */}
          <div style={{
            position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${alpha('#ffffff', 0.35)} 0%, ${alpha('#ffffff', 0.85)} 60%, ${alpha('#ffffff', 0.6)} 100%)`,
            borderLeft: `1px solid ${L.line}`, borderRight: `1px solid ${L.line}`,
          }} />
        </div>
        <div style={{
          position: 'absolute', inset: 0,
          WebkitMaskImage: 'linear-gradient(180deg, transparent 2%, #000 24%, #000 76%, transparent 98%)',
          maskImage: 'linear-gradient(180deg, transparent 2%, #000 24%, #000 76%, transparent 98%)',
        }}>
          <SpeedBlur vx={0} vy={vy} amount={0.12} max={12}>
            {ticks}
            {/* Vecchio limite: linea tratteggiata + etichetta, dopo l'upgrade si spezza */}
            {brk < 1 && oldY > -40 && oldY < 1120 && (
              <>
                <div style={{
                  position: 'absolute', left: TAPE_X - 10 - brk * 80, top: oldY - 1.5, width: TAPE_W / 2 + 10, height: 3, opacity: 1 - brk,
                  backgroundImage: `repeating-linear-gradient(90deg, ${L.ink2} 0 14px, transparent 14px 24px)`,
                }} />
                <div style={{
                  position: 'absolute', left: TAPE_X + TAPE_W / 2 + brk * 80, top: oldY - 1.5, width: TAPE_W / 2 - 16, height: 3, opacity: 1 - brk,
                  backgroundImage: `repeating-linear-gradient(90deg, ${L.ink2} 0 14px, transparent 14px 24px)`,
                }} />
                <div style={{
                  position: 'absolute', left: TAPE_X + TAPE_W + 28, top: oldY - 22, opacity: 1 - brk, whiteSpace: 'nowrap',
                  ...type(32, 600, { caps: true }), letterSpacing: '0.1em', color: L.ink2,
                }}>Old limit</div>
              </>
            )}
            {/* Bug del nuovo limite: triangolo blu cobalto, appoggiato al bordo destro delle tacche */}
            {newY > -60 && newY < 1140 && (
              <>
                <svg width={44} height={56} style={{ position: 'absolute', left: TICK_R + 6, top: newY - 28, overflow: 'visible' }}>
                  <path d="M 4 28 L 40 6 L 40 50 Z" fill={L.accent} stroke={L.accent} strokeWidth={6} strokeLinejoin="round" />
                </svg>
                <div style={{
                  position: 'absolute', left: TAPE_X + TAPE_W + 28, top: newY - 22, whiteSpace: 'nowrap',
                  ...type(32, 700, { caps: true }), letterSpacing: '0.1em', color: L.accent,
                  opacity: 0.55 + 0.45 * locked,
                }}>New limit</div>
              </>
            )}
          </SpeedBlur>
        </div>

        {/* ── Livello fisso: finestra di lettura + tacca dell'indice (l'ago non si muove) ── */}
        <div style={{
          position: 'absolute', left: WIN_X, top: CY - WIN_H / 2, width: WIN_W, height: WIN_H, borderRadius: 26,
          background: `linear-gradient(180deg, ${L.accent} 0%, #2448d8 100%)`,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35), 0 24px 50px -16px ${alpha(L.shadow, 0.45)}, 0 4px 10px ${alpha(L.shadow, 0.16)}, 0 0 ${(30 + 50 * glowK).toFixed(1)}px ${alpha(L.accent, 0.18 + 0.32 * glowK)}`,
          overflow: 'hidden', opacity: head,
        }}>
          {/* Lettura nella finestra (durante lo scatto sfocata in verticale in base alla velocità) */}
          <div style={{
            position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end',
            paddingRight: 48, paddingTop: 10, boxSizing: 'border-box', color: L.onAccent, whiteSpace: 'nowrap',
          }}>
            <span style={{ ...type(128, 700), letterSpacing: '-0.04em', lineHeight: '140px', filter: readBlur > 0.4 ? `blur(${readBlur.toFixed(2)}px)` : undefined }}>
              {Math.round(v)}
            </span>
            <span style={{ ...type(48, 600), marginLeft: 10, opacity: 0.75 }}>k</span>
          </div>
          {/* Riflesso sul bordo superiore della finestra */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '45%', background: 'linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0))' }} />
        </div>
        {/* Indice: sottile ago blu cobalto che dal lato destro della finestra di lettura si allunga verso le tacche + triangolo */}
        <div style={{ position: 'absolute', left: WIN_X + WIN_W - 2, top: CY - 2, width: TICK_R - (WIN_X + WIN_W) + 2, height: 4, background: L.accent, opacity: head, borderRadius: 2 }} />
        <svg width={40} height={44} style={{ position: 'absolute', left: WIN_X + WIN_W - 6, top: CY - 22, overflow: 'visible', opacity: head }}>
          <path d="M 2 4 L 30 22 L 2 40 Z" fill={L.accent} stroke={L.accent} strokeWidth={4} strokeLinejoin="round" />
        </svg>
      </div>

      {/* ── Impaginazione a sinistra ── */}
      <div style={{ position: 'absolute', left: 150, top: 300, width: 760 }}>
        <div style={{ ...type(26, 650, { caps: true }), letterSpacing: '0.24em', color: L.accent, opacity: head, display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ width: 36, height: 3, background: L.accent, borderRadius: 2 }} />
          <span><span style={{ fontFamily: BRAND.font, fontWeight: 700, textTransform: 'none', letterSpacing: '0.03em' }}>{BRAND.name}</span> · frames / hour</span>
        </div>
        <div style={{ marginTop: 34, ...type(124, 750), color: L.ink }}>
          <TextReveal text="Throughput" by="word" variant="rise" start={2} each={18} gap={5} />
        </div>
        <div style={{ ...type(124, 750), color: L.accent, height: 130 }}>
          <TextReveal text="tripled." by="char" variant="rise" start={98} each={14} gap={1.6} />
        </div>
        <div style={{ marginTop: 40, height: 60, display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{
            height: 60, padding: '0 24px', borderRadius: 30, display: 'flex', alignItems: 'center', background: alpha(L.accent2, 0.12),
            border: `1px solid ${alpha(L.accent2, 0.35)}`, color: '#00866f', ...type(34, 700), whiteSpace: 'nowrap',
            opacity: Math.min(1, chip * 1.5), transform: `scale(${mix(0.6, 1, chip).toFixed(4)})`, transformOrigin: '0% 50%',
          }}>▲ 200%</div>
          <div style={{ ...type(36, 500, { mono: true }), color: L.ink2, opacity: recap, transform: `translateX(${mix(-16, 0, recap).toFixed(2)}px)`, whiteSpace: 'nowrap' }}>
            140k → 420k
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
