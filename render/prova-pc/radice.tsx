// Scena della prova del PC (render/prova-pc.mjs): una slide 1080p come quelle dei corsi, senza file né font esterni
// e senza mosso. Ogni fotogramma è diverso (testo che entra, forme che si muovono), come in un video vero.
// La durata la decide la prova: props.fotogrammi.
import React from 'react';
import { AbsoluteFill, Composition, interpolate, registerRoot, spring, useCurrentFrame, useVideoConfig } from 'remotion';

type Props = { fotogrammi: number };

const Slide: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrata = (ritardo: number) => spring({ frame: f - ritardo, fps, config: { damping: 18 } });
  const deriva = (fase: number) => Math.sin((f + fase) / 25) * 40;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${120 + f / 3}deg, #0f2741 0%, #1d4e89 55%, #3a7bd5 100%)`, fontFamily: 'Helvetica, Arial, sans-serif', color: '#fff' }}>
      <div style={{ position: 'absolute', left: 1180 + deriva(0), top: 160, width: 520, height: 520, borderRadius: '50%', background: 'rgba(255,255,255,0.10)', filter: 'blur(30px)' }} />
      <div style={{ position: 'absolute', left: 1280, top: 520 + deriva(40), width: 360, height: 220, borderRadius: 28, background: '#f2a93b', boxShadow: '0 30px 60px rgba(0,0,0,0.35)', transform: `rotate(${deriva(10) / 8}deg)` }} />
      <div style={{ position: 'absolute', left: 1520 + deriva(80), top: 300, width: 160, height: 160, borderRadius: 24, background: '#e94e77', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }} />
      <div style={{ position: 'absolute', left: 140, top: 260, width: 900 }}>
        <div style={{ fontSize: 34, letterSpacing: 6, textTransform: 'uppercase', opacity: interpolate(f, [0, 15], [0, 0.8], { extrapolateRight: 'clamp' }) }}>
          Modulo {1 + (Math.floor(f / 30) % 9)} · Prova del PC
        </div>
        <h1 style={{ fontSize: 96, margin: '24px 0', lineHeight: 1.05, transform: `translateY(${(1 - entrata(5)) * 80}px)`, opacity: entrata(5) }}>
          Sicurezza sul lavoro: le regole che contano
        </h1>
        {['Valutare i rischi prima di cominciare', 'Usare sempre i dispositivi di protezione', 'Segnalare subito ogni anomalia'].map((riga, i) => (
          <div key={riga} style={{ fontSize: 40, margin: '18px 0', opacity: entrata(20 + i * 10), transform: `translateX(${(1 - entrata(20 + i * 10)) * -60}px)` }}>
            • {riga}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 140, right: 140, bottom: 80, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.2)' }}>
        <div style={{ width: `${(f % 300) / 3}%`, height: '100%', borderRadius: 4, background: '#fff' }} />
      </div>
    </AbsoluteFill>
  );
};

const Radice: React.FC = () => (
  <Composition
    id="ProvaPc"
    component={Slide}
    durationInFrames={90}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{ fotogrammi: 90 }}
    calculateMetadata={({ props }: { props: Props }) => ({ durationInFrames: props.fotogrammi })}
  />
);

registerRoot(Radice);
