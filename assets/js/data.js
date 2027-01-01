/* PV Collection: loading data, shared settings and small helpers. */
window.PVCollection = window.PVCollection || {};
(function (PVC) {
  'use strict';

  // Own storage names, so this version never picks up or overwrites
  // drafts made in the original app.
  PVC.DRAFT_KEY = 'pvc2_draft';

  let _data = { meta: {}, items: [] };
  PVC.loadFailed = false;
  PVC.hasDraft = false;

  /** Unsaved admin changes in this browser first, then data/collection.json. */
  PVC.loadData = async function () {
    try {
      const draft = JSON.parse(localStorage.getItem(PVC.DRAFT_KEY) || 'null');
      if (draft && Array.isArray(draft.items)) { PVC.hasDraft = true; return (_data = draft); }
    } catch (e) { console.warn('Ignoring unreadable draft', e); }
    try {
      const r = await fetch(PVC.BASE + 'data/collection.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      _data = await r.json();
    } catch (e) {
      console.error('Could not load data/collection.json', e);
      PVC.loadFailed = true;
    }
    return _data;
  };
  PVC.getItems = () => _data.items;
  PVC.setItems = items => { _data.items = items; };
  PVC.countBy = field => PVC.getItems().reduce((n, i) => { if (i[field]) n[i[field]] = (n[i[field]] || 0) + 1; return n; }, {});

  /** The four headline numbers: items, coins, banknotes, countries. */
  PVC.stats = function (items) {
    const coins = items.filter(i => i.type === 'coin').length;
    const rows = [['Countries', new Set(items.map(i => i.country).filter(Boolean)).size], ['Total items', items.length], ['Banknotes', items.length - coins], ['Coins', coins]];
    return `<dl class="stats">${rows.map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
  };

  PVC.TYPES = { coin: 'Coin', bimetal: 'Bimetal coin', paper: 'Paper note', polymer: 'Polymer note', hybrid: 'Hybrid note' };
  PVC.isCoinType = t => t === 'coin' || t === 'bimetal';
  // Entries whose title, material or tags say bimetal or hybrid count as those types, even if added before the types existed.
  // tools/make_item_pages.py follows the same rule.
  const says = (i, re) => re.test([i.title, i.material, ...(i.tags || [])].join(' '));
  PVC.typeOf = i => i.type === 'coin' ? (i.subtype === 'bimetal' || says(i, /\bbi-?metal/i) ? 'bimetal' : 'coin')
    : i.subtype === 'hybrid' || says(i, /\bhybrid/i) ? 'hybrid' : i.subtype === 'polymer' ? 'polymer' : 'paper';

  PVC.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  PVC.slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  PVC.plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
  PVC.isLocal = () => location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[?::1\]?)$|\.local$/.test(location.hostname);

  PVC.primaryImage = i => Array.isArray(i.image) ? i.image[0] || '' : i.image || (i.images || [])[0] || '';
  PVC.photosOf = i => {
    const list = Array.isArray(i.images) && i.images.length ? i.images : [PVC.primaryImage(i)].filter(Boolean);
    return list.map((u, n) => ({ url: u.url || u, label: u.label || ['Front', 'Back'][n] || `View ${n + 1}` }));
  };

  /** Set an <img> from the first source that loads: thumbnail, full photo, drawn placeholder. */
  PVC.showImage = async function (img, sources, item) {
    const list = [...new Set(sources.filter(Boolean))];
    const next = async () => {
      const src = list.shift();
      if (!src) { img.onerror = null; img.src = PVC.placeholder(item); img.classList.add('is-placeholder'); return; }
      const real = await PVC.resolveImageSrc(src);
      img.onerror = next;
      img.src = real;
    };
    img.classList.remove('is-placeholder');
    await next();
  };

  // ── Main colour of a photo, for the colour wall ─────────────
  /** Returns [hue 0-359, colourfulness 0-100, '#hex', width/height]. */
  PVC.toneOf = function (source, width, height) {
    const c = document.createElement('canvas'); c.width = c.height = 48;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(source, 0, 0, 48, 48);
    const px = g.getImageData(0, 0, 48, 48).data, bins = Array(24).fill(0), sums = bins.map(() => [0, 0, 0, 0]);
    let strong = 0;
    for (let i = 0; i < px.length; i += 4) {
      const [r, gr, b] = [px[i], px[i + 1], px[i + 2]], max = Math.max(r, gr, b), d = max - Math.min(r, gr, b), v = d / 255;
      strong += v; if (v < .08) continue;
      const h = max === r ? ((gr - b) / d + 6) % 6 : max === gr ? (b - r) / d + 2 : (r - gr) / d + 4;
      const k = Math.floor(h * 4) % 24, w = v ** 1.3, s = sums[k];
      bins[k] += w; s[0] += r * w; s[1] += gr * w; s[2] += b * w; s[3] += w;
    }
    const near = i => bins[i] + .6 * (bins[(i + 23) % 24] + bins[(i + 1) % 24]);
    let k = 0; bins.forEach((_, i) => { if (near(i) > near(k)) k = i; });
    const t = [0, 1, 2, 3].map(n => sums[(k + 23) % 24][n] + sums[k][n] + sums[(k + 1) % 24][n]);
    const rgb = t[3] ? t.slice(0, 3).map(v => Math.round(v / t[3])) : [150, 150, 150];
    const max = Math.max(...rgb), d = max - Math.min(...rgb), [r, gr, b] = rgb;
    const h = !d ? 0 : max === r ? ((gr - b) / d + 6) % 6 : max === gr ? (b - r) / d + 2 : (r - gr) / d + 4;
    return [Math.round(h * 60) % 360, Math.round(strong / 2304 * 100), '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join(''), +(width / height).toFixed(3)];
  };

  // ── Guilloche: the woven rosettes engraved on banknotes ─────
  // Drawn from the name, so every country gets its own and always the same one.
  PVC.rosette = function (name) {
    let h = 2166136261;
    for (const ch of name) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
    const pick = (lo, hi) => { h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; return lo + h % (hi - lo + 1); };
    const ring = (radius, depth, lobes, lines, twist) => {
      let d = '';
      for (let l = 0; l < lines; l++) {
        const shift = l * 2 * Math.PI / lines;
        for (let s = 0; s <= 300; s++) {
          const t = s / 300 * 2 * Math.PI;
          const r = radius + depth * Math.sin(lobes * t + shift) * (0.72 + 0.28 * Math.cos(twist * t));
          d += (s ? 'L' : 'M') + (200 + r * Math.cos(t)).toFixed(1) + ' ' + (200 + r * Math.sin(t)).toFixed(1);
        }
      }
      return `<path d="${d}"/>`;
    };
    const fold = pick(3, 8);
    return `<svg class="rosette" viewBox="0 0 400 400" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".7">${
      ring(150, pick(28, 44), fold * 2, 9, fold)}${ring(82, pick(20, 32), fold + pick(1, 4), 8, fold)}${ring(34, pick(10, 18), fold, 5, 2)}</svg>`;
  };

  PVC.placeholder = function (item) {
    const coin = item.type === 'coin';
    const label = PVC.esc(String(item.denomination || item.country || '').slice(0, 16));
    const svg = coin
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="#cdb98a" stroke="#8a6a2a" stroke-width="3"/><circle cx="100" cy="100" r="78" fill="none" stroke="#8a6a2a" stroke-dasharray="2 4"/><text x="100" y="107" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="#5a4415">${label}</text></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><rect width="320" height="160" fill="#c9dacf"/><rect x="9" y="9" width="302" height="142" fill="none" stroke="#5c8273"/><text x="160" y="87" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#24473c">${label}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };

  // ── Light / dark button (colours themselves are in palette.js) ──
  PVC.bindTheme = function (btn) {
    const now = () => document.documentElement.dataset.theme;
    const paint = () => {
      const dark = now() === 'dark', does = dark ? 'Switch to light mode' : 'Switch to dark mode';
      btn.innerHTML = `<span class="emoji" aria-hidden="true">${dark ? '🌙' : '☀️'}</span>`;
      btn.title = does; btn.setAttribute('aria-label', does);
    };
    btn.addEventListener('click', () => PVC.palette.setMode(now() === 'dark' ? 'light' : 'dark'));
    addEventListener('pvc-mode', paint);
    paint();
  };
})(window.PVCollection);
