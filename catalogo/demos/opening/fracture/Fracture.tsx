// fracture — Fracture Reassemble ricomposizione dei frammenti (versione definitiva di motion-lab portata a Remotion nativo)
// 5×5 tessere si ricompongono da uno stato frammentato casuale nello spazio 3D (±grandi spostamenti + rotazione casuale sui tre assi) in un unico poster,
// vanno al loro posto a onda dal centro verso l'esterno secondo la distanza di Manhattan; dopo l'hold tutti i frammenti volano fuori dal quadro accelerando e ruotando nella direzione che si allontana dal centro.
// In avanti = apertura, al contrario = transizione. Coordinate di design 480×270 (DesignStage ingrandisce in proporzione), i parametri sono tarati su questo sistema di coordinate.
//
// Miglioramento della resa:
// - Le 25 tessere ritagliano **lo stesso poster** (ognuna con background-position spostato secondo la propria cella), solo a pezzi uniti si vede l'immagine completa,
//   e non 25 pezzi di patchwork ciascuno del proprio colore; poster = fondo scuro freddo + luce morbida in alto a sinistra + un arco di orizzonte luminoso in basso + titolo
// - Il titolo è stampato sul poster (ogni tessera porta la propria fetta di testo), si illumina durante l'hold; all'uscita il testo viene strappato via insieme ai frammenti, senza dissolvenza separata
// - Le tessere hanno luce/ombra secondo l'orientamento (più sono di taglio rispetto alla camera, più sono scure), 1px di riflesso luminoso sul bordo superiore; negli ultimi ~10f di assestamento una piccola oscillazione smorzata = lo «scatto» di incastro
// - Durante l'hold l'intero poster si avvicina lentissimamente del 3%; il segmento di volo (ricomposizione/dispersione) è avvolto in CameraMotionBlur, l'hold no
// - Lo sfondo passa dal piatto #0b0b10 a un fondo scuro con luce morbida tinta + una luce ambientale dietro il poster che si accende in base al grado di ricomposizione
// - DesignStage usa raster="zoom": il testo nelle tessere 3D è rasterizzato alla risoluzione di destinazione, senza ingrandire un bitmap con transform (Q2)
import React from 'react';
import { AbsoluteFill, CameraMotionBlur } from 'os-engine';
import { DesignStage, E, rand, seg, useT } from '../../_fixtures/Motion';
import { bezier, Backdrop, FONT, Grain } from '../../_fixtures/Polish';
import { ShotcraftWordmark } from '../../_fixtures/Brand';

export const FRACTURE_DURATION = 156; // 5200ms @30fps

const N = 5;
const ACCENT_HUE = 218; // Tinta d'accento del template, sostituibile per progetto (tutti i colori del poster ne derivano)
const PW = 380; // Dimensioni di design del poster (ricomposto)
const PH = 230;
const TW = PW / N; // 76 — passo della griglia
const TH = PH / N; // 46
const SEAM = 0.5; // Giunzioni (px di design, 2px dopo l'ingrandimento) — a pezzi uniti si vede ancora che sono tessere, senza però tagliare un tratto dalle lettere

// Curva di ricomposizione: partenza morbida, centro veloce, lunga decelerazione prima di assestarsi (più «risucchiata» nell'alloggiamento della simmetrica inOutCubic)
const landEase = bezier(0.42, 0, 0.3, 1);

// Immagine di fondo del poster (intera, disegnata a PW×PH; ogni tessera prende la propria cella)
const h = ACCENT_HUE;
const POSTER_BG = [
  // Arco di orizzonte luminoso in basso: un sottile anello luminoso + alone morbido all'esterno
  `radial-gradient(circle at 64% 168%, rgba(0,0,0,0) 0 61%, hsla(${h},80%,78%,0.85) 61.6%, hsla(${h},70%,62%,0.28) 63.2%, hsla(${h},60%,50%,0) 70%)`,
  // Luce del suolo dentro l'arco
  `radial-gradient(ellipse 70% 55% at 64% 100%, hsla(${h},70%,55%,0.32) 0%, hsla(${h},70%,45%,0) 70%)`,
  // Luce principale in alto a sinistra
  `radial-gradient(ellipse 55% 75% at 18% 0%, hsla(${h},45%,78%,0.30) 0%, hsla(${h},45%,70%,0) 65%)`,
  // Colore di fondo: gradiente verticale di fondo scuro freddo
  `linear-gradient(165deg, hsl(${h},30%,21%) 0%, hsl(${h},34%,12%) 55%, hsl(${h},38%,8%) 100%)`,
].join(', ');

