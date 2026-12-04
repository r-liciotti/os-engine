// blur-slide — Blur Slide ingresso parola per parola (seconda riedizione: poster di impaginazione editoriale)
// Tecnica invariata: il titolo entra parola per parola, spostamento y + blur + opacity sui tre canali con lo stesso progresso p e la stessa curva, che convergono insieme
// — la parola «emerge dalla sfocatura», non «scivola dentro e intanto sfuma un po'»; il sottotitolo parte sfalsato prima che il titolo abbia finito, e la sovrapposizione si legge come una frase sola.
//
// Scelte di progetto
// - look: paper (carta bianco caldo · inchiostro · vermiglione). Contesto di impaginazione editoriale: testata di rivista + grande titolo serif + sottotitolo sans-serif,
//   allineato a sinistra su una griglia con margine di sicurezza di 168px, a destra lo spazio bianco lascia respirare la coda del titolo.
// - gerarchia: testata 24px tutto maiuscolo (livello texture) → sopra-titolo di rubrica 30px vermiglione tutto maiuscolo → titolo principale serif 170px su due righe →
//   sottotitolo sans-serif 46px. Il rapporto di corpo tra titolo e sottotitolo è 3.7 volte, il peso 400 serif contro 400 sans-serif si distingue con la famiglia di font.
// - il colore d'accento a una sola parola: il corsivo "cinematic." della seconda riga è vermiglione, si assesta per ultimo e ha una finestra d'ingresso più lunga (protagonista).
// - testo: titolo di 5 parole "Make every launch / feel cinematic.", sottotitolo di 9 parole (frase promozionale di video-shotcraft); la testata è il marchio video-shotcraft.
//
// Tabella dei tempi (30fps, 120f)
//   0–24   testata e filetto sono già in quadro (il primo fotogramma non è vuoto), il filetto si disegna da sinistra a destra (snappy 24f)
//   4–22   sopra-titolo di rubrica entra in blur-slide (della stessa famiglia della tecnica, fa da «preparazione»)
//   10–40  prima riga del titolo principale, 3 parole, 4f tra le parole, 22f per parola
//   26–58  seconda riga: prima pausa di 6f per respirare, "feel" 22f, "cinematic." 30f (si assesta per ultima, la spaziatura tra le lettere si stringe con lo stesso p)
//   34–80  sottotitolo di 9 parole, 2.4f tra le parole, 20f per parola, spostamento/sfocatura più piccoli — la gerarchia dipende dall'ampiezza e non dalla durata; si sovrappone al titolo per 24f
//   72–98  il filetto a piè di pagina si disegna da destra a sinistra + il numero di pagina entra in dissolvenza (coda della fase di hold, l'impaginazione si chiude in una pagina completa)
//   80–119 hold di assestamento 40f: l'intero gruppo fa uno zoom-in lentissimo 1→1.03 (smooth, velocità zero a inizio e fine) + la luce principale sulla carta respira lentissimamente
// Curva: i tre canali condividono EASE.out (livello quint-out), partenza rapida e coda lunga, la parola «galleggia» verso l'alto e non «rimbalza».
import React from 'react';
import { useCurrentFrame } from 'os-engine';
import { LOOKS, SERIF, Stage, alpha } from '../../_fixtures/Look';
import { EASE, FONT, ramp } from '../../_fixtures/Polish';
import { ShotcraftWordmark } from '../../_fixtures/Brand';

export const BLUR_SLIDE_DURATION = 120; // 4000ms @30fps

const L = LOOKS.paper;
const LEFT = 168; // Margine di sicurezza a sinistra / punto di partenza della griglia

// Parola: start fotogramma iniziale, dur durata d'ingresso, dy spostamento (px), blur sfocatura massima (px).
// opacity / translateY / blur (e la spaziatura tra le lettere opzionale) sono tutti legati allo stesso p — il cuore di questa scheda, non va diviso in più curve di easing.
type Word = { text: string; start: number; dur: number; style?: React.CSSProperties; track?: [number, number] };

