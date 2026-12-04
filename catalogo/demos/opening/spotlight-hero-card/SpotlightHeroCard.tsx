// spotlight-hero-card — un faro spazza la pagina e si blocca su una carta → avvicinamento obliquo di lato → la carta salta su e fluttua →
// il raggio di contorno fa due giri → torna al suo posto. Apertura di prodotto con un unico protagonista, che innalza l'oggetto centrale a protagonista di tutto il video.
//
// Secondo giro di riprogettazione (teatro grafite · faro al tungsteno):
// - look = graphite. Lo screenshot reale della pagina (Q1, texture intatta) viene messo in un teatro con le luci spente: l'intera pagina scende prima a ~14% di luminosità,
//   solo dentro la pozza del faro la pagina ha il suo colore; la luce è bianco caldo al tungsteno, con una colonna di luce volumetrica che scende dall'alto del quadro (dentro la colonna c'è pulviscolo).
//   L'accensione è un «clac»: 2f di accensione → 1f di ricaduta → si stabilizza, come una luce di palco spinta sulla leva.
// - La pozza di luce vaga per 3 tappe intermedie (l'operatore sta cercando qualcuno) → si blocca al centro della carta: la pozza si restringe + impulso di blocco + fuori dalla pozza si scurisce di un ulteriore livello.
// - Camera: vista frontale dell'intera pagina → in 18f si avvicina a un primo piano obliquo dalla posizione di camera a sinistra (rotY 34° dominante + rotX 8°), dopo l'avvicinamento si blocca del tutto (R1 vera quiete).
// - Carta: rise (overshoot) → sospensione con sin bob → reseat (leggera pressione all'atterraggio + un giro di luce color champagne a terra). Quando fluttua l'ombra che la carta proietta sulla pagina
//   si sposta lontano dalla direzione della luce, e con l'altezza si allarga e si sfoca (direzione della luce principale unificata: la luce viene da in alto, spostata a destra).
// - Il raggio di contorno diventa oro champagne + nucleo bianco (l'accent2 di graphite), solo due giri al protagonista (Q4): lap1 veloce e luminoso, lap2 lento e debole.
// - Nota 3D (C3: stesso spazio 3D, stessa camera): sulla pagina scura, in sans-serif bianco spesso, «Your product, / in motion.» (slogan di video-shotcraft),
//   dopo la parola chiave cresce una barra marker color champagne (il testo diventa inchiostro); quando la carta fa reseat anche la nota «ricade» sul piano della pagina (translateZ 92→4),
//   senza più uscire in anticipo — il finale è un poster completo: la carta nella luce + una frase sulla pagina.
//
// Tabella dei tempi (30fps, in tutto 172f):
//   0–6     fondo scuro: pagina a ~14% di luminosità; f2–6 accensione (luce-ricaduta-stabile)
//   6–34    la pozza di luce vaga per 3 tappe (smooth in-out, pausa di 2–3f tra le tappe)
//   34–44   blocco: la pozza si restringe sulla carta + impulso del 6%, fuori dalla pozza si scurisce 0.80→0.90
//   40–58   la camera si avvicina al primo piano obliquo (18f), la texture della carta ad alta definizione in dissolvenza incrociata 40–46
//   56–66   la carta salta su (10f con overshoot); 66–124 sospensione con bob (periodo 40f)
//   68–82   raggio lap1 (veloce, luminoso); 88–108 lap2 (lento, debole)
//   70–84   ingresso della nota (sale + si mette a fuoco), 84–96 cresce la barra marker
//   124–142 reseat (18f); la nota ricade in sincronia sulla pagina; 142 contatto a terra: un giro di luce a terra + leggera pressione
//   142–172 hold: la camera è bloccata, restano solo il pulviscolo nella colonna di luce e il respiro lentissimo della pozza di luce
import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, Easing } from 'os-engine';
import { PageCam2D, CamKey2D } from '../../_fixtures/PageCam2D';
import { EASE, FONT, Grain, ramp } from '../../_fixtures/Polish';
import { Dust, LOOKS, alpha } from '../../_fixtures/Look';
import layout from '../../_textures/live-layout.json';

export const SPOTLIGHT_HERO_CARD_DURATION = 172;

const L = LOOKS.graphite;
const GOLD = L.accent2; // Oro champagne: raggio / barra marker / luce a terra
const BEAM_CORE = 'rgba(255,250,238,0.98)';
const LAMP = '255,238,212'; // Bianco caldo al tungsteno
const PATCH = 'oklch(97.5% 0.008 82)';

