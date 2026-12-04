// crash-zoom: spinta rapida (variante con rimbalzo, seconda riprogettazione) — la vera pagina projects dal campo largo si schianta in un colpo sul primo piano di card4.
// Tecnica invariata: hold del campo largo → richiamo preparatorio → spinta rapida di 6f con forte ease-in (il picco di velocità cade nel fotogramma di arrivo) → un rimbalzo con overshoot visibile e assestamento.
//
// Scelte di progetto
// - look: ember (nero caldo + arancione). Lo screenshot è una pagina color carta bianco caldo, messa su un palcoscenico nero caldo sembra uno schermo illuminato da un faro:
//   il campo largo è «il prodotto messo in scena» — la finestra del browser è leggermente inclinata all'indietro (rotateX 11°), dietro un anello di controluce arancione ne disegna il contorno,
//   sotto i piedi il riflesso del pavimento; la spinta raddrizza anche l'inclinazione, all'arrivo c'è un primo piano frontale (Q6: la card da leggere è frontale).
// - Preannuncio del bersaglio: un battito prima della spinta, quattro segni angolari arancioni si stringono dal riquadro grande e agganciano card4 (il «guarda questo» viene prima chiamato per nome nel campo largo),
//   i segni angolari sono agganciati alle coordinate della pagina, dopo la spinta diventano naturalmente il mirino della card in primo piano — dal campo largo al primo piano c'è un'unica linea di sguardo.
// - Assestamento: la pagina intorno si oscura a nero caldo (faro), la card bersaglio si solleva + luce di contorno arancione; nel fotogramma di arrivo un lampo di esposizione calda (decadimento in 8f).
//   Poi la camera fa un «inseguimento» — scorrimento morbido a sinistra per portare la card nella posizione aurea di sinistra, nella colonna di destra arriva un gruppo di dati grandi (testo di accompagnamento, dati fittizi).
// - La texture dello screenshot è conservata (Q1: pagina già esistente del prodotto); card4 è coperta sul posto da una texture ad alta definizione 4x, il primo piano non sfoca il testo (Q2).
//
// Tabella dei tempi (30fps, 132f)
//   0–34   hold del campo largo: la finestra è già nel quadro, inclinazione 13°→11°, zoom 0.70→0.72 avvicinamento lentissimo (smooth, la camera è viva ma non traballa)
//   14–30  aggancio: i quattro segni angolari si stringono da 150px all'esterno fino a 14px fuori dalla card (snappy 16f), comparsa in 4f
//   34–40  preparazione: zoom arretra di ~4%, l'inclinazione aumenta di 1.5°, i segni angolari si espandono di un respiro in sincronia (carica)
//   40–46  spinta rapida 6f: ease-in forte nello spazio log 0.69→2.48, l'inclinazione va a zero con la stessa curva, la posizione a schermo della card bersaglio converge monotona verso il centro del quadro
//          — solo questo tratto ha motion blur a campionamento temporale (otturatore ≈200°, distanza tra sotto-fotogrammi ≤6px, tetto 44, ogni strato aggiunge un micro-blur in base alla distanza per cancellare gli echi)
//   46–58  rimbalzo: coseno smorzato 2.48→2.34, un rimbalzo visibile, piccolo sottopassaggio e assestamento; dal fotogramma di arrivo il lampo di esposizione calda decade in 8f
//   47–64  chiamata per nome: i dintorni si oscurano all'86% (nero caldo), la card si solleva + luce di contorno (curva out 16f)
//   56–78  inseguimento: la camera scorre morbida di 320px a sinistra (swift 22f), la card si posa nella posizione aurea di sinistra
//   68–108 dati della colonna destra: sopratitolo → numero grande che sale lettera per lettera da sotto la linea → filo sottile → due righe di didascalia (sfalsate di 3–4f);
//          il punto di inizio dell'oscuramento della colonna destra segue il bordo destro della card, senza oscurare il protagonista
//   108–131 hold 24f: avvicinamento lentissimo 1→1.015 + respiro della luce, il fotogramma finale è un poster completo
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'os-engine';
import layout from '../../_textures/live-layout.json';
import { Dust, LOOKS, Stage, TextReveal, alpha, type } from '../../_fixtures/Look';
import { EASE, FONT, Vignette, mix, ramp, softShadow } from '../../_fixtures/Polish';

export const CRASHZOOM_DUR = 132;

