// glass-pill-dictation-typing — Glass Pill Dictation, dettatura in una capsula di vetro
// Una capsula di vetro a larghezza fissa compare ingrandita di circa 1.25 volte e si assesta lentamente al suo posto; all'interno della capsula uno strato di luce calda sfuma da tenue a sinistra a intensa a destra («ti aspetta»);
// il cursore parte per primo, poi la frase dettata viene digitata a velocità costante, la luce si ritira gradualmente con l'avanzare della digitazione, chiudendo con una barra di vetro smerigliato neutra.
// Il momento più silenzioso di tutto il video: solo tre cose — assestamento, digitazione, ritirata della luce.
//
// Secondo giro di redesign (luce del giorno color sabbia · vetro smerigliato):
// - look = sand (beige + terracotta). Dal fondo quasi nero si passa a una scena chiara di luce pomeridiana: dietro la capsula un «sole» caldo e alcuni punti di luce morbida,
//   la capsula usa backdrop-filter per un vero smerigliato (la luce dietro viene sfumata), linea di highlight bianca sul bordo superiore, volume chiaro in alto e scuro in basso, due strati di ombra calda di appoggio.
// - Il soggetto è ingrandito fino a «far vedere il materiale»: capsula 1240×132, testo dettato a 56px, pulsante circolare di onda sonora da 92px; nell'immagine solo la capsula + in basso un piccolo marchio di video-shotcraft.
// - La causalità della luce è portata a tre livelli pieni, tutti agganciati allo stesso g (1→0): il gradiente terracotta→albicocca dentro la capsula, la luce calda dietro, il riflesso sul pavimento sotto la capsula,
//   che si ritirano insieme con la digitazione; il pulsante dell'onda sonora passa da «pieno caldo» a «contorno neutro».
// - Curve: assestamento scale 1.25→1 con ease-out forte (snappy, 20f), l'opacity è piena già nei primi 2f (prima «c'è» e poi si assesta),
//   nella prima metà dell'assestamento un po' di blur di profondità (più vicino alla camera); digitazione a velocità costante 2f/carattere (la dettatura non esita); ritirata della luce smooth in-out.
//
// Tabella dei tempi (30fps, in tutto 100f):
//   0–2      la capsula compare per intero (opacity piena), la luce è al massimo
//   0–20     assestamento: scale 1.25→1 (snappy) + blur 6px→0 (nei primi 14f); a 2f il cursore parte per primo
//   8–64     digitazione: 28 caratteri a velocità costante (2f/carattere)
//   10–72    ritirata della luce: g 1→0 (smooth), i tre livelli di luce e il pulsante dell'onda sonora in sincronia
//   66–74    il cursore viene tolto
//   74–100   hold: barra di vetro smerigliato neutra + frase, la luce ambientale respira lentissima
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, ramp, mix } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const GLASS_PILL_DICTATION_TYPING_DURATION = 100;

const L = LOOKS.sand;
// luce incorporata: terracotta → albicocca (per cambiare il colore di marca si modificano solo questi due)
const WARM = '#d9643a';
const APRICOT = '#ffb070';

const PW = 1240; // larghezza fissa: non si allarga né si restringe con la digitazione (se lo facesse si leggerebbe come un chip e non come una barra di input)
const PH = 132;
const PX = (1920 - PW) / 2;
const PY = 540 - PH / 2;
const BTN = 92;
const BARS = [30, 16, 24, 13, 20]; // altezza di base delle barre verticali dell'onda sonora (icona di dettatura alta a sinistra e bassa a destra)
const TEXT = 'Cut a launch film for my app'; // 28 caratteri, della stessa lunghezza della frase originale: la finestra di digitazione 8–64f non cambia
const TYPE0 = 8;
const CPF = 2; // fotogrammi/carattere (velocità costante)

