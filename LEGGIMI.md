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
- **Oggi e domani**: previsioni per due giorni, con suggerimenti sulle ore (es. "Piove dalle 17"). Apertura rapida con `?oggi` e `?domani`.
- **"Non ce l'ho"**: sostituisce solo quel capo e se ne ricorda; i capi tolti si possono ripristinare.
- **Preferiti e condivisione**: fino a 30 look salvati sul telefono. Si salvano i dati, non l'immagine:
  se cambia il catalogo in `js/look.js` un vecchio preferito può apparire diverso.
- **Più occasioni**: anche Colloquio, Viaggio e Funerale. Capi e tessuti seguono temperatura e pioggia.

## ⚠️ Meteo e lancio commerciale
L'API gratuita di Open-Meteo è consentita **solo per uso non commerciale**: le condizioni escludono
esplicitamente app con abbonamenti o pubblicità (open-meteo.com/en/terms). Va bene per prove e beta privata.
Prima del lancio sul mercato serve un piano a pagamento (open-meteo.com/en/pricing: Standard 1M chiamate/mese,
Professional 5M; il prezzo va verificato sulla pagina). Con la chiave basta impostare `WX_KEY` in `js/meteo.js`:
l'app passa da sola all'indirizzo `customer-api.open-meteo.com`, il resto non cambia.
Anche la ricerca città passa a `customer-geocoding-api.open-meteo.com`: indirizzo da verificare quando si attiva il piano.

## File
- `index.html`, `css/style.css`, `js/app.js` – la pagina e l'interfaccia
- `js/look.js` – catalogo di capi e colori, composizione dei look, comprensione delle frasi, disegni
- `js/meteo.js` – previsioni Open-Meteo (qui c'è `WX_KEY`)
- `manifest.webmanifest` – nome, colori, icone per l'installazione
- `sw.js` – service worker (**cambiare `VERSION` a ogni rilascio**, anche se cambia solo il CSS: altrimenti chi ha già l'app non riceve l'aggiornamento)
- `icons/` – icone 192, 512, maskable 512, apple-touch 180

## Test
- `node --test tests/*.test.js` – look e meteo
- `node tests/e2e.js` – app completa nel browser (serve Playwright; il meteo è simulato)

## Come metterla online
Serve un hosting **HTTPS** (posizione e installazione non funzionano su http o aprendo il file dal disco).
Basta caricare la cartella così com'è su uno di questi:
- Netlify Drop (trascina la cartella su app.netlify.com/drop)
- GitHub Pages o Cloudflare Pages
Poi si apre l'indirizzo dal telefono: su Android compare "Installa Jill", su iPhone si usa Condividi → "Aggiungi a Home".