const L = LOOKS.ember;
const CARD = layout.projects.cards[3];
const TARGET = { cx: CARD.x + CARD.w / 2, cy: CARD.y + CARD.h / 2 }; // ≈ (960, 772) coordinate della pagina
const CARD_R = 8.5; // Raggio degli angoli della card nello screenshot (px della pagina)

// Inquadratura della finestra del browser in coordinate della pagina (pagina larga 1920, area del contenuto 408–1512): ai lati resta un tratto di margine della pagina,
// Il bordo inferiore arriva a 1060 — nel primo piano il bordo inferiore della finestra deve restare fuori dal quadro (a 2.34x cade circa a y≈1220 dello schermo)
const WIN = { x: 220, y: 0, w: 1480, h: 1060 };
const CHROME = 54; // Altezza della barra del titolo della finestra (px della pagina)
const WIN_R = 18;
const WIN_C = { x: WIN.x + WIN.w / 2, y: (WIN.y - CHROME + WIN.y + WIN.h) / 2 }; // Centro geometrico della finestra

const PUSH = 40; // Punto di partenza della spinta rapida
const HIT = 46; // Fotogramma di arrivo (spinta rapida di 6f)
const PEAK = 2.48; // Picco raggiunto dalla spinta (6% sopra l'assestamento, il limite superiore dell'«ampiezza del rimbalzo 3–6%» della tabella dei parametri della scheda)
const REST = 2.34; // Ingrandimento di assestamento dopo il rimbalzo (card ≈ 836×730, occupa il 68% dell'altezza del quadro)
const SHIFT = 56; // Punto di partenza dello spostamento a sinistra di inseguimento (il rimbalzo si è già esaurito a ~56f)
const CARD_X_END = 640; // x a schermo del centro della card dopo l'inseguimento

// Camera: zoom (px della pagina → px dello schermo), posizione a schermo del centro della card bersaglio sx/sy, angolo di inclinazione all'indietro tilt.
// Si interpola la «posizione a schermo della card bersaglio» e non il centro della camera: durante la spinta il bersaglio converge monotono verso il centro del quadro, senza prima schizzare fuori e poi tornare.
const camAt = (f: number) => {
  const settle = ramp(f, 0, 34, EASE.smooth);
  const wind = ramp(f, 34, 6, EASE.smooth);
  const z0 = mix(0.7, 0.72, settle) * mix(1, 0.96, wind);
  const tilt0 = mix(13, 11, settle) + 1.5 * wind;
  // Posizione a schermo della card bersaglio nel campo largo (centro geometrico della finestra → schermo (960,540))
  const wideSx = 960 + (TARGET.cx - WIN_C.x) * z0;
  const wideSy = 540 + (TARGET.cy - WIN_C.y) * z0;
  let zoom = z0;
  let k = 0; // 0 = composizione del campo largo, 1 = bersaglio centrato
  if (f >= PUSH && f < HIT) {
    const p = ramp(f, PUSH, HIT - PUSH, EASE.exit);
    zoom = Math.exp(mix(Math.log(z0), Math.log(PEAK), p)); // Spazio log: la velocità di avanzamento percepita accelera in modo uniforme
    k = p;
  } else if (f >= HIT) {
    const t = f - HIT;
    zoom = REST + (PEAK - REST) * Math.exp(-t / 2.2) * Math.cos((Math.PI * t) / 5.2);
    zoom *= 1 + 0.015 * ramp(f, 96, 35, EASE.smooth); // Nel tratto finale, avvicinamento lentissimo, l'immagine è viva
    k = 1;
  }
  const tilt = f >= PUSH ? tilt0 * (1 - ramp(f, PUSH, HIT - PUSH, EASE.exit)) : tilt0;
  const shift = ramp(f, SHIFT, 22, EASE.swift);
  const sx = mix(wideSx, mix(960, CARD_X_END, shift), k);
  const sy = mix(wideSy, 540, k);
  return { zoom, sx, sy, tilt };
};

