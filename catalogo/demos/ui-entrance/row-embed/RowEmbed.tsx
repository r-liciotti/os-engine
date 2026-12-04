// row-embed —— le righe di contenuto scendono dall'alto, si raddrizzano con rotateX e, nell'istante dell'incastro, sul bordo inferiore si accende una fessura nel colore d'accento
// Inquadratura di pagina di dettaglio/lista in cui «i dati strutturati crescono nella pagina». L'implementazione di riferimento è estratta da template SceneDetail:
// le righe entrano una per una dall'alto a ritmo (perspective translateY(−120·air) + rotateX(16°·air) +
// scale con leggero overshoot e poi rimbalzo press), la posizione della riga è prima coperta da una toppa del colore di fondo della pagina come segnaposto, dopo l'atterraggio scompare e lascia trasparire la texture,
// nell'istante dell'incastro una fessura da 2px nel colore d'accento sul bordo inferiore della riga si espande dal centro verso i lati e poi sfuma, la camera contemporaneamente scende lentamente in panoramica.
// Ritmo (rifacimento di matericità): cue = 12/22/31/39/46 (intervallo in calo da 10 a 7, la pioggia di righe cade sempre più veloce), volo 12f,
// l'ultima riga atterra a 58f, la fessura nel colore d'accento si chiude a 66f ≤ budget dell'inquadratura di 68f.
// Corpo in volo = ritaglio dell'immagine di fondo dello screenshot dell'intera pagina con offset negativo (Q1: il ritaglio non ridisegna il contenuto).
// Punti del rifacimento di matericità:
// - la toppa dello slot vuoto prende il vero colore di fondo della pagina #f9f6f1 (il vecchio #fdfcfa era troppo bianco, i cinque slot si leggevano come un'unica lastra bianca), e disegna una
//   leggerissima cornice tratteggiata dello slot — lo spettatore vede «qui c'è un posto vuoto che aspetta», all'atterraggio «si incastra» (Q9);
// - la caduta diventa «si schianta nello slot con accelerazione» (nel tratto finale c'è ancora velocità) + rimbalzo press, nel tratto di volo si aggiunge motion blur verticale in base alla velocità;
// - l'ombra di contatto dello slot si stringe e si fa solida man mano che la riga si avvicina (vicino a terra piccola e piena), quando è sollevata è un'ombra ambientale grande e sfocata;
// - l'inquadratura della camera ora è interamente riempita dalla pagina per tutto il tempo (prima il punto di partenza mostrava uno spazio vuoto oltre la cima della pagina e il punto di arrivo 160px di spazio vuoto oltre il fondo).
import React from 'react';
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame, Easing } from 'os-engine';
import { PageCam2D, CamKey2D } from '../../_fixtures/PageCam2D';
import { Grain, Vignette } from '../../_fixtures/Polish';
import layout from '../../_textures/live-layout.json';

export const ROW_EMBED_DURATION = 68;

const DETAIL_H = layout.detail.pageH;
const rows = layout.detail.rows;
const PAGE_BG = '#f9f6f1'; // Il vero colore di fondo dell'area di contenuto nello screenshot (campionato pixel per pixel)

// Partenza cy=500@1.12: la cima della pagina è appena uscita dall'inquadratura; arrivo cy=740@1.25: scendendo in panoramica e avvicinandosi leggermente, il fondo della pagina aderisce al bordo inferiore dell'inquadratura,
// Il bordo superiore dell'inquadratura cade tra la linea di separazione «Modifica metadati» e «Informazioni sul progetto» (senza tagliare a metà una riga di testo)
const DETAIL_CAM: CamKey2D[] = [
  { frame: 0, cx: 960, cy: 500, zoom: 1.12 },
  { frame: 68, cx: 960, cy: 740, zoom: 1.25 },
];

const CUES = [12, 22, 31, 39, 46];
const FLY = 12;
// Caduta: partenza lenta, nel tratto finale si schianta nello slot ancora con velocità (pendenza finale≈1.25), l'urto è assorbito dal rimbalzo press
const FLY_EASE = Easing.bezier(0.5, 0, 0.8, 0.75);
const detailSrc = staticFile('textures/live/detail-full.png');
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const airOf = (frame: number, cue: number) => 1 - interpolate(frame, [cue, cue + FLY], [0, 1], { ...clamp, easing: FLY_EASE });

