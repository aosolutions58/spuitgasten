# Voortgang

- [x] Eigen lettertype, iconen, modellen, geluid en muziek in code
- [x] Spellogica los van beeld, vaste tijdstap, bot en balanstools
- [x] 50 levels als data (`src/data/levels.json`), eindeloze levels daarna
- [x] Vijf werelden met eigen decor, vijand of hindernis en grote eindbaas
- [x] Upgrades, levelkaart, sterren, bewaren, pauze, terugknop, PWA en offline
- [x] Schermafbeeldingen nagekeken op 390x844 en 360x740, plus tablet en liggend
- [x] Botcampagne: geen level loopt vast of is onmogelijk
- [x] GitHub Pages staat aan (bron: GitHub Actions)
- [x] Online versie getest: `URL=https://aosolutions58.github.io/spuitgasten/ npm run smoke`

## Ideeën
- Testen op echte telefoons (beeldsnelheid, trillen, geluid)
- Engelse vertaling, Android-app (zie `docs/ANDROID.md`)

## Hartjes, meer afwisseling en mooier beeld

- Hartjes (`src/sim/hearts.ts`, waarden in `CFG.hearts`): 5 stuks, elke 20 minuten één erbij. Niet gehaald of halverwege stoppen kost er één; aanvullen kan met munten. Eén keer per poging doorgaan met de halve ploeg (`CFG.again`), dan komt het hartje terug.
- Filmpjes: de drie plekken (hartje erbij, doorgaan, winst keer twee) zitten klaar in `src/platform/ads.ts` en zijn verborgen zolang `available` uit staat. Uitproberen met `?reclame=test`.
- Afwisseling: bewoners redden, muntsporen, wegversperringen, schuivende karren, vijf soorten slotgolven, zes kleine bazen met eigen beweging en aanval, vuurgolf-aanval, vier sferen (licht en weer) per wereld en herkenningspunten langs de weg.
- Beeld: ploeg met verschillende helmen, levelaankondiging, complimenten bij goede reeksen, gebroken hart, slingers bij winst.
- Snelheid: decor in de verte is eenvoudiger; zwaarste gemeten scène van 241 duizend naar 204 duizend driehoeken, 31 tot 37 tekenopdrachten, geen nieuwe shaders tijdens het spelen.
- Alle 50 levels opnieuw afgestemd; de bots halen level 1 tot en met 80 en stilstaan wint nergens.

## Sneller, spannender begin, rustiger kleuren

- Looptempo 14 → 18 m/s bij gelijke afstand tussen de poorten, kortere levels en kortere overgangen.
- Vuurkanon (`spuwer`): schiet vanaf level 1, nooit vlak voor een poort. Bewegende poorten vanaf level 1, wisselende poorten vanaf level 2, versperringen en karren vanaf level 3 en 4.
- Decor, lucht en mist minder fel (`CALM` en `zacht()` in `worlds.ts`); de ploeg weer helemaal rood.
- Nieuwe actiemuziek in mineur en steviger geluidseffecten (`audio.ts`), nagemeten met `node tools/geluid.mjs`.
- Eindeloze levels iets lichter door het hogere tempo; botcampagne tot level 80 in orde.

## Echte muzieknummers

- `tools/muziek.py` (Python met numpy, plus ffmpeg) maakt eigen nummers: `start`, `straat` (funk), `nacht` (trap) en `turbo` (elektro), de laatste drie ook als zwaardere `-baas`-versie. Uitvoer in `public/muziek`, samen 2,7 MB, ook offline.
- Per wereld twee passende nummers om en om, grote bazen altijd `turbo` (`nummerVan` in `audio.ts`); bij een baas loopt het nummer in de maat over in de zware versie.
- Mix afgesteld op telefoonspeakers; sterkte na te meten met `node tools/geluid.mjs`.

## Hydro Squad: nieuwe naam en drie talen

- Het spel heet nu **Hydro Squad**. De repo, de link, de opslagsleutel (`spuitgasten.v1`) en het lettertypebestand houden bewust de oude naam: gedeelde links en voortgang blijven zo werken.
- Nederlands, Engels en Turks (`src/i18n`). De taal volgt het toestel; onbekende talen krijgen Engels. Uitproberen kan met `?taal=tr`.
- Lettertype en letterkaart uitgebreid met Turkse letters. `node tools/talen.mjs` controleert in elke taal of alle tekst past.
- Nog te doen: de Turkse teksten laten nalezen door iemand die goed Turks spreekt.

## Laadscherm

- Brandende stad, de ploeg, het logo Hydro Squad en klein onderin het logo van aosolutions. Staat rechtstreeks in `index.html`, dus direct zichtbaar; alleen transform en opacity bewegen. Speelt minstens 2 seconden terwijl het spel laadt; daarna blust een watergolf alles (`src/main.ts`).
- De ploeg is een plaatje van de echte 3D-modellen: `node tools/ploegplaatje.mjs`.
- Met `?test` wordt het overgeslagen. Beeldjes maken: `node tools/laadscherm.mjs`.

## Tweede link

- De repo `aosolutions58/hydrosquad` bouwt deze code met `BASE=/hydrosquad/` en zet hem op https://aosolutions58.github.io/hydrosquad/. Dat gebeurt elke dag vanzelf; na een nieuwe versie direct via `gh workflow run pages.yml -R aosolutions58/hydrosquad --ref main`.
- Beide links delen dezelfde opslag in de browser, dus ook de voortgang. De offline-cache is per link apart (`vite.config.ts`).
