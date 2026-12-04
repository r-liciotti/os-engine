// invisible-cut: taglio invisibile con occlusione in primo piano — un oggetto sfocato in primo piano vicinissimo alla camera spazza lo schermo sfiorandola, e in quei due fotogrammi in cui riempie di sfocatura tutto lo schermo
// lo sfondo passa da A a B con un taglio netto senza tracce, e quando il primo piano esce dall'inquadratura lo spettatore crede che sia ancora la stessa inquadratura. (invisible-cut + foreground-occlusion-swipe)
//
// Seconda rielaborazione (stile di vita sabbia calda · «un clic su prenota, in un attimo è prenotato»):
// - look = sand (beige · terracotta · tocchi indaco), titoli serif + UI sans serif; prodotto = pagina di rendering del video finito di video-shotcraft.
//   A: dettaglio dell'inquadratura del video di pubblicazione — a sinistra un'«immagine dell'inquadratura» procedurale di tramonto sulle dune di 860px (etichetta d'angolo = marchio dell'inquadratura + numero dell'inquadratura), a destra un grande titolo serif,
//   numero di inquadrature/durata del video, specifiche e un grande pulsante «Render» terracotta; B: rendering completato — a sinistra «That's a wrap.» serif da 168px, a destra una card scontrino
//   (in alto c'è ancora la stessa immagine delle dune = continuità visiva, linea di perforazione, grande numero di rendering, timbro con spunta terracotta). La causalità è una linea: premi Render → in un attimo → il video è pronto.
//   L'impaginato scambia sinistra e destra, l'ampiezza del cambio scena è grande ma non brusca.
// - oggetto di occlusione = un primo piano marrone scuro sfocato che sfiora la camera (come una colonna che passa davanti all'obiettivo): disegnato solo con gradienti (centro pieno, ai due lati bordi morbidi di 340px = resa di sfocatura +
//   motion blur), sul bordo d'attacco un contorno luminoso terracotta che si legge come «un oggetto illuminato»; un'ombra proiettata morbida di 640px davanti spazza prima la pagina (ombra dell'oggetto vicino).
//   Non si usa CameraMotionBlur (campionamento a 12 volte, troppo costoso), il gradiente dei bordi morbidi è già di per sé sfocatura.
// - illusione di un solo piano sequenza: per tutta la durata una lenta traslazione orizzontale in direzione costante (contenuto +40→−40px, easing smooth all'inizio e alla fine) attraversa il punto di taglio;
//   l'oggetto di occlusione va nella stessa direzione ma 50 volte più veloce (parallasse: vicino grande, lontano piccolo); prima del taglio A viene «portata dal vento» trascinata a sinistra di 28px (ease-in), dopo il taglio B rientra da destra di 28px (ease-out 14f).
//
// Tabella dei tempi (30fps, in tutto 110f):
//   0–24    A ferma (il primo fotogramma è già un'immagine completa), la traslazione parte lentissima, il disco solare nella foto respira appena
//   24–32   preparazione: il pulsante Render viene premuto (scale 0.96 + oscuramento 6f) → il testo cambia in «Rendering…»
//   32–46   l'oggetto di occlusione spazza da destra a sinistra in 14f (bezier 0.3,0,0.7,1); a 39f la zona piena copre tutti i 1920, taglio netto A→B
//   39–53   B rientra da destra; 46–64 il timbro si posa a molla, la spunta viene disegnata; 45–68 la riga di descrizione e il codice di conferma salgono sfalsati
//   70–110  hold 40f: la traslazione si chiude, il disco solare respira
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, bezier, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, SERIF, Stage, alpha, springAt, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const INVISIBLE_CUT_DURATION = 110;

