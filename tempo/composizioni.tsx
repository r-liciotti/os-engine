// Elenco delle composizioni: il file d'ingresso delle scene chiama registerRoot(Radice) e la radice
// disegna una <Composition> per ogni video. Qui la radice si disegna una volta fuori dalla pagina e ogni
// <Composition> si annota; poi calculateMetadata (se c'è) corregge durata, fps, dimensioni e props.
// Comportamento osservabile replicato: calculateMetadata({ props, defaultProps }) con
// props = { ...defaultProps, ...inputProps }; i valori che restituisce sostituiscono quelli della <Composition>.
import React, { createContext, useContext } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

type Props = Record<string, unknown>;
export type Metadati<P = Props> = { durationInFrames?: number; fps?: number; width?: number; height?: number; props?: P };

export type PropsComposition<P> = {
  id: string;
  component: React.ComponentType<P>;
  durationInFrames: number;
  fps: number;
  width: number;
  height: number;
  defaultProps?: P;
  calculateMetadata?: (a: { props: P; defaultProps: P }) => Metadati<P> | Promise<Metadati<P>>;
};

export type Composizione = {
  id: string;
  component: React.ComponentType<any>;
  durationInFrames: number;
  fps: number;
  width: number;
  height: number;
  props: Props;
};

// Durante la lettura il contesto contiene la funzione che annota; fuori (es. anteprima) <Composition> non fa nulla.
const RegistroCtx = createContext<((c: PropsComposition<any>) => void) | null>(null);

export function Composition<P>(props: PropsComposition<P>): null {
  const annota = useContext(RegistroCtx);
  annota?.(props as PropsComposition<any>);
  return null;
}

let radice: React.ComponentType | null = null;

export function registerRoot(Radice: React.ComponentType): void {
  if (radice && radice !== Radice) throw new Error('registerRoot chiamato più di una volta: il file d\'ingresso deve registrare una sola radice');
  radice = Radice;
}

function controlla(id: string, nome: string, v: unknown, intero: boolean) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || (intero && !Number.isInteger(v))) {
    throw new Error(`Composizione "${id}": ${nome} deve essere un numero ${intero ? 'intero ' : ''}maggiore di zero (valore: ${JSON.stringify(v)})`);
  }
}

// Disegna la radice registrata e raccoglie le <Composition> (nell'ordine in cui compaiono).
function raccogli(): PropsComposition<any>[] {
  if (!radice) throw new Error('Nessuna radice registrata: il file d\'ingresso deve chiamare registerRoot(Radice)');
  const Radice = radice;
  const trovate: PropsComposition<any>[] = [];
  const annota = (c: PropsComposition<any>) => trovate.push(c);
  // Un errore durante il disegno React non lo rilancia da render(): lo si raccoglie qui e lo si rilancia dopo.
  let errore: unknown = null;
  const contenitore = document.createElement('div');
  const root = createRoot(contenitore, { onUncaughtError: (e) => { errore ??= e; } });
  try {
    flushSync(() =>
      root.render(
        <RegistroCtx.Provider value={annota}>
          <Radice />
        </RegistroCtx.Provider>,
      ),
    );
  } finally {
    root.unmount();
  }
  if (errore) throw errore;
  const ids = new Set<string>();
  for (const c of trovate) {
    if (ids.has(c.id)) throw new Error(`Due composizioni con lo stesso id "${c.id}"`);
    ids.add(c.id);
  }
  return trovate;
}

async function risolvi(c: PropsComposition<any>, inputProps: Props): Promise<Composizione> {
  const defaultProps: Props = c.defaultProps ?? {};
  let props: Props = { ...defaultProps, ...inputProps };
  let { durationInFrames, fps, width, height } = c;
  if (c.calculateMetadata) {
    const m = (await c.calculateMetadata({ props, defaultProps })) ?? {};
    durationInFrames = m.durationInFrames ?? durationInFrames;
    fps = m.fps ?? fps;
    width = m.width ?? width;
    height = m.height ?? height;
    if (m.props) props = m.props;
  }
  controlla(c.id, 'durationInFrames', durationInFrames, true);
  controlla(c.id, 'fps', fps, false);
  controlla(c.id, 'width', width, true);
  controlla(c.id, 'height', height, true);
  return { id: c.id, component: c.component, durationInFrames, fps, width, height, props };
}

// Composizioni registrate, per id. inputProps (per default quelle del render, window.__RENDER.props)
// si uniscono ai defaultProps di ogni composizione; con `solo` si calcola soltanto quella composizione.
export async function leggiComposizioni(inputProps?: Props, solo?: string): Promise<Map<string, Composizione>> {
  const input = inputProps ?? (globalThis as any).__RENDER?.props ?? {};
  const mappa = new Map<string, Composizione>();
  for (const c of raccogli()) {
    if (solo !== undefined && c.id !== solo) continue;
    mappa.set(c.id, await risolvi(c, input));
  }
  return mappa;
}

// Solo gli id delle composizioni registrate, senza calculateMetadata (per i messaggi d'errore).
export function elencoComposizioni(): string[] {
  return raccogli().map((c) => c.id);
}
