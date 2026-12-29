/** Alle Nederlandse teksten. Voor Engels: kopieer dit bestand naar en.ts en vertaal de waarden. */
export const nl = {
  'app.title': 'Spuitgasten', 'app.top': 'SPUIT', 'app.bottom': 'GASTEN',
  'home.play': 'Speel', 'home.level': 'Level {n}', 'home.boss': 'Eindbaas', 'home.map': 'Levels', 'home.max': 'Max',
  'up.crew': 'Ploeg', 'up.power': 'Druk', 'up.rate': 'Pomp', 'up.lvl': 'Lv {n}',
  'gate.rate': 'POMP', 'gate.power': 'DRUK', 'item.hydrant': 'BRANDKRAAN!', 'item.drone': 'BLUSDRONE!',
  'world.1': 'Zonnestad', 'world.2': 'De haven', 'world.3': 'Sneeuwdorp', 'world.4': 'Het vuurbos', 'world.5': 'Nachtfabriek', 'world.endless': 'Eindeloos',
  'boss.1': 'Brulgebouw', 'boss.2': 'Kapitein Vlam', 'boss.3': 'Smeltman', 'boss.4': 'Vuureik', 'boss.5': 'Baas Hoogoven', 'boss.mini': 'Vuurkoning',
  'map.title': 'Levels', 'map.locked': 'Speel eerst level 50 uit',
  'pause.title': 'Pauze', 'pause.resume': 'Verder', 'pause.restart': 'Opnieuw', 'pause.quit': 'Stoppen',
  'win.title': 'Geblust!', 'win.boss': 'Baas geblust!', 'win.crew': 'Ploeg over', 'win.next': 'Volgende', 'win.home': 'Naar start',
  'lose.title': 'Net niet!', 'lose.text': 'Je kwam tot {n}%', 'lose.boss': 'Baas nog {n}%', 'lose.retry': 'Opnieuw', 'lose.home': 'Upgraden',
  'a11y.sound': 'Geluid', 'a11y.pause': 'Pauze', 'a11y.back': 'Terug', 'a11y.close': 'Sluiten', 'a11y.stars': '{n} sterren',
  'error.webgl': 'Dit toestel kan het spel helaas niet tonen (WebGL ontbreekt).',
};
export type TextKey = keyof typeof nl;
