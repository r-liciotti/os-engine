// neon-triple-marquee — recap con tre marquee al neon in controcorrente (la tecnica di clickup-30 61–64.5s)
//
// Secondo ridisegno (muro di insegne nella notte · ripresa di sbieco + riflessi sul pavimento bagnato):
// - look = custom «neon»: muro di mattoni blu-nero + tubi di tre colori (azzurro ghiaccio / magenta / ambra da lampada al sodio). Non più lettere con contorno colorato stese in piano,
//   ma un vero muro di insegne al neon: la camera riprende di sbieco (la parete con rotateY −17°→−9° si avvicina con una panoramica lentissima, la prospettiva dà profondità al flusso delle parole),
//   sotto il muro c'è una striscia di pavimento bagnato, la riga accesa proietta sul pavimento un riflesso e una pozza di luce colorata.
// - tubi in tre strati: tubo di vetro spento (stesso colore, luminosità bassa, sempre acceso — la struttura a tre righe c'è sempre) → corpo del tubo colorato sotto tensione + alone a due strati → nucleo caldo quasi bianco;
//   la luce della riga accesa trabocca insieme sul muro di mattoni alle spalle (le fughe tra i mattoni vengono illuminate), ed è questo che dà «la luce è sul muro» e non «il testo è sullo schermo».
// - il font è passato a un grassetto stretto (Avenir Next Condensed Heavy), le tre parole FRAME / CRAFT / SHIP (da video-shotcraft
//   «inquadrare → incidere l'inquadratura → consegnare il video», tratte dalla frase breve del marchio Frame motion. Craft the shot., usate per il recap);
//   la spaziatura tra le parole segue la larghezza misurata con canvas, il separatore è un rombo cavo ◇.
// - canto a turni: periodo 42f, sfasamento 14f, una accesa e due spente; a ogni accensione prima 2 fotogrammi di sfarfallio di accensione (l'innesco del vero neon), poi un inviluppo morbido a coseno.
//   in apertura le tre righe si accendono in sequenza a 0/5/10f con sfarfallio; nella parte finale dal fotogramma 124 dall'alto verso il basso riga per riga «si spengono» (due lampeggi e poi si spengono),
//   fino a lasciare solo i tubi di vetro spenti nel poster a luci spente (il muro resta visibile), senza sfumare al nero morto.
//
// Tabella dei tempi (30fps, in tutto 150f):
//   0–18     accensione: le tre righe si accendono in sequenza con sfarfallio (da 0/5/10f), i tubi di vetro spenti si illuminano
//   18–124   canto a turni: periodo 42f, sfasamento 14f, righe pari e dispari scorrono in senso opposto a velocità costante (il marquee è l'eccezione linear ammessa)
//   124–142  spegnimento: dall'alto verso il basso, ogni riga sfalsata di 6f, due lampeggi e si spegne
//   142–150  hold a luci spente: tubi allo stato spento + luce residua sul muro
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, Grain, Vignette, ramp, mix } from '../../_fixtures/Polish';
import { alpha } from '../../_fixtures/Look';

export const NEON_TRIPLE_MARQUEE_DURATION = 150;

const FONT = '"Avenir Next Condensed", "DIN Condensed", "Arial Narrow", Impact, sans-serif';
const WEIGHT = 800;
const SIZE = 286;
const GAP = SIZE * 0.36;
const PLANE_W = 2900; // Larghezza del muro (con la ripresa di sbieco in prospettiva i due lati non mostrano i bordi)
const FLOOR_Y = 900; // Piede del muro / linea del pavimento (coordinate del muro)
const ROW_Y = [28, 318, 608];

