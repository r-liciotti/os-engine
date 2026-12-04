// letterform-zoom〔transizione〕: le lettere del gigantesco titolo di capitolo sono tante «finestre», dalle quali trapela la pagina successiva; la camera avanza esponenzialmente e si infila dentro
// un tratto, e nell'istante in cui il foro riempie tutto lo schermo la nuova pagina prende il comando, mentre i tratti residui e la copertura vengono scagliati fuori dall'inquadratura.
//
// Seconda rielaborazione (brace · la porta della fornace):
// - look = ember. La copertura è una scheda-titolo di capitolo nero caldo (luce dall'alto + luce di brace dietro le lettere), con «EDITS» a 560px peso Black scavato in un foro;
//   dal foro trapela una pagina di pubblicazione di video-shotcraft color oro fuso (gradiente arancio → oro + una macchia di luce solare), quindi la forma delle lettere stessa è la cosa più luminosa dell'immagine,
//   e «nel foro c'è qualcosa» si legge già dal primo fotogramma. Durante l'hold i livelli di testo/card della pagina sono completamente nascosti, nel foro ci sono solo gradiente caldo e forme di luce morbida (si leggono come immagine,
//   senza contendersi la scena con le due righe di lettere di «EDITS»); a metà della spinta principale, 64–90f, il contenuto sfuma in ingresso da sfocato 18px a messo a fuoco, ed è già nitido quando prende il comando.
//   Un giro di luce fusa sul bordo delle lettere trabocca sulla copertura (contorno sfocato, disegnato solo dentro l'area della copertura) — la luce trapela dal foro.
// - spazio: copertura davanti, pagina dietro. Durante l'avanzamento la copertura va ×30 mentre la pagina solo ×1.08, e la parallasse dei due livelli si legge come vera profondità;
//   nel tratto veloce si sovrappongono alla copertura due livelli di scie semitrasparenti con ingrandimento minore (radiali, «scia di zoom»), al posto di un blur in tempo reale su tutto lo schermo.
// - ancora = centro del tratto verticale della «I» (il foro), tratto verticale ≈106px di larghezza ×30 ≈ 3200px > larghezza dell'immagine, spingendo fino in fondo è davvero il foro a riempire tutto lo schermo.
// - onda lunga dopo l'atterraggio: sulla card di rendering della pagina il conteggio delle inquadrature 0→12, le quattro barre di durata delle inquadrature si riempiono sfalsate (prima fitto poi rado),
//   compare con rimbalzo l'etichetta «DONE» — dopo l'attraversamento la nuova pagina è subito viva, non è un'immagine morta.
//
// Tabella dei tempi (30fps, in tutto 150f):
//   0–26    impostazione: la scheda-titolo è in scena (c'è un'immagine già al fotogramma 0), sopratitolo/sottotitolo salgono, la copertura avanza lentissima 1→1.03 (carica)
//   26–34   preparazione: rientro del 2% (anticip)
//   34–86   spinta principale: scale = 30^u, u segue bezier(0.6,0,0.85,0.5) partenza lenta e chiusura ripida (52f); da u>0.35 scie + blur
//   64–90   il contenuto della pagina sfuma in ingresso da sfocato → messo a fuoco (18px→0, EASE.out)
//   76–86   prende il comando: scale 14→26 la copertura sfuma in uscita; esposizione della pagina +12% con un lampo che ricade
//   86–116  assestamento: la pagina continua ad avanzare fino a 1.08, con velocità continua con la fine della spinta principale (quint-out)
//   96–132  onda lunga: conteggio 0→12, barre di durata che si riempiono sfalsate, compare con rimbalzo l'etichetta DONE
//   132–150 hold: il poster si ferma
import React, { useId } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'os-engine';
import { EASE, FONT, Grain, bezier, mix, ramp } from '../../_fixtures/Polish';
import { LOOKS, alpha, springAt, type } from '../../_fixtures/Look';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const LETTERFORM_ZOOM_DURATION = 150;

