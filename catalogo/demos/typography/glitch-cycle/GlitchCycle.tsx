// glitch-cycle — rotazione di caratteri casuali: nella stessa riga di slot a larghezza uguale ruotano in ciclo 4 frasi brevi di stato, ognuna con inizio e fine secondo i keyframe di probabilità
// [1,0,0,0.1,0,0,1] tutti in caratteri casuali, nel tratto centrale un tremolio occasionale di un singolo carattere, al momento del cambio si sovrappongono separazione RGB, spostamento dell'intera riga e strappo orizzontale;
// la probabilità dell'ultima frase va a 0 per garantire una chiusura pulita.
//
// Seconda riedizione (notte aurora · console di render):
// - look = aurora (nero-viola profondo · viola · rosa). Disegnato in 1920 nativo: le frasi sono monospaziate maiuscole da 104px, 17 slot fissi
//   (frase centrata con spazi di riempimento, i caratteri non si aggiungono né si tolgono, la riga non viene mai riorganizzata), parentesi sottili ai quattro angoli racchiudono lo slot, come uno schermo di stato di livello broadcast.
// - un'unica variabile di densità del rumore g guida insieme: sostituzione dei caratteri con caratteri casuali (rosa / viola scuro), tremolio orizzontale dell'intera riga (±g·36px, in verticale solo ±g·10),
//   separazione RGB (rosa a sinistra / azzurro ghiaccio a destra, ciascuno g·10px), banda di strappo orizzontale con g>0.25 (il tratto centrale si sposta in orizzontale di ±g·80px), con g>0.45 3 blocchi di
//   pixel come immagini residue — quindi i diversi tipi di guasto non entrano mai in conflitto. Si ritira il dado ogni 2f (cambiando a ogni fotogramma si impasta in una banda grigia, con 4f o più si vede chiaramente che è un'altra parola).
// - in alto la riga di stato (punto pulsante + RENDERING · shotcraft/launch-film · #4127), sotto una guida di avanzamento di 1100px (si riempie linearmente, tacche dei quattro battiti +
//   testa luminosa) + STEP n/4 e percentuale (tabular-nums) — dà al rumore un riferimento stabile di «sta avanzando».
// - chiusura: nell'istante in cui l'ultima frase READY TO SHIP si pulisce, un solo bagliore morbido (Q4: solo al protagonista, una volta), dopo che l'avanzamento arriva al 100%
//   la riga di stato passa a RENDERED, il punto pulsante diventa pieno, sotto sale una riga di firma di colore d'accento (marchio Jingke + video-shotcraft); gli ultimi ~28f sono un poster pulito.
//
// Tabella dei tempi (30fps, in tutto 168f): ogni frase 38f (casuali → assestata → 0.1 carattere che scatta → assestata → casuali che si fondono nella successiva)
//   0–38    STORYBOARDING (il fotogramma 0 è già tutto caratteri casuali = l'apertura ha già un'immagine)
//   38–76   LOCKING BEAT GRID
//   76–114  RENDERING FRAMES
//   114–168 READY TO SHIP: segue KF_LAST per 38f, pulita da ~139f; avanzamento 0→100% lineare fino a 140f
//   140–168 stato RENDERED + sale la firma + hold
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, alpha } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const GLITCH_CYCLE_DURATION = 168;

const L = LOOKS.aurora;
// I quattro passi con cui video-shotcraft renderizza un video promozionale; la più lunga 17 caratteri (LOCKING BEAT GRID) = numero di slot, non superare
const PHRASES = ['STORYBOARDING', 'LOCKING BEAT GRID', 'RENDERING FRAMES', 'READY TO SHIP'];
const POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&<>/\\';
const KF = [1, 0, 0, 0.1, 0, 0, 1];
const KF_LAST = [1, 0, 0, 0.1, 0, 0, 0];
const MAXCH = Math.max(...PHRASES.map((p) => p.length));
const SLOT = 38; // Fotogrammi per frase (dopo l'ultima prosegue fino alla fine del video)
const DONE = 140; // Fotogramma di avanzamento completo
const SIZE = 104;
const CELL = 0.64; // Larghezza dello slot (em)
const SPLIT_A = '#ff4fa3'; // Separazione RGB: rosa
const SPLIT_B = '#6fd8ff'; // Separazione RGB: azzurro ghiaccio
const BAR_W = 1100;

const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const glitchAt = (kf: number[], p: number) => {
  const segs = kf.length - 1;
  const x = Math.min(segs - 1e-6, Math.max(0, p * segs));
  const i = Math.floor(x);
  return kf[i] + (kf[i + 1] - kf[i]) * (x - i);
};
const padCenter = (s: string) => {
  const left = Math.floor((MAXCH - s.length) / 2);
  return ' '.repeat(left) + s + ' '.repeat(MAXCH - s.length - left);
};

