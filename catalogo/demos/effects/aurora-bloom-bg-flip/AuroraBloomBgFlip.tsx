// aurora-bloom-bg-flip — Aurora Bloom, inversione del colore di fondo con aurora che sale (versione definitiva di motion-lab portata in Remotion nativo)
// Sul fondo grigio chiaro salgono dal basso blob viola e arancio a fuoco morbido, poi l'intero colore di fondo si scurisce fino a quasi nero in 0.35s e i blob si riducono a un bagliore residuo;
// il testo fa blur-out in sincrono → cambia frase con blur-in (colore di accento → bianco), con un vuoto tra le frasi e senza cross-fade.
// Il testo è la svolta narrativa di video-shotcraft (Promos took weeks → Meet video-shotcraft); il viola e l'arancio dei blob/del testo sono il colore di luce
// proprio di questo effetto (costante DEEPP), in produzione si può sostituire l'intero gruppo con i colori del progetto.
// Coordinate di progetto 480×270 (DesignStage ingrandisce in proporzione), i valori della tabella dei parametri sono tarati su questo sistema di coordinate.
//
// Miglioramento della resa: l'aurora è divisa in quattro strati «viola principale + nucleo arancio + transizione magenta + bordo bianco di fusione», ciascuno con una deriva relativa, così il nucleo arancio traspare davvero;
// nell'istante dell'inversione il gruppo di blob si contrae leggermente (scale −6%) e si legge come «ridotto a bagliore residuo»; sul fondo scuro il bagliore residuo mantiene la tinta grazie allo strato di transizione magenta e non diventa grigio;
// la luce morbida in alto sul fondo chiaro / la luce fredda del cielo sul fondo scuro fanno sì che nessuno dei due fondi sia morto e piatto; grana per tutto il tempo contro il banding dei gradienti estesi.
// Testo: durante la fase di quiete della frase A zoom-in lentissimo (niente fotogramma morto), durante il blur-out sale con la luce; la frase B con blur-in si assesta con un'ascesa di 6px;
// la linea temporale nel complesso è anticipata di ≈0.06, il cambio di colore della frase B si completa a t≈0.90, nella coda restano ≈0.5s di immobilità a versione definitiva (nell'originale l'ultima parola resta viola fino alla fine).
import React from 'react';
import { DesignStage, E, lerp, seg, useT } from '../../_fixtures/Motion';
import { EASE, FONT as PF, Grain, Vignette } from '../../_fixtures/Polish';
import { BRAND } from '../../_fixtures/Brand';

export const AURORA_BLOOM_BG_FLIP_DURATION = 156; // 5200ms @30fps