const PAGE_H = layout.projects.pageH;
const MAIN = 3;
const CARD = layout.projects.cards[MAIN];
const MCX = CARD.x + CARD.w / 2; // ≈ 960
const MCY = CARD.y + CARD.h / 2; // 772
const RADIUS = 16;

// — Beat —
const LOCK = 34;
const PUSH0 = 40;
const PUSH1 = 58;
const RISE0 = 56;
const RISE1 = 66;
const RESEAT0 = 124;
const LAND = 142;

const CAM_KEYS: CamKey2D[] = [
  { frame: 0, cx: 960, cy: 600, zoom: 0.8, rotX: 0, rotY: 0, rotZ: 0, persp: 1200 },
  { frame: PUSH0, cx: 960, cy: 600, zoom: 0.8, rotX: 0, rotY: 0, rotZ: 0, persp: 1200 },
  { frame: PUSH1, cx: MCX - 105, cy: MCY - 10, zoom: 2.6, rotX: 8, rotY: 34, rotZ: 2, persp: 1200 },
  { frame: SPOTLIGHT_HERO_CARD_DURATION, cx: MCX - 105, cy: MCY - 10, zoom: 2.6, rotX: 8, rotY: 34, rotZ: 2, persp: 1200 },
];
const PUSH_EASE = Easing.bezier(0.35, 0, 0.2, 1);
const POP_EASE = Easing.bezier(0.2, 1.25, 0.3, 1);
const RESEAT_EASE = Easing.bezier(0.4, 0, 0.3, 1.05);

