/* PV Collection: full-size viewer. Arrow keys step through photos, then on to the next item. */
(function (PVC) {
  'use strict';
  const $ = id => document.getElementById(id), esc = PVC.esc;
  let list = [], at = 0, photos = [], shot = 0;

  PVC.openViewer = function (items, index) { list = items; show(index); if (!$('viewer').open) $('viewer').showModal(); };

  // A shared link (#item=...) opens that item, with the rest of its country on the arrows.
  const linked = () => new URLSearchParams(location.hash.slice(1)).get('item');
  PVC.openLinked = function () {
    const id = linked(), i = id && PVC.getItems().find(x => x.id === id);
    if (!i) { if ($('viewer').open) $('viewer').close(); return; }
    const mine = PVC.getItems().filter(x => x.country === i.country);
    PVC.openViewer(mine, mine.indexOf(i));
  };

  function show(index, lastPhoto) {
    at = index;
    const i = list[at];
    photos = PVC.photosOf(i); shot = lastPhoto ? Math.max(0, photos.length - 1) : 0;
    $('v-country').innerHTML = PVC.flag(i.country) + esc(i.country);
    $('v-title').textContent = i.title;
    const facts = { Type: PVC.TYPES[PVC.typeOf(i)], Year: i.year || 'Undated', Denomination: i.denomination, Material: i.material, Continent: i.continent,
      Themes: (i.theme || []).map(t => PVC.theme(t).icon + ' ' + PVC.theme(t).name).join(', '),
      Added: i.addedOn && new Date(i.addedOn + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) };
    $('v-facts').innerHTML = Object.entries(facts).filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('v-desc').textContent = i.description || ''; $('v-desc').hidden = !i.description;
    const known = new Set([...(i.theme || []), PVC.slug(i.country), PVC.slug(i.continent), 'coin', 'bimetal-coin', 'paper-currency', 'polymer-currency', 'hybrid-currency']);
    const extra = (i.tags || []).filter(t => !known.has(t));
    $('v-tags').textContent = extra.length ? 'Tagged ' + extra.join(', ') : ''; $('v-tags').hidden = !extra.length;
    $('v-photos').hidden = photos.length < 2;
    $('v-photos').innerHTML = photos.map((p, n) => `<button type="button" data-n="${n}"><img alt=""><span>${esc(p.label)}</span></button>`).join('');
    $('v-photos').querySelectorAll('img').forEach((img, n) => PVC.showImage(img, [n ? '' : i.thumbnail, photos[n].url], i));
    $('v-pos').textContent = `${at + 1} of ${list.length}`;
    $('v-prev').disabled = at === 0; $('v-next').disabled = at === list.length - 1;
    if (linked()) history.replaceState(null, '', '#item=' + encodeURIComponent(i.id));
    PVC.share.show(i);
    paint();
  }
  function paint() {
    const i = list[at], p = photos[shot];
    $('v-img').alt = i.title + (p ? ', ' + p.label.toLowerCase() : '');
    PVC.showImage($('v-img'), [p && p.url, shot ? '' : i.thumbnail], i);
    $('v-photos').querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-pressed', n === shot));
    $('v-lens').style.display = 'none';
  }
  function step(d) {
    if (photos[shot + d]) { shot += d; paint(); }
    else if (list[at + d]) show(at + d, d < 0);
  }

  // Magnifier follows the pointer over the photo.
  const ZOOM = 2.5;
  function lens(e) {
    const img = $('v-img'), l = $('v-lens'), r = img.getBoundingClientRect(), s = $('v-stage').getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e, x = pt.clientX - r.left, y = pt.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) { l.style.display = 'none'; return; }
    l.style.display = 'block';
    const w = l.offsetWidth / 2;
    l.style.left = r.left - s.left + x - w + 'px'; l.style.top = r.top - s.top + y - w + 'px';
    l.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
    l.style.backgroundSize = `${r.width * ZOOM}px ${r.height * ZOOM}px`;
    l.style.backgroundPosition = `${w - x * ZOOM}px ${w - y * ZOOM}px`;
  }

  const MARKUP = `<dialog class="viewer" id="viewer" aria-labelledby="v-title">
  <button type="button" class="btn viewer__close" id="v-close">Close</button>
  <div class="viewer__stage" id="v-stage">
    <img id="v-img" alt="">
    <div class="lens" id="v-lens"></div>
  </div>
  <div class="viewer__side">
    <p class="viewer__country" id="v-country"></p>
    <h2 id="v-title"></h2>
    <div class="viewer__photos" id="v-photos"></div>
    ${PVC.share.MARKUP}
    <dl id="v-facts"></dl>
    <p id="v-desc" class="viewer__desc"></p>
    <p id="v-tags" class="viewer__tags"></p>
    <div class="viewer__nav">
      <button type="button" class="btn" id="v-prev">Previous</button>
      <span id="v-pos"></span>
      <button type="button" class="btn" id="v-next">Next</button>
    </div>
  </div>
</dialog>`;

  document.addEventListener('DOMContentLoaded', () => {
    if (!$('viewer')) document.body.insertAdjacentHTML('beforeend', MARKUP);
    const v = $('viewer'), img = $('v-img'), hide = () => { $('v-lens').style.display = 'none'; };
    PVC.share.bind();
    v.addEventListener('close', () => { if (linked()) history.replaceState(null, '', location.pathname + location.search); });
    $('v-close').addEventListener('click', () => v.close());
    v.addEventListener('click', e => { if (e.target === v) v.close(); });
    $('v-prev').addEventListener('click', () => show(at - 1));
    $('v-next').addEventListener('click', () => show(at + 1));
    $('v-photos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { shot = +b.dataset.n; paint(); } });
    v.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
    img.addEventListener('mousemove', lens); img.addEventListener('mouseleave', hide);
    let x0 = 0, y0 = 0;
    $('v-stage').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    $('v-stage').addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  });
})(window.PVCollection);
