// brace-expand — Brace Expand Reveal sipario di parentesi
// Una coppia di parentesi graffe affiancate compare prima in corpo piccolo al centro, poi con un overshoot si apre verso destra e sinistra ingrandendosi fino al livello del titolo, e il titolo tra le parentesi, come un sipario che si apre,
// emerge dal centro (la larghezza della clip è legata rigorosamente alla distanza tra le parentesi), e a riposo la spaziatura tra le lettere si allenta appena.
//
// Seconda riedizione (mezzanotte · scheda per un lancio rivolto agli sviluppatori):
// - look = midnight. L'immagine è una scheda di lancio di un prodotto tecnico: parentesi graffe monospaziate da 300px blu elettrico (con bagliore) che racchiudono il nome del marchio
//   «video-shotcraft» da 164px peso 800 (tutto minuscolo, la larghezza del testo riempie la cavità interna delle parentesi); sopra il sopra-titolo monospaziato «// shot recipes for your agent»,
//   sotto il sottotitolo (frase breve del marchio Frame motion. Craft the shot.) che emerge parola per parola. Lo sfondo è una griglia di punti in stile editor
//   (dissolvenza radiale) + luce zenitale + fascia di luce all'orizzonte, e sotto le parentesi un riflesso di luce fredda.
// - apertura: al fotogramma 0 al centro dell'immagine c'è già un cursore di input lampeggiante (sapore da editor, non un fotogramma vuoto); a 6f il cursore viene sostituito con taglio netto da una coppia di piccole parentesi a 0.4 volte, affiancate
//   "{}" (il simbolo è lì all'improvviso, senza dissolvenza) — prima si stabilisce «questa è una coppia di parentesi».
// - azione principale: da 14f spring fisica ex (damping 14 / stiffness 130: dopo la partenza ~8f per arrivare in posizione, ~11f picco di overshoot ≈9%, un solo rimbalzo);
//   sc = mix(0.4, 1, ex), semilarghezza del sipario x = (HALF−bordo interno)·ex·sc, spostamento e ingrandimento si moltiplicano (anche l'ingrandimento da solo spinge le parentesi verso l'esterno);
//   centro delle parentesi = ±(x + bordo interno·sc), larghezza della clip del testo = 2x, legata rigorosamente al bordo interno delle parentesi, parentesi e testo condividono lo stesso sc. Alle parentesi si aggiunge motion blur direzionale in base alla velocità orizzontale, a riposo 0.
// - coda: dopo l'assestamento la spaziatura passa da −0.05em a −0.03em (un respiro), il bagliore delle parentesi ricade dal picco; poi entrano sopra-titolo e sottotitolo.
//
// Tabella dei tempi (30fps, in tutto 120f):
//   0–6     il cursore lampeggia (al centro, presente già al fotogramma 0)
//   6–14    le piccole parentesi "{}" compaiono con taglio netto, ferme 8f
//   14–38   apertura: spring ~22f per arrivare in posizione, ~25f picco di overshoot ≈9%, ~38f convergenza; il testo viene «tirato fuori» dal centro
//   40–64   allentamento: spaziatura −0.05→−0.03em (smooth), il bagliore ricade
//   44–80   il sopra-titolo entra con la spaziatura che si stringe (44f), il sottotitolo emerge parola per parola (da 54f)
//   80–120  hold: l'intera immagine avanza lentissimamente 1→1.012
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, SpeedBlur, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, Stage, TextReveal, alpha, glow, springAt, type } from '../../_fixtures/Look';
import { BRAND, PITCH } from '../../_fixtures/Brand';

export const BRACE_EXPAND_DURATION = 120;

const L = LOOKS.midnight;
const CY = 520; // Mezzeria del titolo
const HALF = 676; // Semidistanza finale del centro delle parentesi (px)
const BRACE_FS = 300; // Corpo finale delle parentesi
const BRACE_INNER = 64; // Distanza dal centro del glifo della parentesi al bordo interno (×sc), da qui parte la clip
const TITLE = BRAND.name; // Marchio tutto minuscolo
const TITLE_FS = 164; // Larghezza del testo ≈ larghezza della cavità interna 2·(HALF−bordo interno): il testo si vede per intero solo quando il sipario è tirato fino in fondo (cambiando testo regolare di pari passo HALF o il corpo)
const APPEAR = 6;
const EXPAND = 14;

const expandAt = (f: number) => (f < EXPAND ? 0 : springAt(f, EXPAND, { damping: 14, stiffness: 130 }));
// Semilarghezza del sipario x = (HALF − bordo interno)·ex·sc; centro delle parentesi = ±(x + bordo interno·sc) — con ex=0 i bordi interni delle due parentesi sono a contatto e formano "{}"
const braceX = (f: number) => {
  const ex = expandAt(f);
  return (HALF - BRACE_INNER) * ex * mix(0.4, 1, ex);
};

const Brace: React.FC<{ ch: string; x: number; sc: number; v: number; glowK: number }> = ({ ch, x, sc, v, glowK }) => (
  <SpeedBlur vx={v} amount={0.22} max={16}>
    <div style={{
      position: 'absolute', left: 960 + x, top: CY, transform: `translate(-50%, -52%) scale(${sc.toFixed(4)})`,
      fontFamily: FONT.mono, fontSize: BRACE_FS, fontWeight: 500, lineHeight: 1, color: L.accent,
      textShadow: glow(L.accent, 0.5 + 0.5 * glowK),
    }}>{ch}</div>
  </SpeedBlur>
);

