// Composizioni sintetiche per i test di composizioni, pagina, compilazione e font.
import React from 'react';
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion';
import '@fontsource/inter/700.css';

// Griglia di n celle 960×540 su due colonne: l'altezza segue le props (come Foglio dei corsi).
type GrigliaProps = { n: number };
const Griglia: React.FC<GrigliaProps> = ({ n }) => (
  <AbsoluteFill style={{ flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', background: '#fff' }}>
    {[...Array(n)].map((_, i) => (
      <div key={i} className="cella" style={{ width: 960, height: 540, background: i % 2 ? '#4060c0' : '#c04040' }} />
    ))}
  </AbsoluteFill>
);

// Stesso testo in Inter 700 (font locale da @fontsource) e in Arial, per misurarne la larghezza.
const TESTO = 'Hamburgefonstiv 0123456789';
const Font: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#fff', padding: 40, gap: 20 }}>
      <span id="inter" style={{ fontFamily: 'Inter', fontWeight: 700, fontSize: 40, alignSelf: 'flex-start' }}>{TESTO}</span>
      <span id="arial" style={{ fontFamily: 'Arial', fontWeight: 700, fontSize: 40, alignSelf: 'flex-start' }}>{TESTO}</span>
      <span id="fotogramma">{f}</span>
    </AbsoluteFill>
  );
};

const Radice: React.FC = () => (
  <>
    <Composition
      id="Griglia" component={Griglia} durationInFrames={30} fps={30} width={1920} height={540}
      defaultProps={{ n: 2 }}
      calculateMetadata={({ props }) => ({ height: 540 * Math.ceil(props.n / 2) })}
    />
    <Composition id="Font" component={Font} durationInFrames={10} fps={30} width={1280} height={720} />
  </>
);

registerRoot(Radice);
