// multiplane parallax (seconda riprogettazione) — la vera pagina scomposta in 3 livelli di profondità con scorrimento laterale: lo stesso spostamento drive moltiplicato per il coefficiente di ogni strato
// (lontano 0.35x / medio 0.7x / vicino 1.4x), il gradiente di velocità trasforma un singolo scorrimento in «uno scivolare nello spazio».
//
// Scelte di progetto
// - look: sand (beige + terracotta, caldo, effetto carta). La vera pagina projects è già color carta bianco caldo, si fonde naturalmente con sand —
//   questa inquadratura è un gruppo di nature morte di prodotto sul piano di un tavolo in luce calda sfiorate da una camera su binario, non un movimento di pagina web.
// - Ognuno dei tre strati ha le sue ancore di profondità:
//   sfondo: screenshot dell'intera pagina ridotto di un gradino, sfocato 5px, desaturato, velatura d'aria calda densa in alto e leggera in basso (si ritira a ambiente);
//   strato intermedio: 10 vere card di progetto (440px, strato principale di lettura, assolutamente nitido, due strati di ombre morbide calde che cadono sul «piano del tavolo»);
//   primo piano: 5 capsule-etichetta ingrandite color terracotta / inchiostro (prese dalle etichette reali sulle card) che sfiorano la camera, sfocate dalla profondità di campo + scia orizzontale in base alla velocità.
// - Testo fissato sul quadro (strato 0x): in alto a sinistra sopratitolo (logo video-shotcraft + nome) + titolo da 120px «Your page, in depth.» + frase secondaria, è il riferimento immobile di tutto il video —
//   il testo sta fermo e il mondo si muove, così la parallasse si legge meglio.
// - Il binario ha un punto di arrivo: quando drive si assesta card4 si ferma esattamente al centro del quadro, poi si solleva (elevation 6→26, 1.035x) + contorno terracotta +
//   angolo «In focus», il fotogramma finale è un poster completo.
//
// Tabella dei tempi (30fps, 165f)
//   0–6     partenza: i tre strati sono già nel quadro, il titolo comincia a salire parola per parola (il fotogramma 1 non è un quadro vuoto)
//   6–136   binario 130f: in-out asimmetrico (partenza morbida, tratto centrale uniforme, arrivo molto morbido), spostamento totale dello strato intermedio 1020px
//   4–40    titolo: la spaziatura del sopratitolo si stringe (4) → il titolo sale parola per parola (8) → frase secondaria (26)
//   122–144 il protagonista si solleva: card4 si alza + contorno + angolo (curva out, ~8f dopo la convergenza della posizione)
//   144–164 hold 20f: lo sfondo deriva lentissimo di 4px, l'immagine è viva
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'os-engine';
import layout from '../../_textures/live-layout.json';
import { EASE, SpeedBlur, bezier, mix, ramp, softShadow, velocity } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const MULTIPLANE_DUR = 165;

const L = LOOKS.sand;
const CARDS = layout.projects.cards;
const DRIVE_EASE = bezier(0.45, 0, 0.18, 1);
const HERO = 3; // card4
const MID_W = 440;
const GAP = 500; // Passo delle card dello strato intermedio
const ROW_X = 260; // Bordo sinistro della card 0 (coordinate dello strato intermedio)
const ROW_Y = 410;
// Quantità totale di drive: quando lo strato intermedio (0.7x) si assesta, il centro di card4 è esattamente al centro dello schermo
const MID_END = 960 - (ROW_X + HERO * GAP + MID_W / 2);
const DRIVE = -MID_END / 0.7;
const driveAt = (f: number) => DRIVE * ramp(f, 6, 130, DRIVE_EASE) + 4 * ramp(f, 136, 29, EASE.smooth);

// Capsule del primo piano: le etichette sono prese dai tag reali sulle card; x è in coordinate dello strato di primo piano, y in coordinate dello schermo.
// All'assestamento (spostamento del primo piano −2040) restano solo due, EdgeAI / ASR, appoggiate sul bordo inferiore del quadro come bordo di primo piano, le altre sono già scivolate fuori dal quadro
const PILLS = [
  { t: 'Calibration', x: 1200, y: 880, tone: 'accent' },
  { t: 'Routing', x: 1640, y: 296, tone: 'ink' },
  { t: 'EdgeAI', x: 2600, y: 905, tone: 'paper' },
  { t: 'Benchmark', x: 4300, y: 300, tone: 'ink' },
  { t: 'ASR', x: 3720, y: 860, tone: 'accent' },
] as const;

