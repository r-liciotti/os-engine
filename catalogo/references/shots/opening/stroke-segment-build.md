---
name: stroke-segment-build
in breve: il titolo spezzato in tratti — il titolo viene scomposto in una dozzina di segmenti di tratto scollegati che si accendono uno alla volta in ordine sparso; per il primo 70% non si legge nulla, e nell'istante in cui l'ultimo segmento va al suo posto il significato «scatta» all'improvviso
quando usarla: rivelazione con suspense nell'apertura di un nome di prodotto/numero grande; al massimo 1 volta per video; divisione dei compiti con type-assembly/draw-svg-trace: quelle sono «guardare la parola che viene assemblata/disegnata», questa è «significato svelato in ritardo»
durata: 165f (5.5s; hold di 2s dopo la rivelazione a f105)
energia: parte bassa e chiude media (tipo suspense, il fotogramma di assestamento è il punto di energia)
tag: typography
---

## Intento
Caso di riferimento: la sigla di *Alien*: il titolo non viene disegnato, ma «sviluppato» — scomposto in segmenti di tratto discreti
che si accendono in ordine sparso, per il primo 70% del tempo lo spettatore vede solo misteriosi frammenti, e nell'istante in cui gli ultimi segmenti vanno al loro posto
legge all'improvviso che parola è. «Il momento del riconoscimento» è il gancio, e la forza del gancio dipende da
quanto regge il periodo illeggibile e da quanto tardi viene messo il segmento chiave.

## Fasi del movimento
| Fase | Intervallo di fotogrammi di riferimento | Contenuto |
|------|------|------|
| 1 Fondo scuro | f0–12 | Parete viola scuro + luce di parete leggerissima ferma (non nero morto) |
| 2 Accensione in ordine sparso | f12–72 | I punti di partenza dei primi 13 segmenti sono distribuiti con ease-out (intervallo da 9f sempre più fitto fino a 3f); ogni segmento è uno sfarfallio di accensione neon di 7f (acceso—spento—acceso—mezzo acceso—acceso), poi si stabilizza a luminosità 0.58 |
| 3 Trattenere il fiato | f72–86 | 14f senza che si aggiunga alcun segmento, solo un debole ronzio di corrente nei tubi — il beat di suspense più teso |
| 4 Segmenti chiave | f86 / f93 / f99 | Dorso inferiore della S → barra centrale della H → fondo dell'occhiello della P, tre beat che cadono |
| 5 Rivelazione | f105 | Tutti i tubi 0.58→1, la corrente sale fino a 1.25 e ricade (il bagliore ampio dell'insegna stessa sale una volta), l'intera parola scale 1→1.02, la parete e il pavimento vengono illuminati |
| 6 Fermo immagine | f113–165 | Il sottotitolo sale e poi hold, la camera si avvicina lentissimamente 1→1.035 per tutta la durata |

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|--------|----------|
| Granularità della scomposizione | 4 lettere 16 segmenti (glifi geometrici a linea singola 260×400 per lettera, spessore del tubo 30, end cap arrotondato, 4% di fessura di elettrodo a ciascun capo) | Con pochi segmenti la suspense dura poco; troppo frammentati si leggono come rumore. La S si divide in due archi inversi di 3 segmenti ciascuno |
| Tabella dell'ordine sparso | compilata a mano: salti tra lettere diverse, i «segmenti chiave della leggibilità» (dorso inferiore della S / barra centrale della H / fondo dell'occhiello della P) vanno agli ultimi 3 segmenti | Accensione in ordine = nessuna suspense; segmenti chiave in anticipo = si anticipa il finale |
| Ritmo di accensione | rado→fitto (9f→3f, `stagger(.., EASE.out)`) → trattenere il fiato 14f → tre beat 7f/6f | A intervalli uguali e uniformi manca la tensione; trattenere il fiato <8f non si avverte, >20f si legge come un blocco |
| Periodo illeggibile | i primi 13 segmenti (circa il 60% della durata) non fanno leggere la parola | Nel QA si prende un fotogramma a metà e ci si chiede «si riesce a indovinare?»; se sì, si riordina |
| Mezzo acceso → pieno | 0.58 nella suspense, 1.0 alla rivelazione + salita 1.25 | Se la suspense è troppo luminosa (>0.8) alla rivelazione manca il contrasto dell'«alimentazione» |
| Impulso di assestamento | scale 1.02 + salita della luce | Il neon è un oggetto appeso alla parete, un grande scale sembra falso; l'impatto va affidato alla luce |
| Luce sulla parete | luce ambientale = 0.12 + 0.5×quota di segmenti già accesi + rivelazione/salita | Più luci ci sono più la parete è luminosa, fisicamente credibile; una luce di parete costante toglie peso all'accensione |
| Riflesso sul pavimento | specchiato lungo la linea di intersezione col pavimento, blur 5px, opacity 0.42, più sbiadito quanto più è lontano dal suolo | La maschera si scrive nelle coordinate locali prima dello specchio, sopra la linea di intersezione deve essere del tutto trasparente |
| Segmenti non accesi | non renderizzati per condizione (non opacity 0) | Premessa per la vera quiete finale e per «non svelare il finale» |
## Insidie note
- La demo è la versione insegna al neon (fondo scuro aurora); cambiando materiale (segmenti LED, bordo luminoso) la curva di accensione e i valori di mezza luminosità vanno ritarati
- Il testo ausiliario su fondo scuro va in grigio chiaro — nella prima versione della demo il titolo in alto in grigio scuro su fondo scuro era invisibile (colto dall'autoverifica P1)
- Il bagliore della rivelazione non va disegnato come una macchia di luce radiale a parte — al centro della parola formerebbe un punto luminoso sporco; si fa salire una volta il bagliore ampio dell'insegna stessa (la cui forma è quella della parola)
- Il riflesso è l'intera insegna renderizzata due volte (ogni volta due strati di sfocatura gaussiana SVG), il costo di render di una singola inquadratura raddoppia; se le prestazioni sono al limite si taglia prima il riflesso
- Limite di lettere: le parole migliori sono di 4–6 lettere; con parole lunghe il periodo illeggibile è difficile da controllare e il numero di segmenti esplode
- Questa scheda vive del «momento del riconoscimento»: il titolo deve essere una parola che lo spettatore conosce (nome di prodotto/tipo SHIP/LIVE),
  con una parola inventata non c'è alcun «riconoscere»
- Suono: l'accensione segmento per segmento si accompagna a brevi tick di corrente di accensione neon (radi, con volume decrescente a gradini), nella fase di trattenere il fiato resta solo un ronzio a bassa frequenza, sul fotogramma di assestamento un impact + si può stendere sotto un riser

## Implementazione di riferimento
demos/opening/stroke-segment-build/
(StrokeSegmentBuild.tsx)
