// gradient-transition — lo sfondo passa in modo fluido tra tre tipi di gradiente CSS, linear → radial → conic:
// dentro lo stesso tipo si interpola parametro per parametro (angolo / color stop / centro / raggio / angolo iniziale), tra tipi diversi si cambia tipo con una stretta dissolvenza incrociata senza cambiare respiro.
//
// Seconda rielaborazione (viola aurora · apertura da presentazione):
// - look = aurora (campo scuro viola-rosa). Il gradiente è l'immagine principale — in primo piano c'è solo un gruppo di tipografia a caratteri grandi, e il ritmo cambia battito con il tipo di gradiente:
//   «Bend light.» (linear: l'angolo spazza) → «Focus it.» (radial: la macchia di luce vaga in diagonale e si mette a fuoco) → marchio video-shotcraft (conic: l'anello di tre colori ruota).
//   Il verbo di ogni testo descrive esattamente il movimento dei parametri del gradiente di quel segmento: il testo è la tecnica.
// - colore: non più sette colori arcobaleno — i tre segmenti prendono i colori dallo stesso gruppo viola / magenta / azzurro ghiaccio, con l'anello esterno scurito (condizione perché la macchia di luce del segmento radial funzioni,
//   e per lasciare contrasto al testo bianco); il conic diventa un anello di tre colori A→B→C→A, con il centro posto dietro a destra del marchio e pre-sfocato sulla piccola tela, per cancellare le punte.
// - prestazioni: i tre gradienti sono disegnati su una piccola tela 480×270 e poi ingranditi 4× con transform (l'ingrandimento in fase di composizione ammorbidisce naturalmente, la sfocatura si fa sulla piccola tela,
//   con un costo per fotogramma pari a 1/16 di una sfocatura in tempo reale a schermo intero), sopra si sovrappone una grana per evitare il banding h264.
// - in basso una nota tecnica: a sinistra legge in tempo reale i parametri del gradiente che si sta interpolando (mono), a destra il numero del segmento — per far vedere allo spettatore che «sono i parametri che si muovono».
//
// Tabella dei tempi (30fps, in tutto 200f):
//   0–68    linear: angolo 18°→198° (swift in-out), tre color stop a luminosità diversa con interpolazione HSL sui tre canali; 6–26f «Bend light.» sale parola per parola
//   56–68   dissolvenza incrociata linear → radial (12f), i due livelli si muovono entrambi
//   56–132  radial: centro (24%,72%) → (68%,38%) che vaga in diagonale, raggio 48%→80% che si espande; 52–62f la vecchia frase si sfuoca e sale, 66–86f «Focus it.»
//   118–132 dissolvenza incrociata radial → conic (14f)
//   118–200 conic: angolo iniziale 0→250° in rotazione (ease-out con coda lunga, sempre più lenta fino all'assestamento); 114–124f la vecchia frase esce di scena,
//           128–150f il marchio video-shotcraft entra con la spaziatura che si stringe (riquadro del logo tracciato, taglio obliquo che vi scorre dentro), 140–160f breve frase del brand; 160–200f hold
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, Grain, bezier, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, TYPE, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, PITCH, ShotcraftMark } from '../../_fixtures/Brand';

export const GRADIENT_TRANSITION_DURATION = 200;

const L = LOOKS.aurora;

type H3 = [number, number, number];
const hsl = ([h, s, l]: H3, a = 1) => `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a})`;
// Interpolazione indipendente dei tre canali HSL (non grigeggia come RGB)
const mixH = (a: H3, b: H3, k: number): H3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// Piccola tela: il gradiente è disegnato su 480×270 e ingrandito 4× fino a riempire
const SW = 480, SH = 270;
const SLOW = bezier(0.45, 0, 0.2, 1);

const layer = (background: string, opacity: number, extra?: React.CSSProperties): React.CSSProperties => ({
  position: 'absolute', inset: 0, background, opacity, ...extra,
});

