# Hydro Squad

Een mobiel browserspel: vorm een brandweerploeg, kies de beste poorten en blus vijftig levels vol vuurmonsters, met vijf werelden en vijf grote eindbazen. Daarna gaat het eindeloos door.

**[Speel het spel](https://aosolutions58.github.io/hydrosquad/)** of via de [oude link](https://aosolutions58.github.io/spuitgasten/) (het fijnst op je telefoon; je kunt het ook installeren en offline spelen)

<p><img src="docs/start.png" width="240" alt="Startscherm"> <img src="docs/gevecht.png" width="240" alt="Gevecht"> <img src="docs/baas.png" width="240" alt="Eindbaas"></p>

Sleep met één vinger naar links en rechts. Spuiten en lopen gaan vanzelf. Op een computer werken de pijltjestoetsen ook.

## Lokaal starten
```bash
npm install
npm run dev
```
Open daarna het adres dat in beeld verschijnt.

## Voor ontwikkelaars
| Opdracht | Wat het doet |
|---|---|
| `npm run build` | controleert de types en bouwt naar `dist/` |
| `npm run preview` | toont de build op `http://localhost:4173/spuitgasten/` |
| `npm run levels` | bouwt en balanceert `src/data/levels.json` uit `src/data/blueprints.ts` |
| `npm run balance` | laat bots de hele campagne spelen en controleert elk level |
| `npm run shots` / `npm run smoke` | schermafbeeldingen en een speeltest (Playwright nodig, preview moet draaien) |

- `src/config.ts`: alle balanswaarden
- `src/i18n/nl.ts`: alle teksten
- `src/sim/`: spelregels zonder beeld, `src/render/`: 3D, `src/platform/`: opslag, geluid, trillen, reclame, aankopen
- [Naar Android](docs/ANDROID.md) · [Voortgang](PROGRESS.md) · [Credits](CREDITS.md)