const L = LOOKS.ember;
const WORD = 'EDITS';
const FS = 560; // Corpo del titolo
const BASELINE = 712;
// Ancora dell'avanzamento = centro del tratto verticale della «I» (tratto della lettera = foro), misurato sul fotogramma renderizzato (scale 1, «EDITS»): tratto verticale x 920–1026, y 316–712.
// Cambiando font / parola / corpo va rimisurato (ancorando sulla copertura e spingendo fino in fondo è la copertura a riempire l'immagine, e non si legge l'«attraversamento del foro»).
const ORIGIN = { x: 973, y: 515 };
const ZOOM_MAX = 30;
const PUSH0 = 34;
const PUSH1 = 86;
const PAGE_ZOOM = 0.08; // Avanzamento totale della pagina (sfondo)

const GHOSTS = [
  { lag: 3.2, a: 0.12 },
  { lag: 2.4, a: 0.16 },
  { lag: 1.6, a: 0.22 },
  { lag: 0.8, a: 0.3 },
];

const pushCurve = bezier(0.6, 0, 0.85, 0.5); // Partenza lenta e chiusura ripida: nel primo tratto lo spettatore deve vedere bene la pagina nel foro

// scale della copertura (funzione pura del fotogramma, le scie devono campionare fotogrammi diversi)
const plateScale = (f: number) => {
  const creep = 1 + 0.03 * ramp(f, 0, 26, EASE.smooth);
  const inhale = 1 - 0.02 * ramp(f, 26, 8, EASE.smooth) * (1 - ramp(f, PUSH0, 8, EASE.out));
  const u = ramp(f, PUSH0, PUSH1 - PUSH0, pushCurve);
  return creep * inhale * Math.pow(ZOOM_MAX, u);
};

// scale della pagina: nel periodo della spinta principale segue con 0.7·u, dopo che ha preso il comando il quint-out completa il restante 30% (velocità continua nel punto di consegna)
const pageScale = (f: number) => {
  const u = ramp(f, PUSH0, PUSH1 - PUSH0, pushCurve);
  const P = f <= PUSH1 ? 0.7 * u : 0.7 + 0.3 * ramp(f, PUSH1, 30, EASE.out);
  return 1 + PAGE_ZOOM * P;
};

const titleFont: React.CSSProperties = { fontFamily: FONT.sans, fontWeight: 900, fontSize: FS, letterSpacing: '-0.02em' };

// ───────────── Sfondo: pagina di pubblicazione oro fuso (video-shotcraft · rendering completato) ─────────────
// Quattro inquadrature = il numero reale di fotogrammi delle quattro demo di transizione di questo repository; lunghezza della barra = fotogrammi / 160
const SHOTS = [
  { code: 'sh01', name: 'Invisible cut', f: 110 },
  { code: 'sh02', name: 'Letterform zoom', f: 150 },
  { code: 'sh03', name: 'Light leak burn', f: 130 },
  { code: 'sh04', name: 'Versus slam', f: 105 },
];
const INK = '#1c0a02'; // Colore dell'inchiostro sull'oro fuso (quasi nero con tonalità calda)

// Il contenuto della pagina «sfocato → messo a fuoco»: durante l'hold della scheda-titolo il livello dei contenuti è completamente nascosto, e nel foro delle lettere trapelano solo gradiente caldo e macchie di luce (si leggono come immagine/texture,
// senza contendere le lettere a «EDITS»); a metà della spinta principale, 64–90f, il contenuto sfuma in ingresso da sfocato 18px a messo a fuoco, ed è già nitido e leggibile quando prende il comando.
const REVEAL0 = 64;
const REVEAL_DUR = 26;

