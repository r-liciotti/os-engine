// hit-counter conteggio della combo: tre card di funzione si schiantano una dopo l'altra negli slot, ogni colpo a segno = hold frame globale di 2f + il numero di danno nel punto di caduta sale e sfuma
// + in alto a destra il numero combo ×N che salta (impulso / inclinazione / dimensione del carattere in escalation). Combinazione: hitstop + damage-number-pop + combo-counter.
//
// Seconda rielaborazione (poster arcade blu cobalto · giorno dell'aggiornamento dello strumento di build):
// - look = custom «cobalt arcade»: campo di blu cobalto ad alta saturazione a tutta pagina (non una scena scura blu marino) + card bianche + giallo arcade.
//   Il linguaggio dell'UI delle combo dei picchiaduro è preso direttamente per raccontare la «combo di funzioni»: i numeri di danno sono gialli in corsivo con peso 900 + ombra netta (ombra sfalsata in stile fumetto),
//   il contatore è un «×N» corsivo da 150→210px, sotto una barra di calore a tre tacche che si accende tacca per tacca.
// - Contenuto: tre capacità di video-shotcraft, il «danno» di ogni colpo = il tempo di produzione risparmiato per fare un video promozionale (−2 h / −1 day / −3 days, valori indicativi),
//   dopo i tre colpi la riga di chiusura «Up to a week back on every promo.» — la battuta da videogioco atterra su un beneficio reale.
// - L'hold frame è globale: scorrimento delle righe oblique dello sfondo, polvere fluttuante, card, effetti sono tutti pilotati dallo stesso tempo remap t, al colpo l'intera immagine si congela insieme per 2f;
//   solo il flash bianco sulla superficie della card e l'illuminazione dello slot usano il fotogramma reale (devono accadere anche durante il congelamento).
// - Contatto con il suolo: la card si allunga in verticale in base alla velocità + motion blur → al contatto si schiaccia e rimbalza (ricaduta esponenziale) → anello d'urto bianco che si espande + scintille gialle che schizzano in otto direzioni + il fondo dello slot si illumina.
//
// Tabella dei tempi (tempo di animazione t, 30fps; fotogramma reale = t + fotogrammi già congelati):
//   0–22    si stabilisce: campo blu cobalto, tre slot tratteggiati (01/02/03), sopratitolo, contatore ×0 scuro
//   20/48/76 → 30/58/86  le tre card si schiantano ciascuna in 10f con ease-in(quad) (battito uniforme della combo con intervallo di 28f)
//   a ogni colpo   hold frame globale di 2f; il numero di danno colpisce sulla card con scale 1.45→1 + sale di 150px fino a uscire dal bordo, dopo 4f sfuma in 12f; il contatore ricade con exp(−t/2.4)
//   100–124 la riga di chiusura sale parola per parola, «a week» in giallo arcade
//   124–176 hold: scorrimento lentissimo delle righe oblique dello sfondo, poster pulito
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, Grain, SpeedBlur, Vignette, bezier, mix, ramp } from '../../_fixtures/Polish';
import { TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const HIT_COUNTER_DURATION = 176;

// Look personalizzato «cobalt arcade»
const C = {
  bg0: '#1b3fd6', bg1: '#1230b0', bg2: '#0a1d78',
  card: '#f7f8ff', ink: '#0b1240', ink2: '#4a5488', ink3: '#8a93bf',
  hit: '#ffd23f', // Giallo arcade: solo per numeri di danno / contatore / scintille / beneficio chiave
  deep: '#06104a', // Colore dell'ombra netta
};

const HITS_T = [30, 58, 86]; // Istanti dei colpi a segno (tempo di animazione)
const STOP = 2; // Numero di fotogrammi di ogni hold frame
const HITS_REAL = HITS_T.map((h, i) => h + i * STOP); // Fotogramma reale del colpo = fotogramma d'animazione del colpo + fotogrammi già congelati

const SLOT_W = 480;
const SLOT_H = 330;
const SLOT_Y = 446;
const GAP = 60;
const SLOT_XS = [0, 1, 2].map((i) => 960 - (SLOT_W * 3 + GAP * 2) / 2 + i * (SLOT_W + GAP));
const DROP_FROM = -460;
const inQuad = bezier(0.55, 0.085, 0.68, 0.53);

const DMG = ['−2 h', '−1 day', '−3 days'];
const DMG_SIZE = [88, 104, 124]; // I numeri di danno crescono a ogni colpo
const PULSE = [1.3, 1.45, 1.6];
const TILT = [-2, -4, -6];
const COUNTER_SIZE = [140, 166, 196];

const FEATURES = [
  { icon: 'recipe', name: 'Shot recipes', desc: 'Pick a move, not a blank canvas.', note: 'per shot' },
  { icon: 'beat', name: 'Beat-synced cuts', desc: 'Every cut lands on the music.', note: 'per edit' },
  { icon: 'layers', name: '2.5D camera', desc: 'Real pages, filmed in depth.', note: 'per promo' },
];

const Icon: React.FC<{ name: string }> = ({ name }) => {
  const sw = { fill: 'none', stroke: C.bg1, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={34} height={34} viewBox="0 0 24 24">
      {/* Scheda dell'inquadratura */}
      {name === 'recipe' && (
        <>
          <rect x="4" y="3.5" width="16" height="17" rx="2.5" {...sw} />
          <path d="M8 8.5h8M8 12h8M8 15.5h5" {...sw} />
        </>
      )}
      {/* Sul battito: forma d'onda */}
      {name === 'beat' && <path d="M3 12h1.5M7 8.5v7M11 4.5v15M15 8v8M19 10.5v3M21 12h0.5" {...sw} />}
      {/* 2.5D: profondità di campo a strati */}
      {name === 'layers' && (
        <>
          <path d="M3 8.5L12 4l9 4.5-9 4.5-9-4.5z" {...sw} />
          <path d="M3 12.5l9 4.5 9-4.5M3 16.5L12 21l9-4.5" {...sw} />
        </>
      )}
    </svg>
  );
};

// saved = avanzamento (0–1) con cui il beneficio «si posa» nel piè di pagina della card dopo che il numero di danno è volato via
const FeatureCard: React.FC<{ i: number; elev: number; saved: number }> = ({ i, elev, saved }) => {
  const f = FEATURES[i];
  return (
    <div
      style={{
        width: SLOT_W, height: SLOT_H, boxSizing: 'border-box', borderRadius: 26, padding: '34px 38px 32px',
        background: `linear-gradient(180deg, #ffffff 0%, ${C.card} 100%)`,
        boxShadow: `inset 0 1px 0 #fff, 0 ${(2 + elev * 0.4).toFixed(1)}px ${(4 + elev * 0.6).toFixed(1)}px ${alpha(C.deep, 0.25)}, 0 ${(10 + elev * 0.8).toFixed(1)}px ${(30 + elev * 1.4).toFixed(1)}px -8px ${alpha(C.deep, 0.5)}`,
        display: 'flex', flexDirection: 'column', fontFamily: FONT.sans, color: C.ink,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ width: 62, height: 62, borderRadius: 18, background: alpha(C.bg0, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={f.icon} />
        </div>
        <div style={{ marginLeft: 'auto', ...type(26, 600, { mono: true }), color: C.ink3 }}>0{i + 1}</div>
      </div>
      <div style={{ marginTop: 30, ...type(48, 760), letterSpacing: '-0.035em', lineHeight: 1.02 }}>{f.name}</div>
      <div style={{ marginTop: 12, ...type(30, 450), lineHeight: 1.3, color: C.ink2 }}>{f.desc}</div>
      <div
        style={{
          marginTop: 'auto', paddingTop: 18, borderTop: `1px solid ${alpha(C.ink, 0.1)}`, display: 'flex', alignItems: 'baseline',
          opacity: saved, transform: `translateY(${mix(10, 0, saved).toFixed(1)}px)`,
        }}
      >
        <span style={{ ...type(32, 800), fontStyle: 'italic', letterSpacing: '-0.02em', color: C.bg1 }}>{DMG[i]}</span>
        <span style={{ marginLeft: 'auto', ...type(26, 500), color: C.ink3 }}>{f.note}</span>
      </div>
    </div>
  );
};

const dropY = (t: number, hit: number) => mix(DROP_FROM, SLOT_Y, ramp(t, hit - 10, 10, inQuad));

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const HitCounter: React.FC = () => {
  const frame = useCurrentFrame();

  // —— Remap globale dei fotogrammi: da ogni fotogramma reale del colpo si congela per 2f ——
  const remap = (fr: number) => {
    let t = fr;
    for (const h of HITS_REAL) t -= Math.min(Math.max(fr - h, 0), STOP);
    return t;
  };
  const t = remap(frame);
  const count = HITS_T.filter((h) => t >= h).length;

  // —— Contatore ——
  let cScale = 1;
  let cRot = 0;
  let cSize = 130;
  if (count > 0) {
    const i = count - 1;
    const since = t - HITS_T[i];
    cScale = 1 + (PULSE[i] - 1) * Math.exp(-since / 2.4);
    cRot = TILT[i];
    cSize = COUNTER_SIZE[i];
  }
  const stamp = count > 0 ? 1 - ramp(t, HITS_T[count - 1], 7, EASE.out) : 0;

  // Scorrimento delle righe oblique dello sfondo (pilotato da t → si congela insieme durante l'hold frame)
  const stripeShift = t * 2.2;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', fontFamily: FONT.sans, background: `linear-gradient(170deg, ${C.bg0} 0%, ${C.bg1} 55%, ${C.bg2} 100%)` }}>
      {/* Sfondo: luce principale + righe oblique (versione statica delle linee di velocità) + retino */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 60% 55% at 38% 30%, ${alpha('#6f8dff', 0.45)} 0%, ${alpha('#6f8dff', 0)} 70%)` }} />
      <div
        style={{
          position: 'absolute', inset: -200, opacity: 0.1,
          backgroundImage: 'repeating-linear-gradient(-58deg, #ffffff 0px, #ffffff 2px, transparent 2px, transparent 46px)',
          transform: `translateX(${(stripeShift % 54.2).toFixed(2)}px)`,
        }}
      />
      <div
        style={{
          position: 'absolute', inset: 0, opacity: 0.14,
          backgroundImage: `radial-gradient(circle, ${C.deep} 1.4px, transparent 1.6px)`, backgroundSize: '18px 18px',
          WebkitMaskImage: 'linear-gradient(180deg, transparent 40%, #000 100%)', maskImage: 'linear-gradient(180deg, transparent 40%, #000 100%)',
        }}
      />

      {/* Sopratitolo */}
      <div style={{ position: 'absolute', left: 120, top: 104, display: 'flex', alignItems: 'center', gap: 18, opacity: ramp(frame, 0, 14, EASE.out) }}>
        <ShotcraftMark size={52} tone="dark" />
        <div style={{ ...type(34, 760), color: '#fff', letterSpacing: '-0.02em' }}>{BRAND.name}</div>
        <div style={{ ...type(24, 650, { caps: true }), color: alpha('#ffffff', 0.62), letterSpacing: '0.24em', marginLeft: 8 }}>What’s new</div>
      </div>

      {/* Slot: tratteggio + grande numero d'ordine, già in fase di costruzione si stabilisce l'attesa */}
      {SLOT_XS.map((x, i) => {
        const near = ramp(t, HITS_T[i] - 10, 10, inQuad);
        const df = frame - HITS_REAL[i];
        const glowA = df >= 0 ? Math.exp(-df / 6) : 0; // Illuminazione del fondo dello slot (fotogramma reale)
        return (
          <React.Fragment key={`slot-${i}`}>
            <div
              style={{
                position: 'absolute', left: x, top: SLOT_Y, width: SLOT_W, height: SLOT_H, borderRadius: 26, boxSizing: 'border-box',
                border: `2px dashed ${alpha('#ffffff', 0.28)}`, background: alpha(C.deep, 0.16),
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                ...type(120, 800), color: alpha('#ffffff', 0.1), letterSpacing: '-0.04em',
              }}
            >
              0{i + 1}
            </div>
            {near > 0 && t < HITS_T[i] && (
              <div
                style={{
                  position: 'absolute', left: x + 40 - (1 - near) * 40, top: SLOT_Y + 50, width: SLOT_W - 80 + (1 - near) * 80, height: SLOT_H - 40,
                  borderRadius: 30, background: C.deep, filter: `blur(${mix(44, 16, near).toFixed(1)}px)`, opacity: mix(0.05, 0.5, near),
                }}
              />
            )}
            {glowA > 0.02 && (
              <div
                style={{
                  position: 'absolute', left: x - 120, top: SLOT_Y + SLOT_H - 80, width: SLOT_W + 240, height: 200, borderRadius: '50%',
                  background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(C.hit, 0.45 * glowA)} 0%, ${alpha(C.hit, 0)} 70%)`,
                }}
              />
            )}
          </React.Fragment>
        );
      })}

      {/* Tre card di funzione */}
      {HITS_T.map((hit, i) => {
        if (t < hit - 10) return null;
        const y = dropY(t, hit);
        const vy = t < hit ? dropY(t + 0.5, hit) - dropY(t - 0.5, hit) : 0;
        const speed = Math.min(1, vy / 200);
        const s = t - hit;
        const squash = s >= 0 ? 0.07 * Math.exp(-s / 1.6) : 0;
        const sy = 1 + speed * 0.06 - squash;
        const sx = 1 - speed * 0.025 + squash * 0.5;
        const elev = s >= 0 ? 6 : mix(6, 60, (SLOT_Y - y) / (SLOT_Y - DROP_FROM));
        const df = frame - HITS_REAL[i];
        const flash = df >= 0 && df < STOP + 4 ? (df < STOP ? 0.7 : 0.7 * (1 - (df - STOP + 1) / 5)) : 0;
        return (
          <SpeedBlur key={`card-${i}`} vx={0} vy={vy} amount={0.12} max={24}>
            <div style={{ position: 'absolute', left: SLOT_XS[i], top: y, transform: `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`, transformOrigin: 'bottom center' }}>
              <FeatureCard i={i} elev={elev} saved={ramp(t, hit + 12, 12, EASE.snappy)} />
              {flash > 0 && <div style={{ position: 'absolute', inset: 0, borderRadius: 26, background: '#ffffff', opacity: flash }} />}
            </div>
          </SpeedBlur>
        );
      })}

      {/* Urto al contatto con il suolo: anello d'urto bianco + scintille gialle in otto direzioni (pilotato da t, si congela durante l'hold frame) */}
      {HITS_T.map((hit, i) => {
        const s = t - hit;
        if (s < 0 || s > 16) return null;
        const ring = ramp(t, hit, 14, EASE.out);
        const grow = mix(0, 46 + i * 10, ring);
        const x0 = SLOT_XS[i];
        const cx = x0 + SLOT_W / 2;
        const cy = SLOT_Y + SLOT_H / 2;
        const burst = ramp(t, hit, 12, EASE.snappy);
        const n = 10 + i * 3; // Le scintille aumentano a ogni colpo
        return (
          <React.Fragment key={`fx-${i}`}>
            <div
              style={{
                position: 'absolute', left: x0 - grow, top: SLOT_Y - grow * 0.7, width: SLOT_W + grow * 2, height: SLOT_H + grow * 1.4,
                borderRadius: 26 + grow * 0.6, boxSizing: 'border-box', border: `${mix(5, 1, ring).toFixed(2)}px solid #ffffff`, opacity: (1 - ring) * 0.8,
              }}
            />
            <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
              {Array.from({ length: n }, (_, k) => {
                const ang = (k / n) * Math.PI * 2 + hash(i * 31 + k) * 0.4;
                const rx = SLOT_W * 0.52;
                const ry = SLOT_H * 0.56;
                const r0 = mix(1, 1.08 + hash(k + i * 7) * 0.15, burst);
                const r1 = mix(1.04, 1.3 + hash(k * 3 + i) * 0.35 + i * 0.06, Math.min(1, burst * 1.2));
                return (
                  <line
                    key={k}
                    x1={cx + Math.cos(ang) * rx * r0} y1={cy + Math.sin(ang) * ry * r0}
                    x2={cx + Math.cos(ang) * rx * r1} y2={cy + Math.sin(ang) * ry * r1}
                    stroke={k % 3 === 0 ? '#ffffff' : C.hit} strokeWidth={mix(7, 2, burst)} strokeLinecap="round"
                    opacity={Math.min(1, burst * 6) * (1 - burst)}
                  />
                );
              })}
            </svg>
          </React.Fragment>
        );
      })}

      {/* Numero di danno: corsivo giallo + ombra netta in stile fumetto */}
      {HITS_T.map((hit, i) => {
        const s = t - hit;
        if (s < 0 || s > 17) return null;
        const scale = mix(1.45, 1, ramp(t, hit, 5, EASE.snappy));
        const rise = mix(0, -150, ramp(t, hit, 16, EASE.out));
        const opacity = s < 4 ? 1 : 1 - ramp(t, hit + 4, 12, EASE.swift);
        return (
          <div
            key={`dmg-${i}`}
            style={{
              // Il punto di caduta è nella parte medio-bassa della card (colpisce il bersaglio), sale fino a uscire dal bordo: non contende il posto al contatore in alto a destra
              position: 'absolute', left: SLOT_XS[i] + SLOT_W / 2, top: SLOT_Y + SLOT_H * 0.62 - DMG_SIZE[i] + rise,
              transform: `translateX(-50%) scale(${scale.toFixed(3)}) skewX(-8deg)`, transformOrigin: 'center bottom', opacity,
              ...type(DMG_SIZE[i], 900), fontStyle: 'italic', letterSpacing: '-0.04em', lineHeight: 1, color: C.hit, whiteSpace: 'nowrap',
              textShadow: `6px 6px 0 ${C.deep}`,
            }}
          >
            {DMG[i]}
          </div>
        );
      })}

      {/* Contatore combo in alto a destra */}
      <div
        style={{
          position: 'absolute', right: 120, top: 64, width: 400, height: 280,
          transform: `scale(${cScale.toFixed(4)}) rotate(${cRot}deg)`, transformOrigin: '90% 20%',
          display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
        }}
      >
        <div style={{ ...type(26, 800, { caps: true }), letterSpacing: '0.3em', color: count ? '#ffffff' : alpha('#ffffff', 0.4), fontStyle: 'italic' }}>Combo</div>
        <div
          style={{
            ...type(cSize, 900), fontStyle: 'italic', letterSpacing: '-0.05em', lineHeight: 0.9, whiteSpace: 'nowrap',
            color: count ? C.hit : alpha('#ffffff', 0.22), textShadow: count ? `7px 7px 0 ${C.deep}` : 'none',
            transform: `translateY(${(-stamp * 0.14 * cSize).toFixed(1)}px) skewX(-6deg)`, marginTop: 6,
          }}
        >
          ×{count}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ width: 56, height: 10, borderRadius: 5, background: k < count ? C.hit : alpha('#ffffff', 0.18), boxShadow: k < count ? `3px 3px 0 ${C.deep}` : 'none' }} />
          ))}
        </div>
      </div>

      {/* Chiusura: beneficio reale */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 866, textAlign: 'center' }}>
        <TextReveal
          text="Up to a week back on every promo."
          by="word"
          variant="rise"
          start={HITS_REAL[2] + 14}
          each={18}
          gap={3}
          style={{ ...type(60, 760), letterSpacing: '-0.03em', color: '#ffffff' }}
          unitStyle={(k) => (k === 2 || k === 3 ? { color: C.hit } : {})}
        />
      </div>

      <Vignette strength={0.42} inner={0.45} color={C.deep} />
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
