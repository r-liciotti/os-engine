---
name: speed-ramp-freeze
in breve: tecnica di ritmo con remap non lineare del numero di fotogramma — annotazione con fermo immagine (scorrimento → fermo immagine con cerchio → sblocco)
quando usarla: in un flusso di schede o in una lunga traslazione, per «fermare» un punto importante e farlo guardare; spiegazioni didattiche, contesti di revisione
durata: annotazione con fermo immagine in tutto 158f (≈5.3s, tratto di fermo 67f ≥45f)
energia: medio-alta (il contrasto di velocità è di per sé un energy beat)
---

## Intento
Un flusso a velocità costante si legge come una presentazione PPT (R2), e un flusso veloce per tutto il tempo non lascia allo spettatore il modo di afferrare il punto (R3). L'annotazione con fermo immagine dentro un unico movimento si ferma di colpo — il pennarello cerchia il punto e poi si riparte. La radice tecnica è il remap del numero di fotogramma (la pendenza è la velocità), il significato è «fermare la lezione e sottolineare».

## Cuore del movimento
- L'animazione sorgente è a velocità costante, il fotogramma di uscita viene rimappato in modo non lineare rispetto al fotogramma sorgente (la pendenza è la velocità): tratto di scorrimento con pendenza 1 (26px/fotogramma sorgente) → tratto di fermo con pendenza 0 → tratto di sblocco con smootherstep; **il blur è legato alla velocità** — blur direzionale in base alla velocità effettiva dopo il remap (Polish SpeedBlur, con |v|<8px/f non si monta alcun filtro), il tratto di fermo viene reso senza filtri; CameraMotionBlur con campionamento multiplo colora la texture della pagina, e questa scheda non lo usa
- La pendenza del tratto di fermo =0 (cambio istantaneo, senza ease-in — il fermo immagine deve essere secco); sul fotogramma del fermo si dà il segnale di «pausa premuta»: flash bianco dell'otturatore per 3f, i quattro angoli del riquadro di inquadratura che rimbalzano dentro, il timecode che da LIVE passa a PAUSED e si ferma; un ovale-super color accento tracciato con un tratto di pennarello in 10f (stroke-dashoffset, 1.08 giri, tratto finale che non si chiude) cerchia il bersaglio + asta della freccia 6f + punta 3f per dare il titolo, feTurbulence (scale≈6) dà il tremolio della mano, poi segue una riga di annotazione in grassetto da 68px + sottolineatura a mano + firma; tratto di sblocco con smootherstep (partenza ease-in) 22f per percorrere una scheda, pendenza media >1 per compensare la durata, l'inchiostro svanisce in 8f ma sull'angolo della scheda bersaglio resta una puntina di commento che esce di scena insieme alla scheda
- La scheda bersaglio si allinea in mezzo allo schermo ed è «sollevata» (alzata + ingrandita del 3–5% + ombra più profonda), mentre le altre schede si oscurano / perdono saturazione; con schede larghe 600px la texture 2x è un downsampling, qualunque scheda scelta resta nitida (l'oggetto dello sguardo/del cerchio deve essere nitido e centrato)

## Parametri
| Parametro | Valore tipico | Come regolarlo |
|------|------|------|
| Durata del fermo | ≥45f | se più breve lo sguardo fisso non regge (R3, meglio lento che veloce) |
| Compensazione dello sblocco | smootherstep 22f per percorrere una scheda (pendenza media >1) | uno sblocco troppo lento trascina tutto il video; senza compensazione il tempo mangiato dal fermo si legge come un vuoto |
| Tratto del cerchio | 10f per tracciarlo + tremolio scale 6 | troppo lento sembra un'animazione di caricamento; senza tremolio sembra un'annotazione meccanica |
| Segnale di pausa | flash bianco dell'otturatore 3f + quattro angoli del riquadro + timecode PAUSED | senza segnale lo spettatore non distingue il «fermo immagine» da un blocco |

## Insidie note
- L'aggancio dei suoni SFX segue i **fotogrammi di uscita**, non quelli sorgente (l'azione dell'immagine avviene sulla linea temporale di uscita); slot di foley previsto: per il fermo immagine il fruscio del pennarello (S4), che non era stato abbinato quando questa scheda è stata promossa, da integrare nell'uso reale
- L'annotazione con fermo immagine al massimo 2 volte in un video da 30s (principio di sobrietà)
- I parametri sono stati promossi dopo la taratura su materiale segnaposto, non sono la versione definitiva, da riverificare dopo il primo uso reale

## Implementazione di riferimento
demos/rhythm/speed-ramp-freeze/
(FreezeAnnotateReal.tsx)
