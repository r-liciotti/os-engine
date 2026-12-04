// page-waterfall-wall —— muro a cascata di pagine: ritagli di screenshot di pagine reali disposti in 3 colonne, che scorrono all'infinito a velocità diverse e in direzioni opposte su una parete inclinata all'indietro,
// con una lenta spinta della camera sullo strato esterno, per la panoramica di «tanto contenuto che non finisce di scorrere».
// Livello di matericità (rifacimento):
// · il materiale usa solo ritagli a livello di scheda (card1–10, senza riutilizzo tra colonne); lo screenshot di pagina intera vuota projects-empty che prima era mescolato e
//   i sottili ritagli lunghi della barra di ricerca 2032×88 nel muro si leggevano come schede vuote / frammenti di barre, e sono stati eliminati
// · 3 colonne larghe 420px, l'intero muro contenuto nell'immagine (con colonne di 560 × 1.2 le colonne laterali venivano tagliate a metà dalla cornice, e il testo delle colonne sinistra e destra aveva una grave distorsione prospettica)
// · ingrandimento e lenta spinta del muro passano al CSS zoom (scala a livello di layout), il testo dei ritagli è rasterizzato alla dimensione visualizzata (Q2), non più ammorbidito dall'ingrandimento
// · il colore pieno #101014 + la maschera a gradiente di colore pieno sono sostituiti da: fondo scuro dai toni freddi con luce morbida (dietro al muro un debole residuo di luce indaco) + sfumatura in alto e in basso
//   (il gradiente prende i colori effettivi dei bordi superiore e inferiore del fondo) + leggero scurimento dell'estremo lontano in alto (prospettiva atmosferica) + vignettatura + grana
// · le schede ritaglio hanno filo sottile e bordo superiore illuminato, l'ombra portata diventa a due strati (ombra di contatto + ombra ambientale)
// I percorsi del materiale si leggono tutti da textures/live/ (coerente con il banco di lavoro / public del modello).
import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'os-engine';
import { Backdrop, Grain } from '../../_fixtures/Polish';
import { VerticalTicker, TickerColumn } from './VerticalTicker';

export const PAGE_WATERFALL_WALL_DURATION = 150; // 5s (corpo in loop infinito, da tagliare secondo la sezione)

const BG = '#0d0e13';
const ZOOM = 1.2; // Valore di base che compensa la contrazione prospettica (scale 1.2 della ricetta)
const PUSH = 0.06; // Lenta spinta della camera 1→1.06

const shot = (file: string) => (
  <div
    style={{
      position: 'relative',
      borderRadius: 20,
      overflow: 'hidden',
      background: '#fefcf9',
      boxShadow: '0 2px 4px rgba(0,0,0,0.35), 0 22px 48px -12px rgba(0,0,0,0.6)',
    }}
  >
    <Img src={staticFile(`textures/live/${file}`)} style={{ width: '100%', display: 'block' }} />
    {/* Filo sottile + bordo superiore illuminato (ritagliato dentro gli angoli arrotondati) */}
    <div
      style={{
        position: 'absolute', inset: 0, borderRadius: 20, pointerEvents: 'none',
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.10), inset 0 1px 0 rgba(255,255,255,0.9)',
      }}
    />
  </div>
);

// 3 colonne con velocità diverse e direzioni opposte (parametri della scheda: loop 12/9/14s, colonna centrale in senso contrario); 10 ritagli di schede distribuiti 4/3/3, senza riutilizzo tra colonne
export const buildColumns = (loops: [number, number, number]): TickerColumn[] => [
  {
    items: ['card1.png', 'card2.png', 'card3.png', 'card10.png'].map(shot),
    durationInSeconds: loops[0],
    direction: -1,
  },
  {
    items: ['card4.png', 'card5.png', 'card6.png'].map(shot),
    durationInSeconds: loops[1],
    direction: 1,
  },
  {
    items: ['card7.png', 'card8.png', 'card9.png'].map(shot),
    durationInSeconds: loops[2],
    direction: -1,
  },
];

// Sfumatura in alto e in basso: il colore del gradiente prende i colori effettivi del fondo scuro al bordo superiore / inferiore (sfumatura più lunga in alto all'estremo lontano), le righe entrano ed escono morbide
const FADE_TOP = 'linear-gradient(to bottom, #111319 0%, rgba(17,19,25,0.85) 10%, rgba(17,19,25,0) 30%)';
const FADE_BOTTOM = 'linear-gradient(to top, #08090c 0%, rgba(8,9,12,0.8) 8%, rgba(8,9,12,0) 22%)';

const Wall: React.FC<{ loops: [number, number, number]; zoom: number }> = ({ loops, zoom }) => (
  <AbsoluteFill>
    {/* zoom fa sì che il muro sia impaginato e rasterizzato alla dimensione visualizzata; all'interno una tela css larga 1920/zoom centrata dispone 3 colonne */}
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920 / zoom, height: 1080 / zoom, zoom }}>
      <VerticalTicker columns={buildColumns(loops)} backgroundColor="transparent" maskHeight={0} scale={1} columnWidth={420} gap={26} />
    </div>
    {/* Prospettiva atmosferica: l'estremo lontano del muro (parte alta dell'immagine) è leggermente scurito */}
    <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(13,14,19,0.5) 0%, rgba(13,14,19,0) 50%)', pointerEvents: 'none' }} />
    <AbsoluteFill style={{ background: FADE_TOP, pointerEvents: 'none' }} />
    <AbsoluteFill style={{ background: FADE_BOTTOM, pointerEvents: 'none' }} />
  </AbsoluteFill>
);

export const PageWaterfallWall: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  // La lenta spinta della camera è parassita sullo strato esterno, il muro cicla da sé e la camera va in una sola direzione (lineare su tutta l'inquadratura, come definito dalla ricetta)
  const push = interpolate(frame, [0, durationInFrames], [1, 1 + PUSH], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Backdrop tone="dark" light={{ x: 0.5, y: 0.42 }} accent="#5b63d3" grain={0} vignette={0} />
      <Wall loops={[12, 9, 14]} zoom={ZOOM * push} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(5,6,10,0) 55%, rgba(5,6,10,0.55) 100%)', pointerEvents: 'none' }} />
      <Grain opacity={0.08} blend="soft-light" />
    </AbsoluteFill>
  );
};

// Per l'autoverifica della giunzione: loop breve (3s=90f), senza spinta di camera, f0 e f90 devono coincidere pixel per pixel
export const SeamTest: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: BG }}>
    <Wall loops={[3, 3, 3]} zoom={ZOOM} />
  </AbsoluteFill>
);
