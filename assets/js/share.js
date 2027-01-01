/* PV Collection: sharing one item to WhatsApp, Facebook, Instagram or any app on the phone, plus a link that opens it. */
(function (PVC) {
  'use strict';
  const SITE = 'https://creatorsputy.art/';   // used for links while running on your own computer; change it if the domain changes
  const WIDE = 1080, TALL = 1350;             // 4:5, the tallest post Instagram shows without cropping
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

  // ── Picture: a card like the viewer, with both sides, the flag, title and details ──
  const load = src => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = src; });
  async function firstThatLoads(paths) {
    for (const p of paths.filter(Boolean)) { try { return await load(await PVC.resolveImageSrc(p)); } catch (e) { /* try the next copy */ } }
    return null;
  }
  /** Splits text into lines that fit, ending the last one with … if there are too many. */
  function wrap(g, text, width, max) {
    const lines = [''];
    for (const w of text.split(/\s+/)) {
      const n = lines.length - 1, t = lines[n] ? lines[n] + ' ' + w : w;
      if (!lines[n] || g.measureText(t).width <= width) lines[n] = t; else lines.push(w);
    }
    const kept = lines.slice(0, max);
    if (lines.length > max) kept[max - 1] += '…';
    return kept.map(l => { while (g.measureText(l).width > width && l.length > 2) l = l.replace(/.…?$/, '…'); return l; });
  }
  async function makePhoto(i) {
    const shots = PVC.photosOf(i).slice(0, 2);
    const imgs = (await Promise.all((shots.length ? shots : [{}]).map((s, n) => firstThatLoads([s.url, n ? '' : i.thumbnail])))).filter(Boolean);
    if (!imgs.length) return null;
    const flagSrc = (PVC.flag(i.country).match(/src="([^"]+)"/) || [])[1], flag = flagSrc && await load(flagSrc).catch(() => null);
    const face = getComputedStyle(document.body).fontFamily, font = (weight, size) => `${weight} ${size}px ${face}`;
    await Promise.all([500, 800].map(w => document.fonts.load(font(w, 40), i.title))).catch(() => {});

    const c = document.createElement('canvas'); c.width = WIDE; c.height = TALL;
    const g = c.getContext('2d'), tone = PVC.tone && PVC.tone(i), left = 64, full = WIDE - left * 2;
    g.imageSmoothingQuality = 'high'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#fff'; g.fillRect(0, 0, WIDE, TALL);

    // The words are measured first, and the photos get all the room above them.
    let size = 76, title;
    do { size -= 4; g.font = font(800, size); g.letterSpacing = '-1.5px'; title = wrap(g, i.title, full, 9); } while (title.length > 2 && size > 48);
    title = wrap(g, i.title, full, 3); g.letterSpacing = '0px';
    const worth = i.denomination && /\D/.test(i.denomination) ? i.denomination : '';   // a bare "10" says nothing on its own
    const facts = Object.entries({ Type: PVC.TYPES[PVC.typeOf(i)], Year: i.year || 'Undated', Denomination: worth, Material: i.material, Continent: i.continent }).filter(([, v]) => v).slice(0, 4);
    const line = size * 1.08, row = 62, words = 100 + title.length * line + 26 + facts.length * row + 84, stage = Math.round(TALL - words);

    // Photos: notes one above the other, coins side by side, whichever shows them larger.
    g.globalAlpha = .34; g.fillStyle = tone ? tone[2] : '#bbbbbb'; g.fillRect(0, 0, WIDE, stage); g.globalAlpha = 1;
    const edge = 44, gap = 28, n = imgs.length, w = WIDE - edge * 2, h = stage - edge * 2;
    const fit = (bw, bh) => imgs.map(m => Math.min(bw / m.naturalWidth, bh / m.naturalHeight));
    const area = f => f.reduce((s, k, x) => s + k * k * imgs[x].naturalWidth * imgs[x].naturalHeight, 0);
    const down = fit(w, (h - gap * (n - 1)) / n), across = fit((w - gap * (n - 1)) / n, h), stacked = area(down) >= area(across), scale = stacked ? down : across;
    const box = imgs.map((m, x) => [m.naturalWidth * scale[x], m.naturalHeight * scale[x]]), along = stacked ? 1 : 0;
    let at = ((stacked ? stage : WIDE) - box.reduce((s, b) => s + b[along], 0) - gap * (n - 1)) / 2;
    imgs.forEach((m, x) => {
      const [bw, bh] = box[x];
      g.drawImage(m, stacked ? (WIDE - bw) / 2 : at, stacked ? at : (stage - bh) / 2, bw, bh);
      at += box[x][along] + gap;
    });

    // Flag and country, title, details, site address.
    let y = stage + 72, x = left;
    if (flag) { g.drawImage(flag, x, y - 34, 63, 42); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(x, y - 34, 63, 42); x += 83; }
    g.fillStyle = '#1a1a1a'; g.font = font(500, 38); g.fillText(wrap(g, i.country || '', WIDE - left - x, 1)[0], x, y);
    y += 28; g.font = font(800, size); g.letterSpacing = '-1.5px';
    title.forEach(t => { y += line; g.fillText(t, left, y); }); g.letterSpacing = '0px';
    y += 26; g.font = font(500, 34);
    facts.forEach(([k, v]) => {
      g.fillStyle = '#5c5c5c'; g.fillText(k, left, y + 42);
      g.fillStyle = '#1a1a1a'; g.fillText(wrap(g, String(v), full - 290, 1)[0], left + 290, y + 42);
      y += row; g.fillStyle = '#d6d6d6'; g.fillRect(left, y - 2, full, 2);
    });
    g.fillStyle = '#5a1fd1'; g.font = font(800, 30); g.fillText('PV Collection', left, TALL - 32);
    g.textAlign = 'right'; g.fillStyle = '#5c5c5c'; g.font = font(500, 30); g.fillText(new URL(SITE).host, WIDE - left, TALL - 32);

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
    say(PVC.isLocal() ? 'The link opens this item on your public site once you have pushed it.' : send.hidden ? '' : 'Share photo opens your phone’s menu: choose Instagram, WhatsApp, Facebook or another app.');
  }
  const open = on => { $('v-share').hidden = !on; $('v-share-btn').setAttribute('aria-expanded', on); };

  PVC.share = {
    MARKUP: `<div class="viewer__share">
      <button type="button" class="btn btn--main" id="v-share-btn" aria-expanded="false" aria-controls="v-share">Share</button>
      <div class="share" id="v-share" hidden>
        <div class="share__post"><img id="s-photo" alt="The picture that will be shared" hidden>
          <label><span>Caption</span><textarea id="s-text" rows="5"></textarea></label></div>
        <div class="share__to">
          <button type="button" class="btn" id="s-send">Share photo</button>
          <a class="btn" id="s-whats" target="_blank" rel="noopener">WhatsApp</a>
          <a class="btn" id="s-face" target="_blank" rel="noopener">Facebook</a>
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
        $('s-face').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(PVC.itemLink(item));
        $('v-share').scrollIntoView({ block: 'nearest' });
      });
      $('s-text').addEventListener('input', whats);
      $('s-text').addEventListener('keydown', e => e.stopPropagation());   // arrow keys move the cursor, not the photos
      // Facebook builds the post from the link alone and lets no site fill in the text, so the caption is copied for pasting.
      $('s-face').addEventListener('click', async () => { const i = item; if (await copy(caption()) && i === item) say('Caption copied. Paste it into your Facebook post.'); });
      $('s-send').addEventListener('click', sendPhoto);
      $('s-insta').addEventListener('click', forInstagram);
      $('s-copy').addEventListener('click', async () => { const link = PVC.itemLink(item); say(await copy(link) ? 'Link copied.' : `Copy this link: ${PVC.esc(link)}`); });
    }
  };
})(window.PVCollection);
