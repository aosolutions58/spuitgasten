/** Nederlandse teksten; dit bestand bepaalt welke teksten er zijn. Nieuwe taal: kopieer en.ts, vertaal en voeg toe in index.ts. */
export const nl = {
  'app.title': 'Hydro Squad', 'app.top': 'HYDRO', 'app.bottom': 'SQUAD',
  'home.play': 'Speel', 'home.level': 'Level {n}', 'home.boss': 'Eindbaas', 'home.map': 'Levels', 'home.max': 'Max',
  'up.crew': 'Ploeg', 'up.power': 'Druk', 'up.rate': 'Pomp', 'up.lvl': 'Lv {n}',
  'gate.rate': 'POMP', 'gate.power': 'DRUK', 'item.hydrant': 'BRANDKRAAN!', 'item.drone': 'BLUSDRONE!',
  'world.1': 'Zonnestad', 'world.2': 'De haven', 'world.3': 'Sneeuwdorp', 'world.4': 'Het vuurbos', 'world.5': 'Nachtfabriek', 'world.endless': 'Eindeloos',
  'boss.1': 'Brulgebouw', 'boss.2': 'Kapitein Vlam', 'boss.3': 'Smeltman', 'boss.4': 'Vuureik', 'boss.5': 'Baas Hoogoven', 'mini.1': 'Vuurkoning', 'mini.2': 'Gasbulder', 'mini.3': 'Rookrubber', 'mini.4': 'Barbebaas', 'mini.5': 'Graaf Kaars', 'mini.6': 'Draakvlam',
  'map.title': 'Levels', 'map.locked': 'Speel eerst level 50 uit',
  'pause.title': 'Pauze', 'pause.resume': 'Verder', 'pause.restart': 'Opnieuw', 'pause.quit': 'Stoppen',
  'win.title': 'Geblust!', 'win.boss': 'Baas geblust!', 'win.crew': 'Ploeg over', 'win.next': 'Volgende', 'win.home': 'Naar start',
  'lose.title': 'Net niet!', 'lose.text': 'Je kwam tot {n}%', 'lose.boss': 'Baas nog {n}%', 'lose.retry': 'Opnieuw', 'lose.home': 'Upgraden',
  'lose.on': 'Verder', 'lose.onsub': 'met halve ploeg',
  'hearts.title': 'Hartjes', 'hearts.full': 'Alle hartjes vol!', 'hearts.next': 'Volgend hartje over {t}', 'hearts.about': 'Level niet gehaald? Dat kost een hartje. Halverwege stoppen ook.', 'hearts.fill': 'Vul aan', 'hearts.film': 'Filmpje', 'hearts.ok': 'Oké',
  'leave.title': 'Zeker weten?', 'leave.text': 'Dit kost een hartje', 'leave.stop': 'Stoppen', 'leave.again': 'Opnieuw', 'leave.on': 'Verder spelen',
  'win.double': 'Winst ×2', 'praise.0': 'Lekker bezig!', 'praise.1': 'Geweldig!', 'praise.2': 'Onstuitbaar!',
  'tip.2': 'Blus de vuurkanonnen!', 'tip.3': 'Ontwijk de versperring!', 'tip.4': 'Pas op voor de kar!', 'tip.boss': 'Eindbaas!',
  'a11y.hearts': 'Hartjes: {n}', 'a11y.sound': 'Geluid', 'a11y.pause': 'Pauze', 'a11y.back': 'Terug', 'a11y.close': 'Sluiten', 'a11y.stars': '{n} sterren',
  'error.webgl': 'Dit toestel kan het spel helaas niet tonen (WebGL ontbreekt).',
};
export type TextKey = keyof typeof nl;
export type Texts = Record<TextKey, string>;
