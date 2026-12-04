# final-review — collaudo finale indipendente del video finito

L'agente di revisione indipendente usa questa lista di controllo per verificare che «il video finito rispetti il livello di produzione della modalità creativa corrente», e controlla la qualità visiva e tecnica insieme a
`aesthetic-rules.md`. L'agente di revisione deve avere un contesto pulito e non partecipare alla produzione; non gli si danno le ragioni, le giustificazioni, la cronologia delle modifiche o le conclusioni attese emerse durante la produzione.

## Input della revisione

- L'ultimo MP4 del video finito e i fotogrammi chiave di ogni inquadratura;
- La modalità creativa: uso diretto del modello, creazione libera autonoma o co-creazione;
- Il brief del video di prodotto e le funzioni che devono essere mostrate;
- La tabella requisiti → decisioni di esecuzione;
- Nella co-creazione, ciò che l'utente ha confermato; nella creazione libera autonoma, la direzione visiva registrata dall'agente, i brand token, lo styleframe (o il motivo per cui è stato saltato) e gli stili vietati; nella modalità modello, la struttura del modello originale e il registro delle sostituzioni effettivamente fatte;
- La mappatura funzioni → inquadrature;
- Il nome della scheda Gallery e la variante specifica, indicati dall'utente o registrati dall'agente nella spec di design;
- La scheda corrispondente e il record `style-key` in `gallery/api/library.json`;
- Il sorgente TSX esatto della demo a cui rimanda il documento della scheda;
- Il video di riferimento Gallery corrispondente, oppure i fotogrammi chiave / il contact sheet estratti dal video di riferimento;
- Lo storyboard definitivo, i sottotitoli, gli stati di pagina e il piano degli SFX;
- Le `references/shots/*.md` scelte;
- `aesthetic-rules.md`;
- Il criterio di conformità dei dati.

Se manca un input, si segna «non verificabile» e non si indovina da sé il livello di produzione. Se l'indice, il documento della scheda, il sorgente della demo e il video di riferimento Gallery sono in conflitto tra loro, si segnala esplicitamente da dove viene il conflitto, senza scegliere da sé quale prendere per vero.

## Voci di controllo

### P — Obiettivo di prodotto

- P1: il posizionamento del prodotto, gli utenti target e i principali punti di forza sono chiari?
- P2: il video finito concentra l'attenzione sulla priorità delle funzioni confermata o registrata nella modalità corrente?
- P3: compaiono dichiarazioni su funzioni inesistenti nel progetto, non confermate o facilmente fuorvianti?
- P4: le scelte di esecuzione della tabella requisiti → decisioni di esecuzione trovano un riscontro concreto nello storyboard, nei testi, negli stati di pagina, nell'audio e nei materiali? Non si deve sostituire la base del progetto con una mappatura rigida e stereotipata «pubblico/uso→stile».

### F — Completezza delle funzioni

- F1: ogni «funzione che deve essere mostrata» ha almeno un'inquadratura chiaramente riconoscibile?
- F2: ogni inquadratura offre informazioni nuove? Ci sono funzioni o tagline ripetute?
- F3: gli stati di pagina permettono allo spettatore di capire la funzione, e non sono solo movimento decorativo?

### V — Direzione visiva

- V1: font, palette, materiali, angoli arrotondati, resa della luce e densità di informazione corrispondono alla direzione visiva confermata o registrata?
- V2: velocità del movimento, overshoot, sosta e curva di energia corrispondono al carattere del movimento confermato o registrato?
- V3: ci si è discostati dal livello di produzione, scivolando su Ink Press, neon cyberpunk o altri stili non pertinenti?
- V4: sono stati usati colori, effetti o tratti di brand vietati?

### S — Schede di inquadratura e varianti Gallery

- S1: le schede indicate nella mappatura delle funzioni compaiono davvero nelle inquadrature corrispondenti?
- S2: quando l'utente ha indicato per nome `nome della scheda · nome dello stile`, `style-key`, il sorgente TSX esatto della demo e il video di riferimento Gallery puntano alla stessa variante, e il video finito usa quella variante?
- S3: confrontando il sorgente TSX esatto della demo e il video di riferimento Gallery, si conservano la grammatica dell'azione, i tempi chiave, le relazioni di easing e la tempistica delle mask della scheda di ricetta / demo?
- S4: viene violata qualche «insidia nota / punto vitale» indicata dalla scheda?
- S5: gli screenshot di prodotto adattati, le coordinate e i brand token risultano naturali?
- S6: gli stili segnati come «solo di riferimento, richiedono un'implementazione personalizzata» sono stati indicati esplicitamente dall'utente per nome, e nel rapporto è segnalato il loro rischio di implementazione? Gli stili segnati come «anteprima mancante» evitano di sostenere di coincidere con il video dinamico?

Non si richiede la coincidenza a livello di pixel con il video di riferimento Gallery. Si controlla che la grammatica del movimento e i parametri chiave siano fedeli, ammettendo allo stesso tempo che per il prodotto di destinazione si adattino screenshot, coordinate, testi, resa del brand e la composizione necessaria.

### B — Coerenza con lo storyboard

