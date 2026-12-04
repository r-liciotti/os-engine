// research-card-stack-scroll — Research Stack, scorrimento con sovrapposizione di schede di articoli (versione definitiva di motion-lab portata in Remotion nativo)
// Le schede scure di articoli entrano di continuo lungo un asse leggermente inclinato verso il basso a destra e si sovrappongono al centro: l'ingresso è translateY(-40)+scale 0.94→1
// con uno spring breve di 6 fotogrammi, all'atterraggio 1 fotogramma di compressione; solo la scheda in cima è resa interamente nitida con titolo+autori+abstract,
// le schede sotto aumentano blur/si scuriscono secondo depth lasciando visibile solo la barra del titolo in alto, la griglia orizzontale grigio chiaro di sfondo si muove in sincronia come riferimento di velocità.
// Coordinate di progetto 480×270 (DesignStage ingrandisce in proporzione), i valori della tabella dei parametri sono tarati su questo sistema di coordinate.
import React from 'react';
import { DesignStage, E, lerp, rand, seg, useT } from '../../_fixtures/Motion';

export const RESEARCH_CARD_STACK_SCROLL_DURATION = 144; // 4800ms @30fps

const ORANGE = '#FF6A1F';
const ORANGE_SOFT = '#FF8A44';
const INK = '#1A1A1A';
const FONT = '-apple-system,system-ui,"SF Pro Text","PingFang SC",sans-serif';

// Il ramo originale stage.clientWidth/clientHeight nel setup — nell'originale lo stage reso era sempre 480×270
const W = 480;
const H = 270;
const F = 144; // Numero totale di fotogrammi della ricetta (f = t·F)
const PER = 12; // Ogni 12 fotogrammi entra una scheda
const GAP = 30; // Intervallo di spostamento verso il basso di ogni scheda dopo la sovrapposizione
const XOFF = 9; // Spostamento a destra durante lo scorrimento

// Scala proporzionale dalla tela logica 420×250 allo stage effettivo
const LW = 420;
const LH = 250;
const S = Math.min(W / LW, H / LH);

const TITLES = [
  'Sparse Attention Mechanisms for Long-Context Reasoning',
  'Retrieval Drift in Multi-Hop Agent Pipelines',
  'Latent Caching Reduces Tool-Call Latency by 41%',
  'On the Calibration of Preference Reward Models',
  'Grid-Aligned Motion Priors for UI Animation',
  'Cheap Verifiers Beat Expensive Samplers',
  'Structured Decoding Without Grammar Loss',
  'Depth-Ordered Compositing for Live Interfaces',
  'Token-Budget Routing in Agent Fleets',
  'Contrastive Layouts for Document Understanding',
  'Fast Approximate Re-Ranking at Query Time',
  'Signal Propagation in Deep Residual Agents',
  'A Note on Deterministic Replay of Motion',
];
const CW = 296;
const CH = 96;

export const ResearchCardStackScroll: React.FC = () => {
  const t = useT();
  const f = t * F;
  const focus = Math.floor(f / PER); // Solo la scheda in cima rende il testo
  return (
    <DesignStage bg="#FAFAFA">
      {/* Griglia orizzontale di sfondo: scende in sincronia con lo scorrimento come riferimento di velocità */}
      <div
        style={{
          position: 'absolute',
          inset: -40,
          backgroundImage: 'linear-gradient(rgba(0,0,0,.055) 1px,transparent 1px)',
          backgroundSize: '100% 24px',
          transform: `translateY(${((f / PER) * GAP * S) % 24}px)`,
        }}
      />
      {/* Track della tela logica: ancora al centro + scala proporzionale */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 0,
          height: 0,
          transformOrigin: '0 0',
          transform: `scale(${S})`,
        }}
      >
        {TITLES.map((tt, i) => {
          const e = f - i * PER; // Fotogramma locale di questa scheda
          const p = seg(Math.max(0, Math.min(1, (e + 6) / 6)), 0, 1, E.outCubic); // Ingresso di 6 fotogrammi
          const drift = (Math.max(0, e) / PER) * GAP; // Dopo la sovrapposizione scende con il flusso
          const squash = e >= 0 && e < 1.6 ? 0.97 : 1; // Compressione di 1 fotogramma all'atterraggio
          const y = lerp(p, -40, 0) + drift;
          const x = (Math.max(0, e) / PER) * XOFF;
          const depth = Math.min(1, drift / (GAP * 3)); // depth aumenta blur + scurisce
          const opacity =
            e < -6 ? 0 : Math.min(1, (e + 6) / 2) * (1 - Math.max(0, (drift - GAP * 3.2) / (GAP * 1.6)));
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: -CW / 2,
                top: -CH / 2 - 14,
                width: CW,
                height: CH,
                background: INK,
                borderRadius: 11,
                overflow: 'hidden',
                fontFamily: FONT,
                zIndex: i,
                opacity,
                boxShadow: '0 14px 34px rgba(0,0,0,.22)',
                border: '1px solid #2A2A2A',
                boxSizing: 'border-box',
                transform: `translate(${x}px,${y}px) scale(${lerp(p, 0.94, 1)},${lerp(p, 0.94, 1) * squash})`,
                filter: `blur(${(depth * 4).toFixed(2)}px) brightness(${(1 - depth * 0.25).toFixed(3)})`,
              }}
            >
              {/* Barra di colore a sinistra: una arancione ogni 4 schede */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 3,
                  height: '100%',
                  background: i % 4 === 1 ? ORANGE : '#2E2E2E',
                }}
              />
              {/* Barra del titolo: renderizzata da tutte le schede */}
              <div
                style={{
                  position: 'absolute',
                  left: 14,
                  top: 11,
                  width: 264,
                  font: `650 9.5px/1.35 ${FONT}`,
                  color: '#F0F0F0',
                }}
              >
                {tt}
              </div>
              {/* Testo (autori + linee scheletro dell'abstract): visibile solo per la scheda focus */}
              <div style={{ position: 'absolute', left: 14, top: 40, width: 266, opacity: i === focus ? 1 : 0 }}>
                <div style={{ font: `500 8px/1 ${FONT}`, color: ORANGE_SOFT, letterSpacing: '.3px' }}>
                  {`A. Author, B. Writer, C. Reader · preprint:24${10 + i}.0${i % 9}${i % 7}`}
                </div>
                {[0, 1, 2, 3].map((k) => (
                  <div
                    key={k}
                    style={{
                      marginTop: k ? 5 : 9,
                      width: `${100 - k * 11 - rand(i * 5 + k) * 12}%`,
                      height: 4,
                      borderRadius: 2,
                      background: '#3A3A3A',
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </DesignStage>
  );
};
