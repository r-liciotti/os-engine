// Composizioni sintetiche per i test del render (render/render.mjs).
import React from 'react';
import { AbsoluteFill, Audio, Composition, Img, OffthreadVideo, registerRoot, staticFile, useCurrentFrame } from 'remotion';

// Immagine e video di public/ con spazi e accenti nel nome: metà sinistra immagine (rossa), metà destra video (verde).
const Accenti: React.FC = () => (
  <AbsoluteFill style={{ background: '#fff', flexDirection: 'row' }}>
    <Img src={staticFile('immagine è.png')} style={{ width: 100, height: 100 }} />
    <OffthreadVideo src={staticFile('clip à.mp4')} style={{ width: 100, height: 100 }} />
  </AbsoluteFill>
);

const ImmagineMancante: React.FC = () => (
  <AbsoluteFill style={{ background: '#fff' }}>
    <Img src={staticFile('non-esiste.png')} />
  </AbsoluteFill>
);

// Errore della scena a un certo fotogramma (dopo l'avvio).
const Errore: React.FC = () => {
  const f = useCurrentFrame();
  if (f === 2) throw new Error('scena rotta al fotogramma 2');
  return <AbsoluteFill style={{ background: '#fff' }} />;
};

// Lo stesso quadro con o senza la traccia audio.
const Quadro: React.FC<{ audio: boolean }> = ({ audio }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `rgb(${(f * 4) % 256}, 80, 160)` }}>
      {audio ? <Audio src={staticFile('tono.wav')} /> : null}
    </AbsoluteFill>
  );
};

// Video in una composizione a 60 fps: i fotogrammi del video sono estratti a 30 fps.
const Video60: React.FC = () => (
  <AbsoluteFill>
    <OffthreadVideo src={staticFile('qualunque.mp4')} startFrom={6} />
  </AbsoluteFill>
);

// Tinta unita del rosso di un marchio (#E30613), con o senza audio: colori, etichette e fotogrammi chiave del video.
const Marchio: React.FC<{ audio: boolean }> = ({ audio }) => (
  <AbsoluteFill style={{ background: '#E30613' }}>
    {audio ? <Audio src={staticFile('tono.wav')} /> : null}
  </AbsoluteFill>
);

// Pagina che non diventa mai pronta: calculateMetadata non risolve (per interrompere un render durante il caricamento).
const MAI = () => new Promise<{}>(() => {});

const Radice: React.FC = () => (
  <>
    <Composition id="Accenti" component={Accenti} durationInFrames={3} fps={30} width={200} height={100} />
    <Composition id="ImmagineMancante" component={ImmagineMancante} durationInFrames={3} fps={30} width={200} height={100} />
    <Composition id="Errore" component={Errore} durationInFrames={5} fps={30} width={200} height={100} />
    <Composition id="Video60" component={Video60} durationInFrames={120} fps={60} width={200} height={100} />
    <Composition id="MaiPronta" component={Errore} durationInFrames={5} fps={30} width={200} height={100} calculateMetadata={MAI} />
    <Composition id="ConAudio" component={Quadro} durationInFrames={60} fps={30} width={320} height={180} defaultProps={{ audio: true }} />
    <Composition id="SenzaAudio" component={Quadro} durationInFrames={60} fps={30} width={320} height={180} defaultProps={{ audio: false }} />
    <Composition id="Marchio" component={Marchio} durationInFrames={150} fps={30} width={320} height={180} defaultProps={{ audio: false }} />
    <Composition id="MarchioAudio" component={Marchio} durationInFrames={150} fps={30} width={320} height={180} defaultProps={{ audio: true }} />
  </>
);

registerRoot(Radice);
