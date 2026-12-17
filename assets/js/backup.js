/* Automatic backup of the workspace to a folder on this computer.
 * Uses the File System Access API (Chrome / Edge on a desktop computer); in other browsers Export workspace stays the way to back up.
 * The chosen folder is remembered in IndexedDB. The copies go into its subfolder PROJECTS FOLDER (created when missing),
 * or straight into the chosen folder when that is itself named PROJECTS FOLDER. After every save the site writes
 *   PROJECTS FOLDER/dc-assessment-backup.json                      the latest copy
 *   PROJECTS FOLDER/history/dc-assessment-backup-YYYY-MM-DD.json   the last copy of each day
 * Both hold every dcpa_* browser key (projects, simulation changes, currency, language) as a full browser backup:
 *   { app, version: 3, kind: 'full-browser-backup', exported, source, browser, projects, localStorage }
 * Import under My projects reads the projects of such a file. Nothing leaves the computer.
 * DCBackup.saved() after a workspace save (may ask the browser's permission: call it from a click),
 * DCBackup.changed() after other changes (waits 3 s, never asks). */
(function (g) {
  'use strict';
  var FILE = 'dc-assessment-backup.json', HIST = 'history', SUB = 'PROJECTS FOLDER', IDB = 'dcpa_backup', STORE = 'kv', KEY = 'folder';
  var S = { ready: false, dir: null, name: '', perm: '', last: 0, error: '', busy: false };
  var subs = [], lastSig = '', timer = null, queue = Promise.resolve();

  function supported() { return typeof g.showDirectoryPicker === 'function' && !!g.indexedDB && g.isSecureContext !== false; }
  function state() { return { supported: supported(), ready: S.ready, linked: !!S.dir, name: S.name, sub: S.dir && !direct() ? SUB : '', perm: S.perm, last: S.last, error: S.error, busy: S.busy }; }
  function emit() { var st = state(); subs.forEach(function (f) { try { f(st); } catch (e) { } }); }

  /* one small IndexedDB store keeps the folder handle (handles cannot go into localStorage) */
  function idb(mode, fn) {
    return new Promise(function (resolve, reject) {
      var rq = g.indexedDB.open(IDB, 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore(STORE); };
      rq.onerror = function () { reject(rq.error); };
      rq.onsuccess = function () {
        var db = rq.result, tx = db.transaction(STORE, mode), req = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { db.close(); resolve(req ? req.result : undefined); };
        tx.onerror = tx.onabort = function () { db.close(); reject(tx.error); };
      };
    });
  }
  function remember() { return idb('readwrite', function (st) { return st.put({ dir: S.dir, last: S.last }, KEY); }); }
  function forget() { return idb('readwrite', function (st) { return st.delete(KEY); }); }

  function two(n) { return (n < 10 ? '0' : '') + n; }
  function day(d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function errText(e) { return (e && (e.message || e.name)) || String(e); }
  function snapshot() {
    var data = {}, projects = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('dcpa_') === 0) data[k] = localStorage.getItem(k); }
    try { projects = (JSON.parse(data.dcpa_db || 'null') || {}).projects || []; } catch (e) { }
    return { data: data, projects: projects };
  }

  /* 'granted' | 'prompt' | 'denied'; ask = may show the browser's question (only works right after a click) */
  async function permission(ask) {
    var p = 'granted';
    if (S.dir.queryPermission) { try { p = await S.dir.queryPermission({ mode: 'readwrite' }); } catch (e) { p = 'prompt'; } }
    if (p !== 'granted' && ask && S.dir.requestPermission) { try { p = await S.dir.requestPermission({ mode: 'readwrite' }); } catch (e) { } }
    S.perm = p;
    return p;
  }
  async function put(dir, name, text) {
    var fh = await dir.getFileHandle(name, { create: true }), w = await fh.createWritable();
    try { await w.write(text); await w.close(); } catch (e) { try { await w.abort(); } catch (x) { } throw e; }
  }
  /* where the copies go: PROJECTS FOLDER inside the chosen folder, or the chosen folder itself when it has that name */
  function direct() { return String(S.name || '').toLowerCase() === SUB.toLowerCase(); }
  function target() { return direct() ? Promise.resolve(S.dir) : S.dir.getDirectoryHandle(SUB, { create: true }); }
  /* -> 'saved' | 'unchanged' | 'off' | 'paused' | 'failed' */
  async function write(opt) {
    if (!S.dir) return 'off';
    if (await permission(opt.ask) !== 'granted') { emit(); return 'paused'; }
    var snap = snapshot(), sig = JSON.stringify(snap.data);
    if (sig === lastSig && !opt.force) return 'unchanged';
    var now = new Date(), text = JSON.stringify({ app: 'Data Center Project Assessment', version: 3, kind: 'full-browser-backup', exported: now.toISOString(),
      source: location.origin + location.pathname, browser: navigator.userAgent, projects: snap.projects, localStorage: snap.data }, null, 2);
    S.busy = true; emit();
    try {
      var dir = await target();
      await put(dir, FILE, text);
      await put(await dir.getDirectoryHandle(HIST, { create: true }), 'dc-assessment-backup-' + day(now) + '.json', text);
      S.last = now.getTime(); S.error = ''; lastSig = sig;
      remember().catch(function () { });
      return 'saved';
    } catch (e) {
      S.error = errText(e); lastSig = '';
      return 'failed';
    } finally { S.busy = false; emit(); }
  }
  function backup(opt) { var run = queue.then(function () { return write(opt || {}); }); queue = run.catch(function () { }); return run; }

  async function choose() {
    if (!supported()) return 'unsupported';
    var dir;
    try { dir = await g.showDirectoryPicker({ id: 'dcpa-backup', mode: 'readwrite' }); }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; S.error = errText(e); emit(); return 'failed'; }
    clearTimeout(timer);
    S.dir = dir; S.name = dir.name || ''; S.perm = 'granted'; S.error = ''; S.last = 0; lastSig = '';
    try { await remember(); } catch (e) { }
    return backup({ ask: true, force: true });
  }
  function now() { return backup({ ask: true, force: true }); }
  function saved() { return S.dir ? backup({ ask: true }) : Promise.resolve('off'); }
  function changed() { if (!S.dir) return; clearTimeout(timer); timer = setTimeout(function () { backup({}); }, 3000); }
  function off() { clearTimeout(timer); S.dir = null; S.name = ''; S.perm = ''; S.last = 0; S.error = ''; lastSig = ''; emit(); return forget().catch(function () { }); }
  function onChange(f) { subs.push(f); }

  /* the folder chosen on an earlier visit */
  (async function () {
    if (supported()) {
      try {
        var rec = await idb('readonly', function (st) { return st.get(KEY); });
        if (rec && rec.dir) { S.dir = rec.dir; S.name = rec.dir.name || ''; S.last = rec.last || 0; await permission(false); }
      } catch (e) { }
    }
    S.ready = true; emit();
  })();

  g.DCBackup = { supported: supported, state: state, onChange: onChange, choose: choose, now: now, saved: saved, changed: changed, off: off, file: FILE, history: HIST, sub: SUB };
})(window);