export const GradientTransition: React.FC = () => {
  const f = useCurrentFrame();

  // ── linear: l'angolo spazza + deriva dei color stop ──
  const p1 = ramp(f, 0, 68, EASE.swift);
  const ang = mix(18, 198, p1);
  const l1a = mixH([300, 86, 64], [330, 88, 66], p1);
  const l1b = mixH([268, 76, 40], [250, 78, 44], p1);
  const l1c: H3 = [250, 62, 7];
  // I color stop distanziano la luminosità (64 → 40 → 7), e quando l'angolo spazza la direzione della fascia chiara si vede a colpo d'occhio
  const bg1 =
    `radial-gradient(ellipse 60% 70% at ${mix(18, 70, p1).toFixed(1)}% ${mix(10, 22, p1).toFixed(1)}%, ${hsl(l1a, 0.3)}, ${hsl(l1a, 0)} 70%), ` +
    `linear-gradient(${ang.toFixed(2)}deg, ${hsl(l1a)} 0%, ${hsl(l1b)} 34%, ${hsl(l1c)} 78%, ${hsl(l1c)} 100%)`;

  // ── radial: il centro vaga in diagonale + espansione del raggio (raggio in px, il raggio di CSS circle accetta solo lunghezze) ──
  const p2 = ramp(f, 56, 76, EASE.swift);
  const rcx = mix(24, 68, p2), rcy = mix(72, 38, p2), rr = mix(48, 80, p2);
  const core = mixH([326, 92, 72], [282, 88, 70], p2);
  const mid = mixH([292, 72, 38], [256, 74, 36], p2);
  const rpx = (rr / 100) * SW;
  const bg2 =
    `radial-gradient(circle ${rpx.toFixed(1)}px at ${rcx.toFixed(2)}% ${rcy.toFixed(2)}%, ${hsl(core)} 0%, ${hsl(mid)} 36%, ${hsl([250, 62, 8])} 100%)`;

  // ── conic: anello di tre colori A→B→C→A in rotazione, con il centro dietro a destra del marchio ──
  const p3 = ramp(f, 118, 82, SLOW);
  const from = mix(0, 250, p3);
  const bg3 =
    `conic-gradient(from ${from.toFixed(2)}deg at 64% 54%, hsl(262,84%,60%), hsl(322,86%,64%), hsl(205,90%,68%), hsl(262,84%,60%))`;

  // Peso della dissolvenza incrociata (finestra stretta)
  const x12 = ramp(f, 56, 12, EASE.smooth);
  const x23 = ramp(f, 118, 14, EASE.smooth);
  const w1 = 1 - x12;
  const w2 = x12 - x23;
  const w3 = x23;

  // Lettura dei parametri (nota in basso)
  const phase = f < 62 ? 0 : f < 125 ? 1 : 2;
  const readout = [
    `linear-gradient(${Math.round(ang)}deg, …)`,
    `radial-gradient(circle ${Math.round(rr)}% at ${Math.round(rcx)}% ${Math.round(rcy)}%)`,
    `conic-gradient(from ${Math.round(from)}deg at 64% 54%)`,
  ][phase];

  // Spaziatura del marchio video-shotcraft che si stringe
  const markP = ramp(f, 128, 26, EASE.snappy);
  const subP = ramp(f, 142, 20, EASE.snappy);

  return (
    <AbsoluteFill style={{ background: L.bg[2], overflow: 'hidden' }}>
      {/* Tre livelli di sfondo: disegnati su una piccola tela, ingranditi 4× */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: SW, height: SH, transform: `scale(${1920 / SW})`, transformOrigin: '0 0' }}>
        <div style={layer(bg1, w1)} />
        <div style={layer(bg2, w2)} />
        {w3 > 0.001 && (
          <div style={{ position: 'absolute', inset: 0, opacity: w3 }}>
            {/* Espansione verso l'esterno e poi sfocatura: cancella la punta al centro dell'anello e le bande nette dei color stop, il bordo non lascia vedere il nero */}
            <div style={layer(bg3, 1, { inset: -14, filter: 'blur(9px)' })} />
            {/* Anello esterno scurito + lato sinistro scurito, per lasciare contrasto al testo bianco */}
            <div style={layer(`radial-gradient(ellipse 62% 78% at 64% 54%, rgba(8,5,18,0) 18%, rgba(8,5,18,0.55) 64%, rgba(8,5,18,0.92) 100%)`, 1)} />
            <div style={layer(`linear-gradient(90deg, rgba(8,5,18,0.55) 0%, rgba(8,5,18,0) 46%)`, 1)} />
          </div>
        )}
      </div>
      {/* Anche i primi due segmenti hanno un livello di scurimento sulla zona di testo a sinistra */}
      <div style={layer(`linear-gradient(90deg, rgba(8,5,18,0.42) 0%, rgba(8,5,18,0) 55%)`, 1 - w3)} />
      <div style={layer(`radial-gradient(ellipse 80% 80% at 50% 50%, rgba(6,4,14,0) 55%, rgba(6,4,14,0.55) 100%)`, 1)} />
      <Grain opacity={0.1} blend="soft-light" />

      {/* Primo piano: una frase per segmento, con un verbo che descrive il movimento dei parametri del gradiente di quel segmento */}
      <div style={{ position: 'absolute', left: 160, top: 404, ...type(TYPE.display, 760), color: L.ink, textShadow: `0 10px 50px ${alpha('#05020c', 0.35)}` }}>
        {f < 66 && <TextReveal text="Bend light." by="word" variant="blur" start={6} each={20} gap={5} out={{ start: 52, dur: 12 }} />}
      </div>
      <div style={{ position: 'absolute', left: 160, top: 404, ...type(TYPE.display, 760), color: L.ink, textShadow: `0 10px 50px ${alpha('#05020c', 0.35)}` }}>
        {f >= 62 && f < 128 && <TextReveal text="Focus it." by="word" variant="blur" start={66} each={20} gap={5} out={{ start: 114, dur: 12 }} />}
      </div>
      {f >= 124 && (
        <div style={{ position: 'absolute', left: 160, top: 300 }}>
          <div style={{ ...type(TYPE.label, 700, { caps: true }), letterSpacing: '0.3em', color: alpha(L.ink, 0.75), opacity: ramp(f, 124, 16, EASE.out) }}>
            Introducing
          </div>
          {/* Marchio del brand: logo (riquadro tracciato → taglio obliquo che vi scorre dentro) + video-shotcraft tutto minuscolo, spaziatura che si stringe */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 44, marginTop: 30,
            opacity: ramp(f, 128, 12, EASE.out),
            filter: markP < 0.98 ? `blur(${((1 - markP) * 14).toFixed(2)}px)` : undefined,
          }}>
            <ShotcraftMark size={168} tone="dark" frameProgress={ramp(f, 128, 18, EASE.snappy)} cutProgress={ramp(f, 138, 14, EASE.snappy)} />
            <div style={{
              fontFamily: BRAND.font, fontSize: 156, fontWeight: 700, lineHeight: 1, whiteSpace: 'nowrap', color: L.ink,
              letterSpacing: `${mix(0.1, 0.01, markP).toFixed(4)}em`,
              textShadow: `0 12px 60px ${alpha('#05020c', 0.4)}`,
            }}>
              {BRAND.name}
            </div>
          </div>
          <div style={{
            ...type(TYPE.h3, 500), color: alpha(L.ink, 0.82), marginTop: 40,
            opacity: subP, transform: `translateY(${((1 - subP) * 18).toFixed(2)}px)`,
          }}>
            {PITCH.en.motto}
          </div>
        </div>
      )}

      {/* Nota tecnica in basso: parametri in tempo reale + numero del segmento */}
      <div style={{ position: 'absolute', left: 160, right: 160, bottom: 96, opacity: ramp(f, 0, 16, EASE.out) }}>
        <div style={{ height: 1.5, background: alpha(L.ink, 0.18) }} />
        <div style={{ display: 'flex', marginTop: 22, alignItems: 'baseline' }}>
          <div style={{ ...type(30, 500, { mono: true }), color: alpha(L.ink, 0.7) }}>{readout}</div>
          <div style={{ marginLeft: 'auto', ...type(30, 600, { mono: true }), color: alpha(L.ink, 0.7) }}>
            <span style={{ color: L.ink }}>{String(phase + 1).padStart(2, '0')}</span> / 03
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
