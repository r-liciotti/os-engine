// blinds-slice｜persiana a strisce con rotazione sfalsata
// 12 strisce verticali da 160px si girano sfalsate da sinistra a destra, e dopo il passaggio dell'onda l'intera pagina passa da A a B.
//
// Seconda rielaborazione (carta · il voltare pagina di una rivista con griglia svizzera):
// - look = paper. Le due pagine sono due pagine consecutive di una pubblicazione di video-shotcraft (l'intestazione è il marchio video-shotcraft): la pagina A carta bianco caldo + gigantesca scritta color inchiostro «Frame.»,
//   la pagina B tutta rosso vermiglio + gigantesca scritta bianco latte «Craft.» (insieme sono la breve frase del brand Frame motion. Craft the shot.). Il contrasto di luminosità e di tonalità fa leggere chiaramente ogni lamella dell'onda.
//   L'impaginato usa una griglia a 12 colonne (ogni colonna 160px, con fili sottili visibili) — **colonna = lamella**, la persiana gira seguendo la griglia dell'impaginato, forma e tecnica isomorfe.
// - vere lamelle 3D: ogni lamella è un pannello a doppia faccia preserve-3d (fronte con la fetta di A, retro con la fetta di B, backface hidden), che attorno al proprio asse verticale
//   rotateY 0→180°, con prospettiva condivisa di 1900px — a 90° la lamella è in piedi di lato e scopre la scanalatura scura dietro, e la banda scura si sposta con l'onda.
//   Luce: la faccia che gira via dalla luce principale si scurisce con sin(θ), la faccia che gira verso la luce principale a ~35° viene sfiorata da un highlight (ritagliato dentro la lamella, Q4); sottile filo di luce sul bordo della lamella.
// - ritmo: ogni lamella gira con una molla fisica (damping 13 / stiffness 75: ~13f fino a 180°, ricade con ≈5° di overshoot, come se la lamella battesse davvero in posizione);
//   il salto è sfalsato in base a t^0.78 (intervallo 3.4f → 2.1f, rado all'inizio e fitto alla fine, l'onda gira sempre più veloce, con 4–5 lamelle che ruotano contemporaneamente); durante l'onda la camera avanza leggerissima 1→1.02 e poi torna a 1.
// - dopo il completamento dell'onda si toglie la maschera (la struttura 3D viene tutta smontata, l'intera pagina B esce diretta, con testo nitido), poi in alto sulla pagina B un sottile filo bianco latte viene disegnato da sinistra a destra e il numero di pagina salta a 02.
//
// Tabella dei tempi (30fps, in tutto 132f):
//   0–24    hold della pagina A (la camera 1→1.006 avanza lentissima, l'immagine non è morta)
//   24–52   salto: la lamella i inizia a girare al fotogramma 24 + stagger(i, 12, 28, t^0.78) (rado all'inizio e fitto alla fine)
//   24–~76  rotazione: ogni lamella con molla ~13f in posizione, ricade con ≈5° di overshoot; la scanalatura scura si sposta con l'onda
//   ~80     togliere la maschera: dopo la convergenza della molla dell'ultima lamella (|θ−180°|<0.3° per 4 fotogrammi consecutivi), l'intera pagina B esce diretta
//   82–102  onda lunga: il filo sottile dell'intestazione viene ridisegnato (snappy), la camera torna a 1 a 60–94f
//   102–132 hold
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, Grain, Vignette, ramp } from '../../_fixtures/Polish';
import { LOOKS, alpha, springAt, stagger, type } from '../../_fixtures/Look';
import { ShotcraftWordmark } from '../../_fixtures/Brand';

export const BLINDS_SLICE_DURATION = 132;

