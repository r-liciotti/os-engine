// typewriter-error-retype | macchina da scrivere con cancellazione e riscrittura
// Grande testo centrato su fondo chiaro (sopra-titolo Introducing video-shotcraft): da f2 a 2f/carattere si scrive "just a slideshow" (16 caratteri) → f32–48 pausa
// 16f (cursore che lampeggia due volte = esitazione) → da f48 a 1.5f/carattere si cancella con il backspace lettera per lettera "a slideshow" (11 caratteri,
// i caratteri scompaiono direttamente) → da f68 a 1.5f/carattere si scrive con decisione "your cinematic crew" (19 caratteri,
// finito a f95) → dopo due periodi di lampeggio del cursore (10f/periodo) a f110 si spegne per sempre. Ritmo a tre velocità: scrittura 2f/cancellazione
// 1.5f/riscrittura 1.5f e senza pause. Nello stesso momento in cui finisce di scrivere (f96–110, in parallelo con i due lampeggi di testo completo del cursore) una striscia di evidenziatore di colore d'accento
// si stende da sinistra a destra sulla parte inferiore di "cinematic crew" per dare un assestamento alla dichiarazione; dopo f110 tutto fermo, durata totale 160f → chiusura davvero ferma 50f.
// Sensazione di larghezza fissa: span a larghezza fissa per ogni carattere (font a larghezza fissa 100px, slot da 60px), senza animazione di letter-spacing. Tutto deterministico per fotogramma.
// Resa: fondo con luce morbida + grana, inchiostro principale quasi nero, il cursore è una barra verticale con angoli arrotondati da 6px di colore d'accento.
import React from 'react';
import { useCurrentFrame } from 'os-engine';
import { G } from '../../_fixtures/Fixtures';
import { Backdrop, EASE, FONT, ramp } from '../../_fixtures/Polish';
import { BRAND, ShotcraftMark } from '../../_fixtures/Brand';

export const TYPEWRITER_ERROR_RETYPE_DURATION = 160;

const TEXT1 = 'just a slideshow'; // 16 chars
const KEEP = 5; // "just " si conserva
const DEL = TEXT1.length - KEEP; // 11 caratteri da cancellare
const TEXT2 = 'your cinematic crew'; // 19 chars

const T1 = 2; // Punto di partenza della prima scrittura, 2f/carattere
const PAUSE_START = T1 + (TEXT1.length - 1) * 2; // Finito di scrivere a f32
const DS = PAUSE_START + 16; // A f48 inizia la cancellazione, 1.5f/carattere
const RS = 68; // Punto di partenza della riscrittura, 1.5f/carattere (dopo la fine della cancellazione a f64.5 una piccola pausa di 3.5f)
const TYPE2_END = RS + (TEXT2.length - 1) * 1.5; // Finito di scrivere a f95
const CURSOR_OFF = 115; // Si spegne dopo due periodi di lampeggio di 10f (l'ultimo cambiamento visivo a f110)

const SIZE = 100; // Corpo
const CHAR_W = 60; // Larghezza del carattere del font a larghezza fissa da 100px (0.6em)
const LEFT = (1920 - 24 * CHAR_W) / 2; // L'intera frase finale di 24 caratteri è centrata nel suo insieme, durante la scrittura il bordo sinistro è ancorato e non si sposta in orizzontale
const HL_START = 96; // Inizio della striscia di evidenziatore: si stende appena finito di scrivere, insieme ai due lampeggi di testo completo, finito di stendere prima di f110
const HL_DUR = 14;
const HL_FROM = 10; // Numero d'ordine del carattere iniziale di "cinematic crew" (dal 10° carattere della frase finale "just your cinematic crew")
const HL_LEN = 14;

// Visibilità del cursore: acceso fisso durante scrittura/cancellazione; nella pausa lampeggia due volte con periodo di 8f; dopo aver finito di scrivere lampeggia due volte con periodo di 10f; poi spento per sempre
const cursorOn = (f: number): boolean => {
  if (f >= CURSOR_OFF) return false;
  if (f >= TYPE2_END) {
    // Da f95: on[95,100) off[100,105) on[105,110) off[110,115)
    return Math.floor((f - TYPE2_END) / 5) % 2 === 0;
  }
  if (f >= DS) return true; // Cancellazione + riscrittura: acceso fisso (decisione)
  if (f >= PAUSE_START) {
    // Fase di esitazione f32–48: on[32,36) off[36,40) on[40,44) off[44,48)
    return Math.floor((f - PAUSE_START) / 4) % 2 === 0;
  }
  return true; // Prima scrittura: acceso fisso
};