const WALL = '#0a0b14';
// Texture del muro di mattoni: due file di mattoni sfalsati (piccola immagine SVG ripetuta), le fughe sono tenuissime — si vedono solo quando la luce le illumina
const BRICK = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='300' height='120'>" +
  "<rect width='300' height='120' fill='none'/>" +
  "<g stroke='rgba(255,255,255,0.04)' stroke-width='3'>" +
  "<line x1='0' y1='1.5' x2='300' y2='1.5'/><line x1='0' y1='61.5' x2='300' y2='61.5'/>" +
  "<line x1='1.5' y1='0' x2='1.5' y2='60'/><line x1='151.5' y1='0' x2='151.5' y2='60'/>" +
  "<line x1='76.5' y1='60' x2='76.5' y2='120'/><line x1='226.5' y1='60' x2='226.5' y2='120'/></g></svg>",
)}")`;

// Larghezza del testo misurata (stesso font, stesso corpo, deterministica); senza DOM si ripiega su una larghezza stimata
const widthCache = new Map<string, number>();
const measure = (text: string) => {
  const hit = widthCache.get(text);
  if (hit !== undefined) return hit;
  let w = text.length * SIZE * 0.6;
  if (typeof document !== 'undefined') {
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) {
      ctx.font = `${WEIGHT} ${SIZE}px ${FONT}`;
      w = ctx.measureText(text).width + text.length * SIZE * 0.02; // letterSpacing 0.02em
    }
  }
  widthCache.set(text, w);
  return w;
};

type Row = { word: string; color: string; core: string; dir: 1 | -1; speed: number };
const ROWS: Row[] = [
  { word: 'FRAME', color: '#38d9ff', core: '#e9fbff', dir: 1, speed: 9 },
  { word: 'CRAFT', color: '#ff3d9a', core: '#ffe6f3', dir: -1, speed: 11 },
  { word: 'SHIP', color: '#ffae34', core: '#fff3dc', dir: 1, speed: 9 },
];

// Sequenza di sfarfallio di accensione (deterministica): porta 0/1, dopo 6 fotogrammi è sempre 1
const IGNITE = [0, 1, 0.15, 0, 0.9, 0.6];
const ignite = (f: number, at: number) => {
  const k = Math.floor(f - at);
  if (k < 0) return 0;
  return k < IGNITE.length ? IGNITE[k] : 1;
};
// Sequenza di spegnimento: due lampeggi e si spegne
const KILL = [1, 0.2, 0.85, 0.1, 0.5, 0];
const kill = (f: number, at: number) => {
  const k = Math.floor(f - at);
  if (k < 0) return 1;
  return k < KILL.length ? KILL[k] : 0;
};

const PERIOD = 42;
const SLOT = PERIOD / 3; // 14f per riga
// Luminosità del canto a turni: ogni riga si accende nel suo slot da 14f — i primi 2 fotogrammi sfarfallio di accensione, 3f per salire al pieno, plateau, gli ultimi 4f si spegne con ease-in e con la riga successiva
// si sovrappone di 2f per il passaggio di consegne (in ogni istante c'è sempre una riga accesa, «una accesa, due spente» non produce battiti completamente bui)
const pulse = (f: number, i: number) => {
  if (f < 18) return 0;
  const ph = ((((f - 18) - i * SLOT) % PERIOD) + PERIOD) % PERIOD;
  const len = SLOT + 2;
  if (ph >= len) return 0;
  const fl = ph < 1 ? 0.6 : ph < 2 ? 0.25 : 1; // Accensione
  const up = ramp(ph, 1, 3, EASE.out);
  const down = 1 - ramp(ph, len - 5, 5, EASE.exit);
  return Math.max(up * down, 0) * fl;
};

