// Ambiente di esecuzione e ritardi del render: getRemotionEnvironment, delayRender, continueRender.
// Stessi nomi di Remotion, scritti da zero. La pagina di render (render/pagina.tsx) non considera pronto
// un fotogramma finché ci sono ritardi aperti; nell'anteprima i ritardi non bloccano nulla.

declare global {
  interface Window {
    __anteprima?: boolean;
    __ritardiAperti?: () => string[];
  }
}

const inAnteprima = () => typeof window !== 'undefined' && window.__anteprima === true;

export const getRemotionEnvironment = (): { isRendering: boolean; isStudio: boolean; isPlayer: false; isReadOnlyStudio: false } => {
  const anteprima = inAnteprima();
  return { isRendering: !anteprima, isStudio: anteprima, isPlayer: false, isReadOnlyStudio: false };
};

// Ritardi aperti: handle → etichetta. Chi aspetta viene svegliato quando la mappa si svuota.
const aperti = new Map<number, string>();
let prossimo = 1;
let inAttesa: Array<() => void> = [];

export const delayRender = (etichetta?: string): number => {
  const handle = prossimo++;
  aperti.set(handle, etichetta ?? `ritardo ${handle}`);
  return handle;
};

export const continueRender = (handle: number): void => {
  if (!aperti.delete(handle) || aperti.size > 0) return;
  const da = inAttesa;
  inAttesa = [];
  for (const sveglia of da) sveglia();
};

// Etichette dei ritardi ancora aperti (la pagina le espone al render per il messaggio di errore).
export const ritardiAperti = (): string[] => [...aperti.values()];

// Si risolve quando non c'è nessun ritardo aperto (subito se non ce ne sono).
export const attendiRitardi = (): Promise<void> =>
  aperti.size === 0 ? Promise.resolve() : new Promise<void>((ok) => { inAttesa.push(ok); });
