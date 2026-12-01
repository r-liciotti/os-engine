// Composizioni sintetiche per i test del render (render/render.mjs).
import React, { useLayoutEffect } from 'react';
import { AbsoluteFill, Audio, CameraMotionBlur, Composition, Img, OffthreadVideo, registerRoot, Sequence, staticFile, useCurrentFrame } from 'remotion';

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

// Audio che inizia (daFotogramma 70) in un pezzo e si disegna solo da un altro (dal fotogramma 100): pezzi [0,50) [50,100) [100,150).
const AudioTardivo: React.FC = () => (
  <AbsoluteFill style={{ background: '#E30613' }}>
    <Sequence from={100}>
      <Sequence from={-30}>
        <Audio src={staticFile('tono.wav')} />
      </Sequence>
    </Sequence>
  </AbsoluteFill>
);

// Mosso su un colore solo: un quadrato rosso che si muove su fondo rosso, dentro CameraMotionBlur a 4 campioni.
// Dal fotogramma 2 ogni fotogramma ha 4 campioni; la media di campioni uguali deve restare #E30613.
const QuadratoMosso: React.FC = () => {
  const f = useCurrentFrame();
  return <div style={{ position: 'absolute', left: (f * 7) % 280, top: 60, width: 40, height: 40, background: '#E30613' }} />;
};
const MarchioMosso: React.FC = () => (
  <AbsoluteFill style={{ background: '#E30613' }}>
    <CameraMotionBlur samples={4}>
      <QuadratoMosso />
    </CameraMotionBlur>
  </AbsoluteFill>
);

// Al fotogramma 3 un'immagine servita dal test con ritardo: __vai(3) resta in attesa, le altre schede vanno avanti.
const ImmagineLenta: React.FC<{ url: string }> = ({ url }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `rgb(${(f * 4) % 256}, 80, 160)` }}>
      {f === 3 ? <Img src={url} style={{ width: 10, height: 10 }} /> : null}
    </AbsoluteFill>
  );
};

// Al fotogramma 1, subito dopo che __vai ha risposto, il thread principale della pagina resta occupato per 15 s:
// lo screenshot di quel fotogramma non arriva entro il limite di attesa del test.
const ScreenshotLento: React.FC = () => {
  const f = useCurrentFrame();
  useLayoutEffect(() => {
    if (f !== 1) return;
    // il requestAnimationFrame della scena gira prima di quello di __vai; il setTimeout dopo la risposta di __vai
    requestAnimationFrame(() => setTimeout(() => {
      const fine = Date.now() + 15000;
      while (Date.now() < fine) {}
    }, 0));
  }, [f]);
  return <AbsoluteFill style={{ background: '#fff' }} />;
};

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
    <Composition id="ImmagineLenta" component={ImmagineLenta} durationInFrames={60} fps={30} width={320} height={180} defaultProps={{ url: '' }} />
    <Composition id="ScreenshotLento" component={ScreenshotLento} durationInFrames={3} fps={30} width={200} height={100} />
    <Composition id="Marchio" component={Marchio} durationInFrames={150} fps={30} width={320} height={180} defaultProps={{ audio: false }} />
    <Composition id="MarchioMosso" component={MarchioMosso} durationInFrames={30} fps={30} width={320} height={180} />
    <Composition id="MarchioAudio" component={Marchio} durationInFrames={150} fps={30} width={320} height={180} defaultProps={{ audio: true }} />
    <Composition id="AudioTardivo" component={AudioTardivo} durationInFrames={150} fps={30} width={320} height={180} />
  </>
);

registerRoot(Radice);