const MarqueeRow: React.FC<{ row: Row; f: number; y: number; lit: number; glass: number; cheap?: boolean }> = ({ row, f, y, lit, glass, cheap }) => {
  const wordW = measure(row.word);
  const dotW = SIZE * 0.42;
  const unitW = wordW + GAP + dotW + GAP;
  const copies = Math.ceil(PLANE_W / unitW) + 3;
  const raw = (f * row.speed) % unitW;
  const offset = row.dir === 1 ? -unitW * 1.5 + raw : -unitW * 0.5 - raw;
  const base: React.CSSProperties = {
    position: 'absolute', top: y, left: 0, width: PLANE_W, height: SIZE * 1.05,
    transform: `translateX(${offset.toFixed(2)}px)`,
    fontFamily: FONT, fontWeight: WEIGHT, fontSize: SIZE, letterSpacing: '0.02em', lineHeight: 1, color: 'transparent',
  };
  // Separatore: rombo cavo (colore del bordo / spessore uguali al tubo dello stesso strato, il testo ha solo il contorno e nessun riempimento)
  const text = (sep: string, bw: number) => Array.from({ length: copies }).map((_, i) => (
    <span key={i} style={{ position: 'absolute', left: i * unitW, top: 0, whiteSpace: 'nowrap' }}>
      {row.word}
      <span style={{
        position: 'absolute', left: wordW + GAP + dotW * 0.2, top: SIZE * 0.34, width: dotW * 0.6, height: dotW * 0.6,
        transform: 'rotate(45deg)', boxSizing: 'border-box', border: `${bw.toFixed(2)}px solid ${sep}`, borderRadius: 6,
      }} />
    </span>
  ));
  const tube = 6 + lit * 4;
  const core = 2 + lit * 1.8;
  return (
    <>
      {/* Tubo di vetro spento: stesso colore a bassa luminosità, la struttura a tre righe c'è sempre */}
      <div style={{ ...base, WebkitTextStroke: `6px ${alpha(row.color, 0.3 * glass)}` }}>{text(alpha(row.color, 0.3 * glass), 6)}</div>
      {lit > 0.02 && (
        <>
          {/* Corpo del tubo sotto tensione + alone a due strati */}
          <div style={{
            ...base, WebkitTextStroke: `${tube.toFixed(2)}px ${row.color}`, opacity: Math.min(1, lit * 1.1),
            filter: cheap ? undefined : `drop-shadow(0 0 ${(3 + lit * 6).toFixed(1)}px ${row.color}) drop-shadow(0 0 ${(14 + lit * 22).toFixed(1)}px ${row.color}) drop-shadow(0 0 ${(40 + lit * 50).toFixed(1)}px ${alpha(row.color, 0.9)})`,
          }}>{text(row.color, tube)}</div>
          {/* Nucleo caldo: filo sottile quasi bianco, acceso solo sotto tensione — è la chiave del «neon» rispetto al «contorno colorato» */}
          <div style={{ ...base, WebkitTextStroke: `${core.toFixed(2)}px ${row.core}`, opacity: Math.min(1, lit * 1.3), filter: cheap ? undefined : `drop-shadow(0 0 2px ${alpha(row.core, 0.9)})` }}>
            {text(row.core, core)}
          </div>
        </>
      )}
    </>
  );
};

