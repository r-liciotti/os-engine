// Composizioni sintetiche per il test di Audio e di OffthreadVideo con trasparenza.
import React from 'react';
import { AbsoluteFill, Audio, Composition, OffthreadVideo, registerRoot, Sequence, staticFile } from 'remotion';

const Tracce: React.FC = () => (
  <AbsoluteFill style={{ background: '#fff' }}>
    <Sequence from={30}>
      <Sequence from={10}>
        <Audio src={staticFile('tono.wav')} startFrom={15} />
      </Sequence>
    </Sequence>
  </AbsoluteFill>
);

// Sfondo blu con sopra una clip che ha il canale alfa.
const Trasparente: React.FC = () => (
  <AbsoluteFill style={{ background: '#0000ff' }}>
    <OffthreadVideo src={staticFile('riquadro.webm')} transparent style={{ width: 200, height: 200 }} />
  </AbsoluteFill>
);

const Radice: React.FC = () => (
  <>
    <Composition id="Tracce" component={Tracce} durationInFrames={60} fps={30} width={200} height={200} />
    <Composition id="Trasparente" component={Trasparente} durationInFrames={5} fps={30} width={200} height={200} />
  </>
);

registerRoot(Radice);