// Tabella dei parametri delle tessere: cella + stato frammentato casuale di ingresso + direzione di uscita (i seed sono del tutto identici a effect.js)
const TILES = Array.from({ length: N * N }, (_, seed) => {
  const r = Math.floor(seed / N);
  const c = seed % N;
  // Direzione di uscita: in allontanamento dal centro del quadro (alla tessera centrale si dà un angolo casuale), per garantire che tutte volino fuori dal quadro
  const ang =
    r === 2 && c === 2
      ? rand(seed + 300) * Math.PI * 2
      : Math.atan2(r - 2 + (rand(seed + 310) - 0.5) * 0.8, c - 2 + (rand(seed + 320) - 0.5) * 0.8);
  return {
    r,
    c,
    dx: (rand(seed) - 0.5) * 900,
    dy: (rand(seed + 50) - 0.5) * 600,
    dz: (rand(seed + 100) - 0.3) * 700,
    rx: (rand(seed + 150) - 0.5) * 360,
    ry: (rand(seed + 200) - 0.5) * 360,
    rz: (rand(seed + 250) - 0.5) * 360,
    exX: Math.cos(ang) * (620 + rand(seed + 330) * 260),
    exY: Math.sin(ang) * (470 + rand(seed + 340) * 220),
    exR: (rand(seed + 350) - 0.5) * 300,
    wob: rand(seed + 360) < 0.5 ? -1 : 1, // Direzione della piccola oscillazione di incastro
    delay: (Math.abs(r - 2) + Math.abs(c - 2)) * 0.045,
  };
});

// Testo sul poster: sopratitolo + wordmark di video-shotcraft (logo + wordmark minuscolo; stampato sul poster, ritagliato insieme alle tessere)
const PosterType: React.FC<{ on: number }> = ({ on }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: PW,
      height: PH,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      // Margine inferiore di 16 (= altezza del sopratitolo + gap): il centro del wordmark cade esattamente sul centro della tessera della riga 3 (y=115), il logo non viene tagliato dalla giunzione orizzontale
      paddingBottom: 16,
      boxSizing: 'border-box',
      fontFamily: FONT.sans,
      color: '#f3f5fb',
      opacity: on,
    }}
  >
    <div style={{ fontSize: 8.5, fontWeight: 600, letterSpacing: '0.24em', color: `hsla(${h},70%,86%,0.85)` }}>
      INTRODUCING
    </div>
    {/* Con corpo 22 l'intera riga è centrata e il logo cade esattamente dentro la tessera della colonna 2 (x≈76–119), senza attraversare la giunzione verticale */}
    <ShotcraftWordmark size={22} tone="dark" gap={9} />
  </div>
);

