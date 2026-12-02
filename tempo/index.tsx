// Motore del tempo di os-engine: l'API di Remotion che le scene usano.
// Stessa forma delle funzioni che le demo di video-shotcraft e le scene dei videocorsi usano
// (fotogramma corrente, interpolazione, curve, molla, contenitore a tutto schermo),
// scritte da zero con formule standard: nessun codice copiato da Remotion.
// Le scene importano 'remotion' e il bundler le reindirizza qui.
import React, { createContext, useContext } from 'react';
import { interpolate } from './calcoli.ts';
import { InizioCtx } from './inizio.ts';

export * from './calcoli.ts';
export { Composition, registerRoot, leggiComposizioni } from './composizioni.tsx';
export type { Composizione, Metadati, PropsComposition } from './composizioni.tsx';
export { Audio } from './audio.tsx';
export { getRemotionEnvironment, delayRender, continueRender } from './ambiente.ts';

// ---------- Fotogramma e configurazione ----------
type Config = { fps: number; width: number; height: number; durationInFrames: number };
const FrameCtx = createContext(0);
const ConfigCtx = createContext<Config>({ fps: 30, width: 1920, height: 1080, durationInFrames: 1 });
// Render a campioni del mosso: indice del campione da disegnare e totale deciso dal render (vedi CameraMotionBlur).
type Campione = { indice: number; totale?: number } | null;
const CampioneCtx = createContext<Campione>(null);

export const FrameProvider: React.FC<{ frame: number; config: Config; campione?: Campione; children: React.ReactNode }> = ({ frame, config, campione = null, children }) => (
  <ConfigCtx.Provider value={config}>
    <CampioneCtx.Provider value={campione}>
      <FrameCtx.Provider value={frame}>{children}</FrameCtx.Provider>
    </CampioneCtx.Provider>
  </ConfigCtx.Provider>
);
export const useCurrentFrame = () => useContext(FrameCtx);
export const useVideoConfig = () => useContext(ConfigCtx);

// Sequence: sposta l'origine del tempo per i figli e li nasconde fuori dall'intervallo.
// Per default i figli stanno in un contenitore a tutto schermo; layout="none" non aggiunge contenitori.
export const Sequence: React.FC<{ from?: number; durationInFrames?: number; layout?: 'absolute-fill' | 'none'; name?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ from = 0, durationInFrames = Infinity, layout = 'absolute-fill', style, children }) => {
  const f = useCurrentFrame();
  const inizio = useContext(InizioCtx);
  if (f < from || f >= from + durationInFrames) return null;
  const dentro = <InizioCtx.Provider value={inizio + from}><FrameCtx.Provider value={f - from}>{children}</FrameCtx.Provider></InizioCtx.Provider>;
  return layout === 'none' ? dentro : <AbsoluteFill style={style}>{dentro}</AbsoluteFill>;
};

// Freeze: i figli vedono sempre lo stesso fotogramma (quando "active" è vero, default sì).
export const Freeze: React.FC<{ frame: number; active?: boolean | ((f: number) => boolean); children: React.ReactNode }> = ({ frame, active = true, children }) => {
  const f = useCurrentFrame();
  const attivo = typeof active === 'function' ? active(f) : active;
  return <FrameCtx.Provider value={attivo ? frame : f}>{children}</FrameCtx.Provider>;
};

