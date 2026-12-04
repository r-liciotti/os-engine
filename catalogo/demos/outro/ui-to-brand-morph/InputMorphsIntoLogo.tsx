// input-morphs-into-logo — slack-promo 40–41s · variante B input-morph-assemble
//
// Secondo ridisegno («diagramma di costruzione del wordmark» · campo chiaro con griglia svizzera):
// - look = custom «signal»: fondo bianco carta freddo con una punta di grigio-verde + una griglia tenue a 12 colonne (il senso di costruzione della grafica svizzera),
//   nero inchiostro + blu cobalto #2446ff + un granello di ambra. Giro del marchio: logo di arrivo = marchio video-shotcraft «Jingke» (mirino aperto + taglio ambra obliquo).
// - Il protagonista è un grande campo di input per messaggi disegnato per la camera (1040×132, testo da 44px, anello di focus blu cobalto + tasto di invio rotondo), sopra
//   il nome del canale e i due messaggi più recenti (34px, escono di scena all'invio).
//   clic su invio → il testo vola via in accelerazione → le cinque grandezze x/y/w/h/r del campo di input si contraggono con lo stesso spring nel tratto verticale del mirino (la barra orizzontale viene compressa direttamente in barra verticale,
//   gli angoli arrotondati si riducono ad angoli retti, a metà strada non si sovrappongono altre animazioni), dopo l'invio l'inchiostro del marchio si allarga in cerchio dal tasto di invio e riempie il campo di input (colore pieno per tutto il tempo).
// - Tre primitive cadono in successione da fuori quadro e compongono il tratto verticale nel marchio «Jingke»: tratto orizzontale superiore (inchiostro) → tratto orizzontale inferiore (inchiostro) → taglio ambra obliquo. 10f prima che ciascun blocco cada,
//   lo slot di destinazione disegna per prima cosa un contorno di costruzione blu tratteggiato (Q9: il punto di atterraggio è uno slot reale); all'atterraggio, dopo lo stiramento / schiacciamento in base alla velocità (origine fissata in basso) le linee di costruzione sfumano.
//   In aria le primitive hanno un'ombra proiettata, appena assestate sono piatte (il marchio in sé non ha ombra).
// - A pezzi assemblati il mark si sposta a sinistra per fare spazio e si riduce a 0.7 (per far posto al wordmark di 15 caratteri, altezza del marchio ≈ 2.1 volte il corpo),
//   «video-shotcraft» sale da sotto la linea di base lettera per lettera, lo slogan sale parola per parola; la griglia di costruzione esce di scena, lasciando un poster pulito.
//
// Tabella dei tempi (30fps, in tutto 168f):
//   0–20    il cursore scivola dal basso a destra al tasto di invio (già al fotogramma 0 l'immagine ha il contesto del canale, il campo di input e il cursore), il cursore di testo lampeggia
//   20      clic: il tasto di invio si comprime + lampeggio bianco di 6f
//   21–32   il testo vola via in alto a destra con ease-in in accelerazione + rotazione + scia
//   28–40   l'inchiostro si allarga in cerchio dal tasto di invio e riempie il campo di input
//   30–60   morph: spring(damping 15, stiffness 95) campo di input → tratto verticale del mirino
//   58–76   caduta ① tratto orizzontale superiore (il contorno di costruzione si disegna dal 48)
//   72–90   caduta ② tratto orizzontale inferiore
//   86–104  caduta ③ taglio ambra obliquo
//   108–128 il mark si sposta a sinistra per fare spazio + si riduce a 0.7; la griglia di costruzione sfuma
//   114–140 video-shotcraft sale lettera per lettera, lo slogan sale parola per parola
//   140–168 hold del poster (la camera avanza lentissimamente del 2%)
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, bezier, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, springAt, type, type Look } from '../../_fixtures/Look';
import { BRAND, MARK_PATHS, PITCH } from '../../_fixtures/Brand';

export const INPUT_MORPHS_INTO_LOGO_DURATION = 168;

