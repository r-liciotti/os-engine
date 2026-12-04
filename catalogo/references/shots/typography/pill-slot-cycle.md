---
name: pill-slot-cycle
in breve: rotazione di parole in uno slot dentro la frase — il tronco fisso della frase è inchiodato e immobile, il badge pill in fondo alla frase ogni ~0.7s gira di una posizione come una slot machine (il vecchio vola in alto accelerando e sfumando, il nuovo scivola da sotto con blur), dopo aver cambiato N parole di funzione si compone la frase completa a chiudere
quando usarla: la soluzione più elegante per testi del tipo «elenco di funzioni» (più veloce di un elenco puntato, più semantica di uno scorrimento a livello di carattere); un punto di forza in una frase + paragrafi con più sintagmi verbali
durata: ingresso 12f + 21f a battito × numero di parole + chiusura 14f + hold; con 6 parole circa 6.7s (demo 200f, compresi 48f di hold della frase completa)
energia: media (un metronomo stabile, senza picchi)
---

## Intento
Elencare sei funzioni richiede una lista di sei righe, e la dissolvenza una per una richiede sei battiti e riempie lo schermo. La rotazione di parole in uno slot le
infila in **un solo slot di una sola frase**: il tronco "One skill to ___" (la demo parla di video-shotcraft: Storyboard it → Capture the page →
Move the camera → Cut on the beat → Design the sound → Render the film) è la promessa, ogni pill che
scorre nello slot è una prova, alla fine l'ultimo pill vola via, "do it all." si posiziona — l'elenco delle prove
è terminato, la conclusione viene timbrata. La struttura ha di suo tre atti: promessa → elenco → chiusura. Il punto vitale è che il tronco della frase
**non si muove di un millimetro**: l'occhio dello spettatore resta inchiodato allo slot per tutto il tempo, e se il tronco ondeggia la sensazione di elenco si dissolve.

## Cuore del movimento
- Il tronco della frase è posizionato in modo assoluto con l'estremità sinistra ancorata — **non si può usare il centraggio con flex**, perché la variazione di larghezza del pill trascinerebbe
  il tronco a riorganizzarsi (un'insidia in cui si è inciampati al primo giro, ormai un caso di riferimento)
- Ogni battito 21f (~0.7s), i primi 8f completano il cambio di posto e gli ultimi 13f sono fermi — il tratto fermo serve a far
  leggere la parola allo spettatore, un battito che non si fa in tempo a leggere è come se non fosse cambiato
- Ingresso: translateY 120→0 + blur 14→4→0, Easing.out(cubic);
  uscita: translateY 0→-130 + blur 0→10, Easing.in(cubic) vola via accelerando
  — il nuovo arriva decelerando e si assesta, il vecchio fugge accelerando, il senso di direzione è «girare la pagina verso l'alto»
- Dentro lo slot un pill segnaposto invisibile (visibility hidden) tiene la larghezza, i due nuovo e vecchio sono posizionati in modo assoluto
  e sovrapposti — la larghezza dello slot cambia naturalmente con la parola corrente ma senza tremare
- Battito di chiusura: l'ultimo pill vola in alto (7f ease-in), "do it all." sale da 90px più in basso con
  overshoot Easing.back(1.4) — l'unico overshoot di tutto il video, riservato alla conclusione; dopo l'assestamento l'intera riga si centra lentamente con smooth 26f
  (durante l'elenco il tronco resta ancorato a sinistra, si muove solo quando la frase della conclusione è completa), tra "to do" si ritorna alla normale spaziatura tra parole

## Parametri
| Parametro | Valore tipico | Come si sente a regolarlo |
|------|--------|----------|
| durata del battito | 21f/parola, 5–7 parole | <16f non si fa in tempo a leggere i sintagmi; >28f la sensazione di metronomo si dissolve; con 8+ parole lo spettatore comincia a contare |
| finestra del cambio | i primi 8f del battito | allungata a 12f+ nuovo e vecchio restano insieme sullo schermo troppo a lungo, si leggono come due pill in conflitto |
| distanza di volo | entrata +120 / uscita -130px | <80px si legge come un lampeggio sul posto; l'asimmetria tra entrata e uscita (uscita un po' più lontana) rende l'uscita più decisa |
| motion blur | entrata ≤14 / uscita ≤12px blur verticale, calcolato sulla velocità reale (a riposo 0); entrata rotateX -38°→0, uscita 0→34° che gira la pagina intorno al tamburo | senza blur il cambio di posto si legge come un rimbalzo secco; >20px i fotogrammi intermedi si impastano in macchie di colore |
| overshoot di chiusura | Easing.back(1.4), 14f | >2 l'assestamento della conclusione sembra un cartone animato; senza overshoot la conclusione non ha differenza di livello rispetto all'elenco |
| hold finale | frase completa ferma ≥45f | questa frase è lo scopo dell'intero tratto, senza hold l'elenco è inutile |

## Insidie note
- la demo è tarata su materiale in scala di grigi/segnaposto — i parametri sono un punto di partenza, non la versione
  definitiva; il primo uso reale va ricontrollato con il materiale vero
- questa scheda è una rotazione di pill a livello di parola intera e incorporata in una frase viva (non uno scorrimento meccanico a livello di carattere/cifra) — si usa solo se il testo ha
  la struttura «tronco + sintagma verbale», per numeri puri/titoli puri non forzarla
- divisione dei compiti con typewriter-moves: la macchina da scrivere «costruisce la frase lettera per lettera», questa scheda
  «cambia i pezzi a frase già costruita» — possono coesistere nello stesso video ma non usarle di seguito sulla stessa frase
- divisione dei compiti con type-rhythm-sync: quella fa cambiare le proprietà di un testo già esistente al ritmo della traccia audio (senza cambiare il contenuto),
  questa scheda cambia il contenuto — collegandola alla traccia audio basta far coincidere i punti di battito con la batteria, senza sovrapporre un'ulteriore pulsazione di peso del carattere
- la lunghezza dei sintagmi dei pill deve essere simile (nella demo i più lunghi sono "Capture the page" / "Design the sound") — con una differenza di lunghezza >2 volte
  la larghezza dello slot salta troppo bruscamente, il baricentro della frase oscilla a sinistra e a destra
- la frase di chiusura e il tronco devono avere esattamente stesso corpo e peso (nella demo entrambi 96px/800) —
  se "do it all." è più grande del tronco si legge come un nuovo titolo e non come il completamento della frase

## Implementazione di riferimento
demos/typography/pill-slot-cycle/
(PillSlotCycle.tsx)
Video originale: notion-ai 4.5–8.5s
