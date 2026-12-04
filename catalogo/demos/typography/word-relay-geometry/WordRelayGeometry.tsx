// word-relay-geometry — staffetta di tre parole di beneficio, ognuna con una geometria che appartiene solo a lei:
//   Faster   — grande cerchio tratteggiato + anello di tacche che ruotano decelerando, un arco a cometa corre lungo l'anello («sta girando» = veloce)
//   Tighter  — tre cerchi a linea continua crescono uno dopo l'altro con trim (differenza di fase 6f), a crescita completa si stringono verso il centro di 40px agganciandosi («incastro» = stretto)
//   Stronger — nessuna geometria; lo sheen metallico scansiona da sinistra a destra, un battito dopo si chiude in bianco puro + bagliore («materiale duro» = forte, il trattamento di promozione della parola della conclusione)
// La vecchia parola si riduce a 0.86 e svanisce perdendo fuoco, la nuova da 1.06 si avvicina togliendo la sfocatura, il contorno arriva per primo, il riempimento entra con una cancellazione a bordo morbido.
//
// Seconda riedizione (graphite · scheda cinematografica):
// - look = graphite (scena buia quasi monocromatica, il bianco per l'accento, l'oro champagne solo per un'ombra di tono caldo nel riflesso dello sheen). La geometria è tutta filetti bianchi + luce morbida,
//   senza colore — «una parola, un mondo» parla con la forma, non con il colore.
// - impaginazione: la parola 230px / 800 con font statico (Helvetica Neue, il contorno non mostra le linee di sovrapposizione interne del font variabile), al centro esatto dell'immagine;
//   la geometria ingrandita a livello di formato dell'immagine (anello tratteggiato r=400, tre cerchi r=230), il testo sovrapposto alla geometria; sotto la parola una riga di frase secondaria da 40px dà la prova di prodotto;
//   in alto a sinistra il contatore mono «01 / 03», in alto a destra il marchio Jingke + marchio video-shotcraft in minuscolo, in basso tre barre di avanzamento (testo di texture a livello di label, non va letto come contenuto).
// - ritmo: i tre battiti avanzano di uguale durata ma dentro ogni battito «ingresso rapido — stabile — uscita decisa»: ingresso 14f snappy, uscita 10f exit;
//   sovrapposizione nel passaggio 6f; dopo la chiusura in bianco del terzo battito hold 26f, l'inquadratura nel suo insieme avanza lentissimamente 1→1.025 (senza tremare).
//
// Tabella dei tempi (30fps, in tutto 180f):
//   0–2     luce di scena + stato iniziale dell'anello tratteggiato (0.4 volte, semitrasparente) già in quadro
//   Frase secondaria: Faster / Stronger a 210px sotto la parola, Tighter cede il bordo inferiore dei tre cerchi e scende a 246px
//   0–22    Faster: l'anello cresce 0.4→1 con snappy, ruota decelerando; 2–16 entra il contorno; 12–30 entra il riempimento con cancellazione; da 18 la frase secondaria
//   52–62   Faster esce (0.86 + perdita di fuoco)
//   56–70   Tighter entra; 58/64/70 i tre cerchi crescono con trim (22f); 66–84 riempimento; 92–106 i tre cerchi si stringono agganciandosi (swift)
//   112–122 Tighter esce
//   116–128 Stronger entra (contorno); 124–148 passa la scansione dello sheen metallico; 146–158 si chiude in bianco puro + un bagliore
//   158–180 hold di assestamento (camera in avanzamento lentissimo)
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, mix, ramp } from '../../_fixtures/Polish';
import { Dust, LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const WORD_RELAY_GEOMETRY_DURATION = 180; // 6000ms @30fps

const L = LOOKS.graphite;
const W = 1920;
const H = 1080;
const CX = W / 2;
const CY = 500; // Il centro visivo è un po' sopra il centro geometrico, per lasciare spazio alla frase secondaria
const WORD_SIZE = 230;
const STATIC_FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const GEO = 'rgba(236,238,244,0.42)'; // Linee della geometria: più scure del testo di un gradino, la gerarchia sta sotto il testo
const GOLD = L.accent2;

type Slot = { word: string; sub: string; in0: number; out0: number | null };
const SLOTS: Slot[] = [
  { word: 'Faster', sub: 'One prompt to a finished promo.', in0: 2, out0: 52 },
  { word: 'Tighter', sub: 'Every cut locked to the beat.', in0: 56, out0: 112 },
  { word: 'Stronger', sub: 'Launch films that feel studio-made.', in0: 116, out0: null },
];

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

// Inviluppo di ingresso e uscita di una parola: ingresso 14f (snappy, 1.06→1 togliendo la sfocatura), uscita 10f (exit, 1→0.86 perdendo fuoco)
const envelope = (f: number, s: Slot) => {
  const tin = ramp(f, s.in0, 14, EASE.snappy);
  const tout = s.out0 === null ? 0 : ramp(f, s.out0, 10, EASE.exit);
  return { tin, tout, alive: f >= s.in0 - 1 && tout < 1 };
};

// ───────────── Faster: anello tratteggiato + anello di tacche + arco a cometa ─────────────
const FasterGeo: React.FC<{ f: number; fade: number }> = ({ f, fade }) => {
  const grow = ramp(f, 0, 22, EASE.snappy);
  const s = mix(0.4, 1, grow);
  // Rotazione: all'ingresso ruota 160° in più e decelera (come un volano che frena), poi ruota lentamente a velocità costante senza mai fermarsi
  const spin = -90 - 160 * (1 - grow) + f * 0.9;
  const spinTicks = 40 * (1 - grow) - f * 0.35; // L'anello di tacche ruota lentamente in senso inverso, il movimento relativo dei due strati fa leggere la «velocità di rotazione»
  const R = 400;
  const RT = 452;
  // Cometa: arco luminoso che corre lungo r=400 (testa luminosa e coda tenue), con velocità angolare molto più alta dell'anello
  const head = -90 + f * 7.5 - 220 * (1 - grow);
  const comet = Array.from({ length: 16 }, (_, k) => {
    const a0 = ((head - k * 4) * Math.PI) / 180;
    const a1 = ((head - (k + 1) * 4) * Math.PI) / 180;
    return { d: `M ${R * Math.cos(a0)} ${R * Math.sin(a0)} A ${R} ${R} 0 0 0 ${R * Math.cos(a1)} ${R * Math.sin(a1)}`, o: (1 - k / 16) ** 1.6 };
  });
  return (
    <g opacity={fade * mix(0.35, 1, grow)} transform={`translate(${CX} ${CY}) scale(${s})`}>
      <circle r={R} fill="none" stroke={GEO} strokeWidth={2} strokeDasharray="10 16" transform={`rotate(${spin})`} />
      <g transform={`rotate(${spinTicks})`}>
        {Array.from({ length: 120 }, (_, k) => {
          const a = (k / 120) * Math.PI * 2;
          const long = k % 10 === 0;
          const r0 = RT - (long ? 18 : 8);
          return (
            <line key={k} x1={r0 * Math.cos(a)} y1={r0 * Math.sin(a)} x2={RT * Math.cos(a)} y2={RT * Math.sin(a)}
              stroke={long ? 'rgba(236,238,244,0.55)' : 'rgba(236,238,244,0.2)'} strokeWidth={long ? 2 : 1.4} />
          );
        })}
      </g>
      <circle r={R - 58} fill="none" stroke="rgba(236,238,244,0.08)" strokeWidth={1.4} />
      <g opacity={grow} style={{ filter: `drop-shadow(0 0 10px ${alpha('#ffffff', 0.6)})` }}>
        {comet.map((c, k) => (
          <path key={k} d={c.d} fill="none" stroke="#ffffff" strokeOpacity={c.o} strokeWidth={4 - k * 0.15} strokeLinecap="round" />
        ))}
      </g>
    </g>
  );
};

// ───────────── Tighter: tre cerchi con crescita trim → chiusura e aggancio ─────────────
const TighterGeo: React.FC<{ f: number; fade: number; outF: number | null }> = ({ f, fade, outF }) => {
  const R = 218;
  const tight = ramp(f, 92, 14, EASE.swift); // A crescita completa si stringono verso il centro
  const gap = mix(340, 300, tight);
  // All'assestamento della chiusura la linea dei cerchi si illumina una volta (il «clic» dell'incastro)
  const click = Math.sin(clamp01((f - 100) / 12) * Math.PI);
  return (
    <g opacity={fade} transform={`translate(${CX} ${CY})`}>
      {[-1, 0, 1].map((k, i) => {
        const grow = ramp(f, 58 + i * 6, 22, EASE.out);
        const back = outF === null ? 0 : ramp(f, outF - 4, 12, EASE.exit);
        const tr = Math.max(0, grow - back);
        const x = k * gap;
        const a = -Math.PI / 2 + tr * Math.PI * 2;
        const tip = tr > 0.001 && grow < 1 ? 1 - clamp01((grow - 0.85) / 0.15) : 0;
        return (
          <g key={k}>
            <circle cx={x} cy={0} r={R} fill="none" stroke={alpha('#ffffff', 0.4 + 0.35 * click)} strokeWidth={2.2}
              pathLength={1} strokeDasharray="1" strokeDashoffset={1 - tr} transform={`rotate(-90 ${x} 0)`} />
            {tip > 0 && (
              <circle cx={x + Math.cos(a) * R} cy={Math.sin(a) * R} r={6} fill="#ffffff" opacity={tip}
                style={{ filter: `drop-shadow(0 0 8px #ffffff) drop-shadow(0 0 22px ${alpha('#ffffff', 0.6)})` }} />
            )}
          </g>
        );
      })}
      {/* Punti di intersezione di due cerchi adiacenti: all'assestamento della chiusura si accendono quattro punti luminosi a rivetto, a dimostrare che «si sono agganciati» */}
      {[-1, 1].flatMap((k) => [-1, 1].map((sy) => {
        const h = Math.sqrt(Math.max(0, R * R - (gap / 2) ** 2));
        const on = ramp(f, 100 + (k + 1) * 1.5 + (sy + 1), 10, EASE.overshoot);
        return (
          <g key={`${k}${sy}`} transform={`translate(${(k * gap) / 2} ${sy * h}) rotate(45) scale(${on})`} opacity={clamp01(on)}>
            <rect x={-6} y={-6} width={12} height={12} fill="#ffffff" style={{ filter: `drop-shadow(0 0 10px ${alpha('#ffffff', 0.8)})` }} />
          </g>
        );
      }))}
    </g>
  );
};

// ───────────── Gruppo di parola (tre strati: contorno / riempimento / sheen) ─────────────
const Word: React.FC<{ f: number; slot: Slot; idx: number }> = ({ f, slot, idx }) => {
  const { tin, tout } = envelope(f, slot);
  const last = idx === SLOTS.length - 1;
  const scale = mix(1.06, 1, tin) * mix(1, 0.86, tout);
  const defocus = (1 - tin) * 10 + tout * 12;
  const fillStart = slot.in0 + 10;
  const fillp = ramp(f, fillStart, 18, EASE.swift);
  // Cancellazione con bordo morbido: fronte ±7%
  const FE = 7;
  const edge = fillp * (100 + FE * 2) - FE;
  const mask = `linear-gradient(90deg, #000 ${(edge - FE).toFixed(2)}%, transparent ${(edge + FE).toFixed(2)}%)`;
  // Stronger: compare lo sheen → scansione di luce → chiusura in bianco
  const sh = ramp(f, 120, 10, EASE.out);
  const sweep = ramp(f, 124, 24, EASE.smooth);
  const white = ramp(f, 146, 12, EASE.out);
  const bloom = Math.sin(clamp01((f - 146) / 22) * Math.PI) * 0.9 + white * 0.35;

  const base: React.CSSProperties = {
    fontFamily: STATIC_FONT, fontSize: WORD_SIZE, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1, whiteSpace: 'nowrap',
    // I tre strati condividono il margine: mask / background-clip disegnano solo dentro il box, senza margine taglierebbero la discendente della g e il margine destro dell'ultima lettera, scoprendo lo strato di contorno
    padding: '0.08em 0.1em 0.28em',
  };
  return (
    <div style={{
      position: 'absolute', left: CX, top: CY, transform: `translate(-50%, ${-0.6 * WORD_SIZE}px) scale(${scale.toFixed(4)})`, transformOrigin: `50% ${0.6 * WORD_SIZE}px`,
      opacity: clamp01(tin * 1.6) * (1 - tout), filter: defocus > 0.05 ? `blur(${defocus.toFixed(2)}px)` : undefined,
    }}>
      <div style={{ position: 'relative' }}>
        <div style={{ ...base, color: 'transparent', WebkitTextStroke: `2px ${alpha('#e9ebf0', 0.55)}`, opacity: last ? 1 - sh * 0.85 : 1 - fillp * 0.8 }}>
          {slot.word}
        </div>
        {last ? (
          <>
            {/* Base metallica: stratificazione cromata verticale (cima luminosa — vita scura — fondo luminoso), fa leggere il «materiale duro» */}
            <div style={{
              ...base, position: 'absolute', inset: 0, color: 'transparent',
              backgroundImage: 'linear-gradient(180deg, #f2f3f6 8%, #b9bdc6 40%, #4a4e57 52%, #8b909a 62%, #e1e3e8 88%)',
              WebkitBackgroundClip: 'text', backgroundClip: 'text', opacity: sh * (1 - white),
            }}>{slot.word}</div>
            {/* Scansione di luce: una stretta banda bianca con tono caldo champagne scansiona da sinistra a destra (una sola volta, per la parola della conclusione, Q4) */}
            <div style={{
              ...base, position: 'absolute', inset: 0, color: 'transparent',
              backgroundImage: `linear-gradient(100deg, transparent 38%, ${alpha(GOLD, 0.7)} 45%, #ffffff 50%, ${alpha(GOLD, 0.7)} 55%, transparent 62%)`,
              backgroundSize: '300% 100%', backgroundPosition: `${mix(100, 0, sweep).toFixed(2)}% 0`,
              WebkitBackgroundClip: 'text', backgroundClip: 'text', opacity: sh * (1 - white) * (sweep > 0 && sweep < 1 ? 1 : 0),
            }}>{slot.word}</div>
            <div style={{
              ...base, position: 'absolute', inset: 0, color: L.ink, opacity: white,
              textShadow: `0 0 ${(30 * bloom).toFixed(1)}px ${alpha('#ffffff', 0.35 * bloom)}, 0 0 ${(90 * bloom).toFixed(1)}px ${alpha('#ffffff', 0.22 * bloom)}`,
            }}>{slot.word}</div>
          </>
        ) : (
          fillp > 0 && (
            <div style={{ ...base, position: 'absolute', inset: 0, color: L.ink, WebkitMaskImage: mask, maskImage: mask }}>{slot.word}</div>
          )
        )}
      </div>
    </div>
  );
};

export const WordRelayGeometry: React.FC = () => {
  const f = useCurrentFrame();
  // Camera: per tutto il tempo avanzamento lentissimo 1→1.025 (smooth, senza scatti di velocità a inizio e fine), dà un po' di respiro alla fase di hold
  const cam = mix(1, 1.025, ramp(f, 0, 180, EASE.smooth));
  const e = SLOTS.map((s) => envelope(f, s));
  const active = f < 56 ? 0 : f < 116 ? 1 : 2;
  // Quando Stronger si chiude in bianco la luce principale si illumina una volta
  const flare = Math.sin(clamp01((f - 146) / 26) * Math.PI);

  return (
    <AbsoluteFill style={{ background: L.bg[2] }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.34 }} fill={{ x: 0.5, y: 1.05 }} intensity={0.62 + flare * 0.3} breathe={0.4}>
        <Dust look={L} count={26} seed={7} drift={0.18} opacity={0.35} />
      </Stage>

      <AbsoluteFill style={{ transform: `scale(${cam.toFixed(4)})`, transformOrigin: `${CX}px ${CY}px` }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {e[0].alive && <FasterGeo f={f} fade={1 - e[0].tout} />}
          {e[1].alive && (
            <g transform={`translate(${CX} ${CY}) scale(${mix(1.04, 1, e[1].tin) * mix(1, 0.9, e[1].tout)}) translate(${-CX} ${-CY})`}>
              <TighterGeo f={f} fade={clamp01(e[1].tin * 2) * (1 - e[1].tout)} outF={SLOTS[1].out0} />
            </g>
          )}
        </svg>

        {/* Fascia di luce d'orizzonte dell'assestamento di Stronger: ai piedi della parola della conclusione una fascia orizzontale di luce bianco-fredda, compare una sola volta */}
        <div style={{
          position: 'absolute', left: CX - 700, width: 1400, top: CY + 158, height: 2,
          background: `linear-gradient(90deg, transparent, ${alpha('#ffffff', 0.7)} 50%, transparent)`,
          opacity: ramp(f, 148, 14, EASE.out) * 0.8, transform: `scaleX(${mix(0.2, 1, ramp(f, 146, 22, EASE.snappy))})`,
          boxShadow: `0 0 24px ${alpha('#ffffff', 0.4)}`,
        }} />

        {SLOTS.map((s, i) => (e[i].alive ? <Word key={s.word} f={f} slot={s} idx={i} /> : null))}

        {/* Frase secondaria: 40px, dopo l'assestamento della parola sale da sotto la linea, esce insieme alla parola */}
        {SLOTS.map((s, i) =>
          e[i].alive ? (
            <div key={`sub${i}`} style={{
              position: 'absolute', left: 0, right: 0, top: CY + (i === 1 ? 246 : 210), textAlign: 'center',
              ...type(40, 450), color: L.ink2, opacity: 1 - e[i].tout,
              filter: e[i].tout > 0.02 ? `blur(${(e[i].tout * 6).toFixed(2)}px)` : undefined,
            }}>
              <TextReveal text={s.sub} by="word" variant="rise" start={s.in0 + (i === 2 ? 34 : 16)} each={16} gap={2.2} />
            </div>
          ) : null,
        )}
      </AbsoluteFill>

      {/* Decorazione della cornice (non segue la camera): in alto a sinistra il contatore, in basso le tre barre di avanzamento — testo di texture a livello di label */}
      <div style={{ position: 'absolute', left: 120, top: 96, fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.18em', color: L.ink3, opacity: ramp(f, 0, 14, EASE.out) }}>
        <span style={{ color: L.ink }}>{`0${active + 1}`}</span> / 03
      </div>
      {/* Firma del marchio in alto a destra: marchio Jingke + marchio in minuscolo (livello label, non ruba la scena alla parola) */}
      <div style={{ position: 'absolute', right: 120, top: 90, display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.1em', color: L.ink3, opacity: ramp(f, 4, 14, EASE.out) }}>
        <ShotcraftMark size={34} tone="dark" />
        {BRAND.name}
      </div>
      <div style={{ position: 'absolute', left: 120, right: 120, bottom: 96, display: 'flex', gap: 24 }}>
        {SLOTS.map((s, i) => {
          const start = s.in0;
          const end = s.out0 ?? 158;
          const p = ramp(f, start, end - start, EASE.linear);
          const on = i === active;
          return (
            <div key={i} style={{ flex: 1 }}>
              <div style={{ height: 2, background: alpha('#ffffff', 0.1), position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', inset: 0, background: on ? L.ink : alpha('#ffffff', 0.45), transform: `scaleX(${p})`, transformOrigin: 'left' }} />
              </div>
              <div style={{ marginTop: 16, fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.18em', textTransform: 'uppercase', color: on ? L.ink : L.ink3, transition: 'none' }}>
                {`0${i + 1}  ${s.word}`}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