const L: Look = {
  ...LOOKS.porcelain,
  bg: ['#f5f6f2', '#eeefe9', '#e3e5de'],
  light: '#ffffff',
  surface: '#ffffff',
  ink: '#10121a',
  ink2: '#545966',
  ink3: '#9a9ea6',
  accent: '#2446ff',
  accent2: '#ffb21f',
  shadow: '#1a2030',
};
const COBALT = '#2446ff';
const MARK_INK = BRAND.ink; // Mirino del marchio (su fondo chiaro si usa la versione color inchiostro)
const MARK_CUT = BRAND.amber; // Taglio obliquo: ambra del marchio, non si cambia colore

// — Fotogrammi chiave
const CLICK = 20;
const FLY = 21;
const MORPH = 30;
const DROPS = [58, 72, 86];
const SHIFT = 108;
const WORD = 114;

// Geometria locale del mark (rispetto al centro del mark, px): marchio «Jingke» viewBox 128, tratto verticale del mirino = la barra verticale in cui si è ridotto il campo di input,
// i tre blocchi, tratto orizzontale superiore / inferiore / taglio obliquo, cadono e si allineano. U = pixel per ogni unità del viewBox (altezza del tratto verticale 96 unità = 330px).
const U = 330 / 96;
const MY = 492;
const MX0 = 960; // Durante l'assemblaggio il mark è centrato
const END_S = 0.7; // Quando cede spazio il mark si riduce a 0.7
const SHIFT_DX = -466; // Dopo aver ceduto spazio l'intero lockup è centrato (accoppiato al punto di partenza del wordmark e al corpo 110)
const STEM = { x: (29 - 64) * U, y: 0, w: 26 * U, h: 96 * U };
// I tratti orizzontali prendono tutta la larghezza (x 16..112, coprono le due estremità del tratto verticale, sovrapposti dello stesso colore): nelle giunzioni non compaiono fili di antialiasing / gradini
type Piece = { x: number; y: number; w: number; h: number; color: string; cut?: boolean };
const PIECES: Piece[] = [
  { x: 0, y: (29 - 64) * U, w: 96 * U, h: 26 * U, color: MARK_INK }, // Tratto orizzontale superiore
  { x: 0, y: (99 - 64) * U, w: 96 * U, h: 26 * U, color: MARK_INK }, // Tratto orizzontale inferiore
  { x: (88 - 64) * U, y: (66 - 64) * U, w: 64 * U, h: 36 * U, color: MARK_CUT, cut: true }, // Taglio obliquo (riquadro circoscritto 56..120 × 48..84)
];
// Gli ultimi due messaggi nel canale (contesto)
const THREAD = [
  { n: 'Maya', t: '8:52', m: 'Storyboard is locked: twelve shots.', c: '#1f7a5c' },
  { n: 'Theo', t: '8:55', m: 'Crash zoom lands right on the beat.', c: '#c2410c' },
];
// Geometria iniziale del campo di input (coordinate dello schermo, centro)
const BOX = { x: 960, y: 690, w: 1040, h: 132, r: 34 };

// Caduta: spring da sopra fuori quadro fino allo slot; stiramento verticale in base alla velocità, schiacciamento al rimbalzo
const DROP_H = 760;
const dropAt = (f: number, i: number) => (f < DROPS[i] ? 0 : springAt(f, DROPS[i], { damping: 13, stiffness: 120, mass: 0.9 }));