export const MultiplaneReal: React.FC = () => {
  const frame = useCurrentFrame();
  const drive = driveAt(frame);
  const vFg = -1.4 * velocity(driveAt, frame); // Velocità a schermo del primo piano (px/fotogramma)
  const lift = ramp(frame, 122, 22, EASE.out);
  const ring = ramp(frame, 128, 16, EASE.snappy);
  const kick = ramp(frame, 4, 20, EASE.snappy);
  const sub = ramp(frame, 26, 18, EASE.out);

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.3, y: 0.0 }} fill={{ x: 0.85, y: 1 }} grain={0.06}>
        {/* Sfondo 0.35x: l'intera pagina ridotta di un gradino, sfocata, desaturata (il bianco della pagina e il colore di fondo coincidono, lo scorrimento non scopre i bordi) */}
        <div style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${(-drive * 0.35).toFixed(2)}px)`, filter: 'blur(5px) saturate(0.7)', opacity: 0.75 }}>
          <Img src={staticFile('textures/live/projects-full.png')} style={{ position: 'absolute', left: -40, top: -170, width: 2100 }} />
        </div>
        {/* Prospettiva aerea: sopra lo sfondo una velatura calda sottile, più densa nella parte alta */}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${alpha(L.bg[0], 0.82)} 0%, ${alpha(L.bg[1], 0.62)} 50%, ${alpha(L.bg[2], 0.55)} 100%)` }} />
        {/* Tavolo: la superficie che regge le ombre portate delle card dello strato intermedio, una linea d'orizzonte di luce molto tenue */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: ROW_Y + 330, height: 340, background: `linear-gradient(180deg, ${alpha(L.shadow, 0)}, ${alpha(L.shadow, 0.06)} 40%, ${alpha(L.shadow, 0.02)})` }} />
      </Stage>

      {/* Strato intermedio 0.7x: il vero mazzo di card in fila (strato principale di lettura, senza blur) */}
      <div style={{ position: 'absolute', left: 0, top: ROW_Y, transform: `translateX(${(-drive * 0.7).toFixed(2)}px)` }}>
        {CARDS.map((c, k) => {
          const hero = k === HERO;
          const h = (MID_W * c.h) / c.w;
          const e = hero ? mix(6, 26, lift) : 6;
          return (
            <div key={c.file} style={{
              position: 'absolute', left: ROW_X + k * GAP, top: (312 - c.h) * (MID_W / c.w) * 0.5, width: MID_W, height: h, borderRadius: 12, overflow: 'hidden',
              transform: hero ? `translateY(${(-14 * lift).toFixed(2)}px) scale(${(1 + 0.035 * lift).toFixed(4)})` : undefined,
              boxShadow: `0 0 0 ${hero ? (2.5 * ring).toFixed(2) : 0}px ${alpha(L.accent, 0.9)}, ${softShadow(e, { color: L.shadow, strength: 1.2 })}`,
            }}>
              <Img src={staticFile(`textures/live/${hero ? 'card4-hires.png' : c.file}`)} style={{ width: '100%', height: '100%' }} />
            </div>
          );
        })}
        {/* Angolo del protagonista: dopo il sollevamento cala dal bordo superiore della card */}
        <div style={{
          position: 'absolute', left: ROW_X + HERO * GAP + 2, top: -64, height: 44, padding: '0 18px', borderRadius: 22, display: 'flex', alignItems: 'center', gap: 10,
          background: L.accent, color: L.onAccent, ...type(22, 700, { caps: true }), letterSpacing: '0.14em', whiteSpace: 'nowrap',
          opacity: ring, transform: `translateY(${((1 - ring) * 14 - 14 * lift).toFixed(2)}px)`,
          boxShadow: softShadow(8, { color: L.shadow }),
        }}>
          <span style={{ width: 8, height: 8, borderRadius: 4, background: L.onAccent }} />
          In focus
        </div>
      </div>

      {/* Primo piano 1.4x: le capsule-etichetta ingrandite sfiorano la camera (sfocate dalla profondità di campo, ombra portata più scura e più lontana), la scia orizzontale compare solo nei tratti veloci */}
      <SpeedBlur vx={vFg} amount={0.2} max={10}>
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(-drive * 1.4).toFixed(2)}px)` }}>
          {PILLS.map((p) => {
            const bg = p.tone === 'accent' ? L.accent : p.tone === 'ink' ? L.ink : L.surface;
            const fg = p.tone === 'paper' ? L.ink : L.onAccent;
            return (
              <div key={p.t} style={{
                position: 'absolute', left: p.x, top: p.y, height: 128, padding: '0 56px', borderRadius: 64, display: 'flex', alignItems: 'center',
                background: bg, color: fg, ...type(60, 650), filter: 'blur(7px)', opacity: 0.92,
                boxShadow: `0 40px 70px -10px ${alpha(L.shadow, 0.35)}`,
              }}>{p.t}</div>
            );
          })}
        </div>
      </SpeedBlur>

      {/* Strato 0x: titolo fissato sul quadro */}
      <div style={{ position: 'absolute', left: 120, top: 96 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...type(22, 700, { caps: true }), letterSpacing: `${mix(0.5, 0.18, kick).toFixed(3)}em`, color: L.accent, opacity: kick }}>
          <ShotcraftMark size={34} tone="light" />
          <span style={{ textTransform: 'none', fontFamily: BRAND.font, fontSize: 26, fontWeight: 700, letterSpacing: '0.03em', color: L.ink }}>{BRAND.name}</span>
          <span style={{ width: 28, height: 2, background: L.accent }} />
          2.5D camera moves
        </div>
        <div style={{ marginTop: 18, ...type(120, 760), color: L.ink }}>
          <TextReveal text="Your page, in depth." by="word" variant="rise" start={8} each={20} gap={4} />
        </div>
      </div>
      <div style={{ position: 'absolute', right: 120, top: 196, width: 520, textAlign: 'right', ...type(34, 450), lineHeight: 1.35, color: L.ink2, opacity: sub, transform: `translateY(${((1 - sub) * 14).toFixed(1)}px)` }}>
        Screenshots, split into layers and flown in 2.5D.
      </div>
    </AbsoluteFill>
  );
};
