/* منصة العمدة — زر «الدفع» جوه شاشة المجموعة
   ------------------------------------------------------------------
   بيسجّل دفع شهر واحد للطالب اللي كشفه هو كتبه، في المجموعة اللي هو
   واقف عليها. الكتابة بنفس شكل اللي شاشة التسجيل السريع بتكتبه:
   خانة الشهر في قناع الدفع (حقل ١٢) والتاريخ في خانات الدفع (حقل ١٨)،
   والشهر بيتحسب من سبتمبر بداية السنة الدراسية — زي ما التطبيق بيحسبه.
   مفيش أي شبكة هنا: قراءة وكتابة على صفوف الجهاز بس. */
(function () {
  var CFG_KEY = 'omda-sync.v1';
  var MONTH_START = 9;   /* سبتمبر = أول شهر في السنة الدراسية */

  function rows() {
    try { if (window.OmdaSync && window.OmdaSync.readRows) return Promise.resolve(window.OmdaSync.readRows()); } catch (e) {}
    return Promise.resolve([]);
  }
  function write(all) {
    try { if (window.OmdaSync && window.OmdaSync.writeRows) return Promise.resolve(window.OmdaSync.writeRows(all)); } catch (e) {}
    return Promise.resolve(false);
  }

  /* رقم الشهر في السنة الدراسية: سبتمبر = ٠ */
  function schoolMonth(d) {
    var m = (d || new Date()).getMonth() + 1;
    return (m - MONTH_START + 12) % 12;
  }
  function today() {
    var d = new Date();
    var p = function (n) { return ('0' + n).slice(-2); };
    return String(d.getFullYear()) + p(d.getMonth() + 1) + p(d.getDate());
  }
  function maskOf(v) { return parseInt(String(v || '0'), 36) || 0; }
  function datesOf(v) {
    var out = {};
    String(v || '').split(';').forEach(function (p) {
      var i = p.indexOf(':');
      if (i > 0) out[p.slice(0, i)] = p.slice(i + 1);
    });
    return out;
  }
  function datesStr(o) {
    var parts = [];
    for (var k in o) if (o.hasOwnProperty(k) && o[k]) parts.push(k + ':' + o[k]);
    return parts.join(';');
  }
  function digits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''); }

  function matches(all, group, code) {
    var c = digits(code);
    if (!c) return [];
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var r = all[i];
      if (!r || String(r[23] || '') !== '') continue;
      if (String(r[15] || '').trim() !== group) continue;
      if (digits(r[9]) === c || digits(r[4]) === c) out.push(r);
    }
    return out;
  }

  /* ---------------- الواجهة ---------------- */
  var host = null;
  function close() { if (host && host.parentNode) host.parentNode.removeChild(host); host = null; }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (!attrs.hasOwnProperty(k)) continue;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'style') n.style.cssText = attrs[k];
      else if (k.slice(0, 2) === 'on') n[k] = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  var BTN = 'font:inherit;font-size:16px;font-weight:700;padding:10px 14px;border-radius:12px;border:1px solid #14897a;background:#0e6b5f;color:#eaf7f4';
  var BTN2 = 'font:inherit;font-size:16px;font-weight:700;padding:10px 14px;border-radius:12px;border:1px solid #2b4a45;background:#12211f;color:#cfe9e3';
  var SM = 'font-size:12px;color:#8fb8b2;line-height:1.5';

  function open(groupName) {
    var group = String(groupName || '').trim();
    close();
    var msgBox = el('div', { style: 'min-height:22px;' + SM });
    var undoBox = el('div');
    var input = el('input', {
      type: 'text', inputmode: 'numeric', dir: 'ltr',
      placeholder: 'رقم الكشف',
      style: 'font:inherit;font-size:20px;font-weight:800;text-align:center;padding:12px;border-radius:12px;border:1px solid #2b4a45;background:#0b1514;color:#eaf7f4;width:100%;box-sizing:border-box'
    });
    var go = el('button', { style: BTN + ';width:100%;margin-top:10px', text: 'تم' });
    var body = el('div', { style: 'display:flex;flex-direction:column;gap:8px' }, [
      el('div', { style: 'font-weight:800;font-size:17px;text-align:center', text: 'دفع — مجموعة ' + (group || '—') }),
      el('div', { style: SM + ';text-align:center', text: 'اكتب رقم الكشف وهو هيقولك اسم الطالب قبل ما تسجّل.' }),
      input, go, msgBox, undoBox
    ]);
    var box = el('div', {
      dir: 'rtl',
      style: 'position:fixed;inset:auto 0 0 0;z-index:2147483002;background:#12211f;border-top:1px solid #2b4a45;border-radius:18px 18px 0 0;padding:16px;box-shadow:0 -8px 30px rgba(0,0,0,.45)'
    }, [
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px' }, [
        el('button', { style: BTN2 + ';padding:6px 12px;font-size:14px', text: 'إغلاق', onclick: close }),
        el('span', { style: SM, text: group ? ('مجموعة ' + group) : 'من غير مجموعة' })
      ]),
      body
    ]);
    host = el('div', { style: 'position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.45)' }, [box]);
    host.onclick = function (e) { if (e.target === host) close(); };
    document.body.appendChild(host);
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 100);

    var found = null, pendingConfirm = false;

    function say(t, ok) { msgBox.textContent = t || ''; msgBox.style.color = ok ? '#5eead4' : '#ffd9d3'; }
    function reset() { found = null; pendingConfirm = false; undoBox.innerHTML = ''; }

    input.addEventListener('input', function () {
      var v = input.value;
      reset();
      if (!digits(v)) { say('', true); return; }
      rows().then(function (all) {
        var hit = matches(all || [], group, v);
        if (!hit.length) { say('مفيش طالب بالكشف ده في مجموعة ' + (group || '—') + '.', false); return; }
        if (hit.length > 1) {
          say('فيه ' + hit.length + ' طالب بالكشف ده: ' + hit.map(function (r) { return r[1]; }).join('، ') + ' — اكتب الكود بدل الكشف.', false);
          return;
        }
        found = hit[0];
        var e = schoolMonth();
        var paid = (maskOf(found[12]) & (1 << e)) !== 0;
        var when = datesOf(found[18])[String(e)] || '';
        say(paid
          ? (found[1] + ' دفع الشهر ده' + (when ? (' يوم ' + when.slice(6, 8) + '/' + when.slice(4, 6)) : '') + '. دوس «تم» لو عايز تسجله تاني.')
          : (found[1] + ' — هيتسجل دفع الشهر ده.'), !paid);
        pendingConfirm = true;
      });
    });

    go.onclick = function () {
      var v = input.value;
      if (!digits(v)) { say('اكتب رقم الكشف الأول.', false); return; }
      rows().then(function (all) {
        all = all || [];
        var hit = matches(all, group, v);
        if (!hit.length) { say('مفيش طالب بالكشف ده في مجموعة ' + (group || '—') + '.', false); return; }
        if (hit.length > 1) { say('أكتر من طالب بالكشف ده — اكتب الكود.', false); return; }
        var row = hit[0];
        var e = schoolMonth();
        var beforeMask = String(row[12] || '');
        var beforeDates = String(row[18] || '');
        var mask = maskOf(row[12]) | (1 << e);
        var dts = datesOf(row[18]);
        dts[String(e)] = today();
        row[12] = mask.toString(36);
        row[18] = datesStr(dts);
        write(all).then(function (ok) {
          if (!ok) { say('مقدرتش أسجّل على الجهاز. جرب تاني.', false); return; }
          say('اتسجل دفع ' + (row[1] || 'الطالب') + ' — ' + (group ? ('مجموعة ' + group) : 'من غير مجموعة') + '.', true);
          input.value = '';
          found = null;
          undoBox.innerHTML = '';
          undoBox.appendChild(el('button', {
            style: BTN2 + ';width:100%;margin-top:6px', text: 'تراجع عن الدفع',
            onclick: function () {
              rows().then(function (all2) {
                var hit2 = matches(all2 || [], group, v);
                if (!hit2.length) { say('مش لاقي الطالب دلوقتي.', false); return; }
                var r2 = hit2[0];
                r2[12] = beforeMask;
                r2[18] = beforeDates;
                write(all2).then(function (ok2) {
                  undoBox.innerHTML = '';
                  say(ok2 ? ('اتلغى الدفع عن ' + (r2[1] || 'الطالب') + '.') : 'مقدرتش ألغي. جرب تاني.', ok2);
                });
              });
            }
          }));
        });
      });
    };
  }

  window.OmdaPay = { open: open, _schoolMonth: schoolMonth };
})();
