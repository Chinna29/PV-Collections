/* PV Collection: adding, editing and checking entries. */
(function (PVC) {
  'use strict';
  const $ = id => document.getElementById(id), esc = PVC.esc;
  const SESSION = 'pvc_admin_auth', HASH = 'pvc_admin_hash';   // shared with the original app, so your password carries over
  const DEFAULT_HASH = '2bcf817b9eb43327412bcc48ca82a1fca0af8f2aedcd22b2838079a3b32ef0f5';
  const MAX_PHOTOS = 4;

  let items = [];
  let editing = null;             // the entry being edited (the object itself, not its id)
  let photos = [];                // new File objects
  let tags = [];
  let themes = new Set();         // chosen themes
  let auto = {};                  // field -> text this page filled in; a field you typed in is never overwritten
  let asTyped = false;            // you chose to keep a spelling the list would correct
  let settled = '';               // last country that was looked up

  // ── Log in ──────────────────────────────────────────────────
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const isPassword = async s => await sha(s.trim()) === (localStorage.getItem(HASH) || DEFAULT_HASH);

  document.addEventListener('DOMContentLoaded', () => {
    if (sessionStorage.getItem(SESSION) === '1') return start();
    $('login').addEventListener('submit', async e => {
      e.preventDefault();
      if (await isPassword($('pw').value)) { sessionStorage.setItem(SESSION, '1'); start(); }
      else { $('login-error').textContent = 'That password is not right.'; $('pw').select(); }
    });
  });

  async function start() {
    $('gate').hidden = true; $('app').hidden = false;
    items = (await PVC.loadData()).items;
    await PVC.folder.restore();
    PVC.bindTheme($('theme'));
    $('continent').insertAdjacentHTML('beforeend', PVC.CONTINENTS.map(c => `<option>${c}</option>`).join(''));
    // Go back to whichever design you came from.
    try { const from = localStorage.getItem('pvc2_gallery'); if (from && !PVC.SINGLE) document.querySelectorAll('a[href="index.html"]').forEach(a => { a.href = from; }); } catch (e) { /* private mode */ }
    bind(); clearForm(); refresh(); renderPalettes();
    openTab(location.hash.slice(1) || 'add');
  }

  function openTab(name) {
    if (!$('t-' + name)) name = 'add';
    document.querySelectorAll('.page').forEach(p => { p.hidden = p.id !== 't-' + name; });
    $('tabs').querySelectorAll('button').forEach(b => b.dataset.t === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    history.replaceState(null, '', '#' + name);
    scrollTo(0, 0);
  }

  // ── Saving ──────────────────────────────────────────────────
  const payload = () => JSON.stringify({ meta: { title: 'PV Collection', description: 'A personal coin and currency collection spanning the world',
    lastUpdated: new Date().toLocaleDateString('en-CA'), version: '1.0.0' }, items: PVC.getItems() }, (k, v) => k.startsWith('_') ? undefined : v, 2) + '\n';

  /** Save everything. files = [{path, blob}]. Returns true if it reached the project folder. */
  async function save(files = []) {
    if (PVC.loadFailed) { toast('Not saved: the collection file did not load, and saving now would replace it.'); return false; }
    // Keep a draft first, so nothing is lost if the folder write fails.
    try { localStorage.setItem(PVC.DRAFT_KEY, payload()); PVC.hasDraft = true; }
    catch (e) { console.warn('Draft not kept', e); }
    for (const f of files) await PVC.imageStore.put(f.path, f.blob).catch(e => console.warn('Photo not kept', e));
    const done = PVC.folder.ready() && await flush(true);
    refresh();
    return done;
  }

  const pending = () => PVC.hasDraft || PVC.palette.unsaved();

  /** Write the colours, the draft and any waiting photos into the folder, then drop the browser copies. */
  async function flush(collection = PVC.hasDraft) {
    try {
      if (PVC.palette.unsaved()) { await PVC.folder.write('data/settings.json', PVC.palette.json()); PVC.palette.saved(); }
      if (!collection) return true;
      for (const { path, blob } of await PVC.imageStore.all()) { await PVC.folder.write(path, blob); await PVC.imageStore.delete(path); }
      await PVC.folder.write('data/collection.json', payload());
      localStorage.removeItem(PVC.DRAFT_KEY); PVC.hasDraft = false;
      return true;
    } catch (e) { toast('Could not write to the folder: ' + e.message + '. Your changes are kept in this browser.'); return false; }
  }

  function renderSave() {
    const f = PVC.folder, on = f.ready();
    $('save').dataset.state = PVC.loadFailed ? 'bad' : on && !pending() ? 'ok' : pending() ? 'wait' : '';
    $('save-text').textContent = PVC.loadFailed ? 'The collection did not load. Start the site with Run.bat and open http://localhost:8000/admin.html.'
      : on && !pending() ? `Saving to the folder "${f.name()}".`
      : pending() ? 'You have changes that are only in this browser. ' + (f.supported() ? 'Connect the project folder to save them.' : 'Download collection.json and put it in the data folder.')
      : f.supported() ? 'Connect the project folder and every change saves itself.' : 'This browser cannot save to a folder. Use Chrome or Edge, or download collection.json after making changes.';
    $('connect').hidden = !f.supported() || PVC.loadFailed || (on && !pending());
    $('connect').textContent = on ? 'Try saving again' : f.waiting() ? `Reconnect "${f.name()}"` : 'Connect project folder';
    $('download').hidden = PVC.loadFailed || on && !pending();
    $('discard').hidden = !pending();
  }

  // ── Country, continent and everything they fill in ──────────
  /** Fill a field only if it is empty or still holds what this page put there. */
  function fill(id, text) {
    const el = $(id);
    if (el.value && el.value !== auto[id]) return false;
    el.value = text; auto[id] = text;
    return !!text;
  }

  function settleCountry(force) {
    const typed = $('country').value.trim();
    if (!force && typed === settled) return;
    const r = asTyped ? { name: typed, how: 'existing' } : PVC.resolveCountry(typed);
    const note = $('country-note');
    note.innerHTML = '';
    $('country').value = settled = r.name;
    if (r.how === 'spelling' || (r.how === 'alias' && PVC.norm(typed) !== PVC.norm(r.name))) {
      note.innerHTML = `Changed from “${esc(typed)}”. <button type="button" class="link" id="undo-country">Keep what I typed</button>`;
      $('undo-country').addEventListener('click', () => { asTyped = true; $('country').value = typed; settleCountry(true); });
    } else if (r.name && r.how === 'unknown') {
      const near = PVC.suggestCountries(r.name.slice(0, 4), 3).map(c => c.name);
      note.textContent = `Not in the country list.${near.length ? ` Did you mean ${near.join(' or ')}?` : ''} You can still use it: choose the continent once and it is remembered.`;
    }
    const c = r.name && (PVC.continentFor(r.name) || asTyped && PVC.continentFor(PVC.resolveCountry(typed).name));
    if (r.name) { $('continent').value = c || ''; auto.continent = c || ''; }
    const info = PVC.countryInfo(r.name);
    $('continent-note').textContent = info && info.either ? 'Spans two continents. Your usual choice is filled in.' : '';
    if (c) error('continent', '');
    if (r.name) error('country', '');
    fillFromCountry();
  }

  function fillFromCountry() {
    const name = settled, mine = items.filter(i => i.country === name && i !== editing);
    // Description
    const all = name ? PVC.descriptionsFor(name, editing) : [];
    const best = all[0] && all[0].general ? all[0].text : '';
    // When editing, an existing entry is only filled once the country is changed or the box is empty.
    fill('description', best);
    const now = $('description').value;
    $('desc-note').textContent = !name ? '' : now && now === auto.description ? `Filled from your earlier ${name} entries. Edit it freely.`
      : !all.length ? `No earlier description for ${name}. What you write here fills in next time.`
      : !best && !now ? `Earlier ${name} descriptions are about one particular coin or note, so none was filled in.` : '';
    const others = all.filter(d => d.text !== now).slice(0, 4);
    $('desc-picks').innerHTML = others.length ? '<p>Use another one you wrote:</p>' + others.map((d, n) => `<button type="button" data-n="${n}">${esc(d.text.slice(0, 130))}${d.text.length > 130 ? '…' : ''}</button>`).join('') : '';
    $('desc-picks').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { $('description').value = auto.description = others[b.dataset.n].text; fillFromCountry(); }));
    // Suggestions for the other boxes
    $('denoms').innerHTML = [...new Set(mine.map(i => i.denomination).filter(d => /\D/.test(d || '')))].map(d => `<option value="${esc(d)}">`).join('');
    // What you already have, to catch doubles
    $('owned').innerHTML = !name ? '' : !mine.length ? `<p>Your first item from ${esc(name)}.</p>`
      : `<p>You have ${PVC.plural(mine.length, 'item')} from ${esc(name)}</p><ul>${mine.slice().sort((a, b) => (b.year || 0) - (a.year || 0)).map(i => `<li><img alt=""><span>${esc(i.title)}</span></li>`).join('')}</ul>`;
    $('owned').querySelectorAll('img').forEach((img, n) => { const i = mine.slice().sort((a, b) => (b.year || 0) - (a.year || 0))[n]; PVC.showImage(img, [i.thumbnail, PVC.primaryImage(i)], i); });
    suggestTitle();
  }

  function suggestTitle() {
    const parts = [settled, $('denomination').value.trim(), $('year').value];
    fill('title', settled && parts[1] ? parts.filter(Boolean).join(' ') : '');
    $('title-note').textContent = $('title').value && $('title').value === auto.title ? 'Suggested. Add the catalogue number if you have it.' : '';
  }
  function suggestMaterial() {
    const t = type();
    fill('material', { paper: 'Paper', polymer: 'Polymer', hybrid: 'Hybrid', bimetal: 'Bimetal' }[t] || '');
    $('materials').innerHTML = [...new Set(items.filter(i => PVC.typeOf(i) === t).map(i => i.material).filter(Boolean))].sort().map(m => `<option value="${esc(m)}">`).join('');
  }
  const type = () => $('type').value;

  function bindCountryBox() {
    const box = $('country'), list = $('country-list');
    let at = -1, names = [];
    const close = () => { list.hidden = true; box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-activedescendant'); at = -1; };
    const open = () => {
      names = PVC.suggestCountries(box.value, 8);
      if (!names.length) return close();
      list.innerHTML = names.map((c, n) => `<li role="option" id="co-${n}" aria-selected="false">${PVC.flag(c.name)}<span>${esc(c.name)}</span>${c.count ? `<em>${c.count} in collection</em>` : ''}</li>`).join('');
      list.hidden = false; box.setAttribute('aria-expanded', 'true'); at = -1;
    };
    const mark = n => { at = (n + names.length) % names.length; [...list.children].forEach((li, k) => li.setAttribute('aria-selected', k === at)); list.children[at].scrollIntoView({ block: 'nearest' }); box.setAttribute('aria-activedescendant', 'co-' + at); };
    const choose = n => { box.value = names[n].name; asTyped = false; close(); settleCountry(true); };
    box.addEventListener('focus', () => box.select());
    box.addEventListener('input', () => { asTyped = false; open(); });
    box.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) open(); if (names.length && !list.hidden) mark(at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!list.hidden && at >= 0) choose(at); else { close(); settleCountry(); } }
      else if (e.key === 'Escape') close();
    });
    list.addEventListener('mousedown', e => { e.preventDefault(); const li = e.target.closest('li'); if (li) choose([...list.children].indexOf(li)); });
    box.addEventListener('blur', () => { close(); settleCountry(); });
  }

  // ── Photos ──────────────────────────────────────────────────
  const isImage = f => (f.type || '').startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif|tiff?)$/i.test(f.name || '');
  function addPhotos(files) {
    const good = files.filter(isImage), room = MAX_PHOTOS - photos.length;
    photos = [...photos, ...good.slice(0, room)];
    const said = [];
    if (good.length > room) said.push(`Only ${MAX_PHOTOS} photos fit, so ${PVC.plural(good.length - room, 'photo was', 'photos were')} left out.`);
    if (files.length > good.length) said.push(`${PVC.plural(files.length - good.length, 'file is not an image', 'files are not images')}.`);
    $('photo-note').textContent = said.join(' ');
    renderPhotos();
  }
  function renderPhotos() {
    const box = $('shots'); box.innerHTML = '';
    const label = n => ['Front', 'Back'][n] || `View ${n + 1}`;
    if (!photos.length && editing) {
      PVC.photosOf(editing).forEach(p => { const f = document.createElement('figure'); f.innerHTML = `<img alt=""><figcaption>${esc(p.label)}</figcaption>`; PVC.showImage(f.querySelector('img'), [p.url], editing); box.append(f); });
      if (box.children.length) box.insertAdjacentHTML('beforeend', '<p class="hint">New photos replace all of these.</p>');
    }
    photos.forEach((file, n) => {
      const f = document.createElement('figure'), url = URL.createObjectURL(file);
      f.innerHTML = `<img alt="" src="${url}"><figcaption>${label(n)}</figcaption><div>${n ? '<button type="button" class="link" data-do="up">Move first</button>' : ''}<button type="button" class="link" data-do="off">Remove</button></div>`;
      f.querySelector('img').onload = () => URL.revokeObjectURL(url);
      f.addEventListener('click', e => { const d = e.target.dataset.do; if (!d) return; const [p] = photos.splice(n, 1); if (d === 'up') photos.unshift(p); renderPhotos(); });
      box.append(f);
    });
  }
  async function filesFromDrop(dt) {
    const entries = [...(dt.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    if (!entries.length) return [...dt.files];
    const out = [];
    const walk = en => new Promise(ok => en.isFile ? en.file(f => { out.push(f); ok(); }, ok)
      : en.createReader().readEntries(es => Promise.all(es.map(walk)).then(ok), ok));
    await Promise.all(entries.map(walk));
    return out;
  }
  /** Small copy for the gallery. Returns null when the browser cannot read the format (HEIC, for one). */
  async function shrink(file) {
    shrink.tone = undefined;
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 560 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
      shrink.tone = PVC.toneOf(c, c.width, c.height);
      return await new Promise(ok => c.toBlob(ok, 'image/jpeg', .8));
    } catch (e) { return null; }
  }

  // ── The form ────────────────────────────────────────────────
  const FIELDS = ['country', 'continent', 'denomination', 'year', 'material', 'title', 'description'];
  function error(id, text) { $('e-' + id).textContent = text; $(id)?.setAttribute('aria-invalid', !!text); }
  function clearErrors() { ['type', 'country', 'continent', 'title', 'year'].forEach(k => error(k, '')); }

  function clearForm(keep) {
    const kept = keep && { t: type(), c: settled, own: asTyped };
    editing = null; photos = []; tags = []; themes = new Set(); auto = {}; asTyped = false; settled = '';
    $('form').reset(); FIELDS.forEach(f => { $(f).value = ''; });
    $('tag').value = ''; $('photo-note').textContent = ''; $('country-note').textContent = '';
    $('form-title').textContent = 'Add an item'; $('submit').textContent = 'Add item'; $('clear').textContent = 'Clear form'; $('keep-wrap').hidden = false;
    clearErrors(); renderTags(); renderThemes(); renderPhotos();
    if (kept) {
      $('type').value = kept.t;
      $('country').value = kept.c; asTyped = kept.own; settleCountry(true); $('country-note').textContent = '';
      $('keep').checked = true;
    } else { $('keep').checked = keep !== false; fillFromCountry(); }
    suggestMaterial();
  }

  function edit(item) {
    clearForm();
    editing = item;
    $('type').value = PVC.typeOf(item);
    FIELDS.forEach(f => { $(f).value = item[f] ?? ''; });
    settled = item.country; asTyped = !!item.countryAsTyped;
    themes = new Set(item.theme || []);
    const made = new Set([...(item.theme || []), PVC.slug(item.country), PVC.slug(item.continent), 'coin', 'bimetal-coin', 'paper-currency', 'polymer-currency', 'hybrid-currency']);
    tags = (item.tags || []).filter(t => !made.has(t));
    $('form-title').textContent = 'Edit ' + item.title; $('submit').textContent = 'Save changes'; $('clear').textContent = 'Cancel'; $('keep-wrap').hidden = true;
    renderTags(); renderThemes(); renderPhotos(); fillFromCountry(); suggestMaterial();
    openTab('add');
  }

  function renderTags() {
    $('tags').innerHTML = tags.map(t => `<button type="button" data-t="${esc(t)}" aria-label="Remove tag ${esc(t)}">${esc(t)} ×</button>`).join('');
  }
  function takeTag() { const t = $('tag').value.trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, '-'); if (t && !tags.includes(t)) tags.push(t); $('tag').value = ''; renderTags(); }

  // ── Themes ──────────────────────────────────────────────────
  let more = false;
  /** Themes already used in the collection first, everything else in groups below. */
  function renderThemes() {
    const used = {}; items.forEach(i => (i.theme || []).forEach(t => { used[t] = (used[t] || 0) + 1; }));
    const box = k => { const t = PVC.theme(k); return `<label class="tick"><input type="checkbox" value="${esc(k)}"${themes.has(k) ? ' checked' : ''}><i></i><span class="emoji" aria-hidden="true">${t.icon}</span><span class="tick__name">${esc(t.name)}</span></label>`; };
    const first = [...new Set([...Object.keys(used).sort((a, b) => used[b] - used[a]), ...themes])];
    const groups = Object.entries(PVC.THEME_GROUPS).map(([g, list]) => [g, Object.keys(list).map(k => k + '-theme').filter(k => !first.includes(k))]).filter(g => g[1].length);
    $('theme-boxes').innerHTML = `<div class="ticks">${first.map(box).join('')}</div>
      <details${more ? ' open' : ''}><summary>All other themes (${groups.reduce((n, g) => n + g[1].length, 0)})</summary>${groups.map(([g, ks]) => `<div class="tickgroup"><h3>${g}</h3><div class="ticks">${ks.map(box).join('')}</div></div>`).join('')}</details>`;
    $('theme-boxes').querySelector('details').addEventListener('toggle', e => { if (!$('theme-find').value) more = e.target.open; });
    $('theme-find').value = ''; findTheme(); countThemes();
  }
  const countThemes = () => { $('theme-n').textContent = themes.size ? `${themes.size} chosen` : ''; };
  function findTheme() {
    const text = $('theme-find').value.trim(), q = PVC.norm(text), d = $('theme-boxes').querySelector('details');
    $('theme-boxes').querySelectorAll('.tick').forEach(l => { l.hidden = !!q && !PVC.norm(l.querySelector('.tick__name').textContent + ' ' + l.firstChild.value).includes(q); });
    $('theme-boxes').querySelectorAll('.tickgroup').forEach(g => { g.hidden = !g.querySelector('.tick:not([hidden])'); });
    d.open = q ? !!d.querySelector('.tick:not([hidden])') : more; d.hidden = !!q && !d.open;
    const key = PVC.themeKeyFor(text), exists = [...$('theme-boxes').querySelectorAll('input')].some(b => b.value === key);
    $('theme-add').hidden = !q || exists; $('theme-add').textContent = `Add “${text}”`;
  }
  /** Enter ticks the only match, or adds what you typed as a new theme. */
  function takeTheme() {
    const text = $('theme-find').value.trim(); if (!text) return;
    const seen = [...$('theme-boxes').querySelectorAll('.tick:not([hidden]) input')], key = PVC.themeKeyFor(text);
    const pick = seen.find(b => b.value === key) || (seen.length === 1 ? seen[0] : null);
    if (!pick && seen.length > 1) return;
    themes.add(pick ? pick.value : key); renderThemes(); $('theme-find').focus();
  }
  function bindThemes() {
    $('theme-boxes').addEventListener('change', e => { e.target.checked ? themes.add(e.target.value) : themes.delete(e.target.value); countThemes(); });
    $('theme-find').addEventListener('input', findTheme);
    $('theme-add').addEventListener('click', () => { themes.add(PVC.themeKeyFor($('theme-find').value)); renderThemes(); });
  }

  // ── Colours ─────────────────────────────────────────────────
  let design = PVC.SINGLE ? PVC.DESIGN : 'v2';
  function renderPalettes() {
    const P = PVC.palette, sets = P.presets(design);
    $('design').innerHTML = Object.entries(P.DESIGNS).map(([k, d]) => `<option value="${k}"${k === design ? ' selected' : ''}>${d.name}</option>`).join('');
    $('design-open').href = design === 'v2' ? 'index.html' : `../PV-Collections-${design}/index.html`;
    $('design-open').textContent = `Open ${P.DESIGNS[design].name}`;
    const css = (bg, ac) => Object.entries(P.shades(bg, ac)).map(([k, v]) => k === 'scheme' ? '' : `${k}:${v}`).join(';');
    const card = (mode, key, name, bg, ac, on) => `<label class="swatch"><input type="radio" name="pal-${mode}" value="${key}"${on ? ' checked' : ''}>
      <span class="swatch__page" style="${css(bg, ac)}"><b>Aa</b><span></span><em></em></span><span class="swatch__name">${name}</span></label>`;
    $('palettes').innerHTML = ['light', 'dark'].map(mode => {
      const now = P.get(mode, design), own = typeof now !== 'string', [bg, ac] = P.pair(mode, design);
      return `<fieldset class="palette" data-mode="${mode}"><legend>${mode === 'light' ? 'Light mode' : 'Dark mode'}</legend>
        <div class="swatches">${Object.entries(sets[mode]).map(([k, v]) => card(mode, k, ...v, now === k)).join('')}${card(mode, 'own', 'Your own', bg, ac, own)}</div>
        <div class="own"><label>Background <input type="color" data-k="background" value="${bg}"></label><label>Accent <input type="color" data-k="accent" value="${ac}"></label>
        <p class="note">Changing either one makes your own palette. Text is adjusted so it stays readable.</p></div></fieldset>`;
    }).join('');
  }
  let later;
  function bindPalettes() {
    const keep = () => { renderSave(); clearTimeout(later); later = setTimeout(async () => { if (PVC.folder.ready() && !PVC.loadFailed) { await flush(); renderSave(); } }, 500); };
    const show = (mode, value) => { PVC.palette.set(mode, value, design); if (design === PVC.DESIGN && document.documentElement.dataset.theme !== mode) PVC.palette.setMode(mode); keep(); };
    const own = f => ({ background: f.querySelector('[data-k=background]').value, accent: f.querySelector('[data-k=accent]').value });
    $('palettes').addEventListener('input', e => {
      if (e.target.type !== 'color') return;
      const f = e.target.closest('fieldset'), v = own(f);
      f.querySelector('[value=own]').checked = true;
      show(f.dataset.mode, v);
      const page = f.querySelector('[value=own]').nextElementSibling;
      Object.entries(PVC.palette.shades(v.background, v.accent)).forEach(([k, c]) => k !== 'scheme' && page.style.setProperty(k, c));
    });
    $('palettes').addEventListener('change', e => {
      if (e.target.type !== 'radio') return;
      const f = e.target.closest('fieldset'), mode = f.dataset.mode;
      if (e.target.value === 'own') return show(mode, own(f));
      show(mode, e.target.value);
      const [bg, ac] = PVC.palette.pair(mode, design);
      f.querySelector('[data-k=background]').value = bg; f.querySelector('[data-k=accent]').value = ac;
    });
    $('design').addEventListener('change', e => { design = e.target.value; renderPalettes(); });
    addEventListener('pvc-mode', () => { if (!$('palettes').contains(document.activeElement)) renderPalettes(); });
  }

  let busy = false;
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    settleCountry(); takeTag(); clearErrors();
    const v = Object.fromEntries(FIELDS.map(f => [f, $(f).value.trim()])), t = type();
    const year = v.year ? parseInt(v.year, 10) : null;
    if (!t) error('type', 'Choose the type of coin or note.');
    if (!v.country) error('country', 'Enter the country.');
    if (!v.continent) error('continent', 'Choose the continent.');
    if (!v.title) error('title', 'Enter a title.');
    if (v.year && !(year >= 1 && year <= 2099)) error('year', 'Enter a year up to 2099.');
    const bad = [...document.querySelectorAll('.problem')].find(p => p.id.startsWith('e-') && p.textContent);
    if (bad) { $(bad.id.slice(2)).focus(); return; }

    busy = true; $('submit').disabled = true;
    try {
      const old = editing, coin = PVC.isCoinType(t), dir = coin ? 'coins' : 'currency';
      const prefix = coin ? 'coin' : t === 'polymer' ? 'polymer' : 'note';
      const base = `${prefix}_${PVC.slug(v.country)}_${year || 'undated'}`;
      const id = old ? old.id : PVC.freeId(base);
      // New photos never land on a file another entry is using.
      const file = photos.length && old ? PVC.freeId(id, old) : id;
      const paths = photos.map((_, n) => `assets/images/${dir}/${file}${n === 0 ? '' : n === 1 ? '_back' : '_view' + (n + 1)}.jpg`);
      const files = photos.map((blob, n) => ({ path: paths[n], blob }));
      let thumb = paths[0], tone = old?.tone;
      if (photos.length) { const small = await shrink(photos[0]); tone = shrink.tone; if (small) { thumb = `assets/images/thumbs/${file}.jpg`; files.push({ path: thumb, blob: small }); } }

      const entry = {
        id, type: coin ? 'coin' : 'currency', subtype: t, title: v.title, country: v.country, continent: v.continent, year,
        denomination: v.denomination || undefined, material: v.material || undefined, description: v.description || undefined,
        tags: [...new Set([coin ? 'coin' : t + '-currency', t === 'bimetal' && 'bimetal-coin', ...themes, PVC.slug(v.country), PVC.slug(v.continent), ...tags])].filter(Boolean),
        theme: [...themes],
        image: photos.length ? paths[0] : old?.image, images: photos.length ? (paths.length > 1 ? paths : undefined) : old?.images,
        thumbnail: photos.length ? thumb : old?.thumbnail, tone,
        addedOn: old?.addedOn || new Date().toLocaleDateString('en-CA'),
        countryAsTyped: asTyped && PVC.resolveCountry(v.country).name !== v.country || old?.countryAsTyped && asTyped ? true : undefined
      };
      Object.keys(entry).forEach(k => entry[k] === undefined && delete entry[k]);
      if (old) items[items.indexOf(old)] = entry; else items.push(entry);
      const inFolder = await save(files);
      toast(`${old ? 'Saved' : 'Added'} ${entry.title}${inFolder ? '' : ', in this browser only'}.`, !inFolder && files.length && !PVC.folder.supported() ? ['Download photos', () => files.forEach(f => download(f.blob, f.path.split('/').pop()))] : null);
      const back = !!old; clearForm(old ? undefined : $('keep').checked);
      if (back) openTab('items'); else { scrollTo(0, 0); $('year').focus({ preventScroll: true }); }
    } finally { busy = false; $('submit').disabled = false; }
  }

  // ── All items ───────────────────────────────────────────────
  let shown = 60;
  function renderRows() {
    const words = PVC.norm($('find').value).split(' ').filter(Boolean), only = $('find-country').value;
    const list = items.filter(i => (!only || i.country === only) && words.every(w => PVC.norm([i.title, i.country, i.year, i.id].join(' ')).includes(w))).reverse();
    $('find-n').textContent = PVC.plural(list.length, 'item');
    $('rows').innerHTML = list.slice(0, shown).map((i, n) => `<tr><td><img alt=""></td><td>${esc(i.title)}</td><td><span class="at">${PVC.flag(i.country)}${esc(i.country)}</span></td><td>${i.year || 'Undated'}</td><td>${PVC.TYPES[PVC.typeOf(i)]}</td>
      <td class="acts"><button type="button" class="link" data-do="edit" data-n="${n}">Edit</button><button type="button" class="link" data-do="delete" data-n="${n}">Delete</button></td></tr>`).join('') || '<tr><td colspan="6">No items match.</td></tr>';
    $('rows').querySelectorAll('td:first-child > img').forEach((img, n) => PVC.showImage(img, [list[n].thumbnail, PVC.primaryImage(list[n])], list[n]));
    $('rows').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = list[b.dataset.n]; b.dataset.do === 'edit' ? edit(i) : remove(i); };
    $('more').hidden = list.length <= shown;
  }
  async function remove(item) {
    if (!await ask('Delete this item?', `${item.title} will be removed from the collection. Its photo files stay in the folder.`, 'Delete item')) return;
    const at = items.indexOf(item);
    items.splice(at, 1);
    if (editing === item) clearForm();
    await save();
    toast(`Deleted ${item.title}.`, ['Undo', async () => { items.splice(at, 0, item); await save(); toast(`Put back ${item.title}.`); }]);
  }

  // ── Checks ──────────────────────────────────────────────────
  function renderChecks() {
    const a = PVC.audit(), total = a.country.length + a.unknown.length + a.describe.length + a.ids.length + a.photos.length;
    $('checks-n').textContent = total || '';
    const block = (title, text, list, row, action) => !list.length ? '' : `<section class="check"><div class="check__head"><div><h2>${title}</h2><p>${text}</p></div>${action ? `<button type="button" class="btn" data-fix="${action[0]}">${action[1]}</button>` : ''}</div>
      <ul>${list.map((x, n) => `<li>${row(x)}<button type="button" class="link" data-key="${n}">Edit</button></li>`).join('')}</ul></section>`;
    const groups = [
      [a.country, block('Country or continent looks wrong', 'Spelling variants are merged and continents corrected.', a.country, x => `<span>${esc(x.item.title)}</span><span>${esc(x.item.country)}, ${esc(x.item.continent)}</span><span>becomes ${esc(x.country)}, ${esc(x.continent)}</span>`, ['country', `Fix all ${a.country.length}`])],
      [a.unknown, block('Not in the country list', 'Fine for fantasy issues. Otherwise check the spelling.', a.unknown, x => `<span>${esc(x.item.title)}</span><span>${esc(x.item.country)}, ${esc(x.item.continent)}</span>`)],
      [a.describe, block('Description can be filled in', 'These have no description, but another entry from the same country does.', a.describe, x => `<span>${esc(x.item.title)}</span><span class="wide">${esc(x.text.slice(0, 110))}…</span>`, ['describe', `Fill in all ${a.describe.length}`])],
      [a.ids, block('Two entries with the same id', 'Each entry needs its own id so its photos stay its own.', a.ids, x => `<span>${esc(x.item.title)}</span><span>${esc(x.item.id)}</span>`, ['ids', 'Give each its own id'])],
      [a.photos, block('Two entries showing the same photo', 'One of each pair shows the wrong note. Edit it and add its own photo.', a.photos, x => `<span>${esc(x.item.title)}</span><span>same photo as ${esc(x.other.title)}</span>`)],
      [a.noText, block('No description', 'Nothing to copy from. Write one and later entries from that country will use it.', a.noText, x => `<span>${esc(x.item.title)}</span><span>${esc(x.item.country)}</span>`)]
    ];
    $('checks').innerHTML = groups.map(g => g[1]).join('') || '<p>Everything looks right.</p>';
    groups.filter(g => g[1]).forEach((g, n) => $('checks').children[n].querySelectorAll('[data-key]').forEach(b => b.addEventListener('click', () => edit(g[0][b.dataset.key].item))));
    $('checks').querySelectorAll('[data-fix]').forEach(b => b.addEventListener('click', async () => {
      const k = b.dataset.fix, was = JSON.stringify(items);
      if (k === 'country') a.country.forEach(x => PVC.applyCountry(x.item, x.country, x.continent));
      if (k === 'describe') a.describe.forEach(x => { x.item.description = x.text; });
      if (k === 'ids') a.ids.forEach(x => { x.item.id = PVC.freeId(x.item.id); });
      clearForm();
      await save();
      toast(`Updated ${PVC.plural(a[k].length, 'item')}.`, ['Undo', async () => { items.splice(0, items.length, ...JSON.parse(was)); await save(); toast('Changes undone.'); }]);
    }));
  }

  // ── Small parts ─────────────────────────────────────────────
  function refresh() {
    renderSave(); renderChecks(); $('stats').innerHTML = PVC.stats(items);
    const n = PVC.countBy('country'), sel = $('find-country'), was = sel.value;
    sel.innerHTML = '<option value="">All countries</option>' + Object.keys(n).sort((a, b) => a.localeCompare(b)).map(c => `<option value="${esc(c)}">${esc(c)} (${n[c]})</option>`).join('');
    sel.value = n[was] ? was : '';
    renderRows();
  }
  function toast(text, action) {
    const t = $('toast'); t.innerHTML = `<span>${esc(text)}</span>`;
    if (action) { const b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.textContent = action[0]; b.onclick = () => { t.hidden = true; action[1](); }; t.append(b); }
    t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, action ? 12000 : 5000);
  }
  function ask(title, text, yes) {
    const d = $('ask'); $('ask-title').textContent = title; $('ask-text').textContent = text; $('ask-yes').textContent = yes;
    d.returnValue = ''; d.showModal(); $('ask-no').focus();
    return new Promise(ok => { $('ask-yes').onclick = () => d.close('yes'); $('ask-no').onclick = () => d.close(''); d.onclose = () => ok(d.returnValue === 'yes'); });
  }
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  }

  function bind() {
    $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openTab(b.dataset.t); });
    $('logout').addEventListener('click', () => { sessionStorage.removeItem(SESSION); location.reload(); });
    $('connect').addEventListener('click', async () => {
      try {
        if (!PVC.folder.ready() && !await PVC.folder.connect()) return;
        // Only write if there is something to write, so connecting never replaces the file by surprise.
        if (!pending()) toast(`Connected to "${PVC.folder.name()}".`);
        else if (await flush()) toast('Saved your changes to the folder.');
      } catch (e) { toast(e.message); }
      renderSave();
    });
    $('download').addEventListener('click', () => download(new Blob([payload()], { type: 'application/json' }), 'collection.json'));
    $('discard').addEventListener('click', async () => {
      if (!await ask('Discard unsaved changes?', 'Everything you changed in this browser since the last save to the folder is lost, photos included.', 'Discard changes')) return;
      localStorage.removeItem(PVC.DRAFT_KEY); PVC.palette.forget(); await PVC.imageStore.clear().catch(() => {}); location.reload();
    });

    bindCountryBox(); bindPalettes();
    $('form').addEventListener('submit', submit);
    $('form').addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.id === 'tag') { e.preventDefault(); takeTag(); } if (e.target.id === 'theme-find') { e.preventDefault(); takeTheme(); } });
    $('tag').addEventListener('input', e => { if (e.target.value.includes(',')) takeTag(); });
    $('tags').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tags = tags.filter(t => t !== b.dataset.t); renderTags(); } });
    $('clear').addEventListener('click', () => { const was = editing; clearForm(); if (was) openTab('items'); });
    $('type').addEventListener('change', () => { suggestMaterial(); error('type', ''); });
    bindThemes();
    ['denomination', 'year'].forEach(id => $(id).addEventListener('input', suggestTitle));
    $('title').addEventListener('input', () => { $('title-note').textContent = ''; error('title', ''); });
    $('description').addEventListener('input', () => { $('desc-note').textContent = ''; });
    $('continent').addEventListener('change', () => error('continent', ''));

    const drop = $('drop');
    // The whole box opens the file picker, as it did before.
    drop.addEventListener('click', e => { if (e.target === $('files')) return; $('files').value = ''; $('files').click(); });
    $('files').addEventListener('change', e => addPhotos([...e.target.files]));
    ['dragenter', 'dragover'].forEach(n => drop.addEventListener(n, e => { e.preventDefault(); drop.classList.add('is-over'); }));
    drop.addEventListener('dragleave', e => { if (!drop.contains(e.relatedTarget)) drop.classList.remove('is-over'); });
    drop.addEventListener('drop', async e => { e.preventDefault(); drop.classList.remove('is-over'); addPhotos(await filesFromDrop(e.dataTransfer)); });

    const again = () => { shown = 60; renderRows(); };
    $('find').addEventListener('input', again); $('find-country').addEventListener('change', again);
    $('more').addEventListener('click', () => { shown += 120; renderRows(); });

    $('pwform').addEventListener('submit', async e => {
      e.preventDefault(); const say = t => { $('pw-note').textContent = t; };
      if (!await isPassword($('pw0').value)) return say('The current password is not right.');
      const p = $('pw1').value.trim();
      if (p.length < 6) return say('Use at least 6 characters.');
      if (p !== $('pw2').value.trim()) return say('The new passwords do not match.');
      localStorage.setItem(HASH, await sha(p)); e.target.reset(); say('Password changed.');
    });
  }
})(window.PVCollection);
