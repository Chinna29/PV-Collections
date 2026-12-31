/* PV Collection: sharing one item to WhatsApp, Instagram or any app on the phone, plus a link that opens it. */
(function (PVC) {
  'use strict';
  const SITE = 'https://creatorsputy.art/';   // used for links while running on your own computer; change it if the domain changes
  const SIZE = 1080;                          // square, which Instagram accepts without cropping
  const $ = id => document.getElementById(id);
  let item = null, photo = null, job = 0;

  PVC.itemLink = i => (PVC.isLocal() ? SITE : PVC.BASE.replace(/^http:/, 'https:')) + `item/${encodeURIComponent(i.id)}.html`;   // made on each push by tools/make_item_pages.py

  // ── Caption ─────────────────────────────────────────────────
  PVC.captionFor = function (i) {
    const has = t => PVC.norm(i.title).includes(PVC.norm(t)), coin = i.type === 'coin';
    const what = [i.title, !has(i.country) && i.country, i.year && !has(i.year) && i.year, PVC.TYPES[PVC.typeOf(i)].toLowerCase()].filter(Boolean).join(', ');
    const n = new Set(PVC.getItems().map(x => x.country).filter(Boolean)).size;
    const icon = (i.theme || []).length ? PVC.theme(i.theme[0]).icon : coin ? '🪙' : '💵';
    const tags = [coin ? 'coins' : 'banknotes', coin ? 'coincollecting' : 'banknotecollecting', 'numismatics', PVC.slug(i.country).replace(/-/g, '')].filter(Boolean);
    return `${icon} ${what}.\nFrom PV Collection: coins and banknotes from ${n} countries.\n${tags.map(t => '#' + t).join(' ')}`;
  };

  // ── Photo: front and back together on one square JPEG ───────
  const load = src => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = src; });
  async function firstThatLoads(paths) {
    for (const p of paths.filter(Boolean)) { try { return await load(await PVC.resolveImageSrc(p)); } catch (e) { /* try the next copy */ } }
    return null;
  }
  async function makePhoto(i) {
    const shots = PVC.photosOf(i).slice(0, 2);
    const imgs = (await Promise.all((shots.length ? shots : [{}]).map((s, n) => firstThatLoads([s.url, n ? '' : i.thumbnail])))).filter(Boolean);
    if (!imgs.length) return null;
    const c = document.createElement('canvas'); c.width = c.height = SIZE;
    const g = c.getContext('2d'), tone = PVC.tone && PVC.tone(i);
    g.fillStyle = '#fff'; g.fillRect(0, 0, SIZE, SIZE);
    g.globalAlpha = .34; g.fillStyle = tone ? tone[2] : '#bbbbbb'; g.fillRect(0, 0, SIZE, SIZE); g.globalAlpha = 1;
    g.imageSmoothingQuality = 'high';
    const edge = 50, gap = 36, room = SIZE - edge * 2, share = (room - gap * (imgs.length - 1)) / imgs.length;
    // Notes sit one above the other, tall photos side by side: whichever shows them larger.
    const fit = (w, h) => imgs.map(m => Math.min(w / m.naturalWidth, h / m.naturalHeight));
    const area = f => f.reduce((s, k, n) => s + k * k * imgs[n].naturalWidth * imgs[n].naturalHeight, 0);
    const stacked = area(fit(room, share)) >= area(fit(share, room)), scale = stacked ? fit(room, share) : fit(share, room);
    const box = imgs.map((m, n) => [m.naturalWidth * scale[n], m.naturalHeight * scale[n]]), along = stacked ? 1 : 0;
    let at = (SIZE - box.reduce((s, b) => s + b[along], 0) - gap * (imgs.length - 1)) / 2;
    imgs.forEach((m, n) => {
      const [w, h] = box[n];
      g.drawImage(m, stacked ? (SIZE - w) / 2 : at, stacked ? at : (SIZE - h) / 2, w, h);
      at += box[n][along] + gap;
    });
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92));
    return blob && new File([blob], `${PVC.slug(i.title) || 'item'}.jpg`, { type: 'image/jpeg' });
  }

  // ── Actions ─────────────────────────────────────────────────
  function copy(text) {
    const old = () => {
      const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0';
      $('v-share').append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
    };
    return navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, old) : Promise.resolve(old());
  }
  const say = html => { $('s-say').innerHTML = html; };
  const caption = () => $('s-text').value.trim();
  const isPhone = () => matchMedia('(pointer: coarse)').matches;
  const canSend = f => { try { return !!(f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } };

  async function sendPhoto() {
    const i = item, copied = copy(caption());   // started first: both need the same tap
    try {
      await navigator.share({ files: [photo], text: `${caption()}\n${PVC.itemLink(i)}` });
      if (i === item && await copied) say('The caption is copied too. Paste it if the app left it out.');
    } catch (e) {
      if (e.name !== 'AbortError' && i === item) { say('This browser could not open the share menu. Use the other buttons instead.'); $('s-insta').hidden = false; }
    }
  }
  async function forInstagram() {
    const i = item, a = document.createElement('a'), url = URL.createObjectURL(photo);
    const copied = copy(caption());
    a.href = url; a.download = photo.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    const ok = await copied; if (i !== item) return;
    say(`Photo downloaded${ok ? ' and caption copied' : ''}. <a href="https://www.instagram.com/" target="_blank" rel="noopener">Open Instagram</a>, create a post, choose the photo and ${ok ? 'paste' : 'add'} the caption.`);
  }

  // Making the photo takes a moment, and phones only allow sharing straight after a tap, so it is made when the panel opens.
  async function prepare() {
    const mine = ++job, i = item; photo = null;
    const send = $('s-send'), insta = $('s-insta');
    send.hidden = !(isPhone() && navigator.share); insta.hidden = !send.hidden;
    send.disabled = insta.disabled = true; $('s-photo').hidden = true;
    say('Preparing the photo…');
    const f = await makePhoto(i).catch(() => null);
    if (mine !== job) return;
    photo = f;
    if (!f) { send.hidden = insta.hidden = true; say('This item has no photo yet. You can still share the link.'); return; }
    if (!send.hidden && !canSend(f)) { send.hidden = true; insta.hidden = false; }
    send.disabled = insta.disabled = false;
    const img = $('s-photo'); URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(f); img.hidden = false;
    say(PVC.isLocal() ? 'The link opens this item on your public site once you have pushed it.' : send.hidden ? '' : 'Share photo opens your phone’s menu: choose Instagram, WhatsApp or another app.');
  }
  const open = on => { $('v-share').hidden = !on; $('v-share-btn').setAttribute('aria-expanded', on); };

  PVC.share = {
    MARKUP: `<div class="viewer__share">
      <button type="button" class="btn btn--main" id="v-share-btn" aria-expanded="false" aria-controls="v-share">Share</button>
      <div class="share" id="v-share" hidden>
        <div class="share__post"><img id="s-photo" alt="The photo that will be shared" hidden>
          <label><span>Caption</span><textarea id="s-text" rows="5"></textarea></label></div>
        <div class="share__to">
          <button type="button" class="btn" id="s-send">Share photo</button>
          <a class="btn" id="s-whats" target="_blank" rel="noopener">WhatsApp</a>
          <button type="button" class="btn" id="s-insta">Instagram</button>
          <button type="button" class="btn" id="s-copy">Copy link</button>
        </div>
        <p id="s-say" class="share__say" role="status"></p>
      </div>
    </div>`,
    /** The viewer moved to another item: close the panel and forget the old photo. */
    show(i) { item = i; job++; photo = null; open(false); say(''); },
    bind() {
      const whats = () => { $('s-whats').href = 'https://wa.me/?text=' + encodeURIComponent(`${caption()}\n${PVC.itemLink(item)}`); };
      $('v-share-btn').addEventListener('click', () => {
        const on = $('v-share').hidden; open(on); if (!on) return;
        $('s-text').value = PVC.captionFor(item); whats(); prepare();
        $('v-share').scrollIntoView({ block: 'nearest' });
      });
      $('s-text').addEventListener('input', whats);
      $('s-text').addEventListener('keydown', e => e.stopPropagation());   // arrow keys move the cursor, not the photos
      $('s-send').addEventListener('click', sendPhoto);
      $('s-insta').addEventListener('click', forInstagram);
      $('s-copy').addEventListener('click', async () => { const link = PVC.itemLink(item); say(await copy(link) ? 'Link copied.' : `Copy this link: ${PVC.esc(link)}`); });
    }
  };
})(window.PVCollection);
