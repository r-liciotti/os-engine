// Composizioni sintetiche per i test del render (render/render.mjs).
import React, { useLayoutEffect, useState } from 'react';
import { AbsoluteFill, Audio, CameraMotionBlur, Composition, continueRender, delayRender, getRemotionEnvironment, Img, OffthreadVideo, registerRoot, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { AbsoluteFill as AbsoluteFillOs } from 'os-engine';
import { DroneDiveLanding } from './shotcraft/camera/space-camera-moves/DroneDiveLanding';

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

// delayRender nell'inizializzatore: rosso finché dopo 300 ms diventa verde e chiude il ritardo.
const Ritardata: React.FC = () => {
  const [colore, setColore] = useState('#ff0000');
  useState(() => {
    const h = delayRender('misura');
    setTimeout(() => { setColore('#00ff00'); continueRender(h); }, 300);
  });
  return <AbsoluteFill style={{ background: colore }} />;
};

// delayRender mai chiuso: il render deve fallire nominando l'etichetta.
const MaiContinuata: React.FC = () => {
  useState(() => { delayRender('etichetta-di-prova'); });
  return <AbsoluteFill style={{ background: '#fff' }} />;
};

// Blu nel render, giallo altrove (anteprima).
const Ambiente: React.FC = () => (
  <AbsoluteFill style={{ background: getRemotionEnvironment().isRendering ? '#0000ff' : '#ffff00' }} />
);

// Come Bordo, ma importa da 'os-engine' (alias dello stesso modulo di 'remotion').
const ImportOsEngine: React.FC = () => (
  <AbsoluteFillOs style={{ background: '#fff', padding: 20, gap: 20 }}>
    <div style={{ width: 56, height: 56, border: '2px solid #000' }} />
  </AbsoluteFillOs>
);

// Verde quando la pagina è preparata per la cattura nel canvas, blu altrimenti: come un Chrome che disegna nel canvas
// qualcosa di diverso da quello che mostra. Il controllo dei fotogrammi deve accorgersene.
const DiversaNelCanvas: React.FC = () => {
  useCurrentFrame();
  return <AbsoluteFill style={{ background: document.querySelector('canvas[content="drawable"]') ? '#00aa00' : '#0000aa' }} />;
};

// Metà sinistra rossa, metà destra blu: con scala 0.5 si vede se la scena è rimpicciolita o ritagliata.
const MetaEMeta: React.FC = () => (
  <AbsoluteFill style={{ flexDirection: 'row' }}>
    <div style={{ width: 160, height: 180, background: '#c80000' }} />
    <div style={{ width: 160, height: 180, background: '#0000c8' }} />
  </AbsoluteFill>
);

// La stessa sfumatura SVG in piano e su un piano inclinato: decide se disegna la scheda o il processore.
const Sfumatura: React.FC<{ inclinata: boolean }> = ({ inclinata }) => (
  <AbsoluteFill style={{ background: '#fff', perspective: 600 }}>
    <div style={inclinata ? { transform: 'rotateX(40deg)' } : undefined}>
      <svg width={320} height={180}>
        <defs>
          <linearGradient id="g"><stop offset="0" stopColor="#5b5bd6" /><stop offset="1" stopColor="#d65b5b" /></linearGradient>
        </defs>
        <path d="M20 160 L160 20 L300 160 Z" fill="url(#g)" />
      </svg>
    </div>
  </AbsoluteFill>
);

// Fotogrammi 60-65 della scena Drone: con il motore grafico Graphite Chrome 159 vi perde il riempimento a sfumatura dei
// grafici (tracciati SVG in prospettiva) nella cattura nel canvas (28/12/2026).
const DroneDa60: React.FC = () => (
  <Sequence from={-60}>
    <DroneDiveLanding />
  </Sequence>
);

const Radice: React.FC = () => (
  <>
    <Composition id="Ritardata" component={Ritardata} durationInFrames={3} fps={30} width={200} height={100} />
    <Composition id="MaiContinuata" component={MaiContinuata} durationInFrames={3} fps={30} width={200} height={100} />
    <Composition id="Ambiente" component={Ambiente} durationInFrames={1} fps={30} width={200} height={100} />
    <Composition id="ImportOsEngine" component={ImportOsEngine} durationInFrames={1} fps={30} width={200} height={100} />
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
    <Composition id="MetaEMeta" component={MetaEMeta} durationInFrames={10} fps={30} width={320} height={180} />
    <Composition id="SfumaturaPiana" component={Sfumatura} durationInFrames={10} fps={30} width={320} height={180} defaultProps={{ inclinata: false }} />
    <Composition id="SfumaturaIn3D" component={Sfumatura} durationInFrames={10} fps={30} width={320} height={180} defaultProps={{ inclinata: true }} />
    <Composition id="DroneDa60" component={DroneDa60} durationInFrames={6} fps={30} width={1920} height={1080} />
    <Composition id="DiversaNelCanvas" component={DiversaNelCanvas} durationInFrames={30} fps={30} width={320} height={180} />
    <Composition id="AudioTardivo" component={AudioTardivo} durationInFrames={150} fps={30} width={320} height={180} />
  </>
);

registerRoot(Radice);
