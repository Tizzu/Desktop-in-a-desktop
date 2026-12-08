# Chrome Web Store listing (to paste into the developer dashboard)

Upload `.output/desktop-in-a-desktop-<version>-chrome.zip`, built with `npm run zip:store` (no `key` in the manifest).

## Store listing

**Name:** Desktop in a Desktop

**Summary (max 132 chars):** A free-form desk of widgets for your new tab: notes, timers, trackers and more. Everything stays on your computer.

**Category:** Productivity  **Language:** English, Italian (the manifest has `_locales/en` and `_locales/it`; the long Italian description goes in the console)

**Description:**

Turn your new tab into a desk you arrange yourself.

Drag tools from the drawer bar at the top and drop them anywhere on the desk. There are plenty to choose from, in seven categories, and you decide which ones show up.

• Notes – sticky notes (with drawing), a markdown notebook, to-do lists (and reusable checklists), flashcards, a journal, a board with columns or a priority matrix, and more for everything you want to keep in sight
• Time – clocks, timers, a focus timer with phases of your own length, calendar, a world clock with a meeting planner, repeating countdowns, reminders that notify you, and an agenda
• Numbers – calculators (scientific, programmer, percentages and tips), a table, converters, trackers and budgets, and small generators
• Wellbeing – habits, workouts, breathing, mood, sleep and gentle tools to look after yourself
• Links & images – quick links, search, pictures and colours
• Layout – labels and containers
• Fun – dice, games and ambient sounds for the breaks in between

Make it yours
• Several spaces, like tabs, each with its own set
• Snap tools together by their edges and move them as one
• Containers hold other tools and can be closed to a single bar
• Calm bell sounds when timers end
• Pin widgets in place, tilt them by hand, and give each space its own options
• Widget visibility: hide a whole category, or just the single widgets you never use
• Privacy mode: blur the whole page with one key
• Throw things around with momentum, optional playful tilt
• Five colour themes (or follow your system accent), English and Italian
• Export and import everything as a file or as a copy-paste text

Private by design: no account, no cloud, no analytics, no network access. Your data lives in your browser profile only. Free and open source (MIT): https://github.com/Tizzu/Desktop-in-a-desktop

**Descrizione (italiano):**

Trasforma la nuova scheda in una scrivania che disponi come vuoi.

Trascina gli strumenti dalla barra in alto e lasciali dove preferisci. Ce ne sono tanti, in sette categorie, e scegli tu quali mostrare.

• Note – note adesive (anche da disegnare), taccuino in markdown, liste di cose da fare (anche riutilizzabili), flashcard, diario, bacheca a colonne o a matrice delle priorità, e altro per tutto ciò che vuoi tenere sott'occhio
• Tempo – orologi, timer, timer di concentrazione con fasi di durata a tua scelta, calendario, orologio mondiale con pianificatore di riunioni, conti alla rovescia che si ripetono, promemoria con notifica e agenda
• Numeri – calcolatrici (scientifica, programmatore, percentuali e mance), tabella, convertitori, tracker e budget, piccoli generatori
• Benessere – abitudini, allenamento, respirazione, umore, sonno e strumenti gentili per prenderti cura di te
• Link e immagini – link rapidi, ricerca, immagini e colori
• Disposizione – etichette e contenitori
• Svago – dadi, giochi e suoni d'ambiente per le pause

Rendila tua
• Più spazi, come schede, ciascuno con i suoi widget e le sue opzioni
• Widget che si agganciano e si muovono insieme, contenitori che si chiudono in una barra
• Visibilità widget: nascondi una categoria intera o solo i singoli widget che non usi
• Widget che si fissano o si inclinano a mano, lancio con inerzia
• Modalità privacy: sfoca tutta la pagina con un tasto
• Cinque temi di colore (o l'accento del sistema), interfaccia in italiano e in inglese
• Esporta e importa tutto come file o come testo da incollare
• Annulla e ripeti, cestino dei widget tolti, tavolozza dei comandi per cercare e aggiungere

Privata per costruzione: nessun account, nessun cloud, nessuna analisi, nessun accesso alla rete. I dati restano nel profilo del tuo browser. Gratuita e open source (MIT): https://github.com/Tizzu/Desktop-in-a-desktop

## Privacy tab

**Single purpose:** Replace the new tab page with a customisable desk of widgets (notes, timers, trackers, etc.).

**Permission justifications**
- `storage`: saves the user's spaces, widgets and settings locally, and the chosen language for notifications.
- `alarms`: schedules timers and reminders so they ring even if the new tab page is closed.
- `notifications`: shows the notification when a timer or reminder goes off.
- `search`: the search widget runs the user's query with the browser's default search engine.

**Host permissions:** none. **Remote code:** no (all code is in the package). 

**Data usage:** does not collect or transmit any user data. Certify the three limited-use statements (no selling, no unrelated use, no creditworthiness use).

**Privacy policy URL:** https://github.com/Tizzu/Desktop-in-a-desktop/blob/main/PRIVACY.md

## Assets

- Store icon 128×128: `store/icon-128.png` (same as the package icon, `public/icon/128.png`).
- Marquee promo tile 1400×560: `store/promo-marquee-1400x560.jpg`.
- Screenshots 1280×800: `store/screenshots/`.
- Small promo tile 440×280: `store/promo-small-440x280.jpg`.

## Notes

- The Store assigns its own extension ID, so a Store install does not share data with a build loaded from GitHub or from source (different ID). Use Settings → Export / Import to move data between them.
- After the first upload, new versions: bump `version`, `npm run zip:store`, upload the zip as a new package.
