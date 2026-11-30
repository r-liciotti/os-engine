// Inizio, in fotogrammi globali, della Sequence che contiene il componente (0 fuori da ogni Sequence).
// Ogni Sequence somma il proprio `from`. Sta in un file a parte per non creare un ciclo tra index.tsx e audio.tsx.
import { createContext } from 'react';

export const InizioCtx = createContext(0);
