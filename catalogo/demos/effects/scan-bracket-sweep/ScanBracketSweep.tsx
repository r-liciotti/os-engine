// scan-bracket-sweep — Scan Bracket, fascia di luce di scansione con parentesi di inquadratura (versione definitiva di motion-lab portata in Remotion nativo)
// Un documento salta al centro dell'immagine, ai quattro angoli scendono parentesi di inquadratura a L (spostamento verso l'interno di 8px), poi una fascia di luce di scansione con
// una scia sfumata nella direzione di provenienza passa avanti e indietro sul documento per 5 passate, lenta alle estremità e veloce nel mezzo, il documento stesso resta completamente fermo.
// Coordinate di progetto 480×270 (DesignStage raster="zoom": il testo piccolo del documento viene rasterizzato alle dimensioni del video finito, senza sfocatura).
//
// Miglioramento della resa: le barre grigie dello scheletro diventano una tabella di dettaglio di livello editoriale — l'elenco dello storyboard di un video promozionale di video-shotcraft (titolo / metainformazioni / 4 colonne 7 righe / totale);
// la fascia di luce passa da «linea nera + scia di grigio fango» a luce di scansione indaco — sottile nucleo luminoso + bagliore morbido + scia tinta con multiply,
// la lunghezza della scia si allunga e si accorcia con la velocità di scansione (nella pausa a fine passata si riduce a 0, al cambio di direzione non «scatta» più dall'altra parte);
// le righe della tabella attraversate dalla fascia si illuminano leggermente (la luce legge, il documento non si muove); le parentesi diventano contorni con terminazioni arrotondate e si posano con un leggero overshoot;
// lo sfondo passa a una base di luce morbida + grana, il documento ha due strati di ombra che si stringono con l'assestamento.
import React from 'react';
import { AbsoluteFill } from 'os-engine';
import { DesignStage, E, lerp, seg, useT } from '../../_fixtures/Motion';
import { Backdrop, EASE, FONT, Grain, softShadow } from '../../_fixtures/Polish';
import { BRAND } from '../../_fixtures/Brand';

export const SCAN_BRACKET_SWEEP_DURATION = 150; // 5000ms @30fps

// —— Colori: INK per le parentesi e il testo, SCAN è l'unico colore di luce (condiviso da nucleo della fascia / bagliore / scia, per cambiare pelle si cambiano solo questi due) ——
const INK = '#16171c'; // Quasi nero con tono freddo (al posto del nero puro)
const SCAN = '91,99,211'; // Luce di scansione indaco (componenti rgb, per comporre comodamente l'alpha)
const INK2 = '#5d5f66';
const INK3 = '#9b9da3';
const HAIR = 'rgba(20,22,28,0.09)';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const inOutSin = (x: number) => 0.5 - Math.cos(Math.PI * clamp01(x)) / 2;

// Geometria del documento: documento 300×178 centrato in un canvas a dimensioni fisse 440×240
const DW = 300;
const DH = 178;
const DX = (440 - DW) / 2;
const DY = (240 - DH) / 2;

// Colonne della tabella: si riprende la griglia a 4 colonne dello scheletro originale (14 di padding interno a sinistra e a destra, 10 di distanza tra le colonne)
const COLS = 4;
const COL_W = (DW - 28 - (COLS - 1) * 10) / COLS;
const colX = (c: number) => 14 + c * (COL_W + 10);
// Elenco dello storyboard: inquadratura / scheda / punto d'ingresso / numero di fotogrammi (punto d'ingresso = somma dei fotogrammi delle inquadrature precedenti @30fps, in tutto 828f = 27.6 s)
const HEAD = ['Shot', 'Recipe', 'Cue', 'Frames'];
const ROWS: [string, string, string, string][] = [
  ['Cold open', 'Text mask', '0:00', '96 f'],
  ['Hero reveal', 'Spotlight', '0:03', '120 f'],
  ['Feature tour', 'Graze tour', '0:07', '150 f'],
  ['Data beat', 'Riso hit', '0:12', '120 f'],
  ['Workbench', 'Crash zoom', '0:16', '90 f'],
  ['Gallery pass', 'Flyover', '0:19', '144 f'],
  ['Logo sting', 'Brand snap', '0:24', '108 f'],
];
const ROW_TOP = 58; // Parte alta della prima riga (coerente con l'interlinea 13 dello scheletro originale)
const ROW_H = 13;