export const GlitchCycle: React.FC = () => {
  const frame = useCurrentFrame();
  const N = PHRASES.length;
  const slot = Math.min(N - 1, Math.floor(frame / SLOT));
  const p = Math.min(1, (frame - slot * SLOT) / SLOT);
  const text = padCenter(PHRASES[slot]);
  const g = glitchAt(slot === N - 1 ? KF_LAST : KF, p);
  const bucket = Math.floor(frame / 2);

  const jx = (rand(bucket * 5 + slot) - 0.5) * g * 36;
  const jy = (rand(bucket * 9 + slot + 40) - 0.5) * g * 10;
  const tear = g > 0.25;
  const bandTop = 12 + rand(bucket * 3 + 7) * 50;
  const bandH = 16 + rand(bucket * 11 + 3) * 24;
  const tearX = (rand(bucket * 13 + 5) - 0.5) * g * 160;
  const split = g * 10;

  const prog = Math.min(1, frame / DONE);
  const done = frame >= DONE;
  const landed = slot === N - 1 && p > 0.66; // L'ultima frase pulita
  const bloom = landed ? Math.max(0, 1 - (frame - (slot * SLOT + SLOT * 0.66)) / 26) : 0;
  const link = ramp(frame, DONE + 2, 16, EASE.snappy);
  const pulse = 0.55 + 0.45 * Math.sin(frame / 4);
  const intro = ramp(frame, 0, 14, EASE.out);

  const row = (dx: number, clip?: string, key?: string) => (
    <div key={key} style={{
      position: clip ? 'absolute' : 'relative', left: 0, top: 0, display: 'flex',
      transform: `translateX(${dx.toFixed(1)}px)`, clipPath: clip,
      textShadow: g > 0.04
        ? `${split.toFixed(1)}px 0 ${alpha(SPLIT_A, 0.8 * Math.min(1, g * 1.4))}, ${(-split).toFixed(1)}px 0 ${alpha(SPLIT_B, 0.8 * Math.min(1, g * 1.4))}`
        : `0 0 ${(20 + 40 * bloom).toFixed(0)}px ${alpha(L.accent, 0.25 + 0.45 * bloom)}`,
    }}>
      {Array.from({ length: MAXCH }, (_, i) => {
        const ch = text[i];
        let content = ch;
        let color: string = L.ink;
        if (ch !== ' ') {
          const hit = rand(i * 31 + bucket * 17 + slot * 97) < g;
          if (hit) {
            content = POOL[Math.floor(rand(i * 131 + bucket * 7 + slot * 13) * POOL.length)];
            color = rand(i + bucket) > 0.5 ? L.accent2 : L.ink3;
          }
        }
        return <span key={i} style={{ width: `${CELL}em`, textAlign: 'center', color, display: 'inline-block' }}>{content}</span>;
      })}
    </div>
  );

  // Immagini residue a blocchi di pixel: con g alto 3 piccoli rettangoli lampeggiano nello slot (si ritira il dado ogni 2f)
  const blocks = g > 0.45
    ? Array.from({ length: 3 }, (_, k) => ({
      x: rand(bucket * 19 + k * 7) * 100, y: rand(bucket * 23 + k * 5) * 90,
      w: 4 + rand(bucket * 29 + k) * 14, h: 6 + rand(bucket * 31 + k) * 14, c: k % 2 ? SPLIT_B : SPLIT_A,
    }))
    : [];

  const slotW = MAXCH * CELL * SIZE;

  return (
    <AbsoluteFill>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.45 }} fill={{ x: 0.82, y: 0.12 }} breathe={0.4} vignette={0.65}>
        {/* Banda del segnale: dietro la frase una luce morbida orizzontale */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: 380, height: 300,
          background: `radial-gradient(ellipse 45% 50% at 50% 50%, ${alpha(L.accent, 0.16 + 0.1 * g)} 0%, ${alpha(L.accent, 0)} 70%)`,
        }} />
        {/* Linee di scansione (statiche, leggerissime) */}
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.5,
          background: `repeating-linear-gradient(180deg, ${alpha('#000000', 0)} 0px, ${alpha('#000000', 0)} 3px, ${alpha('#000000', 0.22)} 4px)`,
        }} />
      </Stage>

      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: slotW, opacity: intro }}>
          {/* Riga di stato */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 18, marginBottom: 54, fontFamily: FONT.mono, fontSize: 30,
            letterSpacing: '0.14em', color: L.ink2,
          }}>
            <span style={{
              width: 14, height: 14, borderRadius: 7, boxSizing: 'border-box', border: `2px solid ${L.accent2}`,
              background: done ? L.accent2 : alpha(L.accent2, pulse * 0.8),
              boxShadow: `0 0 ${done ? 16 : 10 * pulse}px ${alpha(L.accent2, 0.7)}`,
            }} />
            <span style={{ color: done ? L.ink : L.ink2, fontWeight: 600 }}>{done ? 'RENDERED' : 'RENDERING'}</span>
            <span style={{ color: L.ink3 }}>·</span>
            <span>shotcraft/launch-film</span>
            <span style={{ marginLeft: 'auto', color: L.ink3 }}>#4127</span>
          </div>

          {/* Slot: parentesi agli angoli + frase */}
          <div style={{ position: 'relative', padding: '30px 0' }}>
            {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([rx, ry], k) => (
              <div key={k} style={{
                position: 'absolute', width: 30, height: 30, left: rx ? undefined : -36, right: rx ? -36 : undefined,
                top: ry ? undefined : 0, bottom: ry ? 0 : undefined,
                borderLeft: rx ? undefined : `2px solid ${alpha(L.ink, 0.35)}`, borderRight: rx ? `2px solid ${alpha(L.ink, 0.35)}` : undefined,
                borderTop: ry ? undefined : `2px solid ${alpha(L.ink, 0.35)}`, borderBottom: ry ? `2px solid ${alpha(L.ink, 0.35)}` : undefined,
              }} />
            ))}
            <div style={{
              position: 'relative', fontFamily: FONT.mono, fontSize: SIZE, fontWeight: 600, lineHeight: 1.1,
              transform: `translate(${jx.toFixed(1)}px,${jy.toFixed(1)}px)`, whiteSpace: 'pre',
            }}>
              {tear ? (
                <>
                  <div style={{ visibility: 'hidden' }}>{row(0)}</div>
                  {row(0, `inset(0 -200px ${100 - bandTop}% -200px)`, 'a')}
                  {row(tearX, `inset(${bandTop}% -200px ${Math.max(0, 100 - bandTop - bandH)}% -200px)`, 'b')}
                  {row(0, `inset(${Math.min(100, bandTop + bandH)}% -200px 0 -200px)`, 'c')}
                </>
              ) : row(0)}
              {blocks.map((b, k) => (
                <div key={k} style={{
                  position: 'absolute', left: `${b.x}%`, top: `${b.y}%`, width: b.w * 4, height: b.h * 2,
                  background: alpha(b.c, 0.55), mixBlendMode: 'screen',
                }} />
              ))}
            </div>
          </div>

          {/* Guida di avanzamento: si riempie linearmente (l'unico elemento lineare del video), tacche dei quattro battiti + testa luminosa */}
          <div style={{ position: 'relative', marginTop: 56, width: BAR_W, marginLeft: (slotW - BAR_W) / 2, height: 4, borderRadius: 2, background: alpha(L.ink, 0.1) }}>
            <div style={{
              position: 'absolute', left: 0, top: 0, bottom: 0, width: `${prog * 100}%`, borderRadius: 2,
              background: `linear-gradient(90deg, ${alpha(L.accent, 0.3)} 0%, ${L.accent} 70%, ${L.accent2} 100%)`,
              boxShadow: `0 0 14px ${alpha(L.accent, 0.6)}`,
            }} />
            {[1, 2, 3].map((k) => {
              const x = (k * SLOT) / DONE;
              return (
                <div key={k} style={{
                  position: 'absolute', left: `${x * 100}%`, top: -7, width: 2, height: 18, marginLeft: -1,
                  background: prog >= x ? L.accent : alpha(L.ink, 0.25),
                }} />
              );
            })}
            <div style={{
              display: 'flex', justifyContent: 'space-between', position: 'absolute', left: 0, right: 0, top: 30,
              fontFamily: FONT.mono, fontSize: 32, letterSpacing: '0.1em', color: L.ink2, fontVariantNumeric: 'tabular-nums',
            }}>
              <span>STEP {slot + 1}/{N}</span>
              <span style={{ color: done ? L.ink : L.ink2 }}>{String(Math.round(prog * 100)).padStart(3, ' ')}%</span>
            </div>
          </div>

          {/* Firma finale: marchio Jingke + nome del marchio */}
          <div style={{
            position: 'absolute', left: 0, right: 0, bottom: -170, display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 16, fontFamily: FONT.sans, fontSize: 40,
            fontWeight: 600, letterSpacing: '-0.01em', color: L.accent, opacity: link, transform: `translateY(${(1 - link) * 24}px)`,
          }}>
            <ShotcraftMark size={48} tone="dark" />
            <span>Crafted with {BRAND.name}</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