const L = LOOKS.paper;
const STRIPS = 12;
const W = 160; // 12 × 160 = 1920 (= 12 colonne dell'impaginato)
const WAVE0 = 24;
const SPAN = 28; // Arco totale dello sfalsamento dei salti
// t^0.78: l'intervallo si riduce gradualmente da ~3.4f a ~2.1f — l'onda gira sempre più veloce, ma dopo la prima lamella non c'è attesa a vuoto (con EASE.out il primo intervallo di 9f trascina troppo)
const startOf = (i: number) => WAVE0 + stagger(i, STRIPS, SPAN, (t) => Math.pow(t, 0.78));
const angleOf = (f: number, i: number) => {
  const s = startOf(i);
  return f < s ? 0 : 180 * springAt(f, s, { damping: 13, stiffness: 75 });
};
// Fotogramma di rimozione della maschera: dopo la convergenza della molla dell'ultima lamella (|θ-180| < 0.3°)
const UNMASK = (() => {
  for (let f = startOf(STRIPS - 1); f < 200; f++) {
    let ok = true;
    for (let k = 0; k < 4; k++) if (Math.abs(angleOf(f + k, STRIPS - 1) - 180) > 0.3) ok = false;
    if (ok) return f;
  }
  return 80;
})();

const RED = '#e5432d';
const CREAM = '#fffaf3';

// ───────────── Impaginato delle due pagine ─────────────
type PageProps = { mark: 'dark' | 'light'; bg: string; ink: string; sub: string; accent: string; line: string; chapter: string; word: string; dot: string; body: string; page: string; rule?: number };

const Page: React.FC<PageProps> = ({ mark, bg, ink, sub, accent, line, chapter, word, dot, body, page, rule = 1 }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, background: bg, overflow: 'hidden' }}>
    {/* Fili sottili della griglia a 12 colonne */}
    {Array.from({ length: STRIPS - 1 }, (_, i) => (
      <div key={i} style={{ position: 'absolute', left: (i + 1) * W, top: 0, bottom: 0, width: 1, background: line }} />
    ))}
    {/* Intestazione */}
    <div style={{ position: 'absolute', left: 96, right: 96, top: 92, display: 'flex', alignItems: 'baseline', color: ink }}>
      {/* Marchio dell'intestazione: video-shotcraft (tutto minuscolo); il marchio prende il tone dal colore di fondo della pagina */}
      <div style={{ width: 480, alignSelf: 'center' }}>
        <ShotcraftWordmark size={30} markScale={1.6} gap={14} tone={mark} color={ink} />
      </div>
      <div style={{ ...type(28, 500), color: sub, flex: 1 }}>Shot Recipe Journal</div>
      <div style={{ ...type(26, 500, { mono: true }), color: sub }}>Nº 07 — 2026</div>
    </div>
    <div style={{ position: 'absolute', left: 96, right: 96, top: 152, height: 2, background: ink, transform: `scaleX(${rule})`, transformOrigin: '0 50%' }} />
    {/* In alto a destra: capitolo + testo (cade nelle colonne 8–12) */}
    <div style={{ position: 'absolute', left: 7 * W, top: 250, width: 4 * W + 40, color: ink }}>
      <div style={{ ...type(28, 800, { caps: true }), letterSpacing: '0.2em', color: accent }}>{chapter}</div>
      <div style={{ ...type(52, 560), lineHeight: 1.14, letterSpacing: '-0.025em', marginTop: 26, whiteSpace: 'pre-line' }}>{body}</div>
    </div>
    {/* Scritta gigante: dalla colonna 1 (il margine inferiore è lasciato sufficiente per le discendenti dell'originale «Rhythm») */}
    <div style={{
      position: 'absolute', left: 84, bottom: 156, color: ink, fontFamily: FONT.sans, fontSize: 400, fontWeight: 850,
      letterSpacing: '-0.065em', lineHeight: 0.8, whiteSpace: 'nowrap',
    }}>
      {word}<span style={{ color: dot }}>.</span>
    </div>
    <div style={{ position: 'absolute', right: 96, bottom: 168, color: sub, ...type(28, 500, { mono: true }) }}>{page}</div>
  </div>
);

const PageA: React.FC = () => (
  <Page mark="light" bg="#f3eee4" ink={L.ink} sub={L.ink2} accent={RED} line={alpha(L.ink, 0.07)} chapter="Chapter 01"
    word="Frame" dot={RED} body={"Shot recipes for\ncinematic product films."} page="01 / 02" />
);
const PageB: React.FC<{ rule?: number }> = ({ rule }) => (
  <Page mark="dark" bg={RED} ink={CREAM} sub={alpha(CREAM, 0.72)} accent={L.ink} line={alpha(CREAM, 0.13)} chapter="Chapter 02"
    word="Craft" dot={L.ink} body={"Direct the film.\nLet the agent shoot it."} page="02 / 02" rule={rule} />
);