export const NeonTripleMarquee: React.FC = () => {
  const f = useCurrentFrame();

  // Alimentazione per riga: accensione × spegnimento
  const power = ROWS.map((_, i) => ignite(f, i * 5) * kill(f, 124 + i * 6));
  // Vetro spento: dopo l'accensione resta acceso, dopo lo spegnimento conserva comunque 0.6 (poster a luci spente: i tubi si vedono)
  const glass = ROWS.map((_, i) => Math.max(ignite(f, i * 5), f >= 124 ? 1 : 0) * (1 - 0.25 * ramp(f, 124 + i * 6 + 4, 8, EASE.out)));
  // Luminosità: all'accensione di apertura tutte le righe si accendono per un attimo (0.7) → canto a turni
  const lit = ROWS.map((_, i) => {
    const boot = f < 18 ? 0.7 * ignite(f, i * 5) * (1 - ramp(f, 12, 6, EASE.out)) : 0;
    const killFlash = f >= 124 ? 0.55 * kill(f, 124 + i * 6) * (f < 124 + i * 6 ? 0 : 1) : 0;
    return Math.max(boot, pulse(f, i) * power[i], killFlash);
  });

  // Camera: il muro è ripreso di sbieco, rotateY −17° → −9° con panoramica lentissima in avvicinamento (smooth), leggera spinta d'insieme
  const cam = ramp(f, 0, 150, EASE.smooth);
  const rotY = mix(-17, -9, cam);
  const scale = mix(1.0, 1.05, cam);

  return (
    <AbsoluteFill style={{ background: '#05050a', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, perspective: 1700, perspectiveOrigin: '50% 45%' }}>
        <div style={{
          position: 'absolute', left: (1920 - PLANE_W) / 2, top: 40, width: PLANE_W, height: 1200,
          transform: `rotateY(${rotY.toFixed(3)}deg) scale(${scale.toFixed(4)})`, transformOrigin: '50% 40%',
        }}>
          {/* Muro di mattoni: colore di fondo + fughe tenuissime (si vedono solo quando la luce le illumina) */}
          <div style={{
            position: 'absolute', left: 0, top: -40, width: PLANE_W, height: FLOOR_Y + 40, background: WALL,
            backgroundImage: BRICK, backgroundSize: '300px 120px',
          }} />
          {/* Bagliore sul muro: dietro ogni riga una fascia di luce morbida dello stesso colore, che respira con la luminosità (screen sovrapposto al muro di mattoni) */}
          {ROWS.map((r, i) => (
            <div key={`spill${i}`} style={{
              position: 'absolute', left: 0, right: 0, top: ROW_Y[i] - 200, height: SIZE + 400, mixBlendMode: 'screen',
              background: `radial-gradient(ellipse 50% 44% at 50% 50%, ${alpha(r.color, 0.6)} 0%, ${alpha(r.color, 0.12)} 45%, ${alpha(r.color, 0)} 72%)`,
              opacity: 0.05 * glass[i] + lit[i] * 0.55,
            }} />
          ))}
          {ROWS.map((r, i) => (
            <MarqueeRow key={r.word} row={r} f={f} y={ROW_Y[i]} lit={lit[i]} glass={glass[i]} />
          ))}
          {/* Pavimento bagnato: sotto il piede del muro una superficie riflettente scura, il riflesso prende solo la riga più bassa (capovolto, sfocato, a dissolvenza) */}
          <div style={{ position: 'absolute', left: 0, top: FLOOR_Y, width: PLANE_W, height: 300, background: 'linear-gradient(180deg, #08080e 0%, #040407 100%)' }} />
          <div style={{
            position: 'absolute', left: 0, top: FLOOR_Y, width: PLANE_W, height: 300, overflow: 'hidden',
            WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 70%)',
            maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 70%)',
            filter: 'blur(3px)',
          }}>
            {/* Specchio: il punto del muro a y_w viene proiettato sul pavimento a (FLOOR_Y − y_w); lo strato interno è alto 600 e viene capovolto attorno al proprio centro → la riga va posta a y_w − 300 */}
            <div style={{ position: 'absolute', left: 0, top: 0, width: PLANE_W, height: 600, transform: 'scaleY(-1)', transformOrigin: '50% 50%' }}>
              <MarqueeRow row={ROWS[2]} f={f} y={ROW_Y[2] - 300} lit={lit[2]} glass={glass[2]} cheap />
            </div>
          </div>
          {/* Pozze di luce colorata sul pavimento: la luce di ogni riga cade a terra (le righe lontane sono più deboli) */}
          {ROWS.map((r, i) => (
            <div key={`pool${i}`} style={{
              position: 'absolute', left: 0, right: 0, top: FLOOR_Y - 40, height: 220, mixBlendMode: 'screen',
              background: `radial-gradient(ellipse 46% 40% at 50% 30%, ${alpha(r.color, 0.55)} 0%, ${alpha(r.color, 0)} 70%)`,
              opacity: lit[i] * [0.18, 0.28, 0.5][i],
            }} />
          ))}
          {/* Giunzione al piede del muro: una lama di luce sottilissima, che separa il muro dal pavimento */}
          <div style={{ position: 'absolute', left: 0, top: FLOOR_Y, width: PLANE_W, height: 2, background: 'rgba(255,255,255,0.06)' }} />
        </div>
      </div>
      <Vignette strength={0.62} inner={0.36} color="#020205" />
      <Grain opacity={0.08} blend="soft-light" />
    </AbsoluteFill>
  );
};
