// sheen-sweep-retry — riflesso di luce su un punto solo (nuovo tentativo con standard alto): su una card protagonista in inchiostro scuro una fascia di luce obliqua passa lentamente una volta sola, tagliata dagli angoli arrotondati, un'incoronazione silenziosa.
//
// Seconda rielaborazione (stand color sabbia caldo · lancio della card membri nero titanio):
// - look = sand (beige · terracotta). Il protagonista passa da una «piccola card PRO su fondo grigio» a una card di metallo nero titanio 900×567 (la card regista di video-shotcraft),
//   la superficie è titanio spazzolato (texture a filamenti orizzontali) + marchio «Jingke» monocromo inciso a laser con wordmark video-shotcraft / titolare / icona contactless + chip oro champagne,
//   con un bordo metallico spesso ottenuto da 8 strati sovrapposti. La card è inclinata in 3D sulla destra (rotateY verso la colonna di testo a sinistra, rotateX leggermente sollevata), a sinistra un titolo in stile editoriale
//   「Cinematic, / by default.」。
// - Il passaggio di luce ha una motivazione fisica: nello stesso periodo in cui la card «si volge lentamente verso la sorgente di luce» (rotateY 21°→14°), la fascia di luce scorre sulla superficie — non è un effetto incollato,
//   ma un riflesso causato dalla rotazione. I quattro vincoli restano: punto singolo (si passa solo sulla card protagonista), taglio con angoli arrotondati, un solo passaggio, nessun layer di effetti luce prima e dopo il passaggio.
// - La fascia di luce ha tre strati: ampia luce morbida (0.14) + stretto nucleo luminoso (0.5) sovrapposti con screen sul nero titanio; dove passa la fascia, texture spazzolata e lettere incise vengono «illuminate»
//   (copia chiara fissata sulla superficie della card, rivelata dalla stessa maschera a 115° che si muove con la fascia), e nello stesso momento la sottile linea del bordo superiore della card si illumina per un attimo.
// - Spazio: luce principale in alto a sinistra dello Stage + pavimento color sabbia; sotto la card due strati di ombra morbida (ombra di contatto + ombra lontana) che si stringono con l'altezza d'ingresso, non dentro il layer 3D.
//
// Tabella dei tempi (30fps, in tutto 150f):
//   0–36    ingresso della card: sale da 120px sotto + ruota a 21° (spring damping 24, lusso lento, pesante, senza rimbalzo); l'ombra si stringe con 4f di ritardo
//   6–44    colonna sinistra: la spaziatura del sopratitolo si stringe → le due righe del titolo salgono da sotto la linea (intervallo 7f) → il testo del corpo sfuma salendo
//   44–58   hold: la card sta ferma, lo spettatore prima vede bene la superficie
//   58–90   azione principale: la card si volge verso la sorgente (smooth in-out, fino a 96f) + la fascia di luce passa una volta (32f, swift)
//   92–108  onda residua: la capsula CTA sale
//   108–150 hold: la card deriva lentissimamente (rotateY ancora di 1°, chiusura con ease-out), la coda è un poster pulito
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, springAt, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const SHEEN_SWEEP_RETRY_DURATION = 150;

const L = LOOKS.sand;

const W = 900;
const H = 567; // Proporzione della carta ISO 1.586
const R = 38;
const CX = 1262; // Centro della card
const CY = 520;

const SWEEP_START = 58;
const SWEEP_END = 90;
const TURN_END = 96;

const ENGRAVE = '#57534d'; // Incisione: grigio caldo due livelli più chiaro del fondo nero titanio (il wordmark si legge anche da fermo)
const LIT = '#efe6d8'; // Riflesso dell'incisione sotto la fascia di luce: bianco caldo

// Titanio spazzolato: texture a filamenti orizzontali (due gruppi con periodi diversi sovrapposti per dare irregolarità)
const BRUSH =
  'repeating-linear-gradient(180deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 3px),' +
  'repeating-linear-gradient(180deg, rgba(0,0,0,0.25) 0px, rgba(0,0,0,0.25) 1px, transparent 1px, transparent 7px)';