export const TypewriterErrorRetype: React.FC = () => {
  const f = useCurrentFrame();

  // Numero di caratteri già scritti nella prima passata
  const n1 = f < T1 ? 0 : Math.min(TEXT1.length, Math.floor((f - T1) / 2) + 1);
  // Numero di caratteri già cancellati (cancellati dalla coda)
  const removed = f < DS ? 0 : Math.min(DEL, Math.floor((f - DS) / 1.5) + 1);
  // Numero di caratteri già scritti nella seconda passata
  const n2 = f < RS ? 0 : Math.min(TEXT2.length, Math.floor((f - RS) / 1.5) + 1);

  const shown =
    TEXT1.slice(0, Math.max(KEEP, n1 - removed)).slice(0, n1) +
    TEXT2.slice(0, n2);

  const chars = shown.split('');

  const hl = ramp(f, HL_START, HL_DUR, EASE.snappy);

  return (
    <div style={{ width: 1920, height: 1080, position: 'relative', overflow: 'hidden' }}>
      <Backdrop tone="light" light={{ x: 0.42, y: 0.3 }} accent="#5b63d3" />
      {/* Striscia di evidenziatore: si stende solo sulla parte inferiore della parola della dichiarazione, da sinistra a destra */}
      {hl > 0 && (
        <div style={{
          position: 'absolute', left: LEFT + HL_FROM * CHAR_W - 10, top: 540 + SIZE * 0.06,
          width: (HL_LEN * CHAR_W + 20) * hl, height: SIZE * 0.36, borderRadius: 6,
          background: 'linear-gradient(90deg, rgba(91,99,211,0.26) 0%, rgba(91,99,211,0.20) 100%)',
        }} />
      )}
      {/* Sopra-titolo: allineato al bordo sinistro della riga scritta, entra in dissolvenza in 10f all'apertura, dice «questa è una presentazione di prodotto» — marchio video-shotcraft + nome del marchio in minuscolo */}
      <div style={{
        position: 'absolute', left: LEFT + 6, top: 540 - SIZE * 0.55 - 70,
        display: 'flex', alignItems: 'center', gap: 12,
        fontFamily: FONT.sans, fontSize: 34, fontWeight: 500, letterSpacing: '0.01em', color: G.ink3,
        opacity: ramp(f, 0, 10, EASE.out),
      }}>
        <ShotcraftMark size={40} tone="light" style={{ marginTop: -2 }} />
        <span>Introducing <span style={{ fontFamily: BRAND.font, fontWeight: 700, letterSpacing: '0.03em', color: G.ink1 }}>{BRAND.name}</span></span>
      </div>
      {/* Bordo sinistro ancorato: durante la scrittura non si sposta in orizzontale (vera sensazione di macchina da scrivere); la riga è centrata in verticale su 540 */}
      <div
        style={{
          position: 'absolute',
          left: LEFT,
          top: 540 - (SIZE * 1.1) / 2,
          display: 'flex',
          alignItems: 'center',
          height: SIZE * 1.1,
        }}
      >
        {chars.map((c, i) => (
          <span
            key={i}
            style={{
              display: 'inline-block',
              width: CHAR_W,
              textAlign: 'center',
              fontFamily: FONT.mono,
              fontSize: SIZE,
              fontWeight: 600,
              color: G.ink1,
              lineHeight: 1.1,
            }}
          >
            {c === ' ' ? '\u00a0' : c}
          </span>
        ))}
        {/* Cursore: barra verticale di colore d'accento, montata con una condizione e non con opacity 0 */}
        {cursorOn(f) && (
          <span
            style={{
              display: 'inline-block',
              width: 6,
              height: SIZE * 0.98,
              marginLeft: 4,
              borderRadius: 3,
              background: G.accent,
              boxShadow: '0 0 12px rgba(91,99,211,0.35)',
            }}
          />
        )}
      </div>
    </div>
  );
};
