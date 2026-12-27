/* v3 Colour blocks: a front page of bright tiles, then a filterable grid. */
(function (PVC) {
  'use strict';
  const C = PVC.core, $ = id => document.getElementById(id), esc = PVC.esc;

  // Items good enough for the front page. A different set is picked each day; ones you delete are skipped.
  const HERO = ['polymer_fiji_2023', 'polymer_so-tom-and-prncipe_2025', 'polymer_philippines_2024'];
  const TALL = ['note_switzerland_2017', 'note_kazakhstan_2025', 'polymer_canada_2018', 'polymer_mexico_2023', 'polymer_morocco_2019'];
  const SMALL = ['note_norway_2016', 'note_curaao-and-sint-maarten_2021', 'polymer_zambia_2009', 'note_sri-lanka_2021', 'note_faroe-islands_2011'];
  const WIDE = ['note_abkhazia_2024', 'polymer_antarctica_2011', 'note_belarus_1992_4', 'polymer_bhutan_2025'];
  const COINS = ['coin_iceland_1995', 'coin_tokelau-island_2017', 'coin_greece_2002', 'coin_bahamas_2015', 'coin_papua-new-guinea_2008', 'coin_algeria_2018', 'coin_thailand_2011', 'coin_brazil_2024', 'coin_egypt_1984'];   // each has a cut-out in img/
  const day = Math.floor(Date.now() / 864e5);
  const stem = i => PVC.primaryImage(i).split('/').pop().replace(/\.\w+$/, '');
  const pick = (names, n = 1) => { const have = names.map(s => C.items.find(i => stem(i) === s)).filter(Boolean); return Array.from({ length: Math.min(n, have.length) }, (_, k) => have[(day * n + k) % have.length]); };
  const what = i => [i.denomination && /\D/.test(i.denomination) ? i.denomination : '', i.year].filter(Boolean).join(', ') || PVC.TYPES[PVC.typeOf(i)];
  const COLOURS = ['#ffd83d', '#ff9cc4', '#8fdcff', '#5fe0b0', '#ff8a4c', '#c9b8ff', '#f4f0ff'];

  function bento() {
    const [hero] = pick(HERO), [tall] = pick(TALL), [small] = pick(SMALL), [wide] = pick(WIDE), coins = pick(COINS, 3), order = [];
    const tile = (i, cls, inner) => { if (!i) return ''; order.push(i); return `<button type="button" class="tile ${cls}" data-n="${order.length - 1}">${inner}</button>`; };
    const words = i => `<b>${esc(i.country)}</b><span>${esc(what(i))}</span>`;
    const coin = (k, cls) => coins[k] ? tile(coins[k], 'coin ' + cls, words(coins[k]) + `<img class="ready" src="img/${stem(coins[k])}.webp" alt="">`) : '';
    const n = C.tally(C.items, 'continent'), themes = C.tally(C.items, 'theme');
    $('bento').innerHTML = `<section class="tile hero"><h1>Pocket money from ${C.places()} countries</h1>${hero ? '<img alt="">' : ''}</section>
      ${coin(0, 'c-orange')}${tile(tall, 'tall c-yellow', tall ? words(tall) + '<img alt="">' : '')}${coin(1, 'c-pink')}
      ${tile(small, 'small c-sky', small ? words(small) + '<img alt="">' : '')}
      <nav class="tile next" aria-label="Continents"><h2>Where to next?</h2><div>${PVC.CONTINENTS.filter(c => n[c]).map((c, k) => `<a href="${C.link({ continent: c })}" style="background:${COLOURS[k]}">${c} <span>${n[c]}</span></a>`).join('')}</div></nav>
      ${coin(2, 'c-mint')}
      <nav class="tile themes" aria-label="Themes"><h2>Pick a theme</h2><div>${Object.keys(themes).sort((a, b) => themes[b] - themes[a]).slice(0, 8).map(t => `<a href="${C.link({ theme: t })}"><span class="emoji" aria-hidden="true">${PVC.theme(t).icon}</span> ${esc(PVC.theme(t).name)}</a>`).join('')}</div></nav>
      ${tile(wide, 'wide', wide ? `<img alt=""><b>${esc(wide.country)} ${esc(what(wide))}</b>` : '')}`;
    // Large tiles use the full photo; the small copy would look soft there.
    const full = (sel, i) => { const img = $('bento').querySelector(sel); if (img && i) PVC.showImage(img, [PVC.primaryImage(i), i.thumbnail], i); };
    full('.hero img', hero); full('.tall img', tall); full('.small img', small); full('.wide img', wide);
    $('bento').onclick = e => { const b = e.target.closest('button.tile'); if (b) PVC.openViewer(order, +b.dataset.n); };
  }

  C.start({
    ready() { $('stats').innerHTML = PVC.stats(C.items); bento(); C.grid($('recent-grid'), [...C.items].reverse().sort(C.SORTS.recent[1]).slice(0, 10)); },
    draw(list) {
      const home = C.isHome();
      $('stats').hidden = $('bento').hidden = $('recent').hidden = !home; $('browse').hidden = home;
      if (home) return;
      const a = C.about(list);
      $('about').innerHTML = `<h1>${a.flag}${esc(a.title)}</h1><p>${a.sum}</p>${a.text ? `<p class="text">${esc(a.text)}</p>` : ''}`;
      C.controls($('controls'), ['continent', 'country', 'theme', 'type', 'sort']);
      C.state.view === 'countries' && !C.state.country ? C.countryGrid($('grid'), list) : C.grid($('grid'), list);
    }
  });
})(window.PVCollection);