const Scene: React.FC = () => {
  const t = useT();
  const T = FRACTURE_DURATION - 1; // Conversione t→fotogrammi
  const typeOn = seg(t, 0.42, 0.52, E.outCubic);
  // Avvicinamento lentissimo nel segmento di hold (parte da 0.45, durante la dispersione mantiene la velocità senza fermarsi di colpo)
  const push = 1 + 0.03 * seg(t, 0.45, 1, E.inOutQuad);
  // Grado di ricomposizione → luce ambientale dietro il poster
  const whole = seg(t, 0.28, 0.55, E.outCubic) * (1 - seg(t, 0.7, 0.86, E.inQuad));
  return (
    <DesignStage raster="zoom">
      <Backdrop tone="dark" light={{ x: 0.5, y: 0.08 }} accent={`hsl(${h},70%,60%)`} grain={0} vignette={0.55} />
      {/* Luce ambientale dietro il poster: si accende a pezzi uniti, come se il poster emettesse luce */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse 52% 56% at 50% 52%, hsla(${h},70%,58%,0.26) 0%, hsla(${h},70%,50%,0) 70%)`,
          opacity: whole,
        }}
      />
      <div style={{ position: 'absolute', inset: 0, perspective: 900, overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: PW,
            height: PH,
            margin: `${-PH / 2}px 0 0 ${-PW / 2}px`,
            transformStyle: 'preserve-3d',
            transform: `scale(${push})`,
          }}
        >
          {TILES.map((tl, i) => {
            const land = tl.delay + 0.34;
            const tin = seg(t, tl.delay, land, landEase);
            // Finestra di uscita ristretta: l'ultima tessera d'angolo decolla a 0.79 e finisce di volare prima di 0.97 (con il decollo originale a 0.85 a t=1 non era ancora uscita dal quadro)
            const tout = seg(t, 0.7 + tl.delay * 0.5, 0.7 + tl.delay * 0.5 + 0.18, E.inCubic);
            const inv = 1 - tin; // Ingresso: stato frammentato → al posto
            // Piccola oscillazione di incastro: entro ~10f dall'assestamento una singola oscillazione smorzata di rotateX (≤2.5°) + una lieve pressione in z
            const since = (t - land) * T; // Fotogrammi trascorsi dopo l'assestamento
            const settle = since > 0 && since < 14 ? Math.exp(-since / 3.2) * Math.sin(since * 0.75) : 0;
            const rx = tl.rx * inv + tl.wob * 2.5 * settle;
            const ry = tl.ry * inv;
            const rz = tl.rz * inv + tl.exR * tout;
            const tz = tl.dz * inv - 4 * Math.abs(settle);
            // Luce/ombra per orientamento: più la normale si allontana dalla camera più è scuro (cosθ = cos rx · cos ry)
            const facing = Math.abs(Math.cos((rx * Math.PI) / 180) * Math.cos((ry * Math.PI) / 180));
            const shade = (1 - facing) * 0.6;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: tl.c * TW + SEAM / 2,
                  top: tl.r * TH + SEAM / 2,
                  width: TW - SEAM,
                  height: TH - SEAM,
                  borderRadius: 1.6,
                  overflow: 'hidden',
                  transform: `translate3d(${tl.dx * inv + tl.exX * tout}px,${tl.dy * inv + tl.exY * tout}px,${tz}px)
          rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`,
                  opacity: Math.min(1, tin * 2.5), // L'uscita non è una dissolvenza, i corpi solidi volano fuori dal quadro
                  boxShadow: `inset 0 0.35px 0 rgba(255,255,255,0.16), inset 0 0 0 0.3px rgba(255,255,255,0.07)`,
                }}
              >
                {/* La fetta di poster di questa cella (immagine di fondo + testo), con offset inverso secondo la cella */}
                <div style={{ position: 'absolute', left: -tl.c * TW - SEAM / 2, top: -tl.r * TH - SEAM / 2, width: PW, height: PH, background: POSTER_BG }}>
                  <PosterType on={typeOn} />
                </div>
                {/* luce/ombra per orientamento */}
                {shade > 0.004 && <div style={{ position: 'absolute', inset: 0, background: `rgba(4,6,12,${shade.toFixed(3)})` }} />}
              </div>
            );
          })}
        </div>
      </div>
    </DesignStage>
  );
};

export const Fracture: React.FC = () => {
  const t = useT();
  // Il motion blur si applica solo ai segmenti di volo: ricomposizione (t<0.53) e dispersione (t>0.7); l'hold serve a leggere il testo, resta nitido
  const flying = t < 0.53 || t > 0.7;
  return (
    <AbsoluteFill>
      {flying ? (
        <CameraMotionBlur shutterAngle={170} samples={8}>
          <Scene />
        </CameraMotionBlur>
      ) : (
        <Scene />
      )}
      {/* La grana sta fuori dal blur (il campionamento multiplo cancellerebbe la grana) */}
      <Grain opacity={0.08} blend="soft-light" />
    </AbsoluteFill>
  );
};