// La fetta di una lamella: ritaglio esterno largo 160, livello interno con l'intera pagina in offset negativo per l'allineamento
const Slice: React.FC<{ x: number; children: React.ReactNode }> = ({ x, children }) => (
  <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: -x, top: 0, width: 1920, height: 1080 }}>{children}</div>
  </div>
);

// Luce sulla faccia della lamella: oscuramento in controluce + un highlight che sfiora la faccia quando gira verso la luce principale (θf = angolo di rotazione di quella faccia rispetto alla vista frontale, 0–90°)
const FaceLight: React.FC<{ th: number; lead: 'left' | 'right' }> = ({ th, lead }) => {
  const r = (th * Math.PI) / 180;
  const shade = 0.5 * Math.sin(r);
  const spec = 0.22 * Math.max(0, Math.cos((th - 35) * (Math.PI / 70))) * Math.sin(r * 2 > Math.PI ? Math.PI : r * 2);
  return (
    <>
      <div style={{
        position: 'absolute', inset: 0,
        background: `linear-gradient(${lead === 'left' ? 90 : 270}deg, rgba(20,12,6,${(shade * 0.7).toFixed(3)}) 0%, rgba(20,12,6,${shade.toFixed(3)}) 100%)`,
      }} />
      {spec > 0.005 && <div style={{ position: 'absolute', inset: 0, background: `rgba(255,248,236,${spec.toFixed(3)})`, mixBlendMode: 'screen' }} />}
      {/* Filo di luce sul bordo della lamella */}
      <div style={{ position: 'absolute', top: 0, bottom: 0, [lead]: 0, width: 2, background: `rgba(255,250,240,${(0.7 * Math.sin(r)).toFixed(3)})` } as React.CSSProperties} />
    </>
  );
};

export const BlindsSlice: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = 1 + 0.006 * ramp(frame, 0, WAVE0, EASE.smooth)
    + 0.014 * ramp(frame, WAVE0, 26, EASE.smooth) * (1 - ramp(frame, 60, 34, EASE.smooth));
  const rule = frame < UNMASK ? 1 : ramp(frame, UNMASK + 2, 20, EASE.snappy);

  let body: React.ReactNode;
  if (frame < startOf(0)) {
    body = <PageA />;
  } else if (frame >= UNMASK) {
    // Togliere la maschera: la pagina B esce intera diretta, il filo sottile dell'intestazione viene ridisegnato una volta (il battito di «assestamento» dopo il voltare pagina)
    body = <PageB rule={rule} />;
  } else {
    body = (
      <>
        {/* Scanalatura scura dietro le lamelle: la parete scoperta quando la lamella è in piedi di lato */}
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, #1d1712 0%, #120d0a 100%)' }} />
        <div style={{ position: 'absolute', inset: 0, perspective: 1900, perspectiveOrigin: '50% 50%' }}>
          {Array.from({ length: STRIPS }, (_, i) => {
            const x = i * W;
            const th = angleOf(frame, i);
            const front = th < 90;
            return (
              <div key={i} style={{
                position: 'absolute', left: x, top: 0, width: W, height: 1080, transformStyle: 'preserve-3d',
                transform: `rotateY(${(-th).toFixed(3)}deg)`, transformOrigin: '50% 50%',
              }}>
                {/* Fronte: fetta di A */}
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', overflow: 'hidden' }}>
                  <Slice x={x}><PageA /></Slice>
                  {front && th > 0.05 && <FaceLight th={th} lead="left" />}
                </div>
                {/* Retro: fetta di B (pre-ruotato di 180°, quando la lamella ha completato la rotazione guarda esattamente in avanti, senza specchiatura) */}
                <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', overflow: 'hidden', transform: 'rotateY(180deg)' }}>
                  <Slice x={x}><PageB /></Slice>
                  {!front && Math.abs(180 - th) > 0.05 && <FaceLight th={Math.min(90, Math.abs(180 - th))} lead="right" />}
                </div>
              </div>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${cam.toFixed(5)})`, transformOrigin: '50% 50%' }}>
        {body}
      </div>
      {/* Livello condiviso di vignettatura e grana della carta: se ne disegna uno solo, comune alle due pagine (nelle giunzioni della transizione le vignettature non si sommano) */}
      <Vignette strength={0.2} inner={0.5} color={L.shadow} />
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};
