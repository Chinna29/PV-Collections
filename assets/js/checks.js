/* PV Collection: finds and fixes entries whose country, continent, description or photo needs attention. */
(function (PVC) {
  'use strict';

  /** What the country and continent of an entry should be, or null if they are fine. */
  PVC.countryFix = function (item) {
    if (item.countryAsTyped) return null;
    const r = PVC.resolveCountry(item.country);
    if (r.how === 'unknown' || r.how === 'existing') return null;
    const info = PVC.countryInfo(r.name);
    // Countries that span two continents keep the one you chose.
    const continent = info.continent && !(info.either && item.continent) ? info.continent : item.continent;
    return r.name === item.country && continent === item.continent ? null : { country: r.name, continent };
  };

  /** Change country and continent, and swap the matching tags. */
  PVC.applyCountry = function (item, country, continent) {
    const old = s => [PVC.slug(s), String(s || '').toLowerCase().replace(/\s+/g, '-')];
    const drop = new Set([...old(item.country), ...old(item.continent)]);
    item.tags = [...new Set([...(item.tags || []).filter(t => !drop.has(t)), PVC.slug(country), PVC.slug(continent)])].filter(Boolean);
    item.country = country;
    item.continent = continent;
  };

  PVC.audit = function () {
    const items = PVC.getItems(), byId = new Map(), byPhoto = new Map();
    const out = { country: [], unknown: [], describe: [], noText: [], ids: [], photos: [] };
    items.forEach(item => {
      const fix = PVC.countryFix(item);
      if (fix) out.country.push({ item, ...fix });
      else if (!item.countryAsTyped && !PVC.countryInfo(item.country)) out.unknown.push({ item });
      if (!item.description) {
        const text = PVC.generalDescription(fix ? fix.country : item.country, item);
        (text ? out.describe : out.noText).push({ item, text });
      }
      if (byId.has(item.id)) out.ids.push({ item }); else byId.set(item.id, item);
      const p = PVC.primaryImage(item);
      if (p && byPhoto.has(p)) out.photos.push({ item, other: byPhoto.get(p) }); else if (p) byPhoto.set(p, item);
    });
    return out;
  };

  /** An id no other entry uses, whose photo file names are free too. */
  PVC.freeId = function (base, except) {
    const taken = new Set();
    PVC.getItems().forEach(i => { if (i !== except) { taken.add(i.id); PVC.photosOf(i).forEach(p => taken.add(p.url.split('/').pop().replace(/\.\w+$/, ''))); } });
    const free = id => !taken.has(id) && !taken.has(id + '_back');
    if (free(base)) return base;
    let n = 2;
    while (!free(`${base}_${n}`)) n++;
    return `${base}_${n}`;
  };
})(window.PVCollection);
