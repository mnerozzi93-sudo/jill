# Jill – versione app installabile (PWA)

## Cosa c'è di nuovo rispetto all'artefatto
- **Meteo reale**: con "📍 Meteo reale dalla mia posizione" Jill legge il meteo di oggi da Open-Meteo.
  L'attribuzione richiesta (dati CC BY 4.0) è già in fondo alla pagina.
  Imposta da sola la fascia di temperatura (sulla temperatura percepita di giorno) e il flag pioggia
  (codice meteo di pioggia/neve/temporale o probabilità ≥ 50%). Si può sempre correggere a mano.
- **Si aggiorna da sola**: se il permesso di posizione è già stato dato, all'apertura il meteo si ricarica.
  L'ultimo meteo resta salvato sul telefono (3 ore; fino a 24 ore se si è offline).
- **Installabile**: manifest, icone (anche "maskable" per Android e icona iOS) e pulsante "Installa Jill".
- **Funziona offline**: un service worker tiene in cache l'app.
- **Ricorda le preferenze**: genere e occasione restano salvati tra un'apertura e l'altra.

## ⚠️ Meteo e lancio commerciale
L'API gratuita di Open-Meteo è consentita **solo per uso non commerciale**: le condizioni escludono
esplicitamente app con abbonamenti o pubblicità (open-meteo.com/en/terms). Va bene per prove e beta privata.
Prima del lancio sul mercato serve un piano a pagamento (open-meteo.com/en/pricing: Standard 1M chiamate/mese,
Professional 5M; il prezzo va verificato sulla pagina). Con la chiave basta impostare `WX_KEY` in `index.html`:
l'app passa da sola all'indirizzo `customer-api.open-meteo.com`, il resto non cambia.

## File
- `index.html` – l'app
- `manifest.webmanifest` – nome, colori, icone per l'installazione
- `sw.js` – service worker (cambiare `VERSION` a ogni rilascio)
- `icons/` – icone 192, 512, maskable 512, apple-touch 180

## Come metterla online
Serve un hosting **HTTPS** (posizione e installazione non funzionano su http o aprendo il file dal disco).
Basta caricare la cartella così com'è su uno di questi:
- Netlify Drop (trascina la cartella su app.netlify.com/drop)
- GitHub Pages o Cloudflare Pages
Poi si apre l'indirizzo dal telefono: su Android compare "Installa Jill", su iPhone si usa Condividi → "Aggiungi a Home".