// L'intero mondo in una posa di camera (finestra + pagina + segni angolari), riutilizzato dai sotto-fotogrammi del motion blur
const World: React.FC<{ f: number; lift: number; lock: number; breath: number }> = ({ f, lift, lock, breath }) => {
  const { zoom, sx, sy, tilt } = camAt(f);
  const tx = sx - TARGET.cx * zoom;
  const ty = sy - TARGET.cy * zoom;
  // Segni angolari: l'espansione è determinata dall'avanzamento dell'aggancio e dal respiro di preparazione; la larghezza di linea è ricavata a ritroso dallo zoom, costante a 3px sullo schermo
  const pad = mix(150, 14, lock) + 8 * breath;
  const sw = 3 / zoom;
  const arm = 34 / Math.max(1, zoom * 0.7);
  const bx = CARD.x - pad, by = CARD.y - pad, bw = CARD.w + pad * 2, bh = CARD.h + pad * 2;
  const tilted = tilt > 0.01;
  return (
    <AbsoluteFill style={tilted ? { perspective: 2600, perspectiveOrigin: '50% 40%' } : undefined}>
      <AbsoluteFill style={tilted ? { transform: `rotateX(${tilt.toFixed(3)}deg)`, transformOrigin: '50% 60%' } : undefined}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1200, transformOrigin: '0 0', transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${zoom.toFixed(5)})` }}>
          {/* Finestra: barra del titolo + viewport, doppia ombra scura con tinta + luce sul bordo superiore */}
          <div
            style={{
              position: 'absolute', left: WIN.x, top: WIN.y - CHROME, width: WIN.w, height: WIN.h + CHROME, borderRadius: WIN_R, overflow: 'hidden',
              background: '#f9f6f1',
              boxShadow: `0 0 0 1px ${alpha('#ffd9bf', 0.22)}, 0 40px 90px -10px rgba(5,1,0,0.75), 0 12px 30px rgba(5,1,0,0.5)`,
            }}
          >
            <div style={{ position: 'absolute', left: 0, top: 0, width: WIN.w, height: CHROME, background: 'linear-gradient(180deg, #f1ebe2, #e9e2d7)', borderBottom: '1px solid rgba(60,40,20,0.12)' }}>
              {['#ef6a5b', '#f2be4f', '#5fc35a'].map((c, i) => (
                <div key={c} style={{ position: 'absolute', left: 24 + i * 24, top: 20, width: 14, height: 14, borderRadius: 7, background: c, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)' }} />
              ))}
              <div style={{ position: 'absolute', left: WIN.w / 2 - 210, top: 12, width: 420, height: 30, borderRadius: 9, background: 'rgba(255,255,255,0.7)', boxShadow: 'inset 0 0 0 1px rgba(60,40,20,0.1)', fontFamily: FONT.sans, fontSize: 15, color: '#8a7a68', display: 'flex', alignItems: 'center', justifyContent: 'center', letterSpacing: '0.01em' }}>
                localhost:3000/projects
              </div>
            </div>
            <div style={{ position: 'absolute', left: 0, top: CHROME, width: WIN.w, height: WIN.h, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: -WIN.x, top: -WIN.y, width: 1920, height: layout.projects.pageH }}>
                <Img src={staticFile('textures/live/projects-full.png')} style={{ position: 'absolute', width: 1920 }} />
                {/* Chiamata per nome: fuori dalla card un'ombra con spread enorme fa da maschera, i dintorni diventano nero caldo; la card bersaglio genera un'ombra di sollevamento */}
                {lift > 0.001 && (
                  <div
                    style={{
                      position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: CARD_R,
                      boxShadow: `0 0 0 4000px rgba(14,6,2,${(0.86 * lift).toFixed(3)}), ${softShadow(14 * lift, { color: '#050100', strength: 2.4 })}`,
                    }}
                  />
                )}
                {/* Card bersaglio ad alta definizione che copre quella originale sul posto, dopo l'ingrandimento il testo resta nitido (Q2) */}
                <Img src={staticFile('textures/live/card4-hires.png')} style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: CARD_R }} />
                {/* Luce di contorno: l'unico effetto di luce del protagonista, segue gli angoli arrotondati (Q4) */}
                {lift > 0.001 && (
                  <div
                    style={{
                      position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: CARD_R, pointerEvents: 'none',
                      boxShadow: `0 0 0 ${(1.2 / zoom).toFixed(3)}px ${alpha(L.accent, 0.85 * lift)}, 0 0 ${(26 / zoom).toFixed(2)}px ${alpha(L.accent, 0.45 * lift)}`,
                    }}
                  />
                )}
                {/* Segni angolari di aggancio (coordinate della pagina): nel campo largo si stringono per chiamare per nome, nel primo piano diventano il mirino */}
                {lock > 0.001 && (
                  <svg
                    width={bw + 40} height={bh + 40} viewBox={`${bx - 20} ${by - 20} ${bw + 40} ${bh + 40}`}
                    style={{ position: 'absolute', left: bx - 20, top: by - 20, overflow: 'visible', opacity: Math.min(1, lock * 4) * (1 - 0.35 * lift) }}
                  >
                    <g fill="none" stroke={L.accent} strokeWidth={sw} strokeLinecap="square">
                      <path d={`M${bx} ${by + arm} V${by} H${bx + arm}`} />
                      <path d={`M${bx + bw - arm} ${by} H${bx + bw} V${by + arm}`} />
                      <path d={`M${bx + bw} ${by + bh - arm} V${by + bh} H${bx + bw - arm}`} />
                      <path d={`M${bx + arm} ${by + bh} H${bx} V${by + bh - arm}`} />
                    </g>
                  </svg>
                )}
              </div>
            </div>
            {/* Luce sul bordo superiore: un'alta luce calda interna sul bordo superiore della finestra */}
            <div style={{ position: 'absolute', inset: 0, borderRadius: WIN_R, boxShadow: `inset 0 1px 0 ${alpha('#fff4e8', 0.9)}`, pointerEvents: 'none' }} />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Sovrapposizione a pesi uguali nella finestra dell'otturatore: lo strato i ha opacità 1/(i+1), composto strato per strato con over dà esattamente la media aritmetica.
// Il numero di sotto-fotogrammi si adatta allo spostamento del fotogramma: pixel percorsi dal bordo del quadro nella finestra dell'otturatore / 6px, tetto 44.
const SHUTTER = 0.55; // fotogrammi (otturatore ≈200°)
const samplesAt = (f: number) => {
  const a = camAt(f), b = camAt(f - SHUTTER);
  const edge = Math.abs(a.zoom - b.zoom) * 1100 + Math.hypot(a.sx - b.sx, a.sy - b.sy) + Math.abs(a.tilt - b.tilt) * 30;
  return Math.max(1, Math.min(44, Math.ceil(edge / 6)));
};
// Distanza tra sotto-fotogrammi (px dello schermo) → a ogni strato si aggiunge un po' di blur isotropo, per trasformare gli echi discreti in una scia continua (il testo piccolo della pagina è alto solo ~14px,
// con una distanza tra gli echi di 6px a occhio nudo si riescono ancora a contare gli strati)
const smearAt = (f: number, n: number) => {
  const a = camAt(f), b = camAt(f - SHUTTER);
  const edge = Math.abs(a.zoom - b.zoom) * 1100 + Math.hypot(a.sx - b.sx, a.sy - b.sy);
  // Si aggiunge solo nei fotogrammi davvero veloci: spostamento <60px non si aggiunge (altrimenti i tratti lenti sfuocano tutti), ≥260px si aggiunge al massimo
  const fast = Math.min(1, Math.max(0, (edge - 60) / 200));
  return Math.min(4, (edge / Math.max(1, n)) * 0.6 * fast);
};

export const CrashZoomReal: React.FC = () => {
  const frame = useCurrentFrame();
  const lock = ramp(frame, 14, 16, EASE.snappy);
  const breath = ramp(frame, 34, 6, EASE.smooth) * (1 - ramp(frame, PUSH, 4, EASE.exit));
  const lift = ramp(frame, HIT + 1, 16, EASE.out);
  const flash = frame >= HIT ? Math.exp(-(frame - HIT) / 3) : 0;
  // Nel tratto di spinta il quadro si restringe ai bordi: la vignettatura si approfondisce con l'avanzamento e dopo l'assestamento rientra
  const vig = 0.1 + 0.3 * ramp(frame, PUSH, HIT - PUSH, EASE.exit) - 0.36 * ramp(frame, HIT, 18, EASE.out);
  // Dopo la spinta il palcoscenico è quasi tutto coperto dalla finestra; nel campo largo si occupa di «il prodotto sul palcoscenico»
  const wideFade = 1 - ramp(frame, PUSH, HIT - PUSH, EASE.exit);
  const n = frame >= PUSH && frame <= HIT + 1 ? samplesAt(frame) : 1;
  const smear = n > 1 ? smearAt(frame, n) : 0;
  const callout = frame >= 58;
  const scrim = ramp(frame, 58, 14, EASE.out);
  // Il punto di inizio dell'oscuramento della colonna destra segue il bordo destro della card (bordo destro + 70px), non oscura mai il protagonista
  const cam = camAt(frame);
  const scrimX = cam.sx + (CARD.w / 2) * cam.zoom + 70;
  return (
    <Stage look={L} keyLight={{ x: 0.5, y: 0.0 }} fill={{ x: 0.5, y: 1.05 }} horizon={0.86} intensity={0.9} breathe={0.5} vignette={mix(0.1, 0.5, wideFade)}>
      {/* Controluce: dietro la finestra un anello di alone arancione ne disegna il contorno; ellisse di riflesso sul pavimento */}
      <div style={{ position: 'absolute', inset: 0, opacity: wideFade, background: `radial-gradient(ellipse 38% 44% at 50% 46%, ${alpha(L.accent, 0.34)}, ${alpha(L.accent, 0)} 70%)` }} />
      <div style={{ position: 'absolute', left: 360, right: 360, top: 900, height: 160, opacity: wideFade, borderRadius: '50%', background: `radial-gradient(closest-side, ${alpha('#ff9a5c', 0.28)}, ${alpha('#ff9a5c', 0)})`, filter: 'blur(8px)' }} />
      <div style={{ position: 'absolute', inset: 0, opacity: wideFade }}>
        <Dust look={L} count={34} seed={7} drift={0.3} opacity={0.55} color="#ffb27a" />
      </div>

      {n > 1 ? (
        Array.from({ length: n }, (_, i) => (
          <AbsoluteFill key={i} style={{ opacity: 1 / (i + 1), filter: smear > 0.3 ? `blur(${smear.toFixed(2)}px)` : undefined }}>
            <World f={frame - (SHUTTER * i) / (n - 1)} lift={lift} lock={lock} breath={breath} />
          </AbsoluteFill>
        ))
      ) : (
        <World f={frame} lift={lift} lock={lock} breath={breath} />
      )}

      {/* Lampo di esposizione calda nel fotogramma di arrivo: centrato sulla card bersaglio, decadimento esponenziale in 8f */}
      {flash > 0.01 && (
        <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen', background: `radial-gradient(ellipse 55% 60% at 50% 50%, ${alpha(L.accent2, 0.32 * flash)}, ${alpha(L.accent, 0.12 * flash)} 55%, ${alpha(L.accent, 0)} 80%)` }} />
      )}

      {/* Dati della colonna destra: occupano il posto lasciato dallo spostamento a sinistra. A destra si aggiunge uno strato di oscuramento nero caldo per garantire la leggibilità */}
      {callout && (
        <>
          <div style={{ position: 'absolute', inset: 0, opacity: scrim, background: `linear-gradient(90deg, ${alpha('#0e0603', 0)} ${scrimX.toFixed(1)}px, ${alpha('#0e0603', 0.96)} ${(scrimX + 90).toFixed(1)}px, ${alpha('#0e0603', 0.97)} 100%)` }} />
          <div style={{ position: 'absolute', left: 1212, top: 300, width: 620, color: L.ink }}>
            <div style={{ ...type(28, 650, { caps: true }), letterSpacing: '0.2em', color: L.accent, display: 'flex', alignItems: 'center', gap: 16, opacity: ramp(frame, 68, 10, EASE.out), transform: `translateY(${(14 * (1 - ramp(frame, 68, 14, EASE.snappy))).toFixed(2)}px)` }}>
              <span style={{ width: 12, height: 12, borderRadius: 6, background: L.accent, boxShadow: `0 0 14px ${alpha(L.accent, 0.8)}` }} />
              In focus · Efficient Models
            </div>
            {/* clipPath taglia solo ciò che sta sotto il bordo inferiore della riga: quando le lettere salgono una a una da sotto la linea, i glifi non ancora saliti non fanno capolino dal padding interno della maschera */}
            <div style={{ ...type(232, 700), letterSpacing: '-0.055em', marginTop: 26, marginLeft: -10, clipPath: 'inset(-40px -60px 0 -60px)' }}>
              <TextReveal text="−41%" by="char" variant="rise" start={71} each={18} gap={2.2} ease={EASE.snappy} />
            </div>
            <div style={{ height: 2, width: 520, marginTop: 30, background: alpha(L.ink, 0.16), transform: `scaleX(${ramp(frame, 76, 22, EASE.snappy).toFixed(4)})`, transformOrigin: '0 50%' }} />
            <div style={{ ...type(52, 600), marginTop: 30 }}>
              <TextReveal text="inference cost" by="word" variant="blur" start={79} each={16} gap={4} ease={EASE.out} />
            </div>
            <div style={{ ...type(40, 400), color: L.ink2, marginTop: 14 }}>
              <TextReveal text="at equal accuracy, routed per query" by="word" variant="blur" start={83} each={15} gap={2} ease={EASE.out} />
            </div>
          </div>
        </>
      )}
      <Vignette strength={Math.max(0, vig)} inner={0.42} color={L.shadow} cy={0.5} />
    </Stage>
  );
};