// Marchio inciso: l'incisione laser per specifica usa la versione monocroma (riquadro di inquadratura e taglio obliquo dello stesso colore), il marchio stesso non ha bagliore / ombra
const Mark: React.FC<{ color: string; size?: number }> = ({ color, size = 66 }) => (
  <ShotcraftMark size={size} frameColor={color} cutColor={color} />
);

const Contactless: React.FC<{ color: string }> = ({ color }) => (
  <svg width={46} height={46} viewBox="0 0 24 24" style={{ display: 'block' }}>
    {[4.5, 8, 11.5].map((r, i) => (
      <path key={i} d={`M${6 + i * 3.2} ${12 - r * 0.7}a${r} ${r} 0 0 1 0 ${r * 1.4}`} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    ))}
  </svg>
);

// Contenuto della superficie della card (strato di incisione): tone = colore del testo; lit = versione chiara sotto la fascia di luce (cambia solo colore e ombra)
const Face: React.FC<{ tone: string; lit?: boolean }> = ({ tone, lit }) => {
  // Effetto di incisione: 1px chiaro sul bordo inferiore, 1px scuro sul bordo superiore (la scanalatura incisa); la versione chiara passa a luminosa
  const etch = lit ? `0 0 14px ${alpha(LIT, 0.5)}` : '0 1px 0 rgba(255,255,255,0.10), 0 -1px 0 rgba(0,0,0,0.6)';
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '52px 60px 50px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', color: tone }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Mark color={tone} />
        <div style={{ ...type(42, 620), fontFamily: BRAND.font, letterSpacing: '0.01em', textShadow: etch }}>{BRAND.name}</div>
        <div style={{ marginLeft: 'auto', filter: lit ? `drop-shadow(0 0 8px ${alpha(LIT, 0.5)})` : undefined }}>
          <Contactless color={tone} />
        </div>
      </div>
      <div style={{ flex: 1 }} />
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
        <div>
          <div style={{ ...type(22, 600, { caps: true }), letterSpacing: '0.3em', opacity: 0.8, textShadow: etch }}>Director</div>
          <div style={{ ...type(36, 500, { mono: true }), letterSpacing: '0.16em', marginTop: 12, textShadow: etch }}>A. MORENO</div>
        </div>
        <div style={{ marginLeft: 'auto', ...type(30, 700, { caps: true }), letterSpacing: '0.34em', textShadow: etch }}>Studio</div>
      </div>
    </div>
  );
};

// Chip oro champagne: metallo spazzolato + linee di divisione dei contatti
const Chip: React.FC = () => (
  <div
    style={{
      position: 'absolute', left: 60, top: 212, width: 116, height: 88, borderRadius: 16, overflow: 'hidden',
      background: 'linear-gradient(135deg, #e9d3a6 0%, #b8955c 42%, #8c6a39 70%, #d9bd86 100%)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -1px 0 rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.5)',
    }}
  >
    <svg width={116} height={88} viewBox="0 0 116 88" style={{ position: 'absolute', inset: 0 }}>
      <g stroke="rgba(70,48,18,0.55)" strokeWidth={1.4} fill="none">
        <path d="M0 30H38M0 58H38M78 30H116M78 58H116M38 0V88M78 0V88" />
        <rect x={38} y={22} width={40} height={44} rx={9} />
      </g>
    </svg>
  </div>
);

