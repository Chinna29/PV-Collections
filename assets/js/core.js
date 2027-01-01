/* PV Collection: what designs v3 to v6 have in common. Filtering, search, the address bar, lists and photos.
   Each design supplies only its own page and a draw() function. */
(function (PVC) {
  'use strict';
  const $ = id => document.getElementById(id), esc = PVC.esc;
  const BLANK = { view: '', q: '', continent: '', country: '', type: '', theme: '', colour: '', sort: '' };
  const C = PVC.core = { state: { ...BLANK }, items: [], sort: 'country' };

  // ── State in the address bar, so Back works and any view can be shared ──
  function read() { C.state = { ...BLANK }; new URLSearchParams(location.hash.slice(1)).forEach((v, k) => { if (k in BLANK) C.state[k] = v; }); }
  C.link = change => '#' + new URLSearchParams(Object.entries({ ...BLANK, ...change }).filter(([, v]) => v));
  C.go = function (change, { replace, stay } = {}) {
    Object.assign(C.state, change);
    history[replace ? 'replaceState' : 'pushState'](null, '', C.link(C.state));
    draw(); if (!stay) scrollTo(0, 0);
  };
  C.isHome = () => Object.keys(BLANK).every(k => !C.state[k] || k === 'sort');
  C.clear = () => C.go({ ...BLANK, view: C.state.view });

  // ── Filtering ───────────────────────────────────────────────
  let _q = null, _place = '', _words = [];
  function found(i) {
    if (_q !== C.state.q) {
      _q = C.state.q; _words = PVC.norm(_q).split(' ').filter(Boolean);
      const r = PVC.resolveCountry(_q); _place = ['alias', 'spelling', 'exact'].includes(r.how) ? r.name : '';
    }
    if (_place && i.country === _place) return true;
    const hay = i._hay || (i._hay = PVC.norm([i.title, i.country, i.continent, i.year, i.denomination, i.material, PVC.TYPES[PVC.typeOf(i)], i.description, ...(i.theme || []).map(t => PVC.theme(t).name), ...(i.tags || [])].join(' ')));
    return _words.every(w => hay.includes(w));
  }
  const TESTS = {
    continent: (i, v) => i.continent === v, country: (i, v) => i.country === v, theme: (i, v) => (i.theme || []).includes(v),
    type: (i, v) => v === 'note' ? i.type !== 'coin' : v === 'coin' ? i.type === 'coin' : PVC.typeOf(i) === v, q: i => found(i), colour: (i, v) => PVC.colourGroup(i) === v
  };
  const passes = (i, skip) => Object.keys(TESTS).every(k => k === skip || !C.state[k].trim() || TESTS[k](i, C.state[k]));
  C.SORTS = {
    country: ['Country A to Z', (a, b) => a.country.localeCompare(b.country) || (a.year || 9999) - (b.year || 9999)],
    recent: ['Recently added', (a, b) => (b.addedOn || '').localeCompare(a.addedOn || '')],
    old: ['Oldest first', (a, b) => (a.year || 9999) - (b.year || 9999)], new: ['Newest first', (a, b) => (b.year || 0) - (a.year || 0)]
  };
  C.list = () => C.items.filter(i => passes(i)).sort((C.SORTS[C.state.sort] || C.SORTS[C.sort])[1]);
  C.tally = (list, f) => list.reduce((n, i) => { [].concat(i[f] || []).forEach(v => { n[v] = (n[v] || 0) + 1; }); return n; }, {});
  C.places = () => new Set(C.items.map(i => i.country)).size;
  C.amounts = list => { const c = list.filter(i => i.type === 'coin').length, n = list.length - c; const k = new Set(list.map(i => i.country)).size; return ([n && PVC.plural(n, 'banknote'), c && PVC.plural(c, 'coin')].filter(Boolean).join(' and ') || 'Nothing here yet') + (k > 1 ? ` from ${k} countries` : ''); };

  /** Title, summary and text for whatever is being shown. */
  C.about = function (list) {
    const s = C.state, bits = [];
    if (s.theme) bits.push(PVC.theme(s.theme).name);
    if (s.type) bits.push({ coin: 'Coins', bimetal: 'Bimetal coins', note: 'Banknotes', paper: 'Paper notes', polymer: 'Polymer notes', hybrid: 'Hybrid notes' }[s.type]);
    const where = s.country || s.continent;
    const title = s.q.trim() ? `Results for “${s.q.trim()}”` : bits.length ? bits.join(', ') + (where ? ` from ${where}` : '') : where || (s.view === 'countries' ? 'Countries' : 'Everything');
    return { title, flag: s.country && !s.q ? PVC.flag(s.country) : '', sum: C.amounts(list), text: s.country && !s.q && !bits.length ? PVC.generalDescription(s.country) : '' };
  };

  // ── Drop-down filters ───────────────────────────────────────
  C.controls = function (box, keys) {
    const s = C.state;
    const options = {
      continent: () => count('continent', PVC.CONTINENTS.map(c => [c, c])),
      country: () => count('country', [...new Set(C.items.map(i => i.country))].sort((a, b) => a.localeCompare(b)).map(c => [c, c])),
      theme: () => count('theme', [...new Set(C.items.flatMap(i => i.theme || []))].map(k => [k, PVC.theme(k).icon + ' ' + PVC.theme(k).name, PVC.theme(k).name]).sort((a, b) => a[2].localeCompare(b[2]))),
      type: () => [['coin', 'All coins'], ['bimetal', 'Bimetal coins'], ['note', 'All banknotes'], ['paper', 'Paper notes'], ['polymer', 'Polymer notes'], ['hybrid', 'Hybrid notes']]
        .map(([v, t]) => [v, `${t} (${C.items.filter(i => passes(i, 'type') && TESTS.type(i, v)).length})`]),
      sort: () => Object.entries(C.SORTS).map(([k, v]) => [k, v[0]])
    };
    const NAME = { continent: ['Continent', 'All continents'], country: ['Country', 'All countries'], theme: ['Theme', 'All themes'], type: ['Type', 'Coins and notes'], sort: ['Sort by', ''] };
    const count = (k, rows) => { const n = C.tally(C.items.filter(i => passes(i, k)), k); return rows.filter(r => n[r[0]] || s[k] === r[0]).map(r => [r[0], `${r[1]} (${n[r[0]] || 0})`]); };
    const held = box.contains(document.activeElement) && document.activeElement.dataset.k;
    box.classList.add('controls');
    box.innerHTML = keys.map(k => `<label class="ctl"><span>${NAME[k][0]}</span><select data-k="${k}">${NAME[k][1] ? `<option value="">${NAME[k][1]}</option>` : ''}${options[k]().map(([v, t]) => `<option value="${esc(v)}"${(s[k] || (k === 'sort' ? C.sort : '')) === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')
      + (Object.keys(TESTS).some(k => s[k]) ? '<button type="button" class="btn ctl-clear">Clear filters</button>' : '');
    box.onchange = e => { const k = e.target.dataset.k; if (k) C.go({ [k]: e.target.value === C.sort && k === 'sort' ? '' : e.target.value, ...(k === 'continent' && { country: '' }), ...(C.isHome() && k !== 'sort' && { view: C.state.view }) }, { stay: true }); };
    const clear = box.querySelector('.ctl-clear'); if (clear) clear.onclick = C.clear;
    if (held) box.querySelector(`[data-k="${held}"]`)?.focus();
  };

  // ── Photos load only as they come near the screen ───────────
  const near = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target); PVC.showImage(e.target, [e.target._item.thumbnail, PVC.primaryImage(e.target._item)], e.target._item);
  }), { rootMargin: '600px' });
  C.photo = (img, item) => { img._item = item; near.observe(img); };

  // ── Lists ───────────────────────────────────────────────────
  C.grid = function (box, list, page = 48) {
    let shown = 0; box.className = 'grid'; box.innerHTML = '';
    const more = document.createElement('button'); more.type = 'button'; more.className = 'btn more'; more.textContent = 'Show more';
    const add = () => {
      more.remove();
      list.slice(shown, shown + page).forEach((i, n) => {
        const at = shown + n, b = document.createElement('button'); b.type = 'button'; b.className = `card card--${i.type === 'coin' ? 'coin' : 'note'}`;
        b.innerHTML = `<span class="card__mat"><img alt=""></span><span class="card__title">${esc(i.title)}</span><span class="card__line">${PVC.flag(i.country)}<span>${esc(i.country)}</span><span class="card__year">${i.year || 'Undated'}</span></span>`;
        const tone = PVC.tone(i); if (tone) b.style.setProperty('--tone', tone[2]);
        b.onclick = () => PVC.openViewer(list, at); C.photo(b.querySelector('.card__mat img'), i); box.append(b);
      });
      shown = Math.min(list.length, shown + page); if (shown < list.length) box.append(more);
    };
    more.onclick = () => { const next = box.children.length - 1; add(); box.children[next]?.focus({ preventScroll: true }); };
    if (list.length) add(); else { box.className = 'empty'; box.innerHTML = '<p>Nothing in the collection matches those choices.</p><button type="button" class="btn">Clear filters</button>'; box.querySelector('button').onclick = C.clear; }
  };
  C.countryGrid = function (box, list) {
    const by = new Map(); list.forEach(i => by.set(i.country, [...(by.get(i.country) || []), i]));
    box.className = 'grid grid--countries'; box.innerHTML = '';
    [...by.keys()].sort((a, b) => a.localeCompare(b)).forEach(c => {
      const a = document.createElement('a'), mine = by.get(c); a.className = 'place'; a.href = C.link({ country: c });
      const tone = PVC.tone(mine[0]); if (tone) a.style.setProperty('--tone', tone[2]);
      a.innerHTML = `<span class="place__pile">${mine.slice(0, 3).map(() => '<img alt="">').join('')}</span><span class="place__name">${PVC.flag(c)}${esc(c)}</span><span class="place__n">${PVC.plural(mine.length, 'item')}</span>`;
      a.querySelectorAll('.place__pile img').forEach((img, k) => C.photo(img, mine[k])); box.append(a);
    });
  };

  // ── Colours ─────────────────────────────────────────────────
  let tones = {};
  PVC.COLOURS = { red: ['Red', '#d8453e'], orange: ['Orange', '#ee8b3a'], gold: ['Gold', '#d5b04a'], green: ['Green', '#3f9f63'], blue: ['Blue', '#3a8fcf'], violet: ['Violet', '#7d5bd0'], pink: ['Pink', '#e0709e'], grey: ['Grey', '#9a9a9a'], coins: ['Coins', '#8a6a2a'] };
  PVC.tone = i => i.tone || tones[i.thumbnail] || null;
  PVC.colourGroup = i => {
    if (i.type === 'coin') return 'coins';
    const t = PVC.tone(i); if (!t || t[1] <= 4) return 'grey';
    const h = t[0]; return h < 15 || h >= 345 ? 'red' : h < 35 ? 'orange' : h < 65 ? 'gold' : h < 166 ? 'green' : h < 241 ? 'blue' : h < 301 ? 'violet' : 'pink';
  };

  // ── Start ───────────────────────────────────────────────────
  let draw = () => {};
  C.start = function (options) {
    document.addEventListener('DOMContentLoaded', async () => {
      try { localStorage.setItem('pvc2_gallery', location.pathname); } catch (e) { /* private mode */ }
      C.sort = options.sort || C.sort;
      if ($('theme')) PVC.bindTheme($('theme'));
      const [data, t] = await Promise.all([PVC.loadData(), fetch(PVC.BASE + 'data/tones.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))]);
      C.items = data.items; tones = t;
      if (PVC.loadFailed) { document.body.innerHTML = '<div class="failed"><h1>The collection did not load</h1><p>Start the site with Run.bat, then open http://localhost:8000. Opening index.html directly does not work.</p></div>'; return; }
      if (PVC.isLocal()) {
        // Only on your own computer: the admin link and a way to move between designs.
        if ($('admin-link')) { $('admin-link').href = PVC.BASE + 'admin.html'; $('admin-link').hidden = false; }
        const here = PVC.DESIGN;
        if (!PVC.SINGLE) document.body.insertAdjacentHTML('beforeend', `<nav class="designs" aria-label="Compare designs (only shown on your computer)"><span>Compare designs</span>${Object.keys(PVC.palette.DESIGNS).map(d => `<a href="../PV-Collections-${d}/index.html"${d === here ? ' aria-current="page"' : ''}>${d}</a>`).join('')}</nav>`);
      }
      const q = $('q');
      if (q) { let wait; q.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => C.go({ q: q.value, country: '', continent: '' }, { replace: true, stay: true }), 200); }); }
      draw = () => { if (q && document.activeElement !== q) q.value = C.state.q; document.body.classList.toggle('is-home', C.isHome()); options.draw(C.list()); };
      if (options.ready) options.ready();
      read(); draw(); PVC.openLinked();
      const again = () => { read(); draw(); scrollTo(0, 0); PVC.openLinked(); };
      addEventListener('popstate', again);
    });
  };
})(window.PVCollection);
