// Rivelazione a inchiostro che si infiltra (ink-bleed-reveal) — transizione a inchiostro (metodo della maschera su binario).
// Vecchia scena: frontespizio di capitolo su carta bianco caldo (numero del capitolo in piccolo monospazio + grande titolo serif + linea sottile + sottotitolo), con grana di carta statica;
// nuova scena FakeDashboard(A) messa dentro un SVG <foreignObject>, con un <mask>: il cerchio bianco del punto di caduta dell'inchiostro (800,420) fa da maschera su binario.
// I tre livelli dell'inchiostro (da fuori verso dentro): ① alone umido — un giro di anello scuro leggerissimo dove la carta è bagnata dall'acqua (raggio grande, forte sfumatura);
// ② bordo d'inchiostro — bordo filamentoso color indaco scuro, con raggio che anticipa la nuova scena di 20–42px: bordo esterno semitrasparente molto sfumato, nucleo denso, si legge come «inchiostro bagnato»;
// ③ nuova scena — «si sviluppa» dietro al bordo d'inchiostro, con il contenuto sempre nitido, e scale 1.035→1 con un leggero rientro (senso di sviluppo).
// I tre cerchi di maschera condividono feTurbulence(baseFrequency 0.02, octaves 3, seed 7 fisso) + feDisplacementMap
// (scale 60→160 che cresce per fotogramma) per creare il bordo filamentoso — il filter deforma solo la forma della maschera, non l'immagine.
// Battiti: 0–14 hold vecchia scena → 14–22 goccia d'inchiostro che cade (la piccola goccia cade con overshoot) → 20–98 raggio 0→1450
// (Easing.out(quad)) con sovrapposta una perturbazione sinusoidale a bassa frequenza di ±8% (ai fotogrammi 78–98 decade a 0, e la dilatazione riempie tutto lo schermo) →
// 100–130 si toglie la mask e si stende direttamente la nuova scena, vero fermo per 30f.
import React, { useId } from 'react';
import { useCurrentFrame, interpolate, Easing } from 'os-engine';
import { FakeDashboard } from '../../_fixtures/Fixtures';
import { EASE, FONT, ramp, mix, Grain } from '../../_fixtures/Polish';

export const INK_BLEED_REVEAL_DURATION = 130;

const SERIF = 'ui-serif, "New York", "Iowan Old Style", Georgia, "Times New Roman", serif';
const PAPER = '#f3efe6'; // Carta bianco caldo
const INK = '#1a1c29'; // Colore d'inchiostro con un tocco d'indaco (non nero puro)
const PAPER_INK = '#2a2620'; // Colore del testo stampato sulla carta