const S = LOOKS.sand;
const PAD = 120;
const PRESS = 24; // Premere Render
const SW_START = 32; // L'oggetto di occlusione entra nell'inquadratura
const SW_END = 46; // L'oggetto di occlusione esce dall'inquadratura
const CUT = 39; // Taglio netto: il fotogramma in cui la zona piena copre tutta l'inquadratura
const SOFT = 340; // Larghezza dei bordi morbidi dell'oggetto di occlusione
const CORE = 2600; // Larghezza piena dell'oggetto di occlusione (> 1920, lascia una finestra di copertura totale di >1 fotogramma)
const OCC_W = CORE + SOFT * 2;
const B_SHIFT = 40; // Spostamento a destra dell'impaginato della pagina B (compensa il punto finale della traslazione −40)

// Posizione del bordo sinistro dell'oggetto di occlusione: da fuori a destra dell'immagine → fuori a sinistra
const SWEEP_EASE = bezier(0.3, 0, 0.7, 1); // Con accelerazione e decelerazione all'inizio e alla fine, più veloce a metà
const occX = (f: number) => mix(1940, -OCC_W - 20, ramp(f, SW_START, SW_END - SW_START, SWEEP_EASE));

// ───────────── Tramonto sulle dune disegnato proceduralmente ─────────────
const Dunes: React.FC<{ w: number; h: number; f: number; id: string }> = ({ w, h, f, id }) => {
  const breathe = 1 + 0.04 * Math.sin(f / 16);
  return (
    <svg width={w} height={h} viewBox="0 0 860 760" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d98a5c" />
          <stop offset="0.4" stopColor="#eeae78" />
          <stop offset="0.6" stopColor="#f8d2a0" />
        </linearGradient>
        <radialGradient id={`sun${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe6bf" stopOpacity={0.85} />
          <stop offset="0.4" stopColor="#ffd9a6" stopOpacity={0.45} />
          <stop offset="1" stopColor="#ffd9a6" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`d1${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e09a63" />
          <stop offset="1" stopColor="#c8743f" />
        </linearGradient>
        <linearGradient id={`d2${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c76b38" />
          <stop offset="1" stopColor="#9c4724" />
        </linearGradient>
        <linearGradient id={`d3${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8f3f1f" />
          <stop offset="1" stopColor="#5e2611" />
        </linearGradient>
        <linearGradient id={`sh${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a160a" stopOpacity={0} />
          <stop offset="0.6" stopColor="#3a160a" stopOpacity={0} />
          <stop offset="1" stopColor="#3a160a" stopOpacity={0.35} />
        </linearGradient>
      </defs>
      <rect width={860} height={760} fill={`url(#sky${id})`} />
      <circle cx={560} cy={400} r={190 * breathe} fill={`url(#sun${id})`} opacity={0.95} />
      <circle cx={560} cy={400} r={56} fill="#fffbf2" />
      {/* Dune lontane */}
      <path d="M0 440 C 140 400 260 420 380 440 C 520 462 640 410 860 420 L860 760 L0 760 Z" fill={`url(#d1${id})`} />
      {/* Duna intermedia: crinale chiaro a sinistra e scuro a destra */}
      <path d="M0 540 C 120 470 230 460 330 500 C 430 540 520 470 640 486 C 740 498 800 530 860 520 L860 760 L0 760 Z" fill={`url(#d2${id})`} />
      {/* Luce sul crinale: un bordo luminoso lungo il crinale della duna intermedia */}
      <path d="M0 540 C 120 470 230 460 330 500 C 430 540 520 470 640 486" fill="none" stroke="#f3b27a" strokeWidth={3} opacity={0.55} />
      {/* Dune vicine */}
      <path d="M0 650 C 160 590 300 600 430 640 C 560 680 700 600 860 620 L860 760 L0 760 Z" fill={`url(#d3${id})`} />
      {/* Campo: sagome di tre piccole tende + una luce calda */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${196 + i * 46} ${598 - i * 4})`}>
          <path d="M0 0 L 18 -26 L 36 0 Z" fill="#3b1a0c" />
          <circle cx={18} cy={-6} r={3.2} fill="#ffd38a" opacity={0.9} />
        </g>
      ))}
      <rect width={860} height={760} fill={`url(#sh${id})`} />
    </svg>
  );
};

// ───────────── A: dettaglio dell'inquadratura del video di pubblicazione ─────────────
const PageA: React.FC<{ f: number }> = ({ f }) => {
  const down = ramp(f, PRESS, 4, EASE.out) * (1 - ramp(f, PRESS + 5, 8, EASE.out));
  const reserving = f >= PRESS + 4;
  return (
    <>
      <div style={{
        position: 'absolute', left: PAD, top: 160, width: 860, height: 760, borderRadius: 36, overflow: 'hidden',
        boxShadow: `0 2px 4px ${alpha(S.shadow, 0.12)}, 0 40px 90px -30px ${alpha(S.shadow, 0.45)}`,
      }}>
        <Dunes w={860} h={760} f={f} id="a" />
        <div style={{
          position: 'absolute', left: 32, top: 32, height: 60, padding: '0 24px', borderRadius: 30, display: 'flex', alignItems: 'center', gap: 12,
          background: 'rgba(255,248,238,0.86)', boxShadow: `0 8px 24px -8px ${alpha(S.shadow, 0.4)}`,
          ...type(30, 650), color: S.ink,
        }}>
          <ShotcraftMark size={34} tone="light" /> Shot 03 <span style={{ color: S.ink2, fontWeight: 500 }}>· Golden hour</span>
        </div>
      </div>

      <div style={{ position: 'absolute', left: 1064, top: 176, width: 736 }}>
        <div style={{ ...type(28, 700, { caps: true }), letterSpacing: '0.14em', color: S.accent }}>Launch film · Final cut</div>
        <div style={{ fontFamily: SERIF, fontSize: 92, fontWeight: 500, lineHeight: 1.0, letterSpacing: '-0.025em', color: S.ink, marginTop: 26 }}>
          Direct the film.<br />Let the <i style={{ color: S.accent }}>agent</i><br />shoot it.
        </div>
        <div style={{ display: 'flex', marginTop: 44, borderTop: `1.5px solid ${S.line}`, borderBottom: `1.5px solid ${S.line}` }}>
          {[['Shots', '12 cuts'], ['Length', '0:45 · 30fps']].map(([k, v], i) => (
            <div key={k} style={{ flex: 1, padding: '22px 0', paddingLeft: i ? 32 : 0, borderLeft: i ? `1.5px solid ${S.line}` : undefined }}>
              <div style={{ ...type(26, 600, { caps: true }), letterSpacing: '0.1em', color: S.ink3 }}>{k}</div>
              <div style={{ ...type(40, 600), color: S.ink, marginTop: 6 }}>{v}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 34 }}>
          <span style={{ ...type(76, 700), color: S.ink }}>1080p</span>
          <span style={{ ...type(32, 500), color: S.ink2 }}>h264 · beat-synced SFX</span>
        </div>
        <div style={{
          marginTop: 34, height: 116, borderRadius: 58, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18,
          background: `linear-gradient(180deg, #d0643a 0%, ${S.accent} 100%)`,
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.3), 0 ${mix(18, 6, down)}px ${mix(40, 16, down)}px -12px ${alpha('#8a3414', 0.55)}`,
          transform: `scale(${(1 - 0.04 * down).toFixed(4)})`, filter: down > 0.01 ? `brightness(${1 - 0.12 * down})` : undefined,
          ...type(42, 650), color: S.onAccent,
        }}>
          {reserving && (
            <span style={{
              width: 30, height: 30, borderRadius: 15, border: `4px solid ${alpha(S.onAccent, 0.35)}`, borderTopColor: S.onAccent,
              transform: `rotate(${(f - PRESS) * 24}deg)`, boxSizing: 'border-box',
            }} />
          )}
          {reserving ? 'Rendering…' : 'Render'}
        </div>
      </div>
    </>
  );
};

// ───────────── B: rendering completato ─────────────
const PageB: React.FC<{ f: number }> = ({ f }) => {
  const seal = springAt(f, CUT + 7, { damping: 13, stiffness: 190 });
  const check = ramp(f, CUT + 12, 14, EASE.out);
  const rows = [0, 1, 2].map((i) => ramp(f, CUT + 6 + i * 5, 18, EASE.snappy));
  return (
    <>
      <div style={{ position: 'absolute', left: PAD, top: 214, width: 900 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, ...type(28, 700, { caps: true }), letterSpacing: '0.14em', color: S.accent }}>
          <span style={{ width: 14, height: 14, borderRadius: 7, background: S.accent }} />
          Render complete
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 168, fontWeight: 500, lineHeight: 0.94, letterSpacing: '-0.035em', color: S.ink, marginTop: 30 }}>
          That’s a<br /><i style={{ color: S.accent }}>wrap.</i>
        </div>
        <div style={{ ...type(42, 500), color: S.ink2, marginTop: 52, lineHeight: 1.35, opacity: rows[0], transform: `translateY(${(1 - rows[0]) * 22}px)` }}>
          Launch film · 12 shots, beat-synced,<br />crafted with {BRAND.name}
        </div>
        <div style={{ ...type(32, 500), color: S.ink3, marginTop: 30, opacity: rows[1], transform: `translateY(${(1 - rows[1]) * 22}px)` }}>
          MP4 and JianYing project saved to your folder
        </div>
      </div>

      {/* Card scontrino */}
      <div style={{
        position: 'absolute', left: 1140, top: 150, width: 660, height: 780, borderRadius: 34, overflow: 'hidden', background: S.surface,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 4px ${alpha(S.shadow, 0.1)}, 0 44px 90px -30px ${alpha(S.shadow, 0.42)}`,
      }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 660, height: 330, overflow: 'hidden' }}>
          <Dunes w={660} h={330} f={f} id="b" />
        </div>
        {/* Linea di perforazione + tacche semicircolari ai due lati */}
        <div style={{ position: 'absolute', left: 44, right: 44, top: 520, borderTop: `3px dashed ${alpha(S.ink3, 0.45)}` }} />
        {[-26, 634].map((x) => (
          <div key={x} style={{ position: 'absolute', left: x, top: 494, width: 52, height: 52, borderRadius: 26, background: S.bg[1], boxShadow: `inset 0 2px 6px ${alpha(S.shadow, 0.18)}` }} />
        ))}
        <div style={{ position: 'absolute', left: 52, top: 362, display: 'flex', justifyContent: 'space-between', width: 556 }}>
          {[['Shots', '12'], ['Length', '0:45']].map(([k, v]) => (
            <div key={k}>
              <div style={{ ...type(24, 650, { caps: true }), letterSpacing: '0.12em', color: S.ink3 }}>{k}</div>
              <div style={{ fontFamily: SERIF, fontSize: 64, fontWeight: 500, letterSpacing: '-0.02em', color: S.ink, marginTop: 4 }}>{v}</div>
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 52, top: 570, opacity: rows[2], transform: `translateY(${(1 - rows[2]) * 20}px)` }}>
          <div style={{ ...type(24, 650, { caps: true }), letterSpacing: '0.12em', color: S.ink3 }}>Render</div>
          <div style={{ fontFamily: FONT.mono, fontSize: 64, fontWeight: 600, letterSpacing: '0.02em', color: S.ink, marginTop: 8 }}>SC-4821</div>
          <div style={{ ...type(30, 500), color: S.ink2, marginTop: 14 }}>12 shots · 0:45 · 1080p</div>
        </div>
      </div>
      {/* Timbro terracotta: appoggiato sul confine tra foto e scontrino, si posa a molla + la spunta viene disegnata */}
      <div style={{
        position: 'absolute', left: 1640, top: 270, width: 150, height: 150,
        transform: `rotate(${mix(-30, -8, seal)}deg) scale(${mix(1.8, 1, seal).toFixed(4)})`, opacity: Math.min(1, seal * 3),
      }}>
        <svg width={150} height={150} viewBox="0 0 150 150" style={{ overflow: 'visible', filter: `drop-shadow(0 14px 22px ${alpha('#7a2c10', 0.45)})` }}>
          <circle cx={75} cy={75} r={70} fill={S.accent} />
          <circle cx={75} cy={75} r={58} fill="none" stroke={alpha(S.onAccent, 0.5)} strokeWidth={2} strokeDasharray="3 6" />
          <path d="M48 77 L 67 96 L 104 56" fill="none" stroke={S.onAccent} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray={90} strokeDashoffset={90 * (1 - check)} />
        </svg>
      </div>
    </>
  );
};

export const InvisibleCut: React.FC = () => {
  const frame = useCurrentFrame();
  const DUR = INVISIBLE_CUT_DURATION;
  // Lenta traslazione orizzontale attraverso il punto di taglio: contenuto +40 → −40px (smooth all'inizio e alla fine); l'impaginato della pagina B è spostato a destra di 40px e a assestamento torna al margine di sicurezza di 120
  const pan = 40 - 80 * ramp(frame, 0, DUR, EASE.smooth);
  // Spinta del vento: prima del taglio A viene trascinata a sinistra (ease-in), dopo il taglio B rientra da destra (ease-out)
  const shove = frame < CUT ? -28 * ramp(frame, SW_START - 2, CUT - SW_START + 2, EASE.exit) : 28 * (1 - ramp(frame, CUT, 14, EASE.out));
  const x = occX(frame);
  const sweeping = frame >= SW_START && frame <= SW_END;
  // Ombra dell'oggetto vicino: l'ombra proiettata morbida davanti all'oggetto di occlusione
  const lead = x;

  return (
    <AbsoluteFill style={{ background: S.bg[1], overflow: 'hidden' }}>
      <Stage look={S} keyLight={{ x: 0.3, y: 0.05 }} fill={{ x: 0.9, y: 0.95 }} vignette={0.2} grain={0.05} />
      <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(pan + shove).toFixed(2)}px)` }}>
        {frame < CUT ? <PageA f={frame} /> : <div style={{ position: 'absolute', inset: 0, left: B_SHIFT }}><PageB f={frame} /></div>}
      </div>

      {sweeping && (
        <>
          {/* Ombra proiettata morbida davanti */}
          <div style={{
            position: 'absolute', top: 0, bottom: 0, left: lead - 640, width: 640 + SOFT,
            background: `linear-gradient(90deg, ${alpha('#2a170c', 0)} 0px, ${alpha('#2a170c', 0.38)} 640px, ${alpha('#2a170c', 0.5)} ${640 + SOFT}px)`,
          }} />
          {/* Primo piano sfocato: bordi morbidi ai due lati + nucleo pieno + contorno luminoso terracotta sul bordo d'attacco */}
          <div style={{
            position: 'absolute', top: -40, bottom: -40, left: x, width: OCC_W,
            background: `linear-gradient(90deg, rgba(43,26,16,0) 0px, rgba(43,26,16,0.85) ${SOFT * 0.6}px, #2b1a10 ${SOFT}px, #24150c ${SOFT + CORE}px, rgba(36,21,12,0.8) ${SOFT + CORE + SOFT * 0.4}px, rgba(36,21,12,0) ${OCC_W}px)`,
          }}>
            <div style={{
              position: 'absolute', top: 0, bottom: 0, left: SOFT * 0.35, width: 260,
              background: `linear-gradient(90deg, ${alpha('#e0703f', 0)} 0%, ${alpha('#e0703f', 0.42)} 45%, ${alpha('#e0703f', 0)} 100%)`,
            }} />
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(180deg, rgba(255,210,170,0.08) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.25) 100%)',
              // Agisce solo sulla zona piena, sfuma nei bordi morbidi (altrimenti sui bordi morbidi trasparenti si disegna un bordo netto)
              WebkitMaskImage: `linear-gradient(90deg, transparent 0px, #000 ${SOFT}px, #000 ${SOFT + CORE}px, transparent ${OCC_W}px)`,
              maskImage: `linear-gradient(90deg, transparent 0px, #000 ${SOFT}px, #000 ${SOFT + CORE}px, transparent ${OCC_W}px)`,
            }} />
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