// Mosso da otturatore: il risultato è la media dei figli disegnati in più istanti dentro l'angolo di
// otturatore, ciascuno con peso 1/campioni.
// Tempi allineati al comportamento osservato nel riferimento (confronto SSIM con il render Remotion):
// - con apertura a = angolo/360 e n campioni, il campione k (1..n) mostra l'istante f + 1 - a·k/n,
//   cioè l'intervallo (f + 1 - a, f + 1 - a/n], che chiude poco prima del fotogramma successivo;
// - all'inizio della scena, finché f < a·campioni, i campioni si riducono in proporzione
//   (round(campioni · f / (a·campioni)), almeno 1), così da non pescare istanti prima dello zero.
//
// Due modi:
// - render a campioni (quello usato dal nostro render): la pagina passa il campione i a FrameProvider e qui
//   si disegna SOLO il campione i, a piena opacità. Il render fa uno screenshot per campione e ne fa la
//   media fuori dal browser. È esatto e non chiede a Chrome di comporre N strati a tutto schermo
//   (con sfocature e maschere Chrome scartava pezzi del disegno: blocchi bianchi, ombre perse).
//   Il numero di campioni del fotogramma viene comunicato al render in window.__mbCampioni.
// - senza campione (anteprima nel browser): N strati sommati con plus-lighter, come prima.
export const CameraMotionBlur: React.FC<{ shutterAngle?: number; samples?: number; children: React.ReactNode }> = ({ shutterAngle = 180, samples = 10, children }) => {
  const f = useCurrentFrame();
  const apertura = shutterAngle / 360;
  const finestra = apertura * samples;
  const n = Math.max(1, Math.min(samples, Math.round(samples * Math.min(1, Math.max(0, f / finestra)))));
  const istante = (i: number) => f + 1 - (apertura * (i + 1)) / n; // i = 0..n-1
  const campione = useContext(CampioneCtx);
  if (campione) {
    const g = globalThis as any;
    g.__mbCampioni = Math.max(g.__mbCampioni ?? 1, n);
    // se più mossi nella stessa scena hanno campioni diversi, ognuno mappa l'indice sul proprio intervallo
    const totale = Math.max(campione.totale ?? n, n);
    const i = Math.min(n - 1, Math.floor((campione.indice * n) / totale));
    return (
      <AbsoluteFill>
        <FrameCtx.Provider value={istante(i)}>{children}</FrameCtx.Provider>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ isolation: 'isolate' }}>
      {[...Array(n)].map((_, i) => (
        <AbsoluteFill key={i} style={{ opacity: 1 / n, mixBlendMode: 'plus-lighter' }}>
          <FrameCtx.Provider value={istante(i)}>{children}</FrameCtx.Provider>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};

// ---------- Contenitore ----------
export const AbsoluteFill = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ style, ...rest }, ref) => (
  <div
    ref={ref}
    {...rest}
    style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', ...style }}
  />
));

// Le risorse stanno in public/ accanto alla pagina (percorso relativo: funziona anche da file://).
export const staticFile = (p: string) => `public/${p.replace(/^\//, '')}`;
export const Img: React.FC<React.ImgHTMLAttributes<HTMLImageElement>> = (props) => <img {...props} />;

// Video nella scena: prima del render FFmpeg estrae i fotogrammi di ogni MP4 in <file>.frames/
// (a 30 fps, 00001.jpg, 00002.jpg, ...). Qui si mostra il fotogramma corrispondente all'istante
// corrente (startFrom/trimBefore e fotogramma della composizione, convertiti in secondi con l'fps della
// composizione); oltre la fine resta fermo sull'ultimo. Audio ignorato (lo gestirà il mixaggio).
export const VIDEO_FRAMES: Record<string, number> = (globalThis as any).__VIDEO_FRAMES ?? {};
export const OffthreadVideo: React.FC<{
  src: string; startFrom?: number; trimBefore?: number; playbackRate?: number; style?: React.CSSProperties;
  muted?: boolean; volume?: number | ((f: number) => number); className?: string;
  // video con canale alfa: usa i PNG di <src>.frames-alfa/ (estratti da compila solo per i video che lo hanno)
  transparent?: boolean;
}> = ({ src, startFrom = 0, trimBefore, playbackRate = 1, style, className, transparent = false }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // chiavi in NFC (compila.mjs): un nome con accenti può arrivare in NFD (es. letto dal disco su macOS)
  const totale = VIDEO_FRAMES[src.normalize('NFC')] ?? Infinity;
  // istante nel video in fotogrammi della composizione, poi convertito ai fotogrammi estratti a 30 fps
  const istante = (trimBefore ?? startFrom) + f * playbackRate;
  const indice = Math.min(totale - 1, Math.max(0, Math.floor(fps === 30 ? istante : (istante * 30) / fps)));
  const n = String(indice + 1).padStart(5, '0');
  return <img className={className} style={style} src={transparent ? `${src}.frames-alfa/${n}.png` : `${src}.frames/${n}.jpg`} />;
};
export const Video = OffthreadVideo;


// ---------- Colori ----------
// Colori: il browser normalizza qualsiasi notazione CSS (#hex, rgb, hsl, nomi) e noi interpoliamo
// i quattro canali in modo lineare.
let ctxColori: CanvasRenderingContext2D | null = null;
const rgba = (c: string): [number, number, number, number] => {
  ctxColori ??= document.createElement('canvas').getContext('2d')!;
  ctxColori.fillStyle = '#000';
  ctxColori.fillStyle = c;
  const v = String(ctxColori.fillStyle);
  if (v.startsWith('#')) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
  const n = v.match(/[\d.]+/g)!.map(Number);
  return [n[0], n[1], n[2], n[3] ?? 1];
};
export const interpolateColors = (x: number, input: readonly number[], colori: readonly string[]): string => {
  const c = colori.map(rgba);
  const canale = (k: number) => interpolate(x, input, c.map((v) => v[k]), { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return `rgba(${Math.round(canale(0))}, ${Math.round(canale(1))}, ${Math.round(canale(2))}, ${canale(3)})`;
};
