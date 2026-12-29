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