// Interpolazione della terna RGB → colore CSS (effect.js condivide mix a livello di file, qui è inline)
const mix = (a: number[], b: number[], k: number) =>
  `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;
const DEEPP = [124, 92, 255]; // Colore di luce proprio dell'effetto (viola scuro)
const WHITE = [245, 245, 250];
const LIGHT = [236, 236, 236]; // Colore di fondo della scena chiara
const DARK = [10, 10, 18]; // Colore di fondo della scena scura
const INK = [22, 23, 28]; // Colore del testo sulla scena chiara (quasi nero con tono freddo)

// Testo (numero di parole/lunghezza vicini a For many years / everything changed del video originale, il ritmo sfasato parola per parola dipende da questo):
// La frase A di 3 parole racconta il vecchio problema, la frase B di 2 parole mostra il nome del brand (wordmark tutto minuscolo)
const WA = 'Promos took weeks'.split(' ');
const WB = ['Meet', BRAND.name];

// Linea temporale (t normalizzato)
const RISE: [number, number] = [0.04, 0.56]; // Salita dell'aurora
const FLIP: [number, number] = [0.57, 0.64]; // Inversione del colore di fondo ≈0.36s (il punto vitale)
const A_OUT = 0.4; // La prima parola della frase A inizia il blur-out (stagger 0.04, 0.10 ciascuna) → finisce a 0.58
const B_IN = 0.7; // La prima parola della frase B fa blur-in (stagger 0.05, 0.11 ciascuna); 0.12 ≈ 0.6s di vuoto senza testo

export const AuroraBloomBgFlip: React.FC = () => {
  const t = useT();
  // Salita dei blob + ingrandimento
  const rise = seg(t, RISE[0], RISE[1], E.outCubic);
  const flip = seg(t, FLIP[0], FLIP[1], E.inOutQuad); // Oscuramento rapido, volutamente solo ~0.35s
  // Alla contrazione del gruppo di blob all'inversione: la «contrazione» del ridursi a bagliore residuo, con un leggero rimbalzo smorzato (l'overshoot si legge come premuto e poi stabilizzato)
  const squash = seg(t, FLIP[0], FLIP[1] + 0.06, EASE.overshoot);
  // Deriva relativa del nucleo arancio / dello strato magenta (frequenze e fasi diverse, dentro il blob c'è flusso e non un blocco unico che sale e scende)
  const drift = Math.sin(t * Math.PI * 2.2);
  const drift2 = Math.sin(t * Math.PI * 1.6 + 1.1);

  const blob = (style: React.CSSProperties, color: string, stop = 68): React.CSSProperties => ({
    position: 'absolute',
    borderRadius: '50%',
    filter: 'blur(60px)',
    background: `radial-gradient(circle,${color} 0%,${color.replace(/[\d.]+\)$/, '0)')} ${stop}%)`,
    ...style,
  });

  return (
    <DesignStage bg={mix(LIGHT, DARK, flip)}>
      {/* Luce morbida in alto sul fondo chiaro (eliminata all'inversione) + luce fredda del cielo sul fondo scuro (compare dopo l'inversione), entrambi i fondi hanno una luce direzionale */}
      <div
        style={{
          position: 'absolute', inset: 0, opacity: 1 - flip,
          background: 'radial-gradient(ellipse 70% 60% at 50% 8%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 70%)',
        }}
      />
      <div
        style={{
          position: 'absolute', inset: 0, opacity: flip,
          background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(70,72,120,0.22) 0%, rgba(70,72,120,0) 70%)',
        }}
      />
      {/* Gruppo di blob a fuoco morbido: translateY di salita complessivo + ingrandimento con scale, dopo flip si riducono a bagliore residuo */}
      <div
        style={{
          position: 'absolute',
          inset: '-10%',
          transform: `translateY(${lerp(rise, 32, -6)}%) scale(${lerp(rise, 1, 1.25) * (1 - 0.06 * squash)})`,
          opacity: lerp(flip, 1, 0.4),
        }}
      >
        {/* Blob viola principale */}
        <div style={blob({ left: '8%', bottom: '-45%', width: '90%', height: '85%' }, 'rgba(107,79,224,.85)')} />
        {/* Strato di transizione magenta: colore intermedio tra viola e arancio, evita che l'unione brusca dei due colori produca una banda grigia */}
        <div
          style={blob(
            { left: '22%', bottom: '-36%', width: '60%', height: '58%', transform: `translateX(${drift2 * 6}%)` },
            'rgba(176,86,170,.6)', 64,
          )}
        />
        {/* Nucleo arancio: deriva laterale lenta, leggermente più alto dello strato principale, nella salita spunta per primo */}
        <div
          style={blob(
            { left: '32%', bottom: '-18%', width: '44%', height: '46%', transform: `translateX(${drift * 8}%)` },
            'rgba(217,122,74,.9)', 66,
          )}
        />
        {/* Bordo bianco di fusione: eliminato sulla scena scura */}
        <div
          style={{
            ...blob({ left: '-12%', bottom: '-40%', width: '64%', height: '60%' }, 'rgba(255,255,255,.8)', 62),
            opacity: 1 - flip,
          }}
        />
      </div>

      {/* Riga di testo: centrata con flex, le due frasi posizionate ciascuna in assoluto (centrate nello stesso punto, senza occuparsi spazio a vicenda) */}
      <div
        style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: PF.sans, fontWeight: 600, fontSize: 26, letterSpacing: '-0.022em',
        }}
      >
        {/* Testo A: durante la quiete zoom-in lentissimo, durante la salita dei blob blur-out parola per parola (quando è inghiottito dalla luce sale con la luce) */}
        <div style={{ position: 'absolute', transform: `scale(${lerp(seg(t, 0, A_OUT + 0.18, EASE.swift), 1, 1.035)})` }}>
          {WA.map((w, i) => {
            const out = seg(t, A_OUT + i * 0.04, A_OUT + 0.1 + i * 0.04, E.inQuad);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  margin: '0 .16em',
                  color: mix(INK, INK, 0), // Colore del testo sulla scena chiara
                  opacity: 1 - out,
                  filter: out > 0.005 ? `blur(${out * 8}px)` : 'none',
                  transform: `translateY(${-out * 5}px)`,
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
        {/* Testo B dopo il vuoto: blur-in parola per parola + assestamento con ascesa + cambio di colore viola→bianco (l'istante dell'atterraggio vira al bianco = versione definitiva) */}
        <div style={{ position: 'absolute' }}>
          {WB.map((w, i) => {
            const d0 = B_IN + i * 0.05;
            const a = seg(t, d0, d0 + 0.11, E.outQuint);
            const c = seg(t, d0 + 0.06, d0 + 0.15, E.outQuad);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  margin: '0 .16em',
                  opacity: a,
                  filter: a < 0.995 ? `blur(${(1 - a) * 8}px)` : 'none',
                  transform: `translateY(${(1 - a) * 6}px)`,
                  color: mix(DEEPP, WHITE, c),
                  // Il testo viola prima del cambio di colore ha un leggero autoilluminamento, eliminato dopo il passaggio al bianco
                  textShadow: `0 0 ${10 * (1 - c)}px rgba(124,92,255,${(0.45 * a * (1 - c)).toFixed(3)})`,
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
      </div>

      <Vignette strength={lerp(flip, 0.07, 0.55)} inner={0.45} color="#0c0c16" />
      <Grain opacity={lerp(flip, 0.05, 0.09)} blend="soft-light" scale={0.25} />
    </DesignStage>
  );
};
