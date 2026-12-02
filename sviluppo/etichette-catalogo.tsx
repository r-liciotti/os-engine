// Etichette del foglio di controllo del catalogo (sviluppo/verifica-catalogo.mjs): il fotogramma N disegna
// l'etichetta della riga N (categoria/nome, componente, stato, durata). Si rendono nella pagina perché FFmpeg
// del motore non ha il filtro drawtext.
import React from 'react';
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'os-engine';

type Riga = { titolo: string; componente: string; stato: string; durata: string; messaggio?: string };

const COLORI: Record<string, string> = { ok: '#1f6f3f', vuoto: '#8a6d00', errore: '#9b1c1c', compilazione: '#5b1c9b' };

const Etichetta: React.FC<{ righe: Riga[] }> = ({ righe }) => {
  const r = righe[useCurrentFrame()];
  if (!r) return null;
  return (
    <AbsoluteFill style={{ background: '#16181d', color: '#f2f2f2', fontFamily: 'Helvetica, Arial, sans-serif', padding: 14, gap: 6 }}>
      <div style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.15, wordBreak: 'break-word' }}>{r.titolo}</div>
      <div style={{ fontSize: 17, opacity: 0.85 }}>{r.componente}</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 15 }}>
        <span style={{ background: COLORI[r.stato] ?? '#444', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>{r.stato}</span>
        <span style={{ opacity: 0.8 }}>{r.durata}</span>
      </div>
      {r.messaggio ? (
        <div style={{ fontSize: 12, lineHeight: 1.2, opacity: 0.85, overflow: 'hidden', flex: 1, wordBreak: 'break-word' }}>{r.messaggio}</div>
      ) : null}
    </AbsoluteFill>
  );
};

const Radice: React.FC = () => (
  <Composition
    id="etichette"
    component={Etichetta}
    defaultProps={{ righe: [] as Riga[] }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, props.righe.length) })}
    durationInFrames={1}
    fps={30}
    width={384}
    height={216}
  />
);

registerRoot(Radice);