const hexRgb = (h: string) => {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mixHex = (a: string, b: string, t: number) => {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
};

export const GlassPillDictationTyping: React.FC = () => {
  const f = useCurrentFrame();

  const appear = ramp(f, 0, 2, EASE.linear);
  const land = ramp(f, 0, 20, EASE.snappy);
  const s = mix(1.25, 1, land);
  const defocus = 6 * (1 - ramp(f, 0, 14, EASE.out));
  const n = Math.floor(Math.min(1, Math.max(0, (f - TYPE0) / (TEXT.length * CPF))) * TEXT.length + 1e-6);
  const caret = ramp(f, 2, 2, EASE.linear) * (1 - ramp(f, 66, 8, EASE.out));
  const g = 1 - ramp(f, 10, 62, EASE.smooth); // luce: si ritira con la digitazione
  const breathe = 0.5 + 0.5 * Math.sin(f / 22);

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.36, y: 0.12 }} fill={{ x: 0.8, y: 0.9 }} vignette={0.22}>
        {/* il «sole» dietro la capsula: corpo principale della luce calda, si ritira insieme alla luce dentro la capsula fino a lasciare solo un po' di calore residuo */}
        {/* il centro della luce è premuto subito dietro il tratto destro della capsula: il vetro smerigliato lo sfuma, e si legge «la luce è dietro/dentro il vetro» */}
        <div style={{
          position: 'absolute', left: 1330, top: 470, width: 1100, height: 900, marginLeft: -550, marginTop: -450, borderRadius: '50%',
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(APRICOT, 0.15 + 0.6 * g)} 0%, ${alpha(APRICOT, 0.1 + 0.42 * g)} 18%, ${alpha(WARM, 0.06 + 0.26 * g)} 40%, ${alpha(WARM, 0.02 + 0.08 * g)} 62%, ${alpha(WARM, 0)} 80%)`,
        }} />
        {/* alcuni punti di luce morbida in lontananza (dietro il vetro smerigliato deve esserci qualcosa da sfumare) */}
        {[
          { x: 520, y: 470, r: 220, c: '#fff4e4', a: 0.9 },
          { x: 820, y: 620, r: 160, c: '#e9b08a', a: 0.35 },
          { x: 1460, y: 610, r: 200, c: '#f6d2a8', a: 0.55 },
        ].map((b, i) => (
          <div key={i} style={{
            position: 'absolute', left: b.x - b.r + Math.sin(f / 40 + i) * 6, top: b.y - b.r, width: b.r * 2, height: b.r * 2, borderRadius: '50%',
            background: `radial-gradient(circle, ${alpha(b.c, b.a)} 0%, ${alpha(b.c, 0)} 70%)`,
          }} />
        ))}
        {/* riflesso sul pavimento: una pennellata calda sotto la capsula, si spegne con g */}
        <div style={{
          position: 'absolute', left: PX + PW * 0.35, width: PW * 0.75, top: PY + PH * 0.9, height: 220,
          background: `radial-gradient(ellipse 50% 40% at 60% 20%, ${alpha(WARM, 0.22 * g)} 0%, ${alpha(WARM, 0)} 72%)`,
          opacity: appear,
        }} />
      </Stage>

      {/* corpo della capsula */}
      <div style={{
        position: 'absolute', left: PX, top: PY, width: PW, height: PH, borderRadius: PH / 2, overflow: 'hidden', boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', padding: `0 20px 0 58px`, opacity: appear,
        transform: `scale(${s})`, filter: defocus > 0.05 ? `blur(${defocus.toFixed(2)}px)` : undefined,
        background: `linear-gradient(180deg, ${alpha('#ffffff', 0.62)} 0%, ${alpha('#fffaf3', 0.42)} 55%, ${alpha('#f3e7d8', 0.5)} 100%)`,
        backdropFilter: 'blur(26px) saturate(1.3)', WebkitBackdropFilter: 'blur(26px) saturate(1.3)',
        border: `1.5px solid ${alpha('#ffffff', 0.85)}`,
        // due strati di ombra di appoggio (vicina al suolo piccola e nitida + lontana grande e sfumata, si stringe all'assestamento) agganciati direttamente alla capsula, con lo stesso raggio degli angoli del vetro
        boxShadow: `0 0 0 1px ${alpha(L.shadow, 0.07)}, inset 0 2px 0 ${alpha('#ffffff', 0.95)}, inset 0 -10px 24px ${alpha('#c9a888', 0.22)}, ` +
          `0 ${mix(10, 4, land).toFixed(1)}px ${mix(20, 10, land).toFixed(1)}px ${alpha(L.shadow, 0.12)}, 0 ${mix(60, 36, land).toFixed(1)}px 70px -28px ${alpha(L.shadow, 0.4)}, ` +
          `0 0 ${60 * g}px ${alpha(APRICOT, 0.45 * g)}`,
      }}>
        {/* luce calda incorporata: tenue a sinistra e intensa a destra, si ritira con la digitazione (la luce è dentro il vetro, non è un alone esterno) */}
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', opacity: g,
          background: `linear-gradient(90deg, ${alpha(WARM, 0)} 0%, ${alpha(WARM, 0.18)} 38%, ${alpha(WARM, 0.62)} 78%, ${alpha(APRICOT, 0.95)} 100%)`,
        }} />
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', opacity: g * 0.7, mixBlendMode: 'screen',
          background: `radial-gradient(ellipse 34% 130% at 100% 100%, ${alpha('#ffe2b8', 0.9)} 0%, ${alpha('#ffe2b8', 0)} 70%)`,
        }} />
        {/* linea di highlight sul bordo superiore: sfuma alle due estremità, ritagliata dentro gli angoli arrotondati */}
        <div style={{
          position: 'absolute', left: PH * 0.45, right: PH * 0.45, top: 3, height: 1.5, pointerEvents: 'none',
          background: `linear-gradient(90deg, ${alpha('#ffffff', 0)}, ${alpha('#ffffff', 0.95)} 20%, ${alpha('#ffffff', 0.7)} 75%, ${alpha('#ffffff', 0)})`,
        }} />
        {/* testo dettato + cursore */}
        <div style={{ position: 'relative', ...type(56, 500), letterSpacing: '-0.015em', color: L.ink, whiteSpace: 'pre', flex: 'none' }}>
          {TEXT.slice(0, n)}
        </div>
        <div style={{
          position: 'relative', width: 4, height: 62, marginLeft: 4, borderRadius: 2, flex: 'none', opacity: caret,
          background: mixHex(L.ink, WARM, 0.8 * g),
        }} />
        {/* pulsante dell'onda sonora: pieno caldo → contorno neutro */}
        <div style={{
          position: 'relative', marginLeft: 'auto', width: BTN, height: BTN, borderRadius: BTN / 2, flex: 'none', boxSizing: 'border-box',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          background: `linear-gradient(180deg, ${alpha('#ffffff', 0.35 * g)}, ${alpha('#ffffff', 0)}), ${alpha(WARM, 0.92 * g)}`,
          border: `1.5px solid ${g > 0.5 ? alpha('#ffffff', 0.5) : alpha(L.ink, 0.16 + 0.1 * (1 - g))}`,
          boxShadow: `inset 0 1.5px 0 ${alpha('#ffffff', 0.5)}, 0 ${6 * g}px ${18 * g}px -6px ${alpha(WARM, 0.8 * g)}`,
        }}>
          {BARS.map((h, i) => (
            <div key={i} style={{
              width: 5, borderRadius: 3, height: h + 2.4 * Math.sin(f * 0.5 + i * 1.7),
              background: mixHex(L.ink2, '#fffaf3', g),
            }} />
          ))}
        </div>
      </div>

      {/* piccolo marchio (statico, compare insieme alla capsula, non ruba la scena) */}
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 112, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14,
        opacity: ramp(f, 4, 16, EASE.out) * (0.9 + 0.1 * breathe),
      }}>
        <ShotcraftMark size={34} tone="light" />
        <span style={{ ...type(30, 650), color: L.ink2 }}>{BRAND.name}</span>
        <span style={{ ...type(30, 450), color: L.ink3 }}>· speak or type</span>
      </div>
    </AbsoluteFill>
  );
};
