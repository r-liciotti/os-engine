// beat-step-list-theme-cycle (bear 22.3–24.6s) — metronomo a tre canali: la lista di aggettivi sale di una riga a ogni battito,
// la capsula fissa al centro del viewport «afferra» la parola nuova e cambia colore, il colore di fondo dell'intera scena cambia sullo stesso battito; riga / colore / scena bloccati sullo stesso punto di battito.
//
// Seconda rimessa a punto (look = custom «cinque set di cambio d'aspetto su fondo scuro» · il filmato dei preset di tema di video-shotcraft):
// - L'impaginazione diventa una frase: a sinistra «Make it» fermo in carattere sottile (132px / 300) + a destra l'aggettivo (132px) dentro una capsula da 960px,
//   che si legge come "Make it modern → playful → expressive → BOLD → yours.", l'ultimo battito cade sullo slogan.
// - Ogni tema = colore della capsula + colore di fondo della scena + colore del testo sulla capsula + **carattere della parola selezionata** (sans serif / arrotondato / serif corsivo /
//   Futura tutto maiuscolo), che saltano tutti insieme in un battito — il cambio di aspetto si legge come «lo stesso prodotto con più caratteri» e non solo come un cambio di colore.
// - La capsula è una «lente»: fuori dalla capsula c'è la lista uniforme in sans serif bianco spento, dentro la capsula una copia ritagliata della stessa lista (testo scuro + carattere del tema),
//   la parola cambia colore e carattere solo quando supera il bordo della capsula, così durante il salto non si vede la sbavatura «diventa nera prima di entrare nella capsula»; la larghezza della capsula segue
//   la larghezza misurata della parola selezionata (interpolata con lo stesso tInBeat), non è più una lunga striscia mezza vuota.
// - La scena non è a tinta piatta: colore di fondo + grande alone della stessa tinta della capsula (cambia colore con lo stesso orologio) + luce principale bianco freddo in alto a sinistra + vignettatura + grana;
//   la lista attenua opacità / corpo / sfocatura in base alla distanza in righe dal centro del viewport (profondità di campo da rotella), e il salto a inizio battito porta con sé un motion blur verticale.
// - Quarta eco a livello di elemento: il contatore «THEME 03 / 05» in alto a destra e i cinque campioni di colore in basso a sinistra cambiano stato tutti sullo stesso intero di beat.
//
// Tabella dei tempi (30fps, in tutto 140f):
//   0–16    ingresso: «Make it» e la lista salgono da sfocati a nitidi, la capsula si espande in orizzontale (snappy)
//   16–30   preparazione ferma (lentissima spinta di camera 1.0→1.03 per tutto il tempo), lo spettatore capisce che «questa è una lista»
//   30/48/66/84  quattro battiti (BEAT_LEN 18f ≈ 100BPM): salto con ease-out ripido nei primi 6f del battito + squash, gli altri 12f fermi
//   84–96   coda dell'ultimo battito: la riga dello slogan «Your product, in motion.» sale parola per parola
//   96–140  hold: si ferma sul poster finale "Make it yours." giallo / blu marino scuro
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'os-engine';
import { FONT, Grain, SpeedBlur, Vignette, mix, ramp, velocity, EASE } from '../../_fixtures/Polish';
import { SERIF, TextReveal, alpha } from '../../_fixtures/Look';
import { PITCH, ShotcraftWordmark } from '../../_fixtures/Brand';

export const BEAT_STEP_LIST_THEME_CYCLE_DURATION = 140; // preparazione 30f + 4 battiti × 18f + hold 38f dopo l'ultimo battito

const ROW_H = 176;
const FS = 132; // corpo degli aggettivi
const CY = 520; // riga centrale del viewport (leggermente sopra la linea mediana dell'immagine, per lasciare spazio ai campioni di colore / allo slogan in basso)
// due righe di parole non selezionate di cuscinetto sopra e due sotto: all'inizio modern è al centro, l'ultimo battito si ferma su yours. e sotto restano parole di cuscinetto
const WORDS = ['minimal', 'clean', 'modern', 'playful', 'expressive', 'bold', 'yours.', 'timeless', 'quiet'];
const START_IDX = 2; // modern