- B1: ordine, durata e informazioni sulle funzioni delle inquadrature corrispondono allo storyboard definitivo confermato o registrato?
- B2: azione principale, stato di pagina, origine dei materiali, sottotitoli, transizioni e SFX sono coerenti tra loro?
- B3: il wordmark del brand resta fermo almeno 1 secondo, e dopo i movimenti in blocco c'è almeno 0,5 secondi di immobilità in chiusura?
- B4: dopo l'approvazione dello storyboard definitivo, sono state cancellate, sostituite o aggiunte inquadrature chiave senza fondamento?

### D — Sicurezza di dati e materiali

- D1: si rispetta il criterio di dati reali, dati inventati o anonimizzati?
- D2: sono esposti clienti, persone, chiavi, indirizzi interni o altre informazioni sensibili?
- D3: nel rappresentare pagine reali del prodotto si usano screenshot reali, anziché repliche fatte a mano di bassa qualità?
- D4: stati degli screenshot, font, immagini e dati dinamici sono stati caricati per intero?
- D5: i dati dimostrativi pubblici hanno un carattere pubblico verificabile? I dati di clienti, personali, interni, chiavi, in tempo reale o comunque sensibili sono stati inventati, anonimizzati o congelati?

### A — Audio e ritmo

- A1: la BGM corrisponde alla direzione audio confermata o registrata, e il volume lascia spazio agli SFX e all'eventuale voce fuori campo?
- A2: gli SFX sono agganciati ai fotogrammi chiave delle azioni reali? Compaiono disallineamenti evidenti?
- A3: l'errore dei punti di stacco sulla musica a ritmo forte non supera 3 fotogrammi?
- A4: il picco di energia in chiusura e la frase riser→impact→sparkle reggono (se lo storyboard la adotta; il beat sparkle viene da `sfx/light/`)?
- A5: tutti i campioni lunghi (>5s, 21 nella libreria) hanno `durationInFrames` esplicito, e nessun effetto continua a suonare dopo la fine dell'azione?
- A6: ogni SFX si sente davvero nel **prodotto renderizzato** (non si guarda l'anteprima, che limita il volume a 1.0)? I materiali registrati piano (picco <-12dB, 7 nella libreria), anche a 1.0, possono comunque essere coperti dalla BGM: sono stati sostituiti / pre-normalizzati / è stato dato un guadagno >1 sufficiente, e dopo il render `max_volume` non è andato in clipping?
- A7: gli effetti di tipo UI hanno la resa di oggetti reali e non di avvisi di feedback sintetici (domanda per distinguere di S1)? Se nel video finito compaiono i suoni sintetici di `sfx/ui/` come `ui-confirm-*` `ui-*-tone` `ui-notify-*`, c'è una ragione narrativa da «sistema che parla» ed è stata scritta nel documento di spiegazione del progetto (tabella della resa file per file in sound-design 3.3)?
- A8: un video con BGM ha consegnato entrambe le versioni del video finito, con BGM / senza BGM (con gli SFX mantenuti), e le due versioni escono dalla stessa timeline (nella versione senza BGM immagine e SFX coincidono fotogramma per fotogramma con quella con BGM)?
- A9: nei video a ritmo / con SFX fitti, sono stati misurati sul video finito e compensati lo scarto della traccia audio in uscita e il ritardo di picco della sorgente (sound-design §4.6), la costante di compensazione è accompagnata dal registro delle misure (i quattro elementi della pipeline di render, probe, metodo, data), il valore di analisi della sorgente e lo scarto in uscita sono contabilizzati separatamente (SOURCE_BEAT0 non è stato contaminato)? La tabella degli errori di verifica dopo il render è priva di uno scarto sistematico nello stesso verso (music-beat-sync §5b)?

### Q — Qualità visiva e tecnica

Si esegue per intero `aesthetic-rules.md`. Si controllano almeno nitidezza del testo, composizione, mask degli angoli arrotondati, nitidezza delle texture 3D, assestamento degli elementi, tremolio della camera, giunzioni delle transizioni, effetti luminosi dall'aspetto dozzinale, tempo di leggibilità e render deterministico.

## Formato del rapporto

Ogni conclusione usa un numero, e ai problemi si allega il numero di fotogramma o lo screenshot:

```text
P1 ✓ Posizionamento del prodotto e punti di forza chiari.
F2 ✗ Fotogramma 340: la funzione del grafo della conoscenza, già confermata, non compare nel video finito.
V3 ✗ Fotogramma 420: la grande superficie di materiale carta ambra si discosta dalla direzione tecnologica blu scuro confermata.
S2 ✗ Fotogramma 515: l'utente ha scelto whip-pan, ma l'implementazione effettiva è flash-cut.
Q2 ✗ Fotogramma 615: dopo l'avvicinamento 3D il testo del corpo risulta sfocato, vedi il fotogramma chiave f615.png.
```

Alla fine si elencano, per gravità, le correzioni obbligatorie, le ottimizzazioni consigliate e le voci non verificabili. Non si deve sostituire il controllo voce per voce con un «nel complesso va bene» senza prove, né segnare tutto come superato per far apparire bene il rapporto.