export const SheenSweepRetry: React.FC = () => {
  const frame = useCurrentFrame();

  // —— Ingresso della card: spring lenta, senza rimbalzo ——
  const enter = springAt(frame, 0, { damping: 24, stiffness: 70, mass: 1.1 });
  const shadowIn = springAt(frame, 4, { damping: 24, stiffness: 70, mass: 1.1 }); // Ombra con 4f di ritardo
  // —— Volgersi verso la sorgente di luce: nello stesso tratto del passaggio di luce ——
  const turn = ramp(frame, SWEEP_START - 4, TURN_END - SWEEP_START + 4, EASE.smooth);
  const drift = ramp(frame, TURN_END, 150 - TURN_END, EASE.out);
  const rotY = mix(36, 21, enter) - 7 * turn - 1.5 * drift;
  const rotX = mix(16, 9, enter) - 1.5 * turn;
  const lift = mix(120, 0, enter) - 6 * drift;
  const scale = mix(0.94, 1, enter);
  const appear = ramp(frame, 0, 8, EASE.out);

  // —— Passaggio di luce: una sola volta, montato in modo condizionale ——
  const sweepOn = frame >= SWEEP_START && frame <= SWEEP_END;
  const p = ramp(frame, SWEEP_START, SWEEP_END - SWEEP_START, EASE.swift);
  // Il centro della fascia di luce va da 0.45W fuori a sinistra della card a 0.45W fuori a destra; maschera/larghezza della fascia 2W, centro al 50%
  const bandC = mix(-0.45 * W, 1.45 * W, p);
  const bandX = bandC - W;
  const bandMask = `linear-gradient(115deg, transparent 38%, #000 50%, transparent 62%)`;
  const topX = bandC + ((H / 2) * Math.cos((65 * Math.PI) / 180)) / Math.sin((115 * Math.PI) / 180);

  const cta = ramp(frame, 92, 16, EASE.snappy);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', fontFamily: FONT.sans }}>
      <Stage look={L} keyLight={{ x: 0.3, y: 0.08 }} fill={{ x: 0.9, y: 0.95 }} horizon={0.86} intensity={1}>
        {/* Pavimento dello stand: piano del tavolo leggermente scurito nell'ultimo 1/4 + in lontananza un morbido bordo del tavolo */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 820, bottom: 0, background: `linear-gradient(180deg, ${alpha(L.shadow, 0)} 0%, ${alpha(L.shadow, 0.08)} 100%)` }} />
      </Stage>

      {/* Ombra sotto la card: ombra di contatto (piccola e nitida) + ombra lontana (grande e sfocata), si stringe con l'altezza d'ingresso */}
      <div
        style={{
          position: 'absolute', left: CX - W * 0.42 + 40, top: CY + H * 0.44 + mix(60, 0, shadowIn), width: W * 0.84, height: 70,
          borderRadius: '50%', background: alpha(L.shadow, mix(0.08, 0.34, shadowIn)), filter: 'blur(26px)', opacity: appear,
        }}
      />
      <div
        style={{
          position: 'absolute', left: CX - W * 0.5 + 90, top: CY + H * 0.3, width: W, height: 220,
          borderRadius: '50%', background: alpha(L.shadow, mix(0.05, 0.2, shadowIn)), filter: 'blur(70px)', opacity: appear,
        }}
      />

      {/* Card protagonista: inclinata in 3D */}
      <div style={{ position: 'absolute', inset: 0, perspective: 2400, perspectiveOrigin: `${CX}px ${CY - 120}px` }}>
        <div
          style={{
            position: 'absolute', left: CX - W / 2, top: CY - H / 2, width: W, height: H, opacity: appear,
            transformStyle: 'preserve-3d',
            transform: `translateY(${lift.toFixed(2)}px) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) scale(${scale.toFixed(4)})`,
          }}
        >
          {/* Bordo metallico spesso: 8 strati sovrapposti danno circa 6px di spessore, più indietro più scuro */}
          {Array.from({ length: 8 }, (_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute', inset: 0, borderRadius: R,
                transform: `translateZ(${(-(i + 1) * 0.8).toFixed(1)}px)`,
                background: i < 2 ? '#8d877e' : mix(0, 1, i / 7) > 0.5 ? '#2a2826' : '#5c5852',
              }}
            />
          ))}
          {/* Faccia anteriore */}
          <div
            style={{
              position: 'absolute', inset: 0, borderRadius: R, overflow: 'hidden', // Taglio con angoli arrotondati: ogni luce viene tagliata dal bordo della card
              background: 'linear-gradient(140deg, #2d2b29 0%, #1b1a19 42%, #121110 72%, #1d1c1a 100%)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08), inset 0 1.5px 0 rgba(255,255,255,0.16)',
            }}
          >
            <div style={{ position: 'absolute', inset: 0, backgroundImage: BRUSH, opacity: 0.6 }} />
            {/* Illuminazione statica: nella direzione della luce principale in alto a sinistra */}
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 90% at 12% 0%, rgba(255,240,220,0.09) 0%, rgba(255,240,220,0) 62%)' }} />
            <Chip />
            <Face tone={ENGRAVE} />

            {sweepOn && (
              <>
                {/* Sotto la fascia di luce: la texture spazzolata viene illuminata (fissata sulla superficie della card, la maschera segue la fascia) */}
                <div
                  style={{
                    position: 'absolute', inset: 0, backgroundImage: BRUSH.replace(/0\.05\)/g, '0.22)'), mixBlendMode: 'screen',
                    WebkitMaskImage: bandMask, maskImage: bandMask, WebkitMaskSize: `${2 * W}px 100%`, maskSize: `${2 * W}px 100%`,
                    WebkitMaskPosition: `${bandX.toFixed(1)}px 0`, maskPosition: `${bandX.toFixed(1)}px 0`,
                    WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                  }}
                />
                {/* Sotto la fascia di luce: riflesso delle lettere incise */}
                <div
                  style={{
                    position: 'absolute', inset: 0,
                    WebkitMaskImage: bandMask, maskImage: bandMask, WebkitMaskSize: `${2 * W}px 100%`, maskSize: `${2 * W}px 100%`,
                    WebkitMaskPosition: `${bandX.toFixed(1)}px 0`, maskPosition: `${bandX.toFixed(1)}px 0`,
                    WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                  }}
                >
                  <Face tone={LIT} lit />
                </div>
                {/* Ampia luce morbida + stretto nucleo luminoso: sovrapposti con screen sul nero titanio */}
                <div
                  style={{
                    position: 'absolute', top: 0, left: bandX, width: 2 * W, height: H, mixBlendMode: 'screen', pointerEvents: 'none',
                    background:
                      'linear-gradient(115deg, transparent 36%, rgba(255,244,228,0.06) 43%, rgba(255,244,228,0.14) 47.5%, rgba(255,248,238,0.5) 50%, rgba(255,244,228,0.14) 52.5%, rgba(255,244,228,0.06) 57%, transparent 64%)',
                  }}
                />
                {/* Linea sottile del bordo superiore illuminata */}
                <div
                  style={{
                    position: 'absolute', left: 0, top: 0, right: 0, height: 2,
                    background: `linear-gradient(90deg, transparent ${(topX - 170).toFixed(1)}px, rgba(255,250,240,0.85) ${topX.toFixed(1)}px, transparent ${(topX + 170).toFixed(1)}px)`,
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Colonna sinistra: titolo in stile editoriale */}
      <div style={{ position: 'absolute', left: 150, top: 256, width: 640 }}>
        <div
          style={{
            ...type(24, 700, { caps: true }), color: L.accent, opacity: ramp(frame, 6, 18, EASE.out),
            letterSpacing: `${mix(0.5, 0.28, ramp(frame, 6, 26, EASE.snappy)).toFixed(3)}em`, display: 'flex', alignItems: 'center', gap: 16,
          }}
        >
          <span style={{ width: 10, height: 10, borderRadius: 5, background: L.accent, display: 'inline-block' }} />
          {BRAND.name}
        </div>
        <div style={{ marginTop: 34 }}>
          <TextReveal
            text={'Cinematic,\nby default.'}
            by="line"
            variant="rise"
            start={12}
            each={24}
            gap={7}
            style={{ ...type(118, 760), letterSpacing: '-0.045em', lineHeight: 1.06, color: L.ink }}
          />
        </div>
        <div
          style={{
            marginTop: 40, ...type(34, 450), lineHeight: 1.38, color: L.ink2,
            opacity: ramp(frame, 30, 18, EASE.out), transform: `translateY(${mix(14, 0, ramp(frame, 30, 22, EASE.snappy)).toFixed(1)}px)`,
          }}
        >
          Shot recipe cards for your agent.
          <br />
          From screenshot to showreel.
        </div>
        <div
          style={{
            marginTop: 48, display: 'inline-flex', alignItems: 'center', gap: 14, padding: '18px 30px', borderRadius: 999,
            background: L.ink, color: L.surface, ...type(30, 600),
            boxShadow: `0 10px 26px -10px ${alpha(L.shadow, 0.5)}`,
            opacity: cta, transform: `translateY(${mix(22, 0, cta).toFixed(1)}px)`,
          }}
        >
          Make your first film
          <span style={{ color: '#f0a07c' }}>→</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
