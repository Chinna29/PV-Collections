/* PV Collection: colours. Loaded in <head> so the page never flashes the wrong ones.
   A palette is two colours, background and accent. Every other shade is worked out from them
   and checked so text stays readable. The choice is stored in data/settings.json. */
window.PVCollection = window.PVCollection || {};
(function (PVC) {
  'use strict';
  // Where the shared files live, and which design this page is. Designs v3 to v6 load these files from the v2 folder.
  const me = document.currentScript;
  PVC.BASE = new URL('../../', me.src).href;
  PVC.DESIGN = me.dataset.design || 'v2';
  PVC.SINGLE = me.dataset.site === 'single';   // one design on its own, with nothing to compare or switch between
  const CACHE = 'pvc2_colours', DIRTY = 'pvc2_colours_unsaved', root = document.documentElement;

  const PRESETS = {
    light: {
      security: ['Security paper', '#dfe9e2', '#7a1f4b'], white: ['Album white', '#f4f5f6', '#1f4e8c'], sky: ['Pale blue', '#dfe7ef', '#8a3b12'],
      sand: ['Sand', '#ece5d6', '#1f5a52'], blush: ['Rose paper', '#f0e2e3', '#5b2a6e'], lilac: ['Lilac', '#e6e3f0', '#0f5c63']
    },
    dark: {
      graphite: ['Graphite and gold', '#1c1d20', '#e5b75c'], midnight: ['Midnight and gold', '#10162b', '#f0bf4c'], slate: ['Slate and sky', '#1d2733', '#7cc4f2'],
      black: ['Black and silver', '#050506', '#c9d3df'], cocoa: ['Cocoa and copper', '#261d19', '#f0a376'], plum: ['Plum and rose', '#241a2b', '#efa0c4'],
      wine: ['Wine and cream', '#2b1519', '#f1d3a2'], green: ['Bottle green', '#14282a', '#eba6c5']
    }
  };
  // Each design starts from its own colours: [background, accent].
  const DESIGNS = {
    v2: { name: 'v2 Album' },
    v3: { name: 'v3 Colour blocks', light: ['Original', '#ffffff', '#5a1fd1'], dark: ['Original', '#171124', '#c9b8ff'] },
    v4: { name: 'v4 Night gallery', light: ['Original', '#efecf3', '#6b2a55'], dark: ['Original', '#0d0b14', '#ffd9a0'] },
    v5: { name: 'v5 World map', light: ['Original', '#2030d8', '#ffe14d'], dark: ['Original', '#0b0f33', '#ffe14d'] },
    v6: { name: 'v6 Colour wall', light: ['Original', '#ffffff', '#111111'], dark: ['Original', '#000000', '#ffffff'] }
  };
  const presets = d => ({ light: { ...(DESIGNS[d].light && { original: DESIGNS[d].light }), ...PRESETS.light }, dark: { ...(DESIGNS[d].dark && { original: DESIGNS[d].dark }), ...PRESETS.dark } });
  const start = (d, m) => d === 'v2' ? { light: 'security', dark: 'graphite' }[m] : 'original';

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
  const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  /** Move a colour toward black or white until it reads on every one of these backgrounds. */
  const readable = (c, backs, to, min) => { let out = c; for (let k = 0; k <= 20 && backs.some(b => contrast(out, b) < min); k++) out = mix(c, to, k / 20); return out; };

  function shades(bg, accent) {
    const dark = contrast(bg, '#ffffff') > contrast(bg, '#000000');
    const far = dark ? '#ffffff' : '#000000';
    const sheet = mix(bg, '#ffffff', dark ? .06 : .6), mat = mix(bg, '#000000', dark ? .3 : .075);
    const backs = [bg, sheet, mat], seen = readable(accent, backs, far, 4.5), wash = mix(bg, seen, dark ? .2 : .14);
    return {
      '--paper': bg, '--sheet': sheet, '--mat': mat, '--line': mix(bg, far, dark ? .24 : .25),
      '--ink': readable(mix(far, bg, .1), [...backs, wash], far, 10), '--soft': readable(mix(far, bg, .38), [...backs, wash], far, 5),
      '--accent': seen, '--on-accent': contrast(seen, '#ffffff') > contrast(seen, '#000000') ? '#ffffff' : '#000000',
      '--accent-text': readable(seen, [...backs, wash], far, 4.5),
      '--wash': wash, '--warn': readable(dark ? '#f2a27e' : '#8a3a10', [...backs, wash], far, 4.5), scheme: dark ? 'dark' : 'light'
    };
  }

  const isHex = h => /^#[0-9a-f]{6}$/i.test(h || '');
  /** One design's choice, with anything missing or unusable put back to its starting colours. */
  function tidy(d, v) {
    const out = {};
    for (const m of ['light', 'dark']) {
      const c = v && v[m];
      out[m] = c && isHex(c.background) && isHex(c.accent) ? { background: c.background, accent: c.accent } : presets(d)[m][c] ? c : start(d, m);
    }
    return out;
  }
  const clean = s => Object.fromEntries(Object.keys(DESIGNS).map(d => [d, tidy(d, d === 'v2' ? s && (s.colours || s) : s && s.designs && s.designs[d])]));
  const file = () => { const { v2, ...designs } = chosen; return { colours: v2, designs }; };
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const store = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private mode */ } };

  let chosen;
  try { chosen = clean(JSON.parse(read(CACHE))); } catch (e) { chosen = clean(); }
  const pair = (d, mode) => { const v = chosen[d][mode]; return typeof v === 'string' ? presets(d)[mode][v].slice(1) : [v.background, v.accent]; };
  const MODE = PVC.DESIGN === 'v2' ? 'pvc-theme' : 'pvc-theme-' + PVC.DESIGN;

  function apply() {
    const s = shades(...pair(PVC.DESIGN, root.dataset.theme));
    Object.entries(s).forEach(([k, v]) => k === 'scheme' ? root.style.setProperty('color-scheme', v) : root.style.setProperty(k, v));
  }

  PVC.palette = {
    DESIGNS, presets, shades, apply,
    get: (mode, d = 'v2') => chosen[d][mode], pair: (mode, d = 'v2') => pair(d, mode),
    set(mode, value, d = 'v2') { chosen[d] = tidy(d, { ...chosen[d], [mode]: value }); store(CACHE, JSON.stringify(file())); store(DIRTY, '1'); apply(); },
    unsaved: () => read(DIRTY) === '1',
    saved: () => store(DIRTY, null),
    forget() { store(DIRTY, null); store(CACHE, null); },
    json: () => JSON.stringify(file(), null, 2) + '\n',
    setMode(mode) { root.dataset.theme = mode; store(MODE, mode); apply(); dispatchEvent(new Event('pvc-mode')); }
  };

  root.dataset.theme = read(MODE) || me.dataset.mode || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  apply();

  // The published choice, unless this browser holds a newer one that is not saved yet.
  fetch(PVC.BASE + 'data/settings.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(s => {
    if (!s || PVC.palette.unsaved()) return;
    chosen = clean(s); store(CACHE, JSON.stringify(file())); apply(); dispatchEvent(new Event('pvc-mode'));
  }).catch(() => { /* keep the cached colours */ });
})(window.PVCollection);
