// white-flash-logo-simplify-cut — White Flash Simplify, cambio con scatto di bianco e riduzione di dimensione
// Un marchio-parola colorato dalla texture di metallo liquido scorre luminoso da fermo e, dopo la carica, fa esplodere dal centro delle lettere un flash bianco di sovraesposizione; quando l'esposizione ricade, nella stessa posizione c'è già la versione piatta del marchio —
// un solo flash bianco compie la riduzione di dimensione da «esibizione sfarzosa → immagine ufficiale».
//
// Seconda rielaborazione (aurora · metallo liquido → definizione su carta):
// - look = aurora (segmento di esibizione su campo scuro); dopo lo scatto di bianco si atterra sulla carta da montaggio di video-shotcraft (recezione dei colori del brand: carta / inchiostro / ambra).
//   Il marchio-parola è il marchio del brand «video-shotcraft» (tutto minuscolo, font del marchio peso 700, 15 caratteri quindi il corpo è compresso a FS),
//   le due versioni hanno lo stesso corpo e la stessa posizione — lo spettatore legge «lo stesso marchio che è stato purificato», non un'immagine sostituita.
// - la texture del segmento liquido è «materiale vero» e non un solo gradiente: ① colore di base iridescente in movimento (viola → rosa → pesca → azzurro ghiaccio, background-size 300% con scorrimento lento)
//   ② chiaroscuro verticale (chiaro in alto, scuro in basso, si legge come volume) ③ fascia di riflesso cromato dell'orizzonte che attraversa la metà delle lettere ④ un highlight obliquo che passa una volta (Q4: dato una sola volta al protagonista,
//   ritagliato nella forma delle lettere) ⑤ bloom di luce morbida sotto le lettere + riflesso sul pavimento (capovolto, a dissolvenza). Dietro una pennellata di luce residua aurora + pulviscolo.
// - il flash bianco non è una dissolvenza uniforme su tutto lo schermo ma «la luce che esplode dalle lettere»: nel tratto di carica il marchio si illumina, un abbagliamento deformato in orizzontale si apre dal centro delle lettere,
//   poi un grumo bianco radiale dal centro delle lettere riempie tutto lo schermo in 6f (ease-in quadratico, sempre più veloce).
// - il segmento di definizione usa la «ricaduta dell'esposizione» al posto della dissolvenza in ingresso: il livello bianco si ritira in 22f con quint-out, come l'occhio che si adatta a una luce forte — il marchio piatto sottostante è già in posizione da tempo,
//   e porta solo una messa a fuoco di rientro 1.03→1; poi sopra il marchio si traccia il marchio dell'inquadratura (prima si scopre il mirino, poi il taglio obliquo ambra vi scorre dentro),
//   si disegna una breve linea ambra, la breve frase del brand sale parola per parola, completando l'immagine bloccata (il marchio stesso non riceve la texture liquida — le norme del brand vietano gradienti/bagliori).
//
// Tabella dei tempi (30fps, in tutto 120f):
//   0–34    esibizione: il marchio-parola liquido è in scena (c'è già al fotogramma 0), l'iridescenza scorre lenta, l'highlight passa una volta a 6–34f, l'intera immagine si avvicina lentamente 1→1.035
//   34–46   carica: brightness del marchio 1→1.7, bloom rinforzato, l'abbagliamento orizzontale si apre (ease-in)
//   44–50   scatto di bianco: il grumo bianco radiale riempie dal centro delle lettere (ease-in quadratico), 50–54 bianco puro hold (posizione di respiro)
//   54–76   ricaduta dell'esposizione: livello bianco 1→0 (quint-out); il marchio piatto 1.03→1 si mette a fuoco
//   72–96   blocco: la breve linea ambra viene disegnata a 72–86, il marchio dell'inquadratura si traccia a 74–96, la breve frase del brand sale parola per parola da 78f
//   96–120  hold: avanzamento lentissimo 1→1.01 e immagine ferma
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, Grain, Vignette, mix, ramp } from '../../_fixtures/Polish';
import { Dust, LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { BRAND, PITCH, ShotcraftMark } from '../../_fixtures/Brand';

export const WHITE_FLASH_LOGO_SIMPLIFY_CUT_DURATION = 120;

const L = LOOKS.aurora;
const WORD = BRAND.name; // Marchio tutto minuscolo
const FS = 190; // Il marchio di 15 caratteri comprime il corpo in base alla larghezza dell'immagine (il marchio segnaposto originale di 4 lettere era 300)
const CY = 500; // y del centro del marchio-parola
const FLASH0 = 44;
const WHITE = 50; // Tutto bianco, fotogramma del cambio scena
const RECOVER = 54;

// I tre colori della versione piatta: superficie di carta / inchiostro / colore d'accento (cambiando brand si modificano solo questi tre) — video-shotcraft: carta da montaggio / inchiostro da set / ambra dell'inquadratura
const PAPER: [string, string] = ['#f7f5f0', '#ebe7de'];
const FLAT_INK: string = BRAND.ink;
const FLAT_ACCENT: string = BRAND.amber;
const MARK = 124; // Dimensione del marchio dell'inquadratura sopra il marchio nel segmento di blocco

const wordStyle: React.CSSProperties = {
  fontFamily: BRAND.font, fontSize: FS, fontWeight: 700, letterSpacing: '0.03em', lineHeight: 1, whiteSpace: 'nowrap',
};

// Testo del marchio: sulla «ft» dopo la f non si aggiunge spaziatura, così i due tratti orizzontali si sovrappongono — con una spaziatura di +0.03em i due tratti orizzontali si toccano esattamente,
// e con corpi grandi nella giunzione affiora una linea chiara antialias
const wordText = (
  <>{WORD.slice(0, WORD.lastIndexOf('f'))}<span style={{ letterSpacing: 0 }}>f</span>{WORD.slice(WORD.lastIndexOf('f') + 1)}</>
);

const IRIS = 'linear-gradient(100deg, #7c6bff 0%, #b18cff 16%, #f472b6 32%, #ffc6a8 46%, #8fdcff 62%, #7c6bff 78%, #c58cff 90%, #7c6bff 100%)';

const centered = (y: number): React.CSSProperties => ({
  position: 'absolute', left: 0, right: 0, top: y - FS * 0.5, height: FS, display: 'flex', justifyContent: 'center', alignItems: 'center',
});

// Marchio-parola liquido (uno span con più livelli di sfondo sovrapposti, tutti ritagliati nella forma delle lettere)
const LiquidWord: React.FC<{ frame: number; bright: number }> = ({ frame, bright }) => {
  const flow = (frame * 1.1) % 300;
  const sheen = ramp(frame, 6, 28, EASE.swift); // L'highlight obliquo passa una volta
  const sx = mix(-30, 130, sheen);
  const layers = [
    // Highlight obliquo (compare solo a 6–34f)
    sheen > 0 && sheen < 1
      ? `linear-gradient(105deg, rgba(255,255,255,0) ${sx - 10}%, rgba(255,255,255,0.85) ${sx}%, rgba(255,255,255,0) ${sx + 10}%)`
      : 'linear-gradient(0deg, transparent, transparent)',
    // Orizzonte cromato: una fascia luminosa a metà delle lettere + una fascia scura sotto di essa
    'linear-gradient(180deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.34) 49%, rgba(255,255,255,0.1) 52%, rgba(40,10,70,0.28) 56%, rgba(40,10,70,0) 68%)',
    // Volume verticale: chiaro in alto, scuro in basso
    'linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 38%, rgba(20,5,40,0) 60%, rgba(20,5,40,0.45) 100%)',
    IRIS,
  ];
  return (
    <span style={{
      ...wordStyle,
      backgroundImage: layers.join(', '),
      backgroundSize: '100% 100%, 100% 100%, 100% 100%, 300% 100%',
      backgroundPosition: `0 0, 0 0, 0 0, ${flow}% 0`,
      WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
      filter: bright > 1.001 ? `brightness(${bright.toFixed(3)}) saturate(${(1 / Math.sqrt(bright)).toFixed(3)})` : undefined,
      paddingBottom: 20,
    }}>{wordText}</span>
  );
};

export const WhiteFlashLogoSimplifyCut: React.FC = () => {
  const frame = useCurrentFrame();

  // ── Segmento di esibizione ──
  const push = 1 + 0.035 * ramp(frame, 0, FLASH0, EASE.smooth);
  const charge = ramp(frame, 34, 12, EASE.exit); // Carica 0→1 (sempre più veloce)
  const bright = 1 + 0.7 * charge;
  const flare = ramp(frame, 34, 14, EASE.exit);

  // ── Scatto di bianco ──
  const burst = ramp(frame, FLASH0, WHITE - FLASH0, (t) => t * t); // Raggio del grumo bianco radiale (ease-in quadratico: negli ultimi 3 fotogrammi ingoia visibilmente il marchio)
  const whiteHold = frame >= WHITE && frame < RECOVER ? 1 : 0;
  const recover = 1 - ramp(frame, RECOVER, 22, EASE.out); // Ricaduta dell'esposizione 1→0
  const whiteA = frame < WHITE ? burst : frame < RECOVER ? 1 : recover;

  // ── Segmento di definizione ──
  const focus = ramp(frame, RECOVER - 2, 26, EASE.snappy);
  const flatScale = mix(1.03, 1, focus) * (1 + 0.01 * ramp(frame, 96, 24, EASE.smooth));
  const rule = ramp(frame, 72, 14, EASE.snappy);
  const mark = ramp(frame, 74, 14, EASE.snappy); // Il mirino del marchio dell'inquadratura si scopre
  const cut = ramp(frame, 84, 12, EASE.snappy); // Il taglio obliquo ambra scorre dentro

  const dark = frame < WHITE;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: dark ? L.bg[1] : PAPER[0] }}>
      {dark ? (
        <>
          <Stage look={L} keyLight={{ x: 0.5, y: 0.2 }} fill={{ x: 0.82, y: 0.85 }} breathe={0.6}>
            <Dust look={L} count={36} seed={4} drift={0.2} opacity={0.5} />
            {/* Luce residua aurora dietro le lettere */}
            <div style={{
              position: 'absolute', left: 360, right: 360, top: CY - 260, height: 520,
              background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha('#a78bfa', 0.28 + 0.25 * charge)} 0%, ${alpha('#f472b6', 0.08)} 45%, rgba(0,0,0,0) 72%)`,
            }} />
          </Stage>

          <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(5)})`, transformOrigin: `50% ${CY}px` }}>
            {/* bloom: copia sfocata dello stesso colore */}
            <div style={{ ...centered(CY), opacity: 0.42 + 0.4 * charge, filter: 'blur(38px)' }}>
              <span style={{ ...wordStyle, backgroundImage: IRIS, backgroundSize: '300% 100%', backgroundPosition: `${(frame * 1.1) % 300}% 0`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{wordText}</span>
            </div>
            {/* Riflesso sul pavimento: capovolto + dissolvenza */}
            <div style={{
              ...centered(CY + FS * 0.86), transform: 'scaleY(-1)', opacity: 0.22,
              WebkitMaskImage: 'linear-gradient(0deg, #000 0%, rgba(0,0,0,0.4) 30%, transparent 62%)',
              maskImage: 'linear-gradient(0deg, #000 0%, rgba(0,0,0,0.4) 30%, transparent 62%)',
            }}>
              <LiquidWord frame={frame} bright={bright} />
            </div>
            {/* Marchio-parola principale */}
            <div style={centered(CY)}>
              <LiquidWord frame={frame} bright={bright} />
            </div>
            {/* Abbagliamento deformato in orizzontale: si apre dal centro delle lettere */}
            {flare > 0 && (
              <>
                {/* Abbagliamento: ampio alone morbido + sottile nucleo luminoso (i due estremi del nucleo sfumano, niente ombra di contorno — altrimenti la linea luminosa porta un giro di bordo scuro) */}
                <div style={{
                  position: 'absolute', left: 960 - 1100 * flare, width: 2200 * flare, top: CY - 24, height: 48,
                  background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha('#e9e2ff', 0.55 * flare)} 0%, rgba(233,226,255,0) 100%)`,
                }} />
                <div style={{
                  position: 'absolute', left: 960 - 1000 * flare, width: 2000 * flare, top: CY - 2, height: 4,
                  background: `linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,${(0.95 * flare).toFixed(3)}) 50%, rgba(255,255,255,0) 100%)`,
                }} />
                <div style={{
                  position: 'absolute', left: 960 - 900 * flare, width: 1800 * flare, top: CY - 90, height: 180,
                  background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha('#d8ccff', 0.45 * flare)} 0%, rgba(216,204,255,0) 70%)`,
                }} />
              </>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Superficie di carta: bianco freddo con un filo di viola + luce morbida in alto + leggera vignettatura + grana */}
          <AbsoluteFill style={{ background: `linear-gradient(180deg, ${PAPER[0]} 0%, ${PAPER[1]} 100%)` }} />
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse 60% 55% at 50% 40%, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 70%)' }} />
          <Vignette strength={0.1} inner={0.5} color="#2a2620" />
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${flatScale.toFixed(5)})`, transformOrigin: `50% ${CY}px` }}>
            <div style={centered(CY)}>
              <span style={{ ...wordStyle, color: FLAT_INK, paddingBottom: 20 }}>{wordText}</span>
            </div>
            {/* Blocco: marchio dell'inquadratura (il mirino si scopre → il taglio obliquo ambra vi scorre dentro) + breve linea ambra + breve frase del brand */}
            <div style={{ position: 'absolute', left: 960 - MARK / 2, top: CY - FS * 0.5 - 44 - MARK }}>
              <ShotcraftMark size={MARK} tone="light" frameProgress={mark} cutProgress={cut} />
            </div>
            <div style={{
              position: 'absolute', left: 960 - 48, top: CY + FS * 0.5 + 62, width: 96, height: 5, borderRadius: 3,
              background: FLAT_ACCENT, transform: `scaleX(${rule.toFixed(4)})`,
            }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: CY + FS * 0.5 + 106, textAlign: 'center', color: '#716d64', ...type(46, 480) }}>
              <TextReveal text={PITCH.en.motto} by="word" variant="rise" start={78} each={18} gap={4} />
            </div>
          </div>
          <Grain opacity={0.04} />
        </>
      )}

      {/* Flash bianco: prima il grumo bianco radiale che si apre dal centro delle lettere, a schermo pieno tutto il livello è bianco, poi si ritira con la ricaduta dell'esposizione */}
      {whiteA > 0.001 && (
        frame < WHITE ? (
          <AbsoluteFill style={{
            background: `radial-gradient(circle ${(80 + burst * 1500).toFixed(1)}px at 50% ${CY}px, rgba(255,255,255,1) 0%, rgba(255,255,255,${(0.6 + 0.4 * burst).toFixed(3)}) 55%, rgba(255,255,255,0) 100%)`,
            opacity: Math.min(1, burst * 1.4),
          }} />
        ) : (
          <AbsoluteFill style={{ background: '#ffffff', opacity: whiteHold ? 1 : whiteA }} />
        )
      )}
    </AbsoluteFill>
  );
};
