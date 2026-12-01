// Banco di prova: statistica dei giri e verdetto (funzioni pure).
// Regola del progetto (piani/2026-12-01-banco-di-prova-design.md): «più veloce» solo se ogni giro è più veloce e la
// mediana dei rapporti dopo/prima è al massimo 0,97; «più lento» al contrario con 1,03; altrimenti non distinguibile.

export const SOGLIA_VELOCE = 0.97;
export const SOGLIA_LENTO = 1.03;

export function mediana(numeri) {
  if (!numeri.length) throw new Error('mediana di nessun valore');
  const s = [...numeri].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// dopo[i] / prima[i] per ogni giro.
export function rapporti(prima, dopo) {
  if (prima.length !== dopo.length) throw new Error(`prima e dopo devono avere la stessa lunghezza (${prima.length} e ${dopo.length})`);
  if (!prima.length) throw new Error('nessun giro da confrontare');
  return prima.map((p, i) => dopo[i] / p);
}

export function verdetto(r) {
  const m = mediana(r);
  if (r.every((x) => x < 1) && m <= SOGLIA_VELOCE) return 'più veloce';
  if (r.every((x) => x > 1) && m >= SOGLIA_LENTO) return 'più lento';
  return 'non distinguibile';
}

// Ordine delle due versioni in ogni giro: chi parte si alterna, così nessuna gode sempre dello stesso vantaggio.
export function ordineGiri(giri) {
  return Array.from({ length: giri }, (_, i) => (i % 2 ? ['dopo', 'prima'] : ['prima', 'dopo']));
}

// Quanto varia una versione tra i suoi giri: tempo massimo / minimo − 1.
export function variazione(tempi) {
  return Math.max(...tempi) / Math.min(...tempi) - 1;
}

// Verdetto con la guardia sul rumore: se una delle due versioni varia tra i propri giri almeno quanto l'effetto
// misurato (|1 − mediana dei rapporti|), il rumore della macchina può spiegare da solo il risultato e il verdetto
// diventa «non distinguibile» (anti-obiettivo del progetto: nel dubbio, non distinguibile). `rumorosa` è vero solo
// quando la guardia ha sospeso un verdetto.
export function giudica(prima, dopo) {
  const r = rapporti(prima, dopo);
  const base = verdetto(r);
  const v = Math.max(variazione(prima), variazione(dopo));
  const rumorosa = base !== 'non distinguibile' && v >= Math.abs(1 - mediana(r));
  return { rapporti: r, verdetto: rumorosa ? 'non distinguibile' : base, rumorosa, variazione: v };
}
