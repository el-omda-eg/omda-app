/* منصة العمدة - service worker
   الشبكة الأول لكل حاجة تخص التطبيق: الصفحة وكل ملفاته.
   لو الشبكة ردت في خلال ٣.٥ ثانية، الرد ده هو اللي بيتعرض وبيتخزن — يعني أي بناء
   جديد بيوصل بمجرد ما الصفحة تفتح، من غير ما نمسح كاش ولا نلغي تسجيل.
   لو الشبكة وقعت أو اتأخرت، بنرجع للكاش — عشان المنصة تفتح على الباب من غير نت.
   أي طلب على سيرفر تاني (زي جوجل شيت) بيعدي زي ما هو من غير أي تدخل. */
var BUILD = 'dev';
try { BUILD = new URL(self.location.href).searchParams.get('v') || 'dev'; } catch (e) {}
var CACHE = 'omda-pwa-' + BUILD;
var V = '?v=' + BUILD;
var NET_TIMEOUT = 3500;
var CORE = [
  './',
  './index.html',
  './manifest.json',
  './styles.css' + V,
  './app-00.js' + V,
  './app-seal.js' + V,
  './app-store.js' + V,
  './app-react.js' + V,
  './app-core.js' + V,
  './app-sync.js' + V,
  './app-assistant.js' + V,
  './app-extras.js' + V,
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png'
];

function abs(p) {
  return new URL(p, self.registration.scope).href;
}

function scopePath() {
  try { return new URL(self.registration.scope).pathname; } catch (e) { return '/'; }
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (p) {
        return c.add(abs(p)).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* شبكة الأول بمهلة: بنجيب من الشبكة، ولو اتأخرت أو وقعت بنرجع للكاش */
function netFirst(req, cacheKey) {
  return new Promise(function (resolve) {
    var settled = false;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      caches.open(CACHE).then(function (c) {
        return c.match(cacheKey).then(function (hit) { return hit || c.match(req); });
      }).then(function (hit) {
        if (hit) resolve(hit);
        else {
          fetch(req).then(resolve).catch(function () {
            resolve(new Response('', { status: 503, statusText: 'offline' }));
          });
        }
      }).catch(function () {
        fetch(req).then(resolve).catch(function () {
          resolve(new Response('', { status: 503, statusText: 'offline' }));
        });
      });
    }, NET_TIMEOUT);

    fetch(req).then(function (res) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (res && res.ok) {
        caches.open(CACHE).then(function (c) {
          try { c.put(cacheKey, res.clone()); } catch (e1) {}
        }).catch(function () {});
      }
      resolve(res);
    }).catch(function () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      caches.open(CACHE).then(function (c) {
        return c.match(cacheKey).then(function (hit) { return hit || c.match(req); });
      }).then(function (hit) {
        resolve(hit || new Response('', { status: 503, statusText: 'offline' }));
      }).catch(function () {
        resolve(new Response('', { status: 503, statusText: 'offline' }));
      });
    });
  });
}

/* كاش الأول: الصفحة وملفاتها بتظهر من الكاش على طول، والتحديث بيحصل في الخلفية.
   الملفات كلها باسم نسخة (?v=BUILD) والـsw نفسه بيتغير مع كل بناء، فالكاش مش بيدّي نسخة قديمة. */
function cacheFirst(req, cacheKey) {
  return caches.open(CACHE).then(function (c) {
    return c.match(cacheKey).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          try { c.put(cacheKey, res.clone()); } catch (e1) {}
        }
        return res;
      }).catch(function () { return null; });
      if (hit) return hit;
      return net.then(function (res) {
        return res || new Response('', { status: 503, statusText: 'offline' });
      });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* نسخة البناء تعدي على الشبكة على طول: متتخزنش ومتتقريش من الكاش */
  if (url.pathname.slice(-12) === 'version.json') return;

  var appPath = scopePath();
  if (url.pathname.indexOf(appPath) !== 0) return;   /* بره نطاق التطبيق: سيبها للشبكة */

  var noStore = new Request(req.url, { method: 'GET', headers: req.headers, cache: 'no-store', redirect: 'follow', credentials: 'same-origin' });

  if (req.mode === 'navigate') {
    /* الصفحة من الشبكة الأول: كده أي بناء جديد بيوصل من أول فتحة،
       والكاش بيفضل بديل لو النت واقع أو اتأخر. */
    e.respondWith(netFirst(noStore, abs('./index.html')));
    return;
  }

  e.respondWith(cacheFirst(noStore, req.url));
});
