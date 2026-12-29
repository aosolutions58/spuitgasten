# Van webspel naar Google Play

Er is nu bewust nog geen Android-build. Dit zijn de stappen als de webversie klaar is.

## Nodig
- Node 22, Android Studio (met SDK en JDK 21) en een Google Play Console-account.

## 1. Capacitor toevoegen
```bash
npm i @capacitor/core @capacitor/app @capacitor/haptics @capacitor/preferences @capacitor/status-bar @capacitor/splash-screen
npm i -D @capacitor/cli @capacitor/assets
npm i @capacitor/android
npx cap init "Hydro Squad" nl.jouwnaam.hydrosquad --web-dir dist
```
De app-id (`nl.jouwnaam.hydrosquad`) kun je na publicatie **niet** meer wijzigen.

## 2. Bouwen met relatieve paden
GitHub Pages gebruikt `/spuitgasten/`; in de app moet dat `./` zijn:
```bash
BASE=./ npm run build
npx cap add android      # alleen de eerste keer
npx cap sync android     # na elke nieuwe build
```
Sla in `src/main.ts` de service worker over als `Capacitor.isNativePlatform()` waar is: de bestanden zitten al in de app.

## 3. Platformmodules vervangen
| Bestand | Nu | Android |
|---|---|---|
| `src/platform/storage.ts` | localStorage | `@capacitor/preferences`. Die is asynchroon: laad één keer vóór `new Game()`, houd de gegevens in het geheugen en schrijf op de achtergrond weg |
| `src/platform/haptics.ts` | `navigator.vibrate` | `@capacitor/haptics` |
| `src/platform/audio.ts` | Web Audio | blijft werken in de WebView |
| `src/platform/app.ts` | `visibilitychange`, `popstate` | `App.addListener('appStateChange', …)` en `App.addListener('backButton', …)` |
| `src/platform/ads.ts` | leeg | bijvoorbeeld AdMob, inclusief toestemmingsscherm (AVG) |
| `src/platform/purchases.ts` | leeg | Google Play Billing |

De terugknop is voorbereid: `Game.back()` geeft `true` als het spel iets sloot of pauzeerde. Bij `false` (startscherm) roep je `App.exitApp()` aan.

## 4. Scherm en uiterlijk
- Zet in `AndroidManifest.xml` bij de activity `android:screenOrientation="portrait"`.
- Het spel gebruikt `env(safe-area-inset-*)` voor de notch. Controleer dit op een toestel met edge-to-edge en verberg de statusbalk met `@capacitor/status-bar`.
- Iconen en splash: zet een icoon van 1024x1024 en een splash van 2732x2732 in `assets/` en draai `npx capacitor-assets generate --android`. `tools/icons.mjs` kan het icoon groter tekenen.

## 5. Testen
```bash
npx cap run android
```
Test op minstens één goedkoop toestel: beeldsnelheid, terugknop, wegklikken en terugkomen, geluid, trillen, vliegtuigstand.

## 6. Ondertekende app-bundel (.aab)
1. `npx cap open android`
2. Verhoog `versionCode` en `versionName` in `android/app/build.gradle`.
3. Controleer dat `targetSdkVersion` voldoet aan de actuele eis van Google Play.
4. Kies **Build > Generate Signed App Bundle** en maak een upload-key.
5. Bewaar de keystore en wachtwoorden buiten de repo (`*.jks` en `keystore.properties` in `.gitignore`) en maak een back-up.
6. Het resultaat staat in `android/app/release/app-release.aab`.

## 7. Google Play
- Maak de app aan, zet Play App Signing aan en upload de `.aab` eerst naar **Interne test**.
- Nodig: icoon 512x512, banner 1024x500, minstens 2 schermafbeeldingen, beschrijving, privacybeleid, gegevensveiligheid, leeftijdsclassificatie en doelgroep.
- Richt je je ook op kinderen, dan gelden de strengere regels voor gezinnen, vooral voor reclame.
- Nieuwe persoonlijke accounts moeten meestal eerst een gesloten test met testers doen voordat productie opengaat. Bekijk de actuele eis in de Play Console.
