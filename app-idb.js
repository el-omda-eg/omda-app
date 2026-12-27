/* منصة العمدة — مخزن الطلبة الكبير (IndexedDB)
   ------------------------------------------------------------------
   سجل لكل طالب، سعة أكبر بكتير من localStorage (١٠ جيجا مقاسة على نفس الموقع)،
   والترحيل من المخزن القديم بيتم مرة واحدة وبإثبات: عدد قبل وعدد بعد،
   ولو أي خطوة فشلت القديم بيفضل زي ما هو والمنصة تفضل شغالة عليه.
*/
(function () {
  'use strict';
  var DB = 'omda-v6', ST = 'students', MT = 'meta', FLAG = 'omda-store.v6';
  var readyFlag = false;

  function flagGet() { try { return localStorage.getItem(FLAG); } catch (e) { return null; } }
  function flagSet(v) { try { localStorage.setItem(FLAG, v); return true; } catch (e) { return false; } }

  function open() {
    return new Promise(function (res, rej) {
      var r;
      try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = function () {
        var db = r.result;
        try { if (!db.objectStoreNames.contains(ST)) db.createObjectStore(ST, { keyPath: 'sid' }); } catch (e) {}
        try { if (!db.objectStoreNames.contains(MT)) db.createObjectStore(MT); } catch (e) {}
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error || new Error('idb-open')); };
      r.onblocked = function () { rej(new Error('idb-blocked')); };
    });
  }

  function count() {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction([ST], 'readonly');
        var q = t.objectStore(ST).count();
        q.onsuccess = function () { res(q.result); };
        q.onerror = function () { rej(q.error); };
      }).then(function (n) { try { db.close(); } catch (e) {} return n; }, function (e) { try { db.close(); } catch (_) {} throw e; });
    });
  }

  function readAll() {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var out = [];
        var t = db.transaction([ST], 'readonly');
        var cur = t.objectStore(ST).openCursor();
        cur.onsuccess = function () {
          var c = cur.result;
          if (!c) return;
          out.push(c.value.row);
          c.continue();
        };
        t.oncomplete = function () { res(out); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('aborted')); };
      }).then(function (rows) { try { db.close(); } catch (e) {} return rows; }, function (e) { try { db.close(); } catch (_) {} throw e; });
    });
  }

  /* كتابة كل السطور في معاملة واحدة: يا كلها تتحفظ يا ولا حاجة */
  function writeAll(items) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction([ST], 'readwrite');
        var st = t.objectStore(ST);
        var i;
        try {
          for (i = 0; i < items.length; i++) st.put({ sid: items[i].sid, row: items[i].row });
        } catch (e) { rej(e); return; }
        t.oncomplete = function () { res(items.length); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('aborted')); };
      }).then(function (n) { try { db.close(); } catch (e) {} return n; }, function (e) { try { db.close(); } catch (_) {} throw e; });
    });
  }

  function putMany(items) {
    if (!items || !items.length) return Promise.resolve(0);
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction([ST], 'readwrite');
        var st = t.objectStore(ST);
        var i;
        try { for (i = 0; i < items.length; i++) st.put({ sid: items[i].sid, row: items[i].row }); }
        catch (e) { rej(e); return; }
        t.oncomplete = function () { res(items.length); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('aborted')); };
      }).then(function (n) { try { db.close(); } catch (e) {} return n; }, function (e) { try { db.close(); } catch (_) {} throw e; });
    });
  }

  function removeMany(sids) {
    if (!sids || !sids.length) return Promise.resolve(0);
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction([ST], 'readwrite');
        var st = t.objectStore(ST);
        sids.forEach(function (s) { try { st.delete(s); } catch (e) {} });
        t.oncomplete = function () { res(sids.length); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('aborted')); };
      }).then(function (n) { try { db.close(); } catch (e) {} return n; }, function (e) { try { db.close(); } catch (_) {} throw e; });
    });
  }

  function drop() {
    return new Promise(function (res) {
      try { var r = indexedDB.deleteDatabase(DB); r.onsuccess = function () { res(true); }; r.onerror = function () { res(false); }; r.onblocked = function () { res(false); }; }
      catch (e) { res(false); }
    });
  }

  /* ترحيل بإثبات: بنكتب، بنقرا تاني، بنقارن العدد والبصمة، وبعدها بس بنقلب العلم */
  function migrate(items, fingerprint) {
    if (!items || !items.length) return Promise.resolve({ ok: true, count: 0, why: 'empty' });
    return drop().then(function () { return writeAll(items); }).then(function (n) {
      return readAll().then(function (back) {
        if (!back || back.length !== items.length) return { ok: false, count: back ? back.length : 0, why: 'count_mismatch' };
        var a = back.map(fingerprint).sort().join('|');
        var b = items.map(function (x) { return fingerprint(x.row); }).sort().join('|');
        if (a !== b) return { ok: false, count: back.length, why: 'fingerprint_mismatch' };
        flagSet('ready'); readyFlag = true;
        return { ok: true, count: back.length, why: 'migrated' };
      });
    }).catch(function (e) { return { ok: false, count: 0, why: String(e && e.message || e) }; });
  }

  function ready() { if (readyFlag) return true; var f = flagGet(); return f === 'ready'; }
  function available() { try { return !!window.indexedDB; } catch (e) { return false; } }

  /* قياس السعة الحقيقية على الجهاز اللي شغال عليه، وبيتبعت للسيرفر */
  function measureQuota() {
    var out = { supported: available(), quotaMB: null, usedMB: null, wroteMB: 0, failed: null, at: new Date().toISOString() };
    if (!available()) return Promise.resolve(out);
    var probe = 'omda-quota-probe';
    return new Promise(function (res) {
      var r;
      try { r = indexedDB.open(probe, 1); } catch (e) { out.failed = 'open'; res(out); return; }
      r.onupgradeneeded = function () { try { r.result.createObjectStore('kv'); } catch (e) {} };
      r.onerror = function () { out.failed = 'open'; res(out); };
      r.onsuccess = function () {
        var db = r.result, mb = 0;
        var blob = 'x'.repeat(1024 * 1024);
        function step() {
          if (mb >= 60) return done();
          var t;
          try { t = db.transaction(['kv'], 'readwrite'); } catch (e) { out.failed = 'tx'; return done(); }
          try { t.objectStore('kv').put(blob, 'k' + mb); } catch (e) { out.failed = 'put'; return done(); }
          t.oncomplete = function () { mb++; out.wroteMB = mb; step(); };
          t.onerror = function () { out.failed = 'quota'; done(); };
          t.onabort = function () { out.failed = 'quota'; done(); };
        }
        function done() {
          try { db.close(); } catch (e) {}
          try { indexedDB.deleteDatabase(probe); } catch (e) {}
          res(out);
        }
        step();
      };
    }).then(function (o) {
      var est = null;
      try { est = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : null; } catch (e) { est = null; }
      if (!est) return o;
      return est.then(function (e) {
        o.quotaMB = e && e.quota ? Math.round(e.quota / 1048576) : null;
        o.usedMB = e && e.usage ? Math.round(e.usage / 1048576) : null;
        return o;
      }, function () { return o; });
    });
  }


  /* تخزين دائم: بنطلب من المتصفح ما يمسحش البيانات تحت ضغط المساحة */
  function persist() {
    var out = { supported: false, granted: false, already: false, at: new Date().toISOString() };
    try {
      if (!navigator.storage || !navigator.storage.persist) { try { localStorage.setItem('omda-persist.v1', JSON.stringify(out)); } catch (e) {} return Promise.resolve(out); }
      out.supported = true;
      return navigator.storage.persisted().then(function (p) {
        if (p) { out.granted = true; out.already = true; return out; }
        return navigator.storage.persist().then(function (g) { out.granted = !!g; return out; });
      }).then(function (o) {
        try { localStorage.setItem('omda-persist.v1', JSON.stringify(o)); } catch (e) {}
        return o;
      }, function () {
        try { localStorage.setItem('omda-persist.v1', JSON.stringify(out)); } catch (e) {}
        return out;
      });
    } catch (e) { return Promise.resolve(out); }
  }

  function usage() {
    try {
      if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve(null);
      return navigator.storage.estimate().then(function (e) { return { usageMB: e.usage ? +(e.usage / 1048576).toFixed(2) : 0, quotaMB: e.quota ? Math.round(e.quota / 1048576) : null }; }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  window.OmdaIDB = {
    available: available, ready: ready, count: count, readAll: readAll,
    writeAll: writeAll, putMany: putMany, removeMany: removeMany,
    migrate: migrate, drop: drop, measureQuota: measureQuota, flagSet: flagSet, persist: persist, usage: usage
  };
})();