// Parentesi di inquadratura ai quattro angoli: espansione −7, lunghezza del braccio 34 (36 compreso il contorno), L con terminazioni arrotondate da 1.6px
const CS = 36;
const CORNERS = [
  { left: -8, top: -8, d: 'M1 35V1h34', dx: 1, dy: 1 },
  { left: DW + 8 - CS, top: -8, d: 'M1 1h34v34', dx: -1, dy: 1 },
  { left: DW + 8 - CS, top: DH + 8 - CS, d: 'M35 1v34H1', dx: -1, dy: -1 },
  { left: -8, top: DH + 8 - CS, d: 'M35 35H1V1', dx: 1, dy: -1 },
];

const PASSES = 5;
const TAIL = 82; // Lunghezza massima della scia (alla velocità di picco)

// Posizione della scansione (y dentro il documento, 0→DH) e direzione: funzione pura di t, per ricavare comodamente la velocità
const scanAt = (t: number) => {
  const sp = seg(t, 0.17, 0.95, E.linear);
  const raw = sp * PASSES;
  const pi = Math.min(PASSES - 1, Math.floor(raw));
  const local = clamp01((raw - pi) / 0.88); // Alla fine di ogni passata il 12% di pausa completa
  const dir = pi % 2 === 0 ? 1 : -1;
  const prog = inOutSin(local);
  return { y: dir > 0 ? prog * DH : DH - prog * DH, dir };
};

