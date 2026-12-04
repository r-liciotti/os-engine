---
name: white-flash-logo-simplify-cut
in breve: un marchio-parola colorato dalla texture di metallo liquido scorre luminoso da fermo, e dopo la carica fa esplodere dal centro delle lettere un flash bianco di sovraesposizione; quando l'esposizione ricade, nella stessa posizione c'è già la versione piatta del marchio — un solo flash bianco compie la riduzione di dimensione della texture
quando usarla: chiusura di un segmento di brand (interpretazione sfarzosa → definizione pulita); battito di transizione in cui l'emozione passa dall'esibizione virtuosistica alla dichiarazione formale
durata: circa 4s (120f@30fps; esibizione 0–34f · carica 34–46f · scatto di bianco 44–54f · ricaduta dell'esposizione 54–76f · blocco 72–96f · hold fino a 120f)
energia: medio-alta (un solo accento a impulso, con quiete prima e dopo)
---

## Intento
Prima si dà tutta la sfarzosità (il metallo liquido iridescente scorre sulla superficie delle lettere, un highlight obliquo vi passa una volta), poi con un flash bianco la si «purifica» in un marchio piatto monocromatico — lo spettatore legge «l'esibizione è finita, questa è l'immagine ufficiale». La riduzione di dimensione è retorica: dalla texture sensoriale al riconoscimento razionale. Le due versioni hanno lo stesso corpo e la stessa posizione, e si leggono come «lo stesso marchio che è stato purificato», non come l'immagine cambiata.

## Cuore del movimento
- Livello liquido (il marchio-parola della demo è il marchio di video-shotcraft «video-shotcraft», font del marchio 190px peso 700, tutto minuscolo, centro y=500): uno span con quattro livelli di sfondo sovrapposti, tutti con `background-clip:text` —
  ① colore di base iridescente `background-size:300%` con scorrimento lento dell'1.1% per fotogramma ② volume verticale (chiaro in alto, scuro in basso) ③ fascia di riflesso cromato a metà delle lettere ④ highlight obliquo
  che passa una volta tra 6–34f (Q4: dato una sola volta, solo al protagonista, ritagliato dentro la forma delle lettere); sotto le lettere un bloom dello stesso colore (blur 38px) + riflesso capovolto sul pavimento (0.22, mask a dissolvenza); l'intera immagine si avvicina lentamente 1→1.035 in 0–44f
- Carica 34–46f (EASE.exit sempre più veloce): brightness del marchio 1→1.7, bloom rinforzato; dal centro delle lettere si apre un abbagliamento deformato in orizzontale (largo alone morbido + nucleo luminoso sottile di 4px, con i due estremi del nucleo che sfumano)
- Scatto di bianco 44–50f: un grumo bianco radiale dal centro delle lettere riempie tutto lo schermo (raggio 80→1580px, ease-in quadratico, negli ultimi 3 fotogrammi ingoia visibilmente il marchio); 50–54f bianco puro in hold (posizione di respiro), e a 50f, a bianco totale, si cambia scena
- Ricaduta dell'esposizione 54–76f: livello bianco 1→0 (quint-out, prima veloce poi lento, come l'occhio che si adatta a una luce forte) — il marchio piatto sottostante è già in posizione da tempo, e fa solo una messa a fuoco di rientro 1.03→1
- Blocco: una breve linea ambra da 96px viene disegnata dal centro tra 72–86f, il marchio dell'inquadratura sopra il marchio-parola si traccia in 74–96f (prima si scopre il mirino, poi il taglio obliquo ambra vi scorre dentro), e la breve frase del brand «Frame motion. Craft the shot.» sale parola per parola (da 78f); 96–120f avanzamento lentissimo 1→1.01

## Parametri
| Parametro | Valore tipico | Sensazione di regolazione |
|------|--------|----------|
| Finestra dello scatto di bianco | 44–50f espansione radiale che riempie (t² ease-in) + 50–54f bianco puro | Lo scatto di bianco deve essere «avanza veloce»; una dissolvenza uniforme su tutto lo schermo si legge come un taglio morbido di montaggio, solo l'esplosione dal centro delle lettere si legge come «le lettere brillano di sovraesposizione» |
| Carica | 34–46f, brightness ×1.7 + abbagliamento orizzontale | Eliminando la carica il flash bianco non ha presagio e sembra un fotogramma perso; aggiungendo box-shadow al nucleo dell'abbagliamento compare un giro di bordo scuro (verificato nel render) |
| Ricaduta dell'esposizione | 54–76f, il livello bianco si ritira con quint-out | Usando una dissolvenza in ingresso del marchio piatto al posto della ricaduta compare la doppia azione «una lettera emerge su fondo bianco»; con la ricaduta il marchio è «sempre stato lì» |
| Ingresso del piatto | 1.03→1 (snappy, 52–78f) | >1.06 si legge come marchio che salta fuori; facendo insieme anche la dissolvenza in ingresso, si sovrappone alla ricaduta in due rivelazioni |
| Dimensione del marchio | liquido / piatto entrambi 190px, stesso centro (il corpo del marchio di 15 caratteri è calcolato sulla larghezza dell'immagine; una parola corta di 4 lettere si può portare a 300px) | Se le due versioni hanno posizione o corpo diversi, si legge come cambio di pelle e non di persona |
| Costanti del brand | `PAPER` / `FLAT_INK` / `FLAT_ACCENT` (definite in cima al blocco; la demo le ha già recepite come carta da montaggio / inchiostro da set / ambra dell'inquadratura di video-shotcraft) | Sostituendole con i colori del brand del progetto la recezione è fatta; l'iridescenza del livello liquido in genere si mantiene (è «esibizione», non brand); il marchio compare solo nel tratto piatto e non con la texture liquida (le norme del brand vietano gradienti/bagliori) |

## Insidie note
- Il cambio scena avviene al fotogramma di bianco totale a 50f (si rende uno dei due, campo scuro o superficie di carta), e il livello bianco non deve ritirarsi prima di 50f — altrimenti le due scene sono visibili insieme
- `WORD` = `BRAND.name` (15 caratteri), cambiando parola bisogna regolare in sincrono il corpo `FS`; il livello liquido / il bloom / il riflesso / il livello piatto condividono in quattro punti `wordStyle` e `wordText`
- Con una spaziatura di +0.03em sul marchio i due tratti orizzontali della «ft» si toccano esattamente, e con corpi grandi nella giunzione affiora una linea chiara antialias — la demo azzera la spaziatura dopo la f e sovrappone i due tratti
- Accompagnare lo scatto di bianco con un SFX è obbligatorio (tipo impact/whoosh-bright), un flash bianco muto si legge come fotogramma perso del materiale
- L'highlight deve essere ritagliato nella forma delle lettere (background-clip:text) — se fatto come macchia di luce radiale sovrapposta alle lettere, trabocca dalla forma e su sfondo nero si impasta in nebbia bianca (Q4, trabocco di luce)
- Il colore di fondo della seconda metà è la superficie chiara di carta — se l'inquadratura successiva è su campo scuro bisogna collegare un'altra transizione, o riusare la chiusura di questa scheda con un taglio diretto

## Implementazione di riferimento
demos/transition/white-flash-logo-simplify-cut/
(WhiteFlashLogoSimplifyCut.tsx)
