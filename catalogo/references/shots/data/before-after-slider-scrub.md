---
name: before-after-slider-scrub
in breve: Cursore di confronto prima/dopo — le due versioni «prima/dopo il trattamento» sono sovrapposte, la barra divisoria scatta prima con uno strattone e poi scorre lenta, e al suo passaggio la versione nuova si «sviluppa» e si rivela
quando usarla: Sezioni di confronto per funzioni di AI enhancement, ottimizzazione o refactoring («prima vs dopo» spiegato in una sola inquadratura)
durata: 4–5s
energia: media (lo strattone è il punto d'impatto, la scansione lenta è il tempo di lettura)
tag: interaction
---

## Intento
La grammatica standard del confronto nei video di lancio dei prodotti di AI per immagini: la stessa schermata «prima» (a basso contrasto, grigiastra) e «dopo» (versione nitida) sovrapposte, con una barra divisoria verticale dotata di maniglia circolare. La barra parte dal bordo sinistro e scatta fino al 70% (con rimbalzo in overshoot), si ferma per un beat, poi torna indietro a circa 1/5 della velocità, così lo spettatore vede bene la differenza. **Il contrasto di velocità tra strattone e scansione lenta è il ritmo**: lo strattone annuncia «è cambiato», la scansione lenta dimostra «cosa è cambiato».

## Fasi del movimento
| Fase | Fotogrammi di riferimento | Contenuto |
|------|------|------|
| 1 Riposo | f0–14 | La barra resta all'8%, l'immagine è quasi tutta «prima»; f10–14 breve richiamo a sinistra fino al 6.5% come preparazione |
| 2 Strattone | 12f | 8%→76% (out cubic) con overshoot |
| 3 Rimbalzo | 12f | 76%→70% |
| 4 Pausa | ~18f | Lascia allo spettatore il tempo di vedere bene il dopo |
| 5 Scansione lenta | ~48f | 70%→40%, seconda occasione per mostrare la differenza |
| 6 Fermo immagine | ultimi ≥40f | Immobilità vera |

## Parametri
| Parametro | Valore tipico | Come si sente la regolazione |
|------|------|----------|
| Rapporto di velocità | strattone 12f contro scansione lenta 48f, circa 5:1 | Con un rapporto <3:1 il contrasto di ritmo non si percepisce |
| Rivelazione | clip-path inset del livello dopo: il bordo destro segue la x della barra | Se barra e bordo della rivelazione sono sfasati, l'errore si vede subito |
| Maniglia | maniglia circolare + micro-stiramento scaleX guidato dalla differenza di velocità (picco 1.18), torna a 1 da sola quando si ferma | Lo stiramento dà alla maniglia il peso di qualcosa che è stato «lanciato» |
| Trattamento del prima | maschera grigiastra a basso contrasto | Un prima troppo brutto è un autogol: il «peggio» deve essere credibile (versione vecchia reale / stato non ottimizzato) |
| Etichette d'angolo | le etichette BEFORE/AFTER vanno nell'area del contenuto | Caso di riferimento della demo: nella prima versione coprivano barra laterale e avatar, errore evidente |

## Insidie note
- La demo è stata tarata e approvata su materiale in scala di grigi/segnaposto: i parametri sono un punto di partenza per la taratura, non una versione definitiva per l'uso reale; al primo uso reale vanno riverificati con materiale vero
- Le due versioni devono avere lo stesso layout e la stessa posizione di camera: con layout diversi si leggono come due pagine e il confronto non funziona (stesso vincolo di theme-switch-moves)
- Nell'uso reale sia il prima sia il dopo usano screenshot veri (Q1): il prima è lo stato reale con dati vecchi iniettati o con la funzione disattivata, non un falso prima «volutamente brutto» costruito a mano
- La scansione lenta si ferma al 40% e non allo 0%: lascia una parte del dopo in fermo immagine (la conclusione resta visibile)
- Suono: strattone con un whoosh + un tick leggero al rimbalzo; la scansione lenta senza suono o con un lievissimo fruscio di sfregamento (S4)

## Implementazione di riferimento
demos/data/before-after-slider-scrub/
(BeforeAfterSliderScrub.tsx)