// Vecchia scena: frontespizio di capitolo (carta + caratteri stampati) — il titolo è la breve frase del brand di video-shotcraft, il sottotitolo è lo slogan promozionale
const PaperPage: React.FC = () => (
  <div style={{
    position: 'absolute', inset: 0, background: `radial-gradient(ellipse 80% 70% at 42% 38%, #f8f5ee 0%, ${PAPER} 55%, #e9e4d8 100%)`,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }}>
    <div style={{ textAlign: 'center', color: PAPER_INK }}>
      <div style={{ fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.32em', color: '#8a8173', marginBottom: 34 }}>
        CHAPTER 02
      </div>
      <div style={{ fontFamily: SERIF, fontSize: 112, fontWeight: 500, lineHeight: 1.04, letterSpacing: '-0.025em' }}>
        Frame motion.
        <br />
        <span style={{ fontStyle: 'italic' }}>Craft the shot.</span>
      </div>
      <div style={{ width: 120, height: 1.5, background: '#b7ab97', margin: '44px auto 30px' }} />
      <div style={{ fontFamily: SERIF, fontSize: 34, color: '#6f675a', letterSpacing: '-0.005em' }}>
        Every shot, tuned in one place.
      </div>
    </div>
    {/* Grana della carta: grani statici (step enorme = non cambia fotogramma, nel tratto fermo i pixel sono costanti) */}
    <Grain opacity={0.07} step={100000} freq={0.9} blend="multiply" />
  </div>
);

export const InkBleedReveal: React.FC = () => {
  const frame = useCurrentFrame();
  // Gli ID di filter/mask sono generati per istanza, così più istanze nella stessa scena non si confondono (il «:» di useId non è valido dentro url() e va ripulito)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bleedId = `inkBleed-${uid}`;
  const featherId = `inkFeather-${uid}`;
  const haloId = `inkHalo-${uid}`;
  const maskNew = `inkMaskNew-${uid}`;
  const maskInk = `inkMaskInk-${uid}`;
  const maskHalo = `inkMaskHalo-${uid}`;

  // Punto di caduta della goccia d'inchiostro: centro dell'immagine spostato in alto a sinistra
  const cx = 800;
  const cy = 420;

  // Raggio di base: fotogrammi 20–98, 0 → 1450px (angolo più lontano ~1300px + margine di spostamento del bordo filamentoso 150px)
  const baseR = interpolate(frame, [20, 98], [0, 1450], {
    easing: Easing.out(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Perturbazione sinusoidale a bassa frequenza di ±8% = dilatazione a velocità irregolare; ai fotogrammi 78–98 l'ampiezza decade a 0, garantendo che dopo aver riempito tutto lo schermo si possa avere un vero fermo
  const wobbleEnv = interpolate(frame, [78, 98], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const r = Math.max(0, baseR * (1 + 0.08 * Math.sin(frame * 0.32) * wobbleEnv));
  // Anticipo del bordo d'inchiostro: stretto alla partenza (20px), il più largo a metà dilatazione (~42px) — l'inchiostro sulla carta corre prima, l'immagine si sviluppa dopo
  const lead = 20 + 22 * Math.sin(Math.PI * ramp(frame, 20, 78, EASE.linear));
  const rInk = r > 0.5 ? r + lead : 0; // Bordo esterno del bordo d'inchiostro (semitrasparente, molto sfumato)
  const rCore = r > 0.5 ? r + lead * 0.45 : 0; // Nucleo d'inchiostro (denso, poco sfumato)
  // Alone umido: allargato di ~110px oltre il bordo d'inchiostro, leggerissimo
  const rHalo = r > 0.5 ? r + lead + 110 : 0;

  // Divergenza del bordo filamentoso: displacement scale 60 → 160 (più il bordo si dilata più si disperde, e più si allungano le biforcazioni delle punte)
  const dispScale = interpolate(frame, [20, 98], [60, 160], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Goccia d'inchiostro: a 14–22f una piccola goccia cade con overshoot, e poi viene inghiottita dal bordo d'inchiostro che si dilata
  const drop = ramp(frame, 14, 8, EASE.overshoot);
  const dropR = 16 * drop;

  // Sviluppo della nuova scena: scale 1.035 → 1 (20–100f, ease-out), prima di togliere la maschera deve tornare esattamente a 1
  const develop = mix(1.035, 1, ramp(frame, 20, 80, EASE.out));

  // Dal fotogramma 100 la mask è già tutta bianca: si toglie l'SVG e si stende direttamente la nuova scena, garantendo un vero fermo a livello di pixel nel finale
  const settled = frame >= 100;

  return (
    <div style={{ width: 1920, height: 1080, background: PAPER, position: 'relative', overflow: 'hidden' }}>
      {!settled && <PaperPage />}

      {settled ? (
        <div style={{ position: 'absolute', inset: 0 }}>
          <FakeDashboard variant="A" />
        </div>
      ) : (
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, display: 'block' }}>
          <defs>
            {/* Il filter è applicato solo al cerchio della mask — deforma il bordo della maschera, non il contenuto dell'immagine */}
            <filter id={bleedId} x="-40%" y="-40%" width="180%" height="180%">
              <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="7" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale={dispScale} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            {/* Bordo d'inchiostro: lo stesso spostamento filamentoso + sfumatura 1.6px = il bordo morbido dell'inchiostro bagnato */}
            <filter id={featherId} x="-40%" y="-40%" width="180%" height="180%">
              <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="7" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale={dispScale * 1.08} xChannelSelector="R" yChannelSelector="G" result="d" />
              <feGaussianBlur in="d" stdDeviation="3.2" />
            </filter>
            <filter id={`${featherId}c`} x="-40%" y="-40%" width="180%" height="180%">
              <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="7" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale={dispScale * 1.03} xChannelSelector="R" yChannelSelector="G" result="d" />
              <feGaussianBlur in="d" stdDeviation="1" />
            </filter>
            {/* Alone umido: forte sfumatura, lascia solo un giro di scuro appena percettibile */}
            <filter id={haloId} x="-40%" y="-40%" width="180%" height="180%">
              <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="7" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale={dispScale * 1.3} xChannelSelector="R" yChannelSelector="G" result="d" />
              <feGaussianBlur in="d" stdDeviation="34" />
            </filter>
            <mask id={maskHalo} maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
              <rect x="0" y="0" width="1920" height="1080" fill="black" />
              {rHalo > 0 && <circle cx={cx} cy={cy} r={rHalo} fill="white" filter={`url(#${haloId})`} />}
            </mask>
            <mask id={maskInk} maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
              <rect x="0" y="0" width="1920" height="1080" fill="black" />
              {rInk > 0 && <circle cx={cx} cy={cy} r={rInk} fill="white" filter={`url(#${featherId})`} />}
              {dropR > 0.5 && <circle cx={cx} cy={cy} r={dropR} fill="white" />}
            </mask>
            <mask id={`${maskInk}c`} maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
              <rect x="0" y="0" width="1920" height="1080" fill="black" />
              {rCore > 0 && <circle cx={cx} cy={cy} r={rCore} fill="white" filter={`url(#${featherId}c)`} />}
              {dropR > 0.5 && <circle cx={cx} cy={cy} r={dropR * 0.86} fill="white" />}
            </mask>
            <mask id={maskNew} maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
              <rect x="0" y="0" width="1920" height="1080" fill="black" />
              {r > 0.5 && <circle cx={cx} cy={cy} r={r} fill="white" filter={`url(#${bleedId})`} />}
            </mask>
          </defs>
          {/* ① Alone umido */}
          <rect x="0" y="0" width="1920" height="1080" fill="#5a4e3a" opacity={0.12} mask={`url(#${maskHalo})`} />
          {/* ② Bordo d'inchiostro (inclusa la goccia nel punto di caduta) */}
          <rect x="0" y="0" width="1920" height="1080" fill={INK} opacity={0.42} mask={`url(#${maskInk})`} />
          <rect x="0" y="0" width="1920" height="1080" fill={INK} opacity={0.86} mask={`url(#${maskInk}c)`} />
          {/* ③ Sviluppo della nuova scena */}
          <g mask={`url(#${maskNew})`}>
            <foreignObject x="0" y="0" width="1920" height="1080">
              <div style={{ width: 1920, height: 1080, transform: `scale(${develop})`, transformOrigin: `${cx}px ${cy}px` }}>
                <FakeDashboard variant="A" />
              </div>
            </foreignObject>
          </g>
        </svg>
      )}
    </div>
  );
};