// Contorno tratteggiato di costruzione (slot di destinazione espanso di 10px): si disegna lungo il contorno → dopo l'assestamento sfuma. Due tipi: rettangolo / parallelogramma del taglio obliquo (lati a 45°).
const guidePoints = (p: Piece, cx: number, cy: number, k: number) => {
  const d = 10;
  if (!p.cut) {
    const w = (p.w * k) / 2 + d;
    const h = (p.h * k) / 2 + d;
    return [[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h]];
  }
  // Vertici del taglio obliquo (92,48)(120,48)(84,84)(56,84), con origine nel centro del riquadro circoscritto (88,66); quando il lato a 45° si espande di d si sposta in orizzontale di d·√2
  const u = U * k;
  const r2 = Math.SQRT2;
  return [
    [(92 - 88) * u + d * (1 - r2), (48 - 66) * u - d],
    [(120 - 88) * u + d * (1 + r2), (48 - 66) * u - d],
    [(84 - 88) * u + d * (r2 - 1), (84 - 66) * u + d],
    [(56 - 88) * u - d * (1 + r2), (84 - 66) * u + d],
  ].map(([x, y]) => [cx + x, cy + y]);
};
const Guide: React.FC<{ f: number; i: number; pts: number[][] }> = ({ f, i, pts }) => {
  const draw = ramp(f, DROPS[i] - 10, 12, EASE.out);
  const fade = 1 - ramp(f, DROPS[i] + 14, 10, EASE.out);
  const a = draw > 0 ? Math.min(draw * 2, 1) * fade : 0;
  if (a <= 0.001) return null;
  const d = `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
  const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length;
  const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
  const mid = `guide-draw-${i}`;
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible', opacity: a }}>
      <defs>
        <mask id={mid} maskUnits="userSpaceOnUse" x={0} y={0} width={1920} height={1080}>
          <path d={d} fill="none" stroke="#fff" strokeWidth={8} pathLength={1} strokeDasharray={`${draw.toFixed(4)} 1`} />
        </mask>
      </defs>
      <path d={d} fill="none" stroke={COBALT} strokeWidth={2} strokeDasharray="10 8" opacity={0.75} mask={`url(#${mid})`} />
      <line x1={cx - 12} y1={cy} x2={cx + 12} y2={cy} stroke={COBALT} strokeWidth={1.5} opacity={0.7} />
      <line x1={cx} y1={cy - 12} x2={cx} y2={cy + 12} stroke={COBALT} strokeWidth={1.5} opacity={0.7} />
    </svg>
  );
};

