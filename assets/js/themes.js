/* PV Collection: what a coin or note shows. Each row: key: [icon, name].
   The stored value is the key plus "-theme". Add a row to add a theme. */
(function (PVC) {
  'use strict';
  PVC.THEME_GROUPS = {
    'Animals and plants': { animal: ['🦁', 'Animals'], bird: ['🦅', 'Birds'], aquatic: ['🐠', 'Aquatic'], insect: ['🦋', 'Insects'], reptile: ['🦎', 'Reptiles'], dinosaur: ['🦕', 'Dinosaurs'],
      'horse': ['🐎', 'Horses'], 'elephant': ['🐘', 'Elephants'], conservation: ['🐼', 'Conservation'], flora: ['🌻', 'Flora'], tree: ['🌳', 'Trees'], fruit: ['🍇', 'Fruit'] },
    'Land and sky': { nature: ['🌿', 'Nature'], mountain: ['⛰️', 'Mountains'], river: ['🏞️', 'Rivers and falls'], island: ['🏝️', 'Islands and beaches'], volcano: ['🌋', 'Volcanoes'], desert: ['🏜️', 'Deserts'], polar: ['🧊', 'Polar'], map: ['🗺️', 'Maps'], space: ['🚀', 'Space'], zodiac: ['♈', 'Zodiac'] },
    'People': { person: ['👤', 'People'], royalty: ['👑', 'Royalty'], leader: ['🎙️', 'Leaders'], women: ['👩', 'Women'], children: ['🧒', 'Children'], explorer: ['🧭', 'Explorers'], freedom: ['✊', 'Freedom fighters'], costume: ['👘', 'Traditional dress'] },
    'Places and buildings': { building: ['🏛️', 'Buildings'], monument: ['🗿', 'Monuments'], castle: ['🏰', 'Castles and forts'], bridge: ['🌉', 'Bridges'], tower: ['🗼', 'Towers'], city: ['🏙️', 'Cities'], village: ['🛖', 'Village life'], heritage: ['🏯', 'World heritage'] },
    'Culture': { history: ['📜', 'History'], art: ['🎨', 'Art'], music: ['🎵', 'Music'], dance: ['💃', 'Dance'], literature: ['📚', 'Literature'], cinema: ['🎬', 'Film and theatre'], festival: ['🎉', 'Festivals'], religion: ['🛐', 'Religion'], mythology: ['🐉', 'Mythology'], craft: ['🏺', 'Crafts'], archaeology: ['🏺', 'Archaeology'], sports: ['🏅', 'Sports'], olympics: ['🥇', 'Olympics'], football: ['⚽', 'Football'] },
    'Work and progress': { agriculture: ['🌾', 'Farming and FAO'], fishing: ['🎣', 'Fishing'], industry: ['🏭', 'Industry'], mining: ['⛏️', 'Mining'], energy: ['⚡', 'Energy'], trade: ['⚖️', 'Trade'], science: ['🧬', 'Science'], technology: ['💻', 'Technology'], education: ['🎓', 'Education'], medicine: ['🩺', 'Medicine'] },
    'Transport': { transport: ['🚆', 'Transport'], ship: ['⛵', 'Ships and boats'], aircraft: ['✈️', 'Aircraft'], railway: ['🚂', 'Railways'], road: ['🚗', 'Road vehicles'] },
    'Symbols and issue': { arms: ['🛡️', 'Coat of arms'], flag: ['🚩', 'Flags'], star: ['⭐', 'Stars and emblems'], pattern: ['💠', 'Patterns'], commemorative: ['🎗️', 'Commemorative'], independence: ['🗽', 'Independence'], peace: ['🕊️', 'Peace'], unity: ['🤝', 'Unity'], military: ['🎖️', 'Military'], wartime: ['🪖', 'Wartime issue'], inflation: ['📈', 'High inflation'], fantasy: ['🎭', 'Fantasy issue'] }
  };
  PVC.THEME_GROUPS.Culture.archaeology[0] = '🔎';

  const ALL = {};
  Object.values(PVC.THEME_GROUPS).forEach(g => Object.entries(g).forEach(([k, v]) => { ALL[k + '-theme'] = { icon: v[0], name: v[1] }; }));
  PVC.themeKeys = () => Object.keys(ALL);
  /** Icon and name. A theme you made up yourself gets a tag icon and its name from the key. */
  PVC.theme = key => ALL[key] || { icon: '🏷️', name: String(key).replace(/-theme$/, '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()) };
  PVC.themeKeyFor = text => {
    const n = PVC.norm(text), known = Object.keys(ALL).find(k => PVC.norm(ALL[k].name) === n || k === PVC.slug(text) + '-theme');
    return known || (PVC.slug(text) ? PVC.slug(text).replace(/-theme$/, '') + '-theme' : '');
  };
})(window.PVCollection);