const Words: React.FC<{ words: Word[]; dy: number; blur: number; gap: string; style: React.CSSProperties }> = ({ words, dy, blur, gap, style }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap, whiteSpace: 'nowrap', ...style }}>
      {words.map((w, i) => {
        const p = ramp(frame, w.start, w.dur, EASE.out);
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: p,
              transform: `translateY(${((1 - p) * dy).toFixed(2)}px)`,
              filter: p >= 0.999 ? undefined : `blur(${((1 - p) * blur).toFixed(2)}px)`,
              letterSpacing: w.track ? `${(w.track[0] + (w.track[1] - w.track[0]) * p).toFixed(4)}em` : undefined,
              ...w.style,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

// Titolo principale: prima riga 3 parole equidistanti 4f; seconda riga prima pausa di 6f per respirare, la parola protagonista ha una finestra d'ingresso più lunga, la spaziatura passa da larga a stretta con lo stesso p
const H1_A: Word[] = ['Make', 'every', 'launch'].map((text, i) => ({ text, start: 10 + i * 4, dur: 22 }));
const H1_B: Word[] = [
  { text: 'feel', start: 26, dur: 22 },
  {
    text: 'cinematic.', start: 30, dur: 30, track: [0.03, -0.025],
    style: { fontStyle: 'italic', color: L.accent },
  },
];
// Sottotitolo: 9 parole, 2.4f tra le parole (più parole del testo originale, il gap viene ridotto secondo la regola della scheda)
const H2: Word[] = 'Shot recipes and camera moves, crafted by your agent.'.split(' ').map((text, i) => ({ text, start: 34 + i * 2.4, dur: 20 }));

export const BlurSlide: React.FC = () => {
  const frame = useCurrentFrame();
  // Zoom-in lentissimo dell'intero gruppo: origine al bordo sinistro del blocco di testo, smooth per tutto il tempo, nel tratto finale la velocità va a zero
  const push = 1 + 0.03 * ramp(frame, 0, 119, EASE.smooth);
  // Filetto della testata: si disegna da sinistra a destra
  const rule = ramp(frame, 0, 24, EASE.snappy);
  // Sopra-titolo di rubrica: blur-slide della stessa famiglia, unità = riga intera
  const kick = ramp(frame, 4, 18, EASE.out);
  // Numero di uscita sullo sfondo: affiora lentamente dalla sfocatura (molto più lento del titolo, serve solo alla stratificazione spaziale)
  const folio = ramp(frame, 0, 48, EASE.out);
  // Piè di pagina: parte quando il sottotitolo si chiude (72f), 26f snappy
  const foot = ramp(frame, 72, 26, EASE.snappy);
  const headline: React.CSSProperties = {
    fontFamily: SERIF, fontSize: 170, fontWeight: 400, lineHeight: 1, letterSpacing: '-0.035em', color: L.ink,
  };
  return (
    <Stage look={L} keyLight={{ x: 0.3, y: 0.18 }} fill={null} breathe={0.6} grain={0.06} vignette={0.1}>
      {/* In basso a destra sulla carta un tenue calore vermiglione (leggerissimo), perché il bianco caldo non sia piatto e morto */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 40% 50% at 96% 100%, ${alpha(L.accent, 0.06)}, ${alpha(L.accent, 0)} 70%)` }} />

      {/* Sfondo: grande numero di uscita (inchiostro al 5%), spinto più lentamente del livello del testo e che deriva in senso inverso → parallasse tra sfondo e primo piano */}
      <div
        style={{
          position: 'absolute', right: 120, top: 150, fontFamily: SERIF, fontSize: 760, fontWeight: 400, lineHeight: 1, letterSpacing: '-0.06em',
          color: alpha(L.ink, 0.045 * folio), filter: folio >= 0.999 ? undefined : `blur(${((1 - folio) * 24).toFixed(2)}px)`,
          transform: `translateX(${(-24 * ramp(frame, 0, 119, EASE.smooth)).toFixed(2)}px)`,
        }}
      >
        07
      </div>
        {/* Testata: testo piccolo a livello di texture (non serve leggerlo), presente dal primo fotogramma; non segue lo zoom-in del testo (gli arredi della pagina sono fissi) */}
        <div style={{ position: 'absolute', left: LEFT, right: LEFT, top: 92, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: FONT.sans, fontSize: 24, fontWeight: 600, letterSpacing: '0.2em', color: L.ink2, opacity: 0.4 + 0.6 * rule }}>
          {/* Marchio della testata: video-shotcraft (tutto minuscolo, il marchio non prende spaziatura caps) */}
          <ShotcraftWordmark size={24} markScale={1.5} gap={12} tone="light" color={L.ink2} />
          <span style={{ color: L.ink3 }}>N° 07 — OCTOBER 2026</span>
        </div>
        <div style={{ position: 'absolute', left: LEFT, top: 140, width: 1920 - LEFT * 2, height: 1.5, background: alpha(L.ink, 0.22), transform: `scaleX(${rule.toFixed(4)})`, transformOrigin: '0 50%' }} />

        {/* Piè di pagina: dopo l'assestamento del sottotitolo si disegna da destra a sinistra un filetto + numero di pagina, dando alla fase di hold un'azione di chiusura e inquadrando l'impaginazione in una pagina completa */}
        <div style={{ position: 'absolute', left: LEFT, top: 972, width: 1920 - LEFT * 2, height: 1.5, background: alpha(L.ink, 0.18), transform: `scaleX(${foot.toFixed(4)})`, transformOrigin: '100% 50%' }} />
        <div style={{ position: 'absolute', right: LEFT, top: 994, fontFamily: FONT.sans, fontSize: 24, fontWeight: 600, letterSpacing: '0.2em', color: L.ink3, opacity: foot }}>
          PAGE 07
        </div>

      <div style={{ position: 'absolute', inset: 0, transform: `scale(${push.toFixed(5)})`, transformOrigin: `${LEFT}px 560px` }}>
        {/* Sopra-titolo di rubrica */}
        <div
          style={{
            position: 'absolute', left: LEFT, top: 318, display: 'flex', alignItems: 'center', gap: 18,
            fontFamily: FONT.sans, fontSize: 30, fontWeight: 650, letterSpacing: '0.16em', color: L.accent,
            opacity: kick, transform: `translateY(${((1 - kick) * 18).toFixed(2)}px)`, filter: kick >= 0.999 ? undefined : `blur(${((1 - kick) * 6).toFixed(2)}px)`,
          }}
        >
          <span style={{ width: 14, height: 14, background: L.accent, display: 'inline-block' }} />
          RELEASE NOTES
        </div>

        {/* Titolo principale su due righe: serif 170px, spaziatura negativa */}
        <Words words={H1_A} dy={64} blur={18} gap="0.24em" style={{ ...headline, position: 'absolute', left: LEFT - 6, top: 384 }} />
        <Words words={H1_B} dy={64} blur={18} gap="0.24em" style={{ ...headline, position: 'absolute', left: LEFT - 6, top: 556 }} />

        {/* Sottotitolo: sans-serif 46px, spostamento e sfocatura più piccoli di un gradino rispetto al titolo */}
        <Words
          words={H2}
          dy={26}
          blur={9}
          gap="0.26em"
          style={{ position: 'absolute', left: LEFT, top: 800, fontFamily: FONT.sans, fontSize: 46, fontWeight: 400, letterSpacing: '-0.012em', color: L.ink2, lineHeight: 1.2 }}
        />
      </div>
    </Stage>
  );
};