const NextPage: React.FC<{ frame: number }> = ({ frame }) => {
  const reveal = ramp(frame, REVEAL0, REVEAL_DUR, EASE.out);
  const defocus = 18 * (1 - reveal);
  const count = Math.round(12 * ramp(frame, 96, 30, EASE.snappy));
  const live = springAt(frame, 124, { damping: 15, stiffness: 240 });
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* Gradiente oro fuso: oro in alto a sinistra → arancio al centro → rosso scuro in basso a destra, a destra una macchia di luce solare messa dietro la card di deploy */}
      <AbsoluteFill style={{ background: 'linear-gradient(128deg, #ffcf5a 0%, #ff9a3c 34%, #ff6b2c 62%, #c2370e 100%)' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(circle 520px at 1450px 540px, rgba(255,236,170,0.75) 0%, rgba(255,200,110,0.25) 45%, rgba(255,160,80,0) 72%)' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 60% at 20% 100%, rgba(120,20,0,0.35) 0%, rgba(120,20,0,0) 70%)' }} />
      {/* Forme di luce durante la sfocatura: una macchia di luce morbida bianco latte nella posizione della card di deploy, una pennellata rosso scuro nella zona del titolo — nel foro delle lettere si vede solo «luce e forma», non il testo */}
      <AbsoluteFill style={{
        opacity: 1 - reveal,
        background: 'radial-gradient(ellipse 380px 340px at 1390px 580px, rgba(255,246,228,0.55) 0%, rgba(255,240,220,0) 100%), ' +
          'radial-gradient(ellipse 520px 260px at 560px 500px, rgba(110,25,0,0.22) 0%, rgba(110,25,0,0) 100%)',
      }} />

      {/* Livello dei contenuti: nascosto durante l'hold, a metà della spinta principale sfuma in ingresso da sfocato → messo a fuoco */}
      {reveal > 0 && (
      <AbsoluteFill style={{ opacity: reveal, filter: defocus > 0.05 ? `blur(${defocus.toFixed(2)}px)` : undefined }}>
      {/* Navigazione */}
      <div style={{ position: 'absolute', left: 200, right: 230, top: 122, display: 'flex', alignItems: 'center', color: INK }}>
        {/* Icona dell'app: base arrotondata color inchiostro + marchio dell'inquadratura in bianco */}
        <div style={{ width: 46, height: 46, borderRadius: 13, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ShotcraftMark size={34} tone="dark" />
        </div>
        <div style={{ fontFamily: BRAND.font, fontSize: 34, fontWeight: 700, letterSpacing: '0.03em', marginLeft: 16 }}>{BRAND.name}</div>
        <div style={{ flex: 1 }} />
        {['Shots', 'Workbench', 'Gallery'].map((s) => (
          <div key={s} style={{ ...type(28, 550), marginLeft: 48, opacity: 0.72 }}>{s}</div>
        ))}
        <div style={{ ...type(28, 650), marginLeft: 48, padding: '14px 28px', borderRadius: 999, background: INK, color: '#ffe7c4' }}>Render</div>
      </div>

      {/* Zona del titolo principale */}
      <div style={{ position: 'absolute', left: 200, top: 312, width: 860, color: INK }}>
        <div style={{ ...type(26, 750, { caps: true }), letterSpacing: '0.2em', opacity: 0.62 }}>Launch film · Final cut</div>
        <div style={{ ...type(140, 820), letterSpacing: '-0.05em', lineHeight: 0.92, marginTop: 30 }}>
          Every shot.<br />One prompt.
        </div>
        <div style={{ ...type(40, 480), lineHeight: 1.3, marginTop: 40, opacity: 0.78, width: 720 }}>
          Storyboard, animate, sound-design and deliver — cut to the beat.
        </div>
      </div>

      {/* Card di rendering: vetro satinato bianco latte (superficie chiara, attraverso il foro delle lettere anche l'intera card è chiara) + highlight interno in alto + due livelli di ombra calda */}
      <div style={{
        position: 'absolute', left: 1070, top: 282, width: 640, height: 600, borderRadius: 32,
        background: 'linear-gradient(180deg, rgba(255,250,242,0.94) 0%, rgba(255,240,224,0.88) 100%)',
        border: `1px solid ${alpha('#ffffff', 0.7)}`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.9), 0 6px 14px rgba(110,30,0,0.18), 0 50px 100px -24px rgba(120,30,0,0.45)`,
        padding: '40px 48px', boxSizing: 'border-box', color: INK,
      }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ ...type(26, 500, { mono: true }), color: alpha(INK, 0.55) }}>launch-film.mp4</div>
          <div style={{ flex: 1 }} />
          <div style={{
            ...type(22, 750, { caps: true }), letterSpacing: '0.16em', padding: '8px 16px', borderRadius: 999,
            background: INK, color: '#ffd46a', display: 'flex', alignItems: 'center', gap: 10,
            transform: `scale(${mix(0.6, 1, live).toFixed(4)})`, opacity: Math.min(1, live * 1.5),
          }}>
            <div style={{ width: 10, height: 10, borderRadius: 5, background: '#ffb02e', boxShadow: '0 0 10px #ffb02e' }} />
            Done
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 34 }}>
          <div style={{ ...type(132, 820), letterSpacing: '-0.05em', width: 168, textAlign: 'right' }}>{count}</div>
          <div style={{ ...type(60, 650), color: alpha(INK, 0.32), marginLeft: 14 }}>/12</div>
          <div style={{ ...type(32, 520), color: alpha(INK, 0.6), marginLeft: 22 }}>shots rendered</div>
        </div>
        <div style={{ marginTop: 34 }}>
          {SHOTS.map((r, i) => {
            const fill = ramp(frame, 100 + [0, 4, 10, 18][i], 22, EASE.snappy);
            const on = fill > 0.02;
            return (
              <div key={r.code} style={{ marginTop: i ? 22 : 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                  <div style={{ ...type(30, 650) }}>{r.name}</div>
                  <div style={{ ...type(22, 500, { mono: true }), color: alpha(INK, 0.4), marginLeft: 14 }}>{r.code}</div>
                  <div style={{ flex: 1 }} />
                  <div style={{ ...type(30, 600, { mono: true }), color: alpha(INK, on ? 0.9 : 0.3) }}>{on ? `${r.f}f` : '—'}</div>
                </div>
                <div style={{ marginTop: 10, height: 6, borderRadius: 3, background: alpha(INK, 0.08), overflow: 'hidden' }}>
                  <div style={{ width: `${(fill * (r.f / 1.6)).toFixed(2)}%`, height: '100%', borderRadius: 3, background: `linear-gradient(90deg, ${L.accent}, #ffb02e)` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      </AbsoluteFill>
      )}
      <Grain opacity={0.05} />
    </AbsoluteFill>
  );
};

// ───────────── Primo piano: copertura nero caldo con il foro delle lettere ─────────────
const Plate: React.FC<{ scale: number; id: string; ghost?: boolean; blur?: number; intro?: number }> = ({ scale, id, ghost, blur = 0, intro = 1 }) => {
  const k = 1 / scale; // Spessore della linea / raggio del blur compensati in base a scale, visivamente costanti durante l'avanzamento
  return (
    <div style={{
      position: 'absolute', inset: 0, transform: `scale(${scale.toFixed(5)})`, transformOrigin: `${ORIGIN.x}px ${ORIGIN.y}px`,
      filter: blur > 0.05 ? `blur(${(blur * k).toFixed(3)}px)` : undefined,
    }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <radialGradient id={`${id}g`} cx="50%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#2a1810" />
            <stop offset="45%" stopColor="#150b07" />
            <stop offset="100%" stopColor="#080403" />
          </radialGradient>
          <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={2320} height={1480}>
            <rect x={-200} y={-200} width={2320} height={1480} fill="#fff" />
            <text x={960} y={BASELINE} textAnchor="middle" fill="#000" style={titleFont}>{WORD}</text>
          </mask>
          {!ghost && (
            <filter id={`${id}f`} x="-20%" y="-50%" width="140%" height="200%">
              <feGaussianBlur stdDeviation={(16 * k).toFixed(3)} />
            </filter>
          )}
        </defs>
        <g mask={`url(#${id}m)`}>
          <rect x={-200} y={-200} width={2320} height={1480} fill={`url(#${id}g)`} />
          {!ghost && (
            <>
              {/* Luce fusa che trabocca: il contorno arancione sfocato è disegnato solo sulla copertura — la luce trapela dal foro delle lettere sul bordo della copertura */}
              <text x={960} y={BASELINE} textAnchor="middle" fill="none" stroke={L.accent} strokeWidth={22 * k}
                opacity={0.55} filter={`url(#${id}f)`} style={titleFont}>{WORD}</text>
              {/* Bordo di taglio illuminato: 1.5px bianco caldo, si legge come se la copertura avesse spessore */}
              <text x={960} y={BASELINE} textAnchor="middle" fill="none" stroke="#ffd9b0" strokeWidth={3 * k}
                opacity={0.5} style={titleFont}>{WORD}</text>
            </>
          )}
        </g>
      </svg>
      {!ghost && (
        <>
          <div style={{
            position: 'absolute', left: 0, right: 0, top: 196, textAlign: 'center', color: L.accent,
            ...type(30, 750, { caps: true }), letterSpacing: `${mix(0.8, 0.42, intro).toFixed(3)}em`, opacity: intro,
          }}>Chapter 02</div>
          <div style={{
            position: 'absolute', left: 0, right: 0, top: 790, textAlign: 'center', color: L.ink2, ...type(44, 480),
            opacity: intro, transform: `translateY(${((1 - intro) * 24).toFixed(2)}px)`,
          }}>
            Your product, in motion.
          </div>
        </>
      )}
    </div>
  );
};

export const LetterformZoom: React.FC = () => {
  const frame = useCurrentFrame();
  const id = `lfz${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const s = plateScale(frame);
  const u = ramp(frame, PUSH0, PUSH1 - PUSH0, pushCurve);
  const plateOpacity = 1 - ramp(s, 14, 12, EASE.linear);
  const blur = 20 * ramp(u, 0.35, 0.65, EASE.swift); // Sfocatura visiva attesa (px), compensata dentro il componente in base a scale
  const ghostK = ramp(u, 0.5, 0.2, EASE.out) * plateOpacity;

  // Spaziatura del sopratitolo che si stringe / il sottotitolo sale (la scheda-titolo è già in scena al fotogramma 0, il testo entra a 2–18f)
  const intro = ramp(frame, 2, 16, EASE.snappy);
  // Lampo di esposizione della pagina nell'istante in cui prende il comando: +12% e poi ricade
  const expo = 1 + 0.12 * ramp(frame, 76, 8, EASE.out) * (1 - ramp(frame, 86, 14, EASE.smooth));
  const ps = pageScale(frame);
  // Traslazione laterale di parallasse dello sfondo: la pagina deriva a sinistra di 28px con mezzo battito di ritardo rispetto alla copertura, il contenuto nel foro «si muove», e si legge come profondità, non come texture incollata
  const drift = 28 * (1 - ramp(frame, 0, 100, EASE.smooth));

  return (
    <AbsoluteFill style={{ background: L.bg[2], overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', inset: 0, transform: `translateX(${drift.toFixed(2)}px) scale(${ps.toFixed(5)})`, transformOrigin: `${ORIGIN.x}px ${ORIGIN.y}px`,
        filter: expo > 1.002 ? `brightness(${expo.toFixed(3)})` : undefined,
      }}>
        <NextPage frame={frame} />
      </div>

      {plateOpacity > 0 && (
        <div style={{ position: 'absolute', inset: 0, opacity: plateOpacity }}>
          {/* Scia di zoom: quattro livelli di copertura di 0.8–3.2 fotogrammi prima (con ingrandimento minore), con opacità decrescente sovrapposti a formare una coda radiale */}
          {ghostK > 0.01 && GHOSTS.map((g, i) => (
            <div key={i} style={{ position: 'absolute', inset: 0, opacity: g.a * ghostK }}>
              <Plate scale={plateScale(frame - g.lag)} id={`${id}g${i}`} ghost blur={blur} />
            </div>
          ))}
          <div style={{ position: 'absolute', inset: 0 }}>
            <Plate scale={s} id={id} blur={blur} intro={intro} />
          </div>
        </div>
      )}
      {/* Grana del palco nella fase della scheda-titolo (dopo che la pagina ha preso il comando la grana è quella propria della pagina) */}
      {plateOpacity > 0 && <Grain opacity={0.08 * plateOpacity} blend="soft-light" />}
    </AbsoluteFill>
  );
};