export const BraceExpand: React.FC = () => {
  const frame = useCurrentFrame();
  const on = frame >= APPEAR;
  const ex = expandAt(frame);
  const sc = mix(0.4, 1, ex);
  const x = braceX(frame);
  const v = braceX(frame + 0.5) - braceX(frame - 0.5); // Velocità orizzontale delle parentesi (px/fotogramma)

  // Larghezza di rivelazione del testo: legata rigorosamente al bordo interno delle parentesi (= 2x), sfumatura di 14px ai due lati (quando è stretta si restringe di conseguenza)
  const clipW = Math.max(0, 2 * x);
  const bx = x + BRACE_INNER * sc; // Centro delle parentesi
  const feather = Math.min(14, clipW / 4);
  const mask = `linear-gradient(90deg, transparent 0px, #000 ${feather}px, #000 calc(100% - ${feather}px), transparent 100%)`;

  // Allentamento della spaziatura a riposo + ricaduta del bagliore (il picco del bagliore segue l'overshoot)
  const relax = ramp(frame, 40, 24, EASE.smooth);
  const ls = mix(-0.05, -0.03, relax);
  const glowK = Math.min(1, ex) * (1 - ramp(frame, 34, 30, EASE.out));

  // Cursore: 0–6f lampeggia
  const caretOn = !on && Math.floor(frame / 3) % 2 === 0;

  const cam = 1 + 0.012 * ramp(frame, 70, 50, EASE.smooth);

  return (
    <AbsoluteFill style={{ background: L.bg[1], overflow: 'hidden' }}>
      <Stage look={L} keyLight={{ x: 0.5, y: 0.02 }} fill={null} horizon={0.66} breathe={0.4}>
        {/* Punti da editor: griglia di 32px, luminosa al centro e dissolta ai bordi */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: `radial-gradient(circle, ${alpha('#a9bcff', 0.16)} 1.4px, transparent 1.8px)`,
          backgroundSize: '32px 32px', backgroundPosition: '16px 8px',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 55% at 50% 48%, #000 0%, rgba(0,0,0,0.35) 55%, transparent 85%)',
          maskImage: 'radial-gradient(ellipse 60% 55% at 50% 48%, #000 0%, rgba(0,0,0,0.35) 55%, transparent 85%)',
        }} />
        {/* Fascia di riflesso di luce fredda sotto le parentesi (si allarga con l'apertura) */}
        <div style={{
          position: 'absolute', left: 960 - (x + 120), width: 2 * (x + 120), top: CY + 150, height: 90,
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(L.accent, 0.22 * Math.min(1, ex))} 0%, ${alpha(L.accent, 0)} 70%)`,
        }} />
      </Stage>

      <div style={{ position: 'absolute', inset: 0, transform: `scale(${cam.toFixed(5)})`, transformOrigin: `50% ${CY}px` }}>
        {/* Sopra-titolo: commento monospaziato */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: CY - 248, textAlign: 'center', color: L.accent2,
          ...type(32, 500, { mono: true }), letterSpacing: `${mix(0.5, 0.08, ramp(frame, 44, 20, EASE.snappy)).toFixed(3)}em`,
          opacity: ramp(frame, 44, 14, EASE.out),
        }}>// shot recipes for your agent</div>

        {/* Titolo: la larghezza della clip è legata alla distanza tra le parentesi (effetto sipario, non dissolvenza/scrittura) */}
        {on && (
          <div style={{
            position: 'absolute', left: 960 - clipW / 2, width: clipW, top: CY - 110, height: 220, overflow: 'hidden',
            WebkitMaskImage: mask, maskImage: mask,
          }}>
            <div style={{
              position: 'absolute', left: clipW / 2, top: 110, transform: `translate(-50%, -54%) scale(${sc.toFixed(4)})`,
              fontFamily: FONT.sans, fontSize: TITLE_FS, fontWeight: 800, letterSpacing: `${ls.toFixed(4)}em`, lineHeight: 1,
              whiteSpace: 'nowrap',
              backgroundImage: 'linear-gradient(180deg, #ffffff 0%, #e8eeff 55%, #a9b9e8 100%)',
              WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', paddingBottom: 8,
            }}>{TITLE}</div>
          </div>
        )}

        {on && <Brace ch="{" x={-bx} sc={sc} v={-v} glowK={glowK} />}
        {on && <Brace ch="}" x={bx} sc={sc} v={v} glowK={glowK} />}

        {/* Cursore di apertura */}
        {caretOn && (
          <div style={{
            position: 'absolute', left: 960 - 4, top: CY - 60, width: 8, height: 120, borderRadius: 2,
            background: L.accent, boxShadow: glow(L.accent, 0.6),
          }} />
        )}

        {/* Sottotitolo */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: CY + 170, textAlign: 'center', color: L.ink2, ...type(44, 450) }}>
          <TextReveal text={PITCH.en.motto} by="word" variant="blur" start={54} each={16} gap={3} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
