/* Omda encrypted backup: AES-GCM with a PBKDF2 key derived from the lock code. */
(function () {
  var enc = new TextEncoder();
  var dec = new TextDecoder();
  function b64(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function ub64(str) {
    var s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b;
  }
  function derive(code, salt) {
    return crypto.subtle.importKey('raw', enc.encode('omda-backup|' + code), { name: 'PBKDF2' }, false, ['deriveKey'])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: salt, iterations: 120000, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      });
  }
  window.OmdaEnc = {
    seal: async function (plain, code) {
      if (!window.crypto || !crypto.subtle) throw new Error('no-crypto');
      var salt = crypto.getRandomValues(new Uint8Array(16));
      var iv = crypto.getRandomValues(new Uint8Array(12));
      var key = await derive(code, salt);
      var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(plain));
      return 'SCENC1.' + b64(salt) + '.' + b64(iv) + '.' + b64(ct);
    },
    open: async function (payload, code) {
      if (!window.crypto || !crypto.subtle) throw new Error('no-crypto');
      var m = /^SCENC1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(payload).trim());
      if (!m) throw new Error('format');
      var key = await derive(code, ub64(m[1]));
      var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(m[2]) }, key, ub64(m[3]));
      return dec.decode(pt);
    }
  };
})();