export const RowEmbed: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <PageCam2D src="textures/live/detail-full.png" pageH={DETAIL_H} keys={DETAIL_CAM} bg={PAGE_BG}>
        {rows.map((r, i) => {
          const cue = CUES[i];
          const land = cue + FLY;

          // Toppa dello slot vuoto (vero colore di fondo) + cornice tratteggiata dello slot, scompare 2f dopo l'atterraggio
          const patchOpacity = interpolate(frame, [land, land + 2], [1, 0], clamp);
          // La cornice dello slot si schiarisce leggermente quando la riga sta per arrivare («qui»), all'atterraggio scompare insieme alla toppa
          const slotHint = interpolate(frame, [cue - 6, cue + 4], [0.55, 1], clamp);

          // flying row: texture-crop dropping in from the air
          let flyer: React.ReactNode = null;
          let contact: React.ReactNode = null;
          if (frame >= cue && frame < land + 4) {
            const air = airOf(frame, cue);
            const p = 1 - air;
            const appear = interpolate(frame, [cue, cue + 3], [0, 1], clamp);
            const scale =
              frame < land
                ? 1.06 - 0.065 * p
                : interpolate(frame, [land, land + 4], [0.995, 1], { ...clamp, easing: Easing.out(Easing.quad) });
            // Velocità verticale (px di pagina/fotogramma) → motion blur, 0 all'atterraggio
            const vy = 120 * (airOf(frame - 0.5, cue) - airOf(frame + 0.5, cue));
            const mb = frame < land ? Math.min(3.2, vy * 0.22) : 0;
            flyer = (
              <div
                key={`row-${i}`}
                style={{
                  position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h,
                  opacity: appear, zIndex: 3, pointerEvents: 'none',
                  transform: `perspective(900px) translateY(${(-120 * air).toFixed(2)}px) rotateX(${(16 * air).toFixed(3)}deg) scale(${scale.toFixed(4)})`,
                  filter: mb > 0.25 ? `url(#row-mb-${i})` : undefined,
                }}
              >
                {mb > 0.25 && (
                  <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
                    <filter id={`row-mb-${i}`} x="-5%" y="-30%" width="110%" height="160%">
                      <feGaussianBlur stdDeviation={`0 ${mb.toFixed(2)}`} />
                    </filter>
                  </svg>
                )}
                <div
                  style={{
                    position: 'absolute', inset: 0, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff',
                    backgroundImage: `url(${detailSrc})`,
                    backgroundSize: `1920px ${DETAIL_H}px`,
                    backgroundPosition: `-${r.x}px -${r.y}px`,
                    // Due strati di ombra: ombra ambientale grande e sfocata quando è sollevata + ombra vicina a terra che sbiadisce con l'altezza; luce sul bordo superiore da 1px
                    boxShadow:
                      `inset 0 1px 0 rgba(255,255,255,${(0.9 * air).toFixed(3)}), ` +
                      `0 0 0 1px rgba(60,45,25,${(0.07 * air).toFixed(3)}), ` +
                      `0 ${(34 * air).toFixed(1)}px ${(64 * air).toFixed(1)}px -${(10 * air).toFixed(1)}px rgba(40,30,18,${(0.24 * air).toFixed(3)}), ` +
                      `0 ${(6 * air).toFixed(1)}px ${(14 * air).toFixed(1)}px rgba(40,30,18,${(0.1 * air).toFixed(3)})`,
                  }}
                />
              </div>
            );
            // Ombra di contatto dello slot: più la riga è vicina più è solida e piccola (la più densa 4f prima dell'atterraggio), dopo l'atterraggio svanisce in 3f
            const near = interpolate(air, [0, 0.5], [1, 0], clamp);
            const contactOp = frame < land ? near * 0.5 : interpolate(frame, [land, land + 3], [0.5, 0], clamp);
            contact = (
              <div
                key={`contact-${i}`}
                style={{
                  position: 'absolute', left: r.x + 10, top: r.y + 6, width: r.w - 20, height: r.h - 6, borderRadius: 10,
                  boxShadow: `0 ${(2 + 6 * air).toFixed(1)}px ${(6 + 18 * air).toFixed(1)}px rgba(60,42,20,${(0.22 * contactOp).toFixed(3)})`,
                  zIndex: 2, pointerEvents: 'none',
                }}
              />
            );
          }

          // embed flash: 2px amber seam at the row's bottom edge, expanding from
          // the center on touchdown, then fading out (estremità sfumate, ritagliata dentro la larghezza della riga)
          let seam: React.ReactNode = null;
          if (frame >= land && frame < land + 8) {
            const spread = interpolate(frame, [land, land + 5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
            const seamOpacity = interpolate(frame, [land, land + 2, land + 8], [1, 1, 0], clamp);
            const seamW = r.w * spread;
            seam = (
              <div
                key={`seam-${i}`}
                style={{
                  position: 'absolute',
                  left: r.x + (r.w - seamW) / 2,
                  top: r.y + r.h - 2,
                  width: seamW, height: 2, borderRadius: 1,
                  background:
                    'linear-gradient(90deg, rgba(196,120,40,0) 0%, oklch(60% 0.14 62) 18%, oklch(66% 0.15 66) 50%, oklch(60% 0.14 62) 82%, rgba(196,120,40,0) 100%)',
                  boxShadow: '0 0 7px rgba(200,128,52,0.38)',
                  opacity: seamOpacity, zIndex: 4, pointerEvents: 'none',
                }}
              />
            );
          }

          return (
            <React.Fragment key={i}>
              {patchOpacity > 0 ? (
                <div
                  key={`patch-${i}`}
                  style={{
                    position: 'absolute', left: r.x - 8, top: r.y - 4,
                    width: r.w + 24, height: r.h + 8, background: PAGE_BG,
                    opacity: patchOpacity, zIndex: 1, pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute', left: 8, top: 10, width: r.w, height: r.h - 12, borderRadius: 8,
                      border: '1px dashed rgba(120,96,64,0.20)', boxSizing: 'border-box', opacity: slotHint,
                      background: 'rgba(120,96,64,0.018)',
                    }}
                  />
                </div>
              ) : null}
              {contact}
              {flyer}
              {seam}
            </React.Fragment>
          );
        })}
      </PageCam2D>
      <Vignette strength={0.1} color="#3a2c1c" inner={0.55} />
      <Grain opacity={0.035} />
    </AbsoluteFill>
  );
};