const clampOpt = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Versione a funzione pura della camera della pagina (stessa interpolazione e stessa matematica delle coordinate 3D di PageCam2D), perché lo strato della nota riusi la stessa camera
const camAt = (frame: number) => {
  let a = CAM_KEYS[0];
  let b = CAM_KEYS[CAM_KEYS.length - 1];
  for (let i = 0; i < CAM_KEYS.length - 1; i++) {
    if (frame >= CAM_KEYS[i].frame && frame <= CAM_KEYS[i + 1].frame) { a = CAM_KEYS[i]; b = CAM_KEYS[i + 1]; break; }
  }
  const t = a.frame === b.frame ? 1 : interpolate(frame, [a.frame, b.frame], [0, 1], { ...clampOpt, easing: PUSH_EASE });
  const m = (x?: number, y?: number) => (x ?? 0) + ((y ?? 0) - (x ?? 0)) * t;
  return { cx: m(a.cx, b.cx), cy: m(a.cy, b.cy), zoom: m(a.zoom, b.zoom), rotX: m(a.rotX, b.rotX), rotY: m(a.rotY, b.rotY), rotZ: m(a.rotZ, b.rotZ), persp: m(a.persp, b.persp) };
};
const NoteCam: React.FC<{ frame: number; children: React.ReactNode }> = ({ frame, children }) => {
  const c = camAt(frame);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, perspective: `${c.persp * c.zoom}px`, perspectiveOrigin: '960px 540px' }}>
        <div style={{
          position: 'absolute', width: 1920, height: PAGE_H, zoom: c.zoom, transformOrigin: `${c.cx}px ${c.cy}px`, transformStyle: 'preserve-3d',
          transform: `translate(${960 / c.zoom - c.cx}px, ${540 / c.zoom - c.cy}px) rotateY(${c.rotY}deg) rotateX(${c.rotX}deg) rotateZ(${c.rotZ}deg)`,
        }}>
          {children}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const SpotlightHeroCard: React.FC = () => {
  const frame = useCurrentFrame();

  // --- Accensione: luce → ricaduta → stabile (luce di palco spinta sulla leva) ---
  const lamp = interpolate(frame, [1, 3, 4, 6], [0, 1, 0.62, 1], clampOpt);

  // --- La pozza di luce vaga (% nello spazio dello schermo): 3 tappe intermedie, breve sosta tra le tappe → si blocca al centro della carta → con l'avvicinamento si sposta nel quadro ---
  const ST = [4, 10, 13, 19, 22, 28, LOCK, PUSH1];
  const spotX = interpolate(frame, ST, [24, 24, 72, 72, 38, 38, 50, 60], { ...clampOpt, easing: EASE.smooth });
  const spotY = interpolate(frame, ST, [30, 30, 40, 40, 62, 62, 64, 55], { ...clampOpt, easing: EASE.smooth });
  const poolBase = interpolate(frame, [22, LOCK, PUSH1], [400, 300, 470], { ...clampOpt, easing: EASE.swift });
  const pulse = interpolate(frame, [LOCK, LOCK + 4, LOCK + 10], [0, 0.06, 0], clampOpt);
  const breathe = 1 + 0.015 * Math.sin((frame - LAND) / 14) * ramp(frame, LAND, 20, EASE.out);
  const poolRx = poolBase * (1 + pulse) * breathe;
  const poolRy = poolBase * interpolate(frame, [PUSH0, PUSH1], [0.8, 0.92], clampOpt) * (1 + pulse) * breathe;
  const dark = interpolate(frame, [0, LOCK, PUSH1], [0.9, 0.92, 0.94], clampOpt); // Scurimento fuori dalla pozza
  // Dopo il blocco: la pozza circolare nello spazio dello schermo → la «luce a forma di carta» nello spazio della pagina (stessa camera, foro morbido a forma di carta). La carta sta più in alto di questo fondo scuro in z,
  // perciò la faccia della carta è illuminata da bordo a bordo, con contrasto dei colori originali; il decadimento avviene solo fuori dalla carta. Durante l'avvicinamento i due sistemi di luci si raccordano in dissolvenza incrociata.
  const cardLight = ramp(frame, LOCK + 4, PUSH1 - LOCK - 4, EASE.smooth);
  const holdBreath = 1 + 0.012 * Math.sin((frame - LAND) / 14) * ramp(frame, LAND, 20, EASE.out);

  // --- Carta: rise → hover → reseat ---
  const rise = interpolate(frame, [RISE0, RISE1], [0, 1], { ...clampOpt, easing: POP_EASE });
  const reseat = interpolate(frame, [RESEAT0, LAND], [0, 1], { ...clampOpt, easing: RESEAT_EASE });
  const lift = rise * (1 - reseat);
  const bob = Math.sin(((frame - RISE1) / 40) * Math.PI * 2) * 4 * lift;
  const z = 110 * lift + bob;
  const landed = frame >= LAND;
  const press = interpolate(frame, [LAND - 4, LAND - 1, LAND], [1, 0.997, 1], clampOpt);
  // Ombra proiettata: la luce viene da in alto spostata a destra → l'ombra cade in basso a sinistra, con l'altezza si allarga e si sfoca
  const shadow = `${-10 * lift}px ${10 * lift}px ${12 + 12 * lift}px rgba(10,8,6,${0.35 * lift}), ${-36 * lift}px ${48 * lift}px ${90 * lift}px rgba(10,8,6,${0.42 * lift})`;

  const slotVis = Math.min(1, rise * 2) * (1 - reseat);
  const landPulse = interpolate(frame, [LAND - 4, LAND, LAND + 14], [0, 1, 0], clampOpt);
  const slotEdge = Math.min(1, 0.45 * (1 - reseat)) + landPulse * 0.5;

  // --- Due giri del raggio di contorno ---
  const beam1Prog = interpolate(frame, [68, 82], [0, 1], { ...clampOpt, easing: EASE.linear });
  const beam1On = frame >= 67 && frame <= 83;
  const beam2Prog = interpolate(frame, [88, 108], [0, 1], { ...clampOpt, easing: EASE.swift });
  const beam2On = frame >= 87 && frame <= 109;
  const beamTrail = interpolate(frame, [108, 122], [0.4, 0], clampOpt);
  const bw = CARD.w + 6;
  const bh = CARD.h + 6;

  const hiresIn = interpolate(frame, [PUSH0, PUSH0 + 6], [0, 1], clampOpt);
  const rimOn = 0.5 * Math.min(1, lift + ramp(frame, PUSH0, 16, EASE.linear));

  // --- Nota ---
  const noteIn = ramp(frame, 70, 14, EASE.out);
  const noteSettle = interpolate(frame, [RESEAT0 - 4, LAND], [0, 1], { ...clampOpt, easing: RESEAT_EASE });
  const noteZ = 4 + (88 + Math.sin(((frame - 70) / 44) * Math.PI * 2) * 3) * (1 - noteSettle);
  const hl = ramp(frame, 84, 12, EASE.swift);

  // --- Colonna di luce volumetrica: la sorgente è in alto nel quadro spostata a destra, colpisce la pozza di luce ---
  const px = (spotX / 100) * 1920;
  const py = (spotY / 100) * 1080;
  const sx = px + 420;
  const sy = -720;
  const coneW = poolRx * 0.6;
  const cone = `${sx - 26}px ${sy}px, ${sx + 26}px ${sy}px, ${px + coneW}px ${py}px, ${px - coneW}px ${py}px`;

  return (
    <AbsoluteFill style={{ backgroundColor: L.bg[2] }}>
      <PageCam2D src="textures/live/projects-full.png" pageH={PAGE_H} keys={CAM_KEYS} ease={PUSH_EASE} bg={L.bg[1]}>
        {/* Una linea di luce di contorno sul lato vicino (bordo inferiore) del piano inclinato */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: 'rgba(255,240,220,0.8)', filter: 'blur(6px)', opacity: rimOn, pointerEvents: 'none' }} />

        {/* Fondo scuro nello spazio della pagina: l'intera pagina scurita, con solo nella posizione della carta un foro morbido a forma di carta (foro stretto σ22 + un giro di ampio trabocco di luce al 15% σ60); translateZ(1) lo mette sotto la carta */}
        {cardLight > 0.001 ? (
          <svg width={1920} height={PAGE_H} style={{ position: 'absolute', left: 0, top: 0, transform: 'translateZ(1px)', opacity: cardLight, pointerEvents: 'none' }}>
            <defs>
              <filter id="shc-tight" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22" /></filter>
              <filter id="shc-wide" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="60" /></filter>
              <mask id="shc-hole" maskUnits="userSpaceOnUse" x={0} y={0} width={1920} height={PAGE_H}>
                <rect x={0} y={0} width={1920} height={PAGE_H} fill="white" />
                <rect x={CARD.x - 60} y={CARD.y - 50} width={CARD.w + 120} height={CARD.h + 100} rx={70} fill="#262626" filter="url(#shc-wide)" />
                <rect x={CARD.x - 14} y={CARD.y - 14} width={CARD.w + 28} height={CARD.h + 28} rx={RADIUS + 14} fill="black" filter="url(#shc-tight)" />
              </mask>
            </defs>
            <rect x={0} y={0} width={1920} height={PAGE_H} fill="rgb(14,12,10)" fillOpacity={Math.min(0.97, 0.94 * holdBreath)} mask="url(#shc-hole)" />
          </svg>
        ) : null}

        <div style={{ transformStyle: 'preserve-3d' }}>
          {/* Toppa nella posizione originale dopo il decollo della carta + bordo che respira color champagne */}
          {slotVis > 0.02 || landPulse > 0.02 ? (
            <div style={{
              position: 'absolute', left: CARD.x - 2, top: CARD.y - 2, width: CARD.w + 4, height: CARD.h + 4, transform: 'translateZ(1.5px)',
              background: slotVis > 0.02 ? PATCH : 'transparent', borderRadius: RADIUS,
              boxShadow: `inset 0 0 26px rgba(150,110,40,${(0.14 * slotEdge).toFixed(3)})`, opacity: Math.max(slotVis, landPulse),
            }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, border: `1.5px solid ${GOLD}`, opacity: slotEdge, boxShadow: landPulse > 0.02 ? `0 0 ${(24 * landPulse).toFixed(1)}px ${alpha(GOLD, 0.8)}` : undefined }} />
            </div>
          ) : null}

          {/* Carta sospesa */}
          <div style={{
            position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h,
            transform: `translateZ(${(z + 2).toFixed(2)}px) scale(${press})`, transformOrigin: 'center center', transformStyle: 'preserve-3d',
          }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, overflow: 'hidden', boxShadow: landed ? 'none' : shadow }}>
              <Img src={staticFile(`textures/live/${CARD.file}`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
              <Img src={staticFile('textures/live/card4-hires.png')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', opacity: hiresIn }} />
              {/* Luce sulla faccia della carta in sospensione: luce calda in alto a destra → sfuma verso il basso a sinistra */}
              <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(200deg, rgba(${LAMP},0.35), rgba(${LAMP},0) 45%, rgba(20,16,10,0.08) 100%)`, opacity: lift, pointerEvents: 'none' }} />
            </div>
            <div style={{ position: 'absolute', inset: 0, borderRadius: RADIUS, // Luce di contorno: un filo sottile bianco caldo + un debordo leggerissimo, perché il contorno della carta si legga bene sulla pagina scura (si accende dopo il blocco)
              boxShadow: `inset 0 0 0 1px rgba(255,255,255,${(0.7 * lift).toFixed(3)}), 0 0 0 1.5px rgba(255,236,205,${(0.7 * cardLight).toFixed(3)}), 0 0 44px rgba(255,214,160,${(0.18 * cardLight).toFixed(3)})`, pointerEvents: 'none' }} />

            {/* Raggio di contorno: rettangolo SVG ad angoli arrotondati, un tratto d'arco in avanzamento con pathLength=1 */}
            {(beam1On || beam2On) && lift > 0.4 ? (
              <svg width={bw} height={bh} viewBox={`0 0 ${bw} ${bh}`} style={{
                position: 'absolute', left: -3, top: -3, overflow: 'visible', pointerEvents: 'none', opacity: beam1On ? 1 : 0.62,
                filter: `drop-shadow(0 0 6px ${alpha(GOLD, 0.9)}) drop-shadow(0 0 18px rgba(255,236,200,0.55))`,
              }}>
                <rect x={2} y={2} width={bw - 4} height={bh - 4} rx={RADIUS} fill="none" stroke={GOLD} strokeWidth={beam1On ? 5 : 3.5} strokeLinecap="round"
                  pathLength={1} strokeDasharray="0.16 1" strokeDashoffset={-(beam1On ? beam1Prog : beam2Prog)} />
                <rect x={2} y={2} width={bw - 4} height={bh - 4} rx={RADIUS} fill="none" stroke={BEAM_CORE} strokeWidth={beam1On ? 2.5 : 1.75} strokeLinecap="round"
                  pathLength={1} strokeDasharray="0.16 1" strokeDashoffset={-(beam1On ? beam1Prog : beam2Prog)} />
              </svg>
            ) : null}
            {beamTrail > 0.01 ? (
              <div style={{ position: 'absolute', inset: -3, borderRadius: RADIUS + 3, border: `1.5px solid ${GOLD}`, opacity: beamTrail, pointerEvents: 'none' }} />
            ) : null}
          </div>
        </div>

      </PageCam2D>

      {/* — Luci (spazio dello schermo) —
          ① Luci spente: multiply fuori dalla pozza scurisce fino a ~14% (nero caldo e non nero puro, mantiene la tinta);
          ② Pozza di luce: soft-light bianco caldo al tungsteno che schiarisce i mezzitoni + un debolissimo screen che alza;
          ③ Colonna di luce volumetrica + pulviscolo nella colonna (screen). */}
      <AbsoluteFill style={{
        // Decadimento quasi gaussiano: il centro è del tutto trasparente → il bordo è schiacciato a ~10% di luminosità; più stop fanno morbido il bordo della pozza, non un cerchio netto
        background: `radial-gradient(${(poolRx * 1.35).toFixed(1)}px ${(poolRy * 1.35).toFixed(1)}px at ${spotX}% ${spotY}%, rgba(14,12,10,0) 0%, rgba(14,12,10,0) 26%, rgba(14,12,10,${(dark * 0.25).toFixed(3)}) 44%, rgba(14,12,10,${(dark * 0.62).toFixed(3)}) 62%, rgba(14,12,10,${(dark * 0.9).toFixed(3)}) 80%, rgba(14,12,10,${dark.toFixed(3)}) 100%)`,
        mixBlendMode: 'multiply', pointerEvents: 'none', opacity: lamp * (1 - cardLight),
      }} />
      {/* Prima dell'accensione: l'intera pagina scurita (quando la luce viene accesa fa da passaggio con lo strato precedente) */}
      <AbsoluteFill style={{ background: 'rgba(14,12,10,1)', mixBlendMode: 'multiply', opacity: 0.84 * (1 - lamp), pointerEvents: 'none' }} />
      {/* Colore caldo al tungsteno dentro la pozza (soft-light, bassa intensità — la carta bianca non viene bruciata) */}
      <AbsoluteFill style={{
        background: `radial-gradient(${(poolRx * 1.2).toFixed(1)}px ${(poolRy * 1.2).toFixed(1)}px at ${spotX}% ${spotY}%, rgba(${LAMP},0.24) 0%, rgba(${LAMP},0.12) 50%, rgba(${LAMP},0) 80%)`,
        mixBlendMode: 'soft-light', pointerEvents: 'none', opacity: lamp * (1 - cardLight), // Si ritira dopo il blocco: sulla carta non si sovrappone alcun bagliore, il testo mantiene il contrasto nativo
      }} />
      {/* Colonna di luce volumetrica: trapezio + gradiente verticale + blur a grande raggio; dopo l'avvicinamento la colonna si attenua (la camera è più vicina alla sorgente, il corpo della colonna esce dal quadro) */}
      <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none', opacity: lamp * (1 - 0.45 * ramp(frame, PUSH0, 18, EASE.smooth)) }}>
        {/* Il blur sta nello strato esterno, il ritaglio in quello interno: i bordi del corpo della colonna sono morbidi */}
        <div style={{ position: 'absolute', inset: 0, filter: 'blur(28px)' }}>
          <div style={{
            position: 'absolute', inset: 0, clipPath: `polygon(${cone})`,
            background: `linear-gradient(${(Math.atan2(py - sy, px - sx) * 180 / Math.PI - 90).toFixed(1)}deg, rgba(${LAMP},0.34) 0%, rgba(${LAMP},0.16) 60%, rgba(${LAMP},0.06) 100%)`,
          }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, clipPath: `polygon(${cone})` }}>
          <Dust look={L} count={36} seed={4} drift={0.3} opacity={0.6} color="#fff1dc" />
        </div>
      </AbsoluteFill>
      {/* Strato della nota: stessa camera della pagina (camAt replica la matematica delle coordinate di PageCam2D), ma disegnato sopra lo strato delle luci —
          è testo «autoluminoso», non viene scurito dal multiply delle luci spente; il fondo scuro serve a schiacciare il testo delle carte vicine alle sue spalle */}
      <NoteCam frame={frame}>
          {/* Nota 3D: a sinistra della carta, stesso spazio 3D, stessa camera; al reseat ricade insieme sulla pagina */}
          {frame >= 70 ? (
            <div style={{ transformStyle: 'preserve-3d', pointerEvents: 'none' }}>
              {/* Ombra morbida della nota proiettata sulla pagina (si restringe e sparisce quando ricade sulla pagina) */}
              <div style={{
                position: 'absolute', left: 520, top: 760, width: 240, height: 70, transform: 'translateZ(2px)',
                background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.55), transparent 70%)', filter: 'blur(12px)',
                opacity: 0.5 * noteIn * (1 - noteSettle),
              }} />
              {/* Fondo scuro: la nota appoggiata sul testo delle carte vicine, senza fondo si contende la scena con il testo dietro (Q11); stesso piano 3D, stessa camera */}
              <div style={{
                position: 'absolute', left: 400, top: 600, width: 380, height: 240, // Il bordo destro si ferma prima del bordo sinistro della carta (x=781), senza schiacciare la faccia della carta
                transform: `translateZ(${(noteZ - 1).toFixed(2)}px) translateY(${((1 - noteIn) * 26).toFixed(2)}px)`,
                background: 'radial-gradient(ellipse 50% 50% at 52% 50%, rgba(16,14,12,0.97) 0%, rgba(16,14,12,0.9) 60%, rgba(16,14,12,0) 100%)',
                filter: 'blur(6px)', opacity: noteIn,
              }} />
              <div style={{
                position: 'absolute', left: 528, top: 662, width: 'max-content', whiteSpace: 'nowrap',
                transform: `translateZ(${noteZ.toFixed(2)}px) translateY(${((1 - noteIn) * 26).toFixed(2)}px)`,
                opacity: noteIn, filter: noteIn < 1 ? `blur(${((1 - noteIn) * 4).toFixed(2)}px)` : undefined,
                fontFamily: FONT.sans, letterSpacing: '-0.035em', lineHeight: 1.1,
              }}>
                <div style={{ fontSize: 34, fontWeight: 760, color: '#f6f3ec', textShadow: '0 2px 18px rgba(0,0,0,0.6)' }}>Your product,</div>
                <div style={{ position: 'relative', display: 'inline-block', marginTop: 2 }}>
                  <div style={{ position: 'absolute', left: -6, top: '8%', bottom: '2%', width: `calc(${hl.toFixed(4)} * (100% + 12px))`, background: GOLD, borderRadius: 4 }} />
                  <div style={{ position: 'relative', fontSize: 34, fontWeight: 760, color: hl > 0.55 ? '#14110c' : '#f6f3ec' }}>in motion.</div>
                </div>
              </div>
            </div>
          ) : null}
      </NoteCam>
      <Grain opacity={0.07} blend="soft-light" />
    </AbsoluteFill>
  );
};
