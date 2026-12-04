---
name: radial-ripple-phone-chips
in breve: su fondo sabbia caldo quattro cerchi concentrici sfasati respirano come onde d'acqua, il feed nello schermo del mockup di telefono al centro scorre lentamente da solo, ai due lati compaiono con spring pop e poi fluttuano chip bianchi, uno dopo l'altro
quando usarla: inquadratura fissa «ecco il prodotto» per prodotti mobile; segmenti di presentazione con le funzioni disposte ai due lati; panoramica del prodotto in apertura/chiusura del video
durata: circa 5.6s (168f@30fps)
energia: bassa (tranquilla, con senso di respiro, i continui alti e bassi dei cerchi concentrici evitano che la scena si raffreddi)
---

## Intento
Con il minimo di movimento mettere il telefono al centro dell'immagine e farlo «vivere»: i cerchi concentrici
si occupano del respiro dell'atmosfera, lo scorrimento automatico nello schermo dimostra che «dentro c'è del contenuto che gira», i chip ai due lati
indicano i nomi delle funzioni. Ognuno dei tre livelli di movimento è lentissimo, ma sovrapposti non sembrano fermi — è la configurazione standard dell'inquadratura fissa del prodotto.

## Cuore del movimento
- Immagine della demo (look = sand, nel telefono c'è il feed della libreria di inquadrature di video-shotcraft): layout nelle dimensioni native 1080p (senza ingrandire con DesignStage),
  il telefono 430×900 occupa l'83% dell'altezza dell'immagine, in basso a sinistra il marchio Jingke (incisione di inquadratura) + il wordmark video-shotcraft salgono dopo che i due chip si sono posati, la chiusura è un poster del prodotto
- 4 strati di cerchi concentrici (2240/1760/1280/840px, #dccbb4→#f2eadf dal più scuro al più chiaro, i due più esterni escono dall'immagine e la riempiono) ciascuno con
  `scale 1 ± 0.06`, per 1.5 periodi sinusoidali su tutto il video, con differenza di fase di 1.7 rad tra strati adiacenti
  — lo sfasamento è la chiave perché sia «onda d'acqua» e non «zoom d'insieme»; ogni strato ha un bordo superiore illuminato + un sottile bordo esterno bianco, al centro una macchia di morbida luce bianco caldo sostiene il telefono
- Il telefono: cornice di metallo titanio caldo da 12px + bordo nero da 9px, angoli arrotondati da 70px, Dynamic Island/tasti laterali/riflesso obliquo del vetro, due strati di ombra portata;
  0–26f sale dal basso di 90px con snappy, l'ombra si stringe man mano che si posa
- Nello schermo c'è il feed progettato per le inquadrature: titolo grande + grande card in evidenza + 8 card di episodio (copertina con illustrazione geometrica / titolo / durata · programma / avanzamento dell'ascolto),
  in basso una mini barra del player sempre presente (l'avanzamento procede a velocità costante, la forma d'onda saltella leggermente in modo deterministico), sopra la barra di stato e sotto la barra del player una dissolvenza del colore di fondo dello schermo
- feed `translateY 0→−560px`, finestra `t 0.08→0.98` **a velocità costante, senza easing**
- chip pop: `springAt(t0, damping 13, stiffness 190)` pilota scale 0.8→1 (un overshoot visibile),
  contemporaneamente si sposta verso l'esterno di 28px dal lato del telefono con snappy, opacity che arriva a pieno in 5f; chip sinistro parte a 37f, chip destro a 67f
- dopo il pop segue una fluttuazione `sin` di ±8px (2 periodi su tutto il video), che entra gradualmente con uno smooth di 24f a partire da 18f dopo il pop
  — non comincia a fluttuare appena si posa

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Numero/dimensione dei cerchi concentrici | 4 strati 2240/1760/1280/840px (1080p) | 3 strati non riempiono l'immagine; lo strato più esterno deve uscire dall'inquadratura, altrimenti si legge come una tavolozza circolare |
| Ampiezza del respiro | scale 1±0.06, 1.5 periodi su tutto il video | 0.06 è già il limite; a 0.1 si legge come «animazione a impulsi» e non come onda d'acqua |
| Differenza di fase | 1.7 rad tra strati adiacenti | fasi tutte uguali = ingrandire e rimpicciolire a blocco; solo con 1.7 c'è l'illusione di un'onda che si propaga dal centro |
| Ombra del telefono | ombra ravvicinata 0 4px 10px + ombra lontana 0 40px 80px -20px + ombra ambientale 0 90px 140px -40px (sand.shadow con tinta) | l'ombra è l'unico indizio che il telefono «galleggia sull'onda», senza si appiattisce |
| Scorrimento automatico | translateY 0→−560px, t 0.08→0.98 a velocità costante | con un ease si legge subito come «qualcuno sta scorrendo»; solo la velocità costante è riproduzione automatica |
| chip pop | spring damping 13 / stiffness 190, scale 0.8→1, spostamento esterno 28px | la quantità di overshoot è tutta la consistenza del «saltar fuori», con damping >20 diventa piatto |
| Tempistica dei chip | sinistro 37f / destro 67f (1s di differenza) | se compaiono insieme si leggono come due etichette; sfalsati hanno il ritmo del «dire una cosa alla volta» |
| Fluttuazione dei chip | ±8px, 2 periodi, entra gradualmente in 24f a partire da 18f dopo il pop | con un'ampiezza oltre ~12px ruba la scena al respiro dei cerchi concentrici |
| Dimensione del testo dei chip | 36px / peso 600 + cerchio-icona da 60px nel colore di accento | a 1080p il chip è testo da leggere, non tornare alle dimensioni da adesivo di 12–20px |

## Insidie note
- I chip si posizionano accostati al bordo esterno del telefono con `right: 1920 − PX + CHIP_GAP` / `left: PX + PW + CHIP_GAP`;
  cambiando la larghezza del telefono PW i chip ai due lati seguono automaticamente, ma controlla che il bordo esterno dei chip con testo lungo resti entro il margine di sicurezza di 96px
- Il feed nello schermo è contenuto segnaposto con voci finte, quando in produzione lo sostituisci con screenshot veri l'altezza totale deve essere
  maggiore di «560px + altezza dello schermo», altrimenti a fine scorrimento resta uno spazio bianco
- Lo schermo del telefono è largo solo ~390px: tieni il titolo delle card di episodio a ~18 caratteri, le metainformazioni `nowrap + ellipsis`, altrimenti l'a capo allunga le card
- I cerchi concentrici sono pieni sovrapposti (non anelli di contorno), l'ordine degli strati deve essere append dal più grande al più piccolo,
  se l'ordine è invertito si vede solo lo strato più grande
- ACCENT (di default il terracotta di sand #c4552d) si applica a copertine/barra di avanzamento/tasto play nello schermo e alle icone dei chip,
  per usare il colore di brand di un altro progetto basta cambiare questa sola variabile per cambiare pelle

## Implementazione di riferimento
demos/effects/radial-ripple-phone-chips/
(RadialRipplePhoneChips.tsx)