export const ScanBracketSweep: React.FC = () => {
  const t = useT();
  const dt = 1 / (SCAN_BRACKET_SWEEP_DURATION - 1); // t corrispondente a un fotogramma

  // Salto del documento: scale 0.86→1 (snappy), la trasparenza dp*3 arriva a piena luminosità in anticipo — prima «c'è», poi «è stabile»
  const dp = seg(t, 0, 0.11, EASE.snappy);
  const elev = lerp(dp, 22, 6);

  // Scansione: posizione + velocità (la lunghezza della scia segue la velocità, si riduce a 0 nella pausa a fine passata)
  const { y, dir } = scanAt(t);
  const speed = Math.abs(scanAt(t + dt / 2).y - scanAt(t - dt / 2).y); // px di progetto/fotogramma
  const PEAK = (DH * Math.PI) / 2 / (((0.78 * SCAN_BRACKET_SWEEP_DURATION) / PASSES) * 0.88);
  const sNorm = clamp01(speed / PEAK);
  const tail = TAIL * Math.pow(sNorm, 0.75);
  // Dissolvenza in entrata (0.16–0.20) e in uscita (0.93–0.99) dell'intera fascia di luce
  const clipOp = seg(t, 0.16, 0.2) * (1 - seg(t, 0.93, 0.99));

  // Illuminazione delle righe: più il nucleo luminoso è vicino al centro della riga più è luminoso (funzione puramente spaziale, il documento stesso non si muove)
  const lit = (cy: number) => clipOp * Math.exp(-Math.pow((y - cy) / 7, 2));

  const cell = (txt: string, c: number, top: number, style: React.CSSProperties) => (
    <div
      style={{
        position: 'absolute',
        top,
        left: colX(c),
        width: COL_W,
        textAlign: c === 3 ? 'right' : 'left',
        whiteSpace: 'nowrap',
        lineHeight: 1,
        ...style,
      }}
    >
      {txt}
    </div>
  );

  return (
    <AbsoluteFill>
      <Backdrop tone="light" light={{ x: 0.5, y: 0.3 }} accent="#5b63d3" grain={0} vignette={0.16} />
      <DesignStage bg="transparent" raster="zoom">
        {/* Canvas a dimensioni fisse 440×240, centrato nelle coordinate di progetto 480×270 */}
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: 440, height: 240, margin: '-120px 0 0 -220px' }}>
          {/* holder: contenitore di posizionamento condiviso da documento + fascia di luce + parentesi */}
          <div style={{ position: 'absolute', left: DX, top: DY, width: DW, height: DH }}>
            {/* Card del documento: sottile linea + luce interna in alto + due strati di ombra che si stringono con l'assestamento */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, #ffffff 0%, #fcfcfb 100%)',
                borderRadius: 10,
                boxShadow: `inset 0 0 0 0.3px ${HAIR}, inset 0 0.4px 0 rgba(255,255,255,0.9), ${softShadow(elev / 4, { strength: 1.1 })}`,
                overflow: 'hidden',
                transformOrigin: '50% 50%',
                transform: `scale(${lerp(dp, 0.86, 1)})`,
                opacity: clamp01(dp * 3),
                fontFamily: FONT.sans,
                color: INK,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {/* Intestazione: icona del documento + titolo + chip del numero di pagine */}
              <svg style={{ position: 'absolute', left: 14, top: 10.5 }} width={9} height={11} viewBox="0 0 9 11">
                <path d="M1 .5h4.6L8.5 3.4V10a.5.5 0 0 1-.5.5H1A.5.5 0 0 1 .5 10V1A.5.5 0 0 1 1 .5z" fill="#eef0fb" stroke={`rgb(${SCAN})`} strokeWidth={0.6} />
                <path d="M5.5.6v2.9h2.9" fill="none" stroke={`rgb(${SCAN})`} strokeWidth={0.6} />
              </svg>
              <div style={{ position: 'absolute', left: 27, top: 11, fontSize: 8.6, fontWeight: 650, letterSpacing: '-0.01em', lineHeight: 1 }}>
                Launch Film — Shot List
              </div>
              <div style={{ position: 'absolute', left: 27, top: 23, fontSize: 5.4, color: INK2, lineHeight: 1, letterSpacing: '-0.01em' }}>
                {BRAND.name} · Storyboard v3 · 1080p · 30 fps
              </div>
              <div
                style={{
                  position: 'absolute',
                  right: 14,
                  top: 12,
                  padding: '2px 4.5px',
                  borderRadius: 4,
                  background: '#f3f3f1',
                  boxShadow: `inset 0 0 0 0.3px ${HAIR}`,
                  fontFamily: FONT.mono,
                  fontSize: 4.6,
                  color: INK2,
                  letterSpacing: '0.04em',
                  lineHeight: 1,
                }}
              >
                7 SHOTS · 0:28
              </div>
              <div style={{ position: 'absolute', left: 14, right: 14, top: 36, height: 0.3, background: HAIR }} />

              {/* Intestazione della tabella */}
              {HEAD.map((h, c) =>
                cell(h.toUpperCase(), c, 44, { fontSize: 4.5, fontWeight: 600, color: INK3, letterSpacing: '0.07em' }),
              )}
              <div style={{ position: 'absolute', left: 14, right: 14, top: 52.5, height: 0.3, background: HAIR }} />

              {/* Righe di dettaglio: al passaggio del nucleo luminoso l'intera riga si illumina leggermente */}
              {ROWS.map((row, r) => {
                const top = ROW_TOP + r * ROW_H;
                const L = lit(top + 3);
                return (
                  <React.Fragment key={r}>
                    <div
                      style={{
                        position: 'absolute',
                        left: 8,
                        right: 8,
                        top: top - 3.5,
                        height: ROW_H - 1,
                        borderRadius: 3,
                        background: `rgba(${SCAN},${(L * 0.09).toFixed(3)})`,
                      }}
                    />
                    {row.map((v, c) =>
                      cell(v, c, top, {
                        fontSize: 5.6,
                        letterSpacing: '-0.012em',
                        fontWeight: c === 0 || c === 3 ? 520 : 420,
                        color: c === 0 || c === 3 ? INK : INK2,
                      }),
                    )}
                  </React.Fragment>
                );
              })}

              {/* Totale */}
              <div style={{ position: 'absolute', left: 14, right: 14, top: 151, height: 0.3, background: HAIR }} />
              {cell('Runtime', 0, 158, { fontSize: 5.6, fontWeight: 600 })}
              {cell('30 fps', 2, 158, { fontSize: 5.6, color: INK2 })}
              {cell('828 f · 27.6 s', 3, 157.2, { fontSize: 7, fontWeight: 680, letterSpacing: '-0.01em' })}
            </div>

            {/* Fascia di luce di scansione (tagliata dentro gli stessi angoli arrotondati da 10px del documento): sottile nucleo luminoso + bagliore morbido + scia tinta nella direzione di provenienza */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 10,
                overflow: 'hidden',
                pointerEvents: 'none',
                opacity: clipOp,
              }}
            >
              <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0, transform: `translateY(${y.toFixed(3)}px)` }}>
                {/* Scia: la sovrapposizione multiply «tinge» la tabella con il colore della luce; la lunghezza segue la velocità, in discesa è appesa sopra, in salita sotto */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    height: tail,
                    top: dir > 0 ? -tail : 0,
                    mixBlendMode: 'multiply',
                    background:
                      dir > 0
                        ? `linear-gradient(180deg, rgba(${SCAN},0) 0%, rgba(${SCAN},0.06) 55%, rgba(${SCAN},0.2) 100%)`
                        : `linear-gradient(0deg, rgba(${SCAN},0) 0%, rgba(${SCAN},0.06) 55%, rgba(${SCAN},0.2) 100%)`,
                  }}
                />
                {/* Bagliore morbido: stretto alone simmetrico ai due lati del nucleo luminoso */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: -5,
                    height: 10,
                    background: `linear-gradient(180deg, rgba(${SCAN},0) 0%, rgba(${SCAN},0.22) 50%, rgba(${SCAN},0) 100%)`,
                  }}
                />
                {/* Nucleo luminoso: linea indaco da 1.2px, al centro si schiarisce fino al bianco incandescente */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: -0.6,
                    height: 1.2,
                    background: `linear-gradient(90deg, rgba(${SCAN},0.55) 0%, rgb(${SCAN}) 18%, #8f95ff 50%, rgb(${SCAN}) 82%, rgba(${SCAN},0.55) 100%)`,
                    boxShadow: `0 0 2.5px rgba(${SCAN},0.75)`,
                  }}
                />
              </div>
            </div>

            {/* Parentesi di inquadratura ai quattro angoli: si posano sfalsate, da 8px all'esterno rientrano con un leggero overshoot */}
            {CORNERS.map((c, i) => {
              const t0 = 0.08 + i * 0.022;
              const a = seg(t, t0, t0 + 0.03); // La trasparenza arriva per prima
              const p = EASE.overshoot(clamp01((t - t0) / 0.055)); // Lo spostamento ha ~8% di overshoot
              const off = (1 - p) * 8;
              return (
                <svg
                  key={i}
                  width={CS}
                  height={CS}
                  viewBox={`0 0 ${CS} ${CS}`}
                  style={{
                    position: 'absolute',
                    left: c.left,
                    top: c.top,
                    overflow: 'visible',
                    opacity: a,
                    transform: `translate(${(-off * c.dx).toFixed(3)}px,${(-off * c.dy).toFixed(3)}px)`,
                  }}
                >
                  <path d={c.d} fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              );
            })}
          </div>
        </div>
      </DesignStage>
      <Grain opacity={0.045} />
    </AbsoluteFill>
  );
};