// punto di battito: ~0.6s a battito = 18 fotogrammi
const BEAT_LEN = 18;
const FIRST_BEAT = 30;
const N_BEATS = 4;
const JUMP = 6; // finestra di salto: primi 6f del battito, gli altri 12f completamente fermi

// impaginazione: «Make it» + capsula, nell'insieme centrati in orizzontale sulla larghezza mediana della capsula; la larghezza della capsula segue la parola selezionata (interpolata con lo stesso orologio)
const PILL_H = 156;
const PAD_L = 64; // margine sinistro dentro la capsula
const PAD_R = 76; // margine destro leggermente più grande (centratura ottica: a destra delle parole in minuscolo c'è lo spazio dell'asta)
const LEAD_W = 470; // larghezza riservata a «Make it»
const GAP = 34;
const MID_PILL = 560;
const LEFT = (1920 - (LEAD_W + GAP + MID_PILL)) / 2; // 428
const PILL_X = LEFT + LEAD_W + GAP; // 932
const WORD_X = PILL_X + PAD_L; // punto di partenza dell'allineamento a sinistra dentro la capsula
const MARGIN = 128; // margine di sicurezza per le informazioni d'angolo

// box tipografico della parola: altezza di tutta la riga, allineata a sinistra, centrata in verticale (condiviso dalla lista esterna e dalla lente della capsula, per garantire che i due livelli coincidano pixel per pixel)
const wordBox: React.CSSProperties = {
  position: 'absolute', top: 0, height: ROW_H, display: 'flex', alignItems: 'center',
  fontSize: FS, lineHeight: 1, letterSpacing: '-0.035em', whiteSpace: 'nowrap', transformOrigin: '0% 50%',
};

// carattere del tema (stack di caratteri di sistema; in Chrome ui-rounded non funziona, l'arrotondato usa Arial Rounded; se il carattere manca si ripiega sul sans serif)
const ROUNDED = `"Arial Rounded MT Bold", "SF Pro Rounded", ${FONT.sans}`;
const GEOMETRIC = `Futura, "Avenir Next", ${FONT.sans}`;