export const InputMorphsIntoLogo: React.FC = () => {
  const f = useCurrentFrame();

  // — Cursore
  const curT = ramp(f, 0, CLICK - 2, EASE.swift);
  const sendX = BOX.x + BOX.w / 2 - 24 - 42;
  const cursorX = mix(1560, sendX + 6, curT);
  const cursorY = mix(940, BOX.y + 8, ramp(f, 0, CLICK - 2, bezier(0.25, 0.6, 0.3, 1)));
  const press = f >= CLICK && f <= CLICK + 4 ? 0.84 : 1;
  const cursorOp = 1 - ramp(f, FLY + 2, 8, EASE.out);
  const flash = f >= CLICK && f <= CLICK + 5 ? 1 - (f - CLICK) / 6 : 0;

  // — Il testo vola via (accelerazione)
  const flyT = ramp(f, FLY, 11, bezier(0.5, 0, 0.9, 0.55));

  // — morph: le cinque grandezze con lo stesso spring
  const m = f < MORPH ? 0 : springAt(f, MORPH, { damping: 15, stiffness: 95, mass: 1 });
  const flood = ramp(f, 28, 12, EASE.snappy); // Il blu si allarga dal tasto di invio
  const fill = flood;
  const flat = 1 - Math.min(1, m); // L'ombra del campo di input si ritira con il morph: il marchio assestato è piatto
  // A pezzi allineati (punto di partenza della cessione di spazio, i tre blocchi sono già assestati) tratto verticale + tratti orizzontali superiore e inferiore vengono sostituiti da un unico percorso di mirino completo:
  // L'antialiasing sul bordo di blocchi dello stesso colore sovrapposti si somma, nelle giunzioni compare un gradino di 1px; dopo il passaggio a un unico percorso con la stessa geometria il bordo è pulito
  const assembled = f >= SHIFT;
  const shift = ramp(f, SHIFT, 20, EASE.swift);
  const MX = MX0 + SHIFT_DX * shift;
  const S = mix(1, END_S, shift); // Scala complessiva del mark (si riduce quando cede spazio)
  const bx = mix(BOX.x, MX + STEM.x * S, m);
  const by = mix(BOX.y, MY + STEM.y * S, m);
  const bw = mix(BOX.w, STEM.w * S, m);
  const bh = mix(BOX.h, STEM.h * S, m);
  const br = Math.max(0, mix(BOX.r, 0, Math.min(1, m))); // Gli angoli arrotondati si riducono agli angoli retti del mirino
  // Velocità del morph → leggera scia nella direzione della contrazione (solo nel tratto veloce)
  const mPrev = f - 1 < MORPH ? 0 : springAt(f - 1, MORPH, { damping: 15, stiffness: 95, mass: 1 });
  const mBlur = Math.min(3, Math.abs(m - mPrev) * 30);

  // Elementi UI del campo di input (escono di scena il prima possibile con il morph, a metà strada non si sovrappongono animazioni)
  const uiOut = Math.min(1, m * 3);

  // Griglia di costruzione e linee a croce: compaiono nella fase di assemblaggio, escono quando si cede spazio
  const gridA = 0.55 * ramp(f, MORPH + 10, 20, EASE.out) * (1 - ramp(f, SHIFT, 18, EASE.out)) + 0.25;
  const constrA = ramp(f, DROPS[0] - 14, 16, EASE.out) * (1 - ramp(f, SHIFT - 4, 16, EASE.out));

  // Dopo l'assestamento l'intero gruppo avanza lentissimamente
  const push = 1 + 0.02 * ramp(f, 124, 44, EASE.smooth);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', fontFamily: FONT.sans }}>
      <Stage look={L} keyLight={{ x: 0.42, y: 0.2 }} fill={{ x: 0.9, y: 0.95 }} grain={0.05} vignette={0.2}>
        {/* Griglia tenue a 12 colonne + linea di base: fondo di costruzione in stile svizzero */}
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: gridA }}>
          {Array.from({ length: 13 }, (_, i) => (
            <line key={i} x1={96 + i * 144} y1={0} x2={96 + i * 144} y2={1080} stroke={alpha(L.ink, 0.06)} strokeWidth={1} />
          ))}
          {[180, 492, 804].map((y) => <line key={y} x1={0} y1={y} x2={1920} y2={y} stroke={alpha(L.ink, 0.05)} strokeWidth={1} />)}
        </svg>
      </Stage>

      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(5)})`, transformOrigin: '960px 540px' }}>
        {/* Linee a croce di costruzione: passano per il centro del mark e per il centro della curva */}
        {constrA > 0.001 && (
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: constrA }}>
            <line x1={0} y1={MY + PIECES[0].y * S} x2={1920} y2={MY + PIECES[0].y * S} stroke={alpha(COBALT, 0.28)} strokeWidth={1.2} />
            <line x1={MX + PIECES[2].x * S} y1={0} x2={MX + PIECES[2].x * S} y2={1080} stroke={alpha(COBALT, 0.28)} strokeWidth={1.2} />
            <line x1={MX + (STEM.x - STEM.w / 2) * S} y1={0} x2={MX + (STEM.x - STEM.w / 2) * S} y2={1080} stroke={alpha(COBALT, 0.18)} strokeWidth={1.2} strokeDasharray="6 8" />
            <line x1={0} y1={MY + (STEM.h / 2) * S} x2={1920} y2={MY + (STEM.h / 2) * S} stroke={alpha(COBALT, 0.18)} strokeWidth={1.2} strokeDasharray="6 8" />
          </svg>
        )}

        {/* Contesto del canale: nome del canale + due messaggi più recenti (escono di scena all'invio, danno un contesto reale a «quel campo di input che usi ogni giorno») */}
        <div style={{
          position: 'absolute', left: BOX.x - BOX.w / 2 + 8, top: BOX.y - BOX.h / 2 - 410, width: BOX.w - 16,
          opacity: 1 - ramp(f, FLY + 1, 10, EASE.out), transform: `translateY(${(-24 * ramp(f, FLY + 1, 10, EASE.exit)).toFixed(2)}px)`,
          filter: f > FLY + 1 ? `blur(${(6 * ramp(f, FLY + 1, 10, EASE.linear)).toFixed(2)}px)` : undefined,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, ...type(34, 650), color: L.ink, paddingBottom: 22, borderBottom: `1px solid ${alpha(L.ink, 0.08)}` }}>
            <span style={{ color: COBALT, fontWeight: 800 }}>#</span>launch-film
            <span style={{ ...type(26, 500), color: L.ink3, marginLeft: 'auto' }}>12 members</span>
          </div>
          {THREAD.map((msg, i) => (
            <div key={i} style={{ display: 'flex', gap: 22, marginTop: 30, opacity: i === 0 ? 0.55 : 1 }}>
              <div style={{ width: 60, height: 60, borderRadius: 18, background: msg.c, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', ...type(24, 700), color: '#fff' }}>{msg.n[0]}</div>
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                  <span style={{ ...type(30, 700), color: L.ink }}>{msg.n}</span>
                  <span style={{ ...type(24, 500), color: L.ink3 }}>{msg.t}</span>
                </div>
                <div style={{ ...type(34, 450), color: L.ink2, marginTop: 6 }}>{msg.m}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Corpo: campo di input → tratto verticale del mirino */}
        {!assembled && <div style={{
          position: 'absolute', left: bx - bw / 2, top: by - bh / 2, width: bw, height: bh, borderRadius: br,
          boxSizing: 'border-box', overflow: 'hidden',
          background: flood >= 1 ? MARK_INK : '#ffffff', // Dopo il riempimento anche il colore di fondo passa all'inchiostro: il bordo del tratto verticale non ha bordo bianco, e unito ai tratti orizzontali non ha fughe sottili
          boxShadow: `0 0 0 ${(3 * (1 - fill)).toFixed(2)}px ${alpha(COBALT, 0.9 * (1 - fill))}, 0 0 0 ${(9 * (1 - fill)).toFixed(2)}px ${alpha(COBALT, 0.12 * (1 - fill))}, ` +
            `0 2px 4px ${alpha(L.shadow, 0.06 * flat)}, 0 ${mix(24, 18, m).toFixed(1)}px ${mix(50, 36, m).toFixed(1)}px -18px ${alpha(L.shadow, 0.3 * flat)}`,
          filter: mBlur > 0.3 ? `blur(${mBlur.toFixed(2)}px)` : undefined,
        }}>
          {/* Inchiostro pieno del marchio: si allarga in cerchio dal tasto di invio (invio = riempire il campo di input fino a farne il tratto verticale del marchio), colore pieno per tutto il tempo, senza passare per uno stato intermedio semitrasparente;
              dopo il riempimento subentra il colore di fondo (sovrapporre un altro strato dello stesso colore approfondirebbe l'antialiasing del bordo) */}
          {flood < 1 && <div style={{
            position: 'absolute', inset: 0,
            clipPath: flood >= 1 ? undefined : `circle(${(flood * Math.hypot(bw, bh)).toFixed(1)}px at ${(bw - 66 * (1 - m)).toFixed(1)}px ${(bh / 2).toFixed(1)}px)`,
            background: MARK_INK,
          }} />}
          {/* Icone degli strumenti (livello di texture, escono subito con il morph) */}
          <div style={{ position: 'absolute', right: 132, top: 0, height: BOX.h, display: 'flex', alignItems: 'center', gap: 22, opacity: 1 - uiOut }}>
            {['M12 5v14M5 12h14', 'M8 9h.01M16 9h.01M8 15q4 3 8 0'].map((d, i) => (
              <svg key={i} width={34} height={34} viewBox="0 0 24 24" fill="none" stroke={L.ink3} strokeWidth={2} strokeLinecap="round">
                {i === 1 && <circle cx={12} cy={12} r={9} />}
                <path d={d} />
              </svg>
            ))}
          </div>
          {/* Tasto di invio */}
          <div style={{
            position: 'absolute', right: 24, top: (BOX.h - 84) / 2, width: 84, height: 84, borderRadius: 42,
            background: flash > 0 ? `rgb(${Math.round(mix(36, 140, flash))},${Math.round(mix(70, 160, flash))},255)` : COBALT,
            boxShadow: `0 6px 16px -6px ${alpha(COBALT, 0.7)}, inset 0 1.5px 0 rgba(255,255,255,0.3)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transform: `scale(${press})`, opacity: 1 - uiOut,
          }}>
            <svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
            </svg>
          </div>
        </div>}

        {/* Testo (reso fuori dal campo di input: quando vola via non viene tagliato dagli angoli arrotondati del campo) */}
        <div style={{
          position: 'absolute', left: BOX.x - BOX.w / 2 + 44, top: BOX.y - BOX.h / 2, height: BOX.h, display: 'flex', alignItems: 'center', whiteSpace: 'nowrap',
          ...type(44, 450), color: L.ink, opacity: (1 - flyT) * (1 - uiOut),
          transform: `translate(${(flyT * 760).toFixed(1)}px, ${(-flyT * 420).toFixed(1)}px) rotate(${(-flyT * 9).toFixed(2)}deg)`,
          filter: flyT > 0.15 ? `blur(${(flyT * 6).toFixed(2)}px)` : undefined,
        }}>
          Render the launch film. Ship it.
          <span style={{ display: 'inline-block', width: 3, height: 50, marginLeft: 6, background: COBALT, opacity: f < FLY && Math.floor(f / 8) % 2 === 0 ? 1 : 0 }} />
        </div>

        {/* Contorno tratteggiato di costruzione (slot di destinazione) */}
        {PIECES.map((p, i) => <Guide key={i} f={f} i={i} pts={guidePoints(p, MX + p.x * S, MY + p.y * S, S)} />)}

        {/* Caduta delle tre primitive (in aria con ombra proiettata, appena assestate sono piatte) */}
        {assembled && (
          <svg width={128 * U * S} height={128 * U * S} viewBox="0 0 128 128"
            style={{ position: 'absolute', left: MX - 64 * U * S, top: MY - 64 * U * S, overflow: 'visible' }}>
            <path d={MARK_PATHS.frame} fill={MARK_INK} />
          </svg>
        )}
        {PIECES.map((p, i) => {
          if (f < DROPS[i] || (assembled && !p.cut)) return null;
          const s = dropAt(f, i);
          const v = (s - dropAt(f - 1, i)) * DROP_H; // Pixel di caduta per fotogramma (negativo al rimbalzo)
          const k = Math.max(-1, Math.min(1, v / 70));
          const sy = 1 + 0.14 * k;
          const sx = 1 - 0.09 * k;
          const w = p.w * S;
          const h = p.h * S;
          const top = MY + p.y * S - h / 2 - (1 - s) * DROP_H;
          const air = Math.max(0, Math.min(1, (1 - s) * 3));
          const shadow = air > 0.01 ? `drop-shadow(0 ${(14 * air).toFixed(1)}px ${(16 * air).toFixed(1)}px ${alpha('#1a1a10', 0.35 * air)})` : '';
          const blur = Math.abs(v) > 14 ? `blur(${Math.min(3, Math.abs(v) * 0.03).toFixed(2)}px)` : '';
          return (
            <div key={i} style={{
              position: 'absolute', left: MX + p.x * S - w / 2, top, width: w, height: h,
              background: p.cut ? undefined : p.color,
              transform: `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`, transformOrigin: '50% 100%',
              filter: [blur, shadow].filter(Boolean).join(' ') || undefined,
            }}>
              {p.cut && (
                <svg width={w} height={h} viewBox="56 48 64 36" preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}>
                  <path d="M92 48h28L84 84H56l36-36Z" fill={p.color} />
                </svg>
              )}
            </div>
          );
        })}

        {/* Wordmark + slogan */}
        {/* Punto di partenza del wordmark = bordo destro visibile del mirino (punta del taglio obliquo x=120) + 60px, segue la posizione / la scala del mark */}
        <div style={{
          position: 'absolute', left: MX + (120 - 64) * U * S + 60, top: MY - 4, transform: 'translateY(-50%)',
          fontFamily: BRAND.font, fontSize: 110, fontWeight: 700, lineHeight: 1, letterSpacing: '0.03em', color: MARK_INK, whiteSpace: 'nowrap',
        }}>
          <TextReveal text={BRAND.name} by="char" variant="rise" start={WORD} each={16} gap={1.5} ease={EASE.snappy} />
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: MY + 190, textAlign: 'center', ...type(46, 450), color: L.ink2 }}>
          <TextReveal text={PITCH.en.taglines[0]} by="word" variant="rise" start={WORD + 16} each={16} gap={3} ease={EASE.out} />
        </div>
      </div>

      {/* Cursore */}
      {cursorOp > 0.001 && (
        <svg width={40} height={46} viewBox="0 0 40 44" style={{
          position: 'absolute', left: cursorX, top: cursorY, opacity: cursorOp, transform: `scale(${press})`, transformOrigin: '4px 2px',
          filter: `drop-shadow(0 4px 8px ${alpha(L.shadow, 0.3)})`,
        }}>
          <path d="M4 2 L4 34 L13 26 L19 40 L26 37 L20 23 L32 22 Z" fill={L.ink} stroke="#ffffff" strokeWidth={2.2} strokeLinejoin="round" />
        </svg>
      )}
    </AbsoluteFill>
  );
};
