/* PV Collection: writing straight into the project folder (Chrome and Edge). */
(function (PVC) {
  'use strict';
  const DB = 'pvc2-folder', STORE = 'handles', KEY = 'root';   // separate from the original app's folder
  let root = null, ready = false;

  const db = () => new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const remember = async h => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(h, KEY); t.oncomplete = ok; t.onerror = () => no(t.error); }); };
  const recall = async () => { const d = await db(); return new Promise((ok, no) => { const r = d.transaction(STORE).objectStore(STORE).get(KEY); r.onsuccess = () => ok(r.result || null); r.onerror = () => no(r.error); }); };

  async function write(path, content) {
    const parts = path.split('/'), name = parts.pop();
    let dir = root;
    for (const p of parts) dir = await dir.getDirectoryHandle(p, { create: true });
    const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await w.write(content); await w.close();
  }

  PVC.folder = {
    supported: () => typeof window.showDirectoryPicker === 'function',
    ready: () => ready,
    waiting: () => !!root && !ready,          // remembered, but the browser wants a click first
    name: () => root ? root.name : '',
    write,
    async restore() {
      if (!this.supported()) return;
      try { root = await recall(); ready = !!root && await root.queryPermission({ mode: 'readwrite' }) === 'granted'; } catch (e) { root = null; }
    },
    /** Returns true when connected, false when cancelled. Throws with a readable message otherwise. */
    async connect() {
      if (this.waiting() && await root.requestPermission({ mode: 'readwrite' }) === 'granted') return (ready = true);
      let picked;
      try { picked = await window.showDirectoryPicker({ mode: 'readwrite' }); } catch (e) { if (e.name === 'AbortError') return false; throw e; }
      // Guard against picking the original app's folder by mistake: only this version has countries.js.
      try { await (await (await picked.getDirectoryHandle('assets')).getDirectoryHandle('js')).getFileHandle('countries.js'); }
      catch (e) { throw new Error(`"${picked.name}" is not this app's folder. Choose the folder that contains this version's admin.html.`); }
      root = picked; ready = true;
      await remember(root).catch(() => {});
      return true;
    }
  };
})(window.PVCollection);