// ink = larghezza misurata della parola selezionata (misurata su fotogrammi 1080p, 132px), larghezza capsula = ink + margini sinistro e destro
type Theme = { name: string; pill: string; bg: string; ink: string; inkW: number; font: React.CSSProperties };
// stato iniziale + quattro battiti; i fondi adiacenti hanno la stessa luminosità e tinta diversa (tutti fondi scuri ≈ L6–9), il colore della capsula e quello di fondo sono coppie chiaro-scuro abbinate
const THEMES: Theme[] = [
  { name: 'Bone', pill: '#ece6da', bg: '#15120f', ink: '#17130f', inkW: 425, font: { fontFamily: FONT.sans, fontWeight: 700 } },
  { name: 'Tangerine', pill: '#ff8a3d', bg: '#1d0e17', ink: '#260e03', inkW: 384, font: { fontFamily: ROUNDED, fontWeight: 700, letterSpacing: '-0.03em' } },
  { name: 'Iris', pill: '#9d8aff', bg: '#0f0d25', ink: '#120b36', inkW: 540, font: { fontFamily: SERIF, fontWeight: 600, fontStyle: 'italic', letterSpacing: '-0.02em' } },
  { name: 'Mint', pill: '#38d690', bg: '#06181a', ink: '#03150d', inkW: 376, font: { fontFamily: GEOMETRIC, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.01em' } },
  { name: 'Sun', pill: '#ffd43b', bg: '#0f1834', ink: '#1a1404', inkW: 352, font: { fontFamily: FONT.sans, fontWeight: 800 } },
];

// salto dentro il battito: ease-out ripido (esponente 3.2), completato in 6 fotogrammi
const snap = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3.2);

const hex = (a: string) => [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
const mixRgb = (a: string, b: string, t: number) => {
  const pa = hex(a);
  const pb = hex(b);
  return pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
};
const css = (c: number[], a = 1) => (a >= 1 ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${a.toFixed(3)})`);
const lighten = (c: number[], k: number) => c.map((v) => Math.round(v + (255 - v) * k));
const darken = (c: number[], k: number) => c.map((v) => Math.round(v * (1 - k)));

// un solo orologio: numero di battiti già scattati + progresso dentro il battito (il salto occupa solo i primi JUMP fotogrammi del battito) — tutti e tre i canali prendono i valori da qui
const clock = (frame: number) => {
  const raw = (frame - FIRST_BEAT) / BEAT_LEN;
  const beat = Math.min(N_BEATS, Math.max(0, Math.floor(raw) + 1));
  const beatStart = FIRST_BEAT + (beat - 1) * BEAT_LEN;
  const tInBeat = beat === 0 ? 1 : snap((frame - beatStart) / JUMP);
  const step = beat === 0 ? 0 : beat - 1 + tInBeat; // quantità di avanzamento continuo
  return { beat, tInBeat, step, sinceBeat: beat === 0 ? 99 : frame - beatStart };
};

export const BeatStepListThemeCycle: React.FC = () => {
  const frame = useCurrentFrame();
  const { beat, tInBeat, step, sinceBeat } = clock(frame);

  // tre canali — 1) la lista sale di una riga
  const listY = -step * ROW_H;
  const vy = velocity((f) => -clock(f).step * ROW_H, frame); // px/fotogramma, alimenta il motion blur

  // 2) capsula / 3) colore di fondo della scena: lo stesso tInBeat, cross-mix canale per canale
  const prev = THEMES[Math.max(0, beat - 1)];
  const now = THEMES[beat];
  const mixT = beat === 0 ? 1 : tInBeat;
  const pill = mixRgb(prev.pill, now.pill, mixT);
  const bg = mixRgb(prev.bg, now.bg, mixT);
  const bgColor = css(bg);
  const pillW = mix(prev.inkW, now.inkW, mixT) + PAD_L + PAD_R;

  // squash all'atterraggio della capsula: verticale 1.14→0.96→1, orizzontale in controfase 0.97→1.01→1 (senso di volume conservato), completato nei primi 6f del battito
  const sy = beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [1.14, 0.96, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const sx = beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [0.97, 1.01, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  // nell'istante della presa la capsula si illumina + l'alone cresce per un attimo, rientro esponenziale in 8f
  const hit = beat === 0 ? 0 : Math.exp(-sinceBeat / 3.2);

  // ingresso (0–16f): la capsula si espande in orizzontale, il testo passa da sfocato a nitido
  const open = ramp(frame, 2, 16, EASE.snappy);
  const listIn = ramp(frame, 4, 18, EASE.out);

  // lentissima spinta di camera per tutto il tempo (1.0→1.03, smooth in partenza e arrivo, nessun salto di velocità)
  const cam = mix(1, 1.03, ramp(frame, 0, BEAT_STEP_LIST_THEME_CYCLE_DURATION, EASE.smooth));

  const listPos = START_IDX + step; // numero di riga continuo corrispondente al centro del viewport

  // coda dell'ultimo battito: lo slogan sale parola per parola
  const LAST = FIRST_BEAT + (N_BEATS - 1) * BEAT_LEN;

  return (
    <AbsoluteFill style={{ background: bgColor, overflow: 'hidden', fontFamily: FONT.sans }}>
      {/* scena: luce principale bianco freddo in alto a sinistra + grande alone della stessa tinta della capsula (cambia colore con lo stesso orologio) */}
      <AbsoluteFill style={{
        background:
          `radial-gradient(ellipse 60% 70% at 62% ${(CY / 1080) * 100}%, ${css(pill, 0.2 + 0.06 * hit)} 0%, ${css(pill, 0.06)} 45%, ${css(pill, 0)} 75%),` +
          `radial-gradient(ellipse 55% 55% at 18% 0%, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 70%)`,
      }} />

      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: `${PILL_X}px ${CY}px` }}>
        {/* lista di parole (livello esterno alla capsula): sans serif uniforme bianco spento, attenuata in base alla distanza in righe; il salto a inizio battito porta un motion blur verticale, sui fotogrammi fermi non si monta alcun filtro */}
        <SpeedBlur vx={0} vy={vy} amount={0.16} max={9}>
          <div style={{
            position: 'absolute', left: 0, right: 0, top: CY - ROW_H / 2 - START_IDX * ROW_H,
            transform: `translateY(${(listY + (1 - listIn) * 40).toFixed(2)}px)`,
          }}>
            {WORDS.map((w, i) => {
              const d = Math.abs(i - listPos); // a quante righe dal centro del viewport (valore continuo)
              const op = Math.max(0, 0.42 - 0.15 * Math.max(0, d - 1)) * listIn;
              const sc = 1 - Math.min(0.14, 0.05 * Math.max(0, d - 0.5));
              const blur = Math.max(0, d - 1.2) * 3.5 + (1 - listIn) * 10;
              return (
                <div key={w} style={{ height: ROW_H, position: 'relative' }}>
                  <span style={{
                    ...wordBox, left: WORD_X, fontFamily: FONT.sans, fontWeight: 700,
                    color: `rgba(255,255,255,${op.toFixed(3)})`,
                    transform: `scale(${sc.toFixed(4)})`,
                    filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
                  }}>{w}</span>
                </div>
              );
            })}
          </div>
        </SpeedBlur>

        {/* capsula fissa al centro = lente: la lista scorre sotto di lei, dentro la capsula c'è una copia ritagliata della stessa lista (testo scuro + carattere del tema di quella parola),
            la parola cambia colore / carattere solo nell'istante in cui supera il bordo della capsula — visivamente «la capsula salta alla riga successiva e afferra la parola nuova» */}
        <div style={{
          position: 'absolute', left: PILL_X, top: CY - PILL_H / 2, width: pillW, height: PILL_H,
          transformOrigin: '0% 50%', transform: `scale(${(sx * mix(0.55, 1, open)).toFixed(4)}, ${sy.toFixed(4)})`,
          opacity: Math.min(1, open * 2.5), borderRadius: PILL_H / 2, overflow: 'hidden',
          background: `linear-gradient(180deg, ${css(lighten(pill, 0.16 + 0.07 * hit))} 0%, ${css(lighten(pill, 0.03 * hit))} 50%, ${css(darken(pill, 0.1))} 100%)`,
          boxShadow: [
            'inset 0 2px 0 rgba(255,255,255,0.5)',
            'inset 0 -3px 8px rgba(0,0,0,0.12)',
            '0 3px 6px rgba(0,0,0,0.35)',
            `0 30px 90px -20px ${css(pill, 0.5 + 0.25 * hit)}`,
            `0 0 ${(40 + 60 * hit).toFixed(1)}px ${css(pill, 0.18 + 0.2 * hit)}`,
          ].join(', '),
        }}>
          <SpeedBlur vx={0} vy={vy} amount={0.16} max={9}>
            <div style={{
              position: 'absolute', left: 0, right: 0, top: PILL_H / 2 - ROW_H / 2 - START_IDX * ROW_H,
              transform: `translateY(${listY.toFixed(2)}px)`,
            }}>
              {WORDS.map((w, i) => {
                const k = i - START_IDX;
                const th = k >= 0 && k < THEMES.length ? THEMES[k] : null;
                return (
                  <div key={w} style={{ height: ROW_H, position: 'relative' }}>
                    <span style={{
                      ...wordBox, left: PAD_L, fontFamily: FONT.sans, fontWeight: 700, ...(th ? th.font : null),
                      color: th ? th.ink : THEMES[0].ink, opacity: Math.min(1, open * 2),
                    }}>{w}</span>
                  </div>
                );
              })}
            </div>
          </SpeedBlur>
          {/* luce sulla parte alta della capsula: un'ampia luce morbida attaccata al bordo superiore, sovrapposta al testo perché il testo sembri «dentro la capsula» */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: PILL_H * 0.45, background: 'linear-gradient(rgba(255,255,255,0.18), rgba(255,255,255,0))', pointerEvents: 'none' }} />
        </div>

        {/* «Make it»: ancora ferma, carattere sottile + allineato a destra, attaccato alla capsula */}
        <div style={{
          position: 'absolute', left: LEFT, width: LEAD_W, top: CY - FS * 0.62, textAlign: 'right',
          fontSize: FS, fontWeight: 300, letterSpacing: '-0.035em', lineHeight: 1.2, color: 'rgba(255,255,255,0.94)',
          whiteSpace: 'nowrap',
        }}>
          <TextReveal text="Make it" by="word" variant="blur" start={2} each={16} gap={4} />
        </div>
      </AbsoluteFill>

      {/* sfumatura sopra e sotto il viewport: il colore è sincronizzato in tempo reale con bgColor, al cambio di scena non si tradisce */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300, background: `linear-gradient(${bgColor} 34%, ${css(bg, 0)})` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 330, background: `linear-gradient(${css(bg, 0)}, ${bgColor} 62%)` }} />

      {/* barra superiore: marchio + contatore del tema (agganciato allo stesso intero di battito, nei primi 6f del battito scorre in verticale di una posizione) */}
      <div style={{ position: 'absolute', left: MARGIN, top: 96, opacity: ramp(frame, 0, 12, EASE.out) }}>
        <ShotcraftWordmark size={30} markScale={1.6} gap={14} tone="dark" />
      </div>
      <div style={{
        position: 'absolute', right: MARGIN, top: 98, display: 'flex', alignItems: 'baseline', gap: 18,
        opacity: ramp(frame, 0, 12, EASE.out), fontVariantNumeric: 'tabular-nums',
      }}>
        <span style={{ fontSize: 24, fontWeight: 600, letterSpacing: '0.16em', color: 'rgba(255,255,255,0.5)' }}>THEME</span>
        <span style={{ display: 'inline-block', height: 38, overflow: 'hidden', fontFamily: FONT.mono, fontSize: 32, fontWeight: 500, color: '#fff' }}>
          <span style={{ display: 'block', transform: `translateY(${(-(beat - 1 + (beat === 0 ? 1 : tInBeat)) * 38).toFixed(2)}px)` }}>
            {THEMES.map((_, k) => <span key={k} style={{ display: 'block', height: 38, lineHeight: '38px' }}>{String(k + 1).padStart(2, '0')}</span>)}
          </span>
        </span>
        <span style={{ fontFamily: FONT.mono, fontSize: 32, color: 'rgba(255,255,255,0.4)' }}>/ 05</span>
      </div>

      {/* in basso a sinistra: cinque campioni di colore, il tema corrente ingrandito + cerchiato (cambio di stato a battito intero, nei primi 6f del battito rimbalza in posizione) */}
      <div style={{ position: 'absolute', left: MARGIN, top: 900, display: 'flex', alignItems: 'center', gap: 22 }}>
        {THEMES.map((t, k) => {
          const cur = k === beat;
          const pop = cur ? (beat === 0 ? 1 : interpolate(tInBeat, [0, 0.6, 1], [0.7, 1.12, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) : 1;
          const appear = ramp(frame, 6 + k * 2, 12, EASE.overshoot);
          return (
            <div key={t.name} style={{
              width: 46, height: 46, borderRadius: 23, background: t.pill,
              transform: `scale(${((cur ? 1 : 0.62) * pop * appear).toFixed(4)})`, opacity: cur ? 1 : k < beat ? 0.55 : 0.32,
              boxShadow: cur ? `0 0 0 5px ${bgColor}, 0 0 0 7px rgba(255,255,255,0.85), 0 0 30px ${alpha(t.pill, 0.6)}` : 'none',
            }} />
          );
        })}
        <span style={{
          marginLeft: 18, fontSize: 32, fontWeight: 600, color: 'rgba(255,255,255,0.88)', letterSpacing: '-0.01em',
          opacity: ramp(frame, 8, 12, EASE.out),
        }}>{now.name}</span>
      </div>

      {/* coda dell'ultimo battito: lo slogan sale parola per parola, allineato a destra con il bordo destro della capsula */}
      <div style={{
        position: 'absolute', right: MARGIN, top: 896, fontSize: 40, fontWeight: 500,
        color: 'rgba(255,255,255,0.72)', letterSpacing: '-0.015em', whiteSpace: 'nowrap',
      }}>
        <TextReveal text={PITCH.en.taglines[5]} by="word" variant="rise" start={LAST + 6} each={16} gap={3} />
      </div>

      <Vignette strength={0.5} inner={0.42} color="#020306" />
      <Grain opacity={0.09} blend="soft-light" />
    </AbsoluteFill>
  );
};
