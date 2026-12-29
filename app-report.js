/* منصة العمدة — كشف درجات المجموعة للطباعة
   ------------------------------------------------------------------
   صفحة واحدة لكل مجموعة: سطر لكل طالب، وعمود لكل أسبوع فيه درجة،
   وفي الآخر متوسط الطالب.

   كل حاجة من صفوف الجهاز نفسه — مفيش أي طلب على الشبكة، ومفيش أي كتابة
   على الشيت. الصفحة بتتفتح في تاب جديد جاهزة للطباعة أو «حفظ PDF»، وده
   اللي بيخلي الملف يطلع من الموبايل من غير كمبيوتر في النص.

   المجموعة اللي أسابيعها كتير بتتقسم: ١٠ أسابيع في كل بلوك، وكل بلوك
   صفحة لوحده باسم الطالب والكود متكررين، عشان ٤٨ أسبوع مايزحموش الورقة. */
(function () {
  var WEEKS_PER_BLOCK = 10;
  var ROWS_PER_PAGE = 24;

  var WEEK_NAMES = ['الأول', 'التاني', 'التالت', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر',
    'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر', 'السابع عشر', 'الثامن عشر',
    'التاسع عشر', 'العشرين', 'الحادي والعشرين', 'الثاني والعشرين', 'الثالث والعشرين', 'الرابع والعشرين',
    'الخامس والعشرين', 'السادس والعشرين', 'السابع والعشرين', 'الثامن والعشرين', 'التاسع والعشرين', 'الثلاثين',
    'الحادي والثلاثين', 'الثاني والثلاثين', 'الثالث والثلاثين', 'الرابع والثلاثين', 'الخامس والثلاثين',
    'السادس والثلاثين', 'السابع والثلاثين', 'الثامن والثلاثين', 'التاسع والثلاثين', 'الأربعين',
    'الحادي والأربعين', 'الثاني والأربعين', 'الثالث والأربعين', 'الرابع والأربعين', 'الخامس والأربعين',
    'السادس والأربعين', 'السابع والأربعين', 'الثامن والأربعين'];

  function weekName(n) { return WEEK_NAMES[n - 1] || ('رقم ' + n); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function weekOfKey(k) {
    var s = String(k == null ? '' : k);
    var m = /-(\d+)\s*$/.exec(s) || /^w(\d+)$/i.exec(s) || /^(\d+)$/.exec(s);
    var w = m ? parseInt(m[1], 10) : 0;
    return (w > 0 && w < 60) ? w : 0;
  }

  function pctOf(v) {
    var m = /(\d+(?:\.\d+)?)\s*(?:\/|من)\s*(\d+(?:\.\d+)?)/.exec(String(v == null ? '' : v));
    if (!m) return null;
    var mx = Number(m[2]);
    if (!mx) return null;
    return Math.max(0, Math.min(100, 100 * Number(m[1]) / mx));
  }

  function jmap(v) {
    if (!v) return {};
    if (typeof v === 'object') return v;
    try { var o = JSON.parse(String(v)); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
  }

  /* صف الجهاز -> اللي الكشف محتاجه */
  function toStudent(r) {
    if (!r || !Array.isArray(r)) return null;
    var hw = {}, ex = {};
    var hwMap = jmap(r[20]);
    for (var k in hwMap) {
      if (!hwMap.hasOwnProperty(k)) continue;
      var w1 = weekOfKey(k);
      if (w1) hw[w1] = String(hwMap[k]);
    }
    String(r[13] || '').split(';').forEach(function (x) {
      if (!x) return;
      var i = x.indexOf(':');
      if (i < 0) return;
      var w2 = weekOfKey(x.slice(0, i));
      if (w2) ex[w2] = x.slice(i + 1);
    });
    return {
      name: String(r[1] || 'بدون اسم'),
      code: String(r[4] || ''),
      roll: String(r[9] || r[4] || ''),
      group: String(r[15] || ''),
      grade: String(r[2] || ''),
      hw: hw, ex: ex,
      del: String(r[23] || '')
    };
  }

  function avgOf(s) {
    var tot = 0, n = 0;
    for (var w in s.hw) { if (!s.hw.hasOwnProperty(w)) continue; var p = pctOf(s.hw[w]); if (p !== null) { tot += p; n++; } }
    for (var w2 in s.ex) { if (!s.ex.hasOwnProperty(w2)) continue; var p2 = pctOf(s.ex[w2]); if (p2 !== null) { tot += p2; n++; } }
    if (!n) return null;
    return { pct: tot / n, n: n };
  }

  function weeksOf(list) {
    var set = {};
    list.forEach(function (s) {
      for (var w in s.hw) if (s.hw.hasOwnProperty(w)) set[w] = 1;
      for (var e in s.ex) if (s.ex.hasOwnProperty(e)) set[e] = 1;
    });
    return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  }

  function sortRows(list) {
    return list.slice().sort(function (a, b) {
      var ra = String(a.roll || a.code || ''), rb = String(b.roll || b.code || '');
      return ra.localeCompare(rb, 'ar', { numeric: true });
    });
  }

  function cell(hwV, exV) {
    var a = hwV ? esc(hwV) : '—';
    var b = exV ? esc(exV) : '—';
    return '<td class="v"><span class="hw">' + a + '</span><span class="ex">' + b + '</span></td>';
  }

  /* الجدول كله: بلوكات أسابيع، وكل بلوك بيتقسم صفحات لو الطلبة كتير */
  function tableBlocks(groupName, students, weeks) {
    var blocks = [];
    for (var i = 0; i < Math.max(weeks.length, 1); i += WEEKS_PER_BLOCK) {
      blocks.push(weeks.slice(i, i + WEEKS_PER_BLOCK));
    }
    if (!weeks.length) blocks = [[]];
    var out = '';
    blocks.forEach(function (block, bi) {
      for (var start = 0; start < Math.max(students.length, 1); start += ROWS_PER_PAGE) {
        var pageRows = students.slice(start, start + ROWS_PER_PAGE);
        out += '<section class="page">';
        out += '<div class="head"><div class="t">كشف درجات ' + esc(groupName ? ('مجموعة ' + groupName) : 'من غير مجموعة') + '</div>';
        out += '<div class="s">' + (block.length ? ('الأسابيع: ' + weekName(block[0]) + ' — ' + weekName(block[block.length - 1])) : 'لسه مفيش درجات مسجلة') + '</div></div>';
        out += '<table><thead><tr><th class="n">الطالب</th><th class="c">كشف</th>';
        block.forEach(function (w) { out += '<th class="w">' + weekName(w) + '</th>'; });
        out += '<th class="avg">المتوسط</th></tr>';
        out += '<tr class="keys"><th></th><th></th>';
        block.forEach(function () { out += '<th class="k"><span>واجب</span><span>امتحان</span></th>'; });
        out += '<th></th></tr></thead><tbody>';
        pageRows.forEach(function (s) {
          out += '<tr><td class="n">' + esc(s.name) + '</td><td class="c">' + esc(s.roll || s.code) + '</td>';
          block.forEach(function (w) { out += cell(s.hw[w], s.ex[w]); });
          var a = avgOf(s);
          out += '<td class="avg">' + (a ? (Math.round(a.pct) + '٪') : '—') + '</td></tr>';
        });
        out += '</tbody></table>';
        out += '<div class="foot">' + esc(groupName ? ('مجموعة ' + groupName) : 'من غير مجموعة') +
          (blocks.length > 1 ? (' — جزء ' + (bi + 1) + ' من ' + blocks.length) : '') +
          ' — ' + students.length + ' طالب</div>';
        out += '</section>';
      }
    });
    return out;
  }

  function pageHtml(groupName, students, weeks) {
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>كشف درجات ' + esc(groupName || '') + '</title><style>' +
      '@page{size:A4 portrait;margin:10mm}' +
      'html,body{margin:0;padding:0;background:#eef1f4;font-family:"Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif;color:#12211f}' +
      '.bar{position:sticky;top:0;display:flex;gap:10px;justify-content:center;padding:10px;background:#0e6b5f}' +
      '.bar button{font:inherit;font-size:16px;font-weight:700;padding:10px 18px;border-radius:12px;border:1px solid #14897a;background:#eaf7f4;color:#0b3d36}' +
      '.page{background:#fff;width:210mm;min-height:297mm;box-sizing:border-box;padding:10mm;margin:10px auto;box-shadow:0 2px 12px rgba(0,0,0,.18)}' +
      '.head{display:flex;align-items:baseline;justify-content:space-between;border-bottom:2px solid #0e6b5f;padding-bottom:6px;margin-bottom:8px}' +
      '.head .t{font-size:19px;font-weight:800}.head .s{font-size:13px;color:#4a5b58}' +
      'table{width:100%;border-collapse:collapse;table-layout:fixed}' +
      'th,td{border:1px solid #b9c6c3;padding:3px 2px;font-size:11px;text-align:center;overflow:hidden}' +
      'td.n{font-size:12.5px;font-weight:600}' +
      'th{background:#e8f2ef;font-weight:700}' +
      'th.n,td.n{width:26%;text-align:right;padding-right:6px;font-size:12px}' +
      'th.c,td.c{width:9%}' +
      'th.w,td.v{width:auto}' +
      'th.avg,td.avg{width:9%;font-weight:800;background:#f6fbfa}' +
      'tr.keys th.k{font-size:9px;font-weight:600;color:#5b6b68;background:#f2f7f5}' +
      'tr.keys th.k span{display:block}' +
      'td.v span{display:block;line-height:1.3;white-space:nowrap;font-size:10px}' +
      'td.v .hw{font-weight:700}' +
      'td.v .ex{color:#5b6b68}' +
      'tbody tr:nth-child(even) td{background:#fbfdfc}' +
      '.foot{margin-top:8px;font-size:11px;color:#5b6b68;text-align:left}' +
      '@media print{body{background:#fff}.bar{display:none}.page{box-shadow:none;margin:0;width:auto;min-height:auto;padding:0;page-break-after:always}.page:last-child{page-break-after:auto}}' +
      '</style></head><body>' +
      '<div class="bar"><button type="button" onclick="window.print()">اطبع / احفظ PDF</button>' +
      '<button type="button" onclick="window.close()">إغلاق</button></div>' +
      tableBlocks(groupName, students, weeks) +
      '</body></html>';
  }

  /* نفس مصدر باقي المنصة: صفوف الجهاز، سواء من المخزن الجديد أو القديم */
  function readRows() {
    try {
      if (window.OmdaSync && window.OmdaSync.readRows) return Promise.resolve(window.OmdaSync.readRows());
    } catch (e) {}
    try {
      if (window.OmdaStore && window.OmdaStore.readRows) return Promise.resolve(window.OmdaStore.readRows());
    } catch (e2) {}
    return Promise.resolve([]);
  }

  /* الفتح: تاب جديد، والطباعة بتتفتح لوحدها بعد ما الصفحة تجهز */
  function openGroup(groupName, opts) {
    var g = String(groupName || '').trim();
    readRows().then(function (rows) {
      var list = (rows || []).map(toStudent).filter(function (s) { return s && !s.del && String(s.group || '').trim() === g; });
      list = sortRows(list);
      var weeks = weeksOf(list);
      var html = pageHtml(g, list, weeks);
      var w = null;
      try { w = window.open('', '_blank'); } catch (e) { w = null; }
      if (!w || !w.document) {
        /* المتصفح قفل التاب الجديد: بنعرض نفس الصفحة جوه المنصة بدل ما نضيع عليه */
        var box = document.getElementById('omda-report-host');
        if (!box) {
          box = document.createElement('div');
          box.id = 'omda-report-host';
          box.style.cssText = 'position:fixed;inset:0;z-index:2147483001;background:#eef1f4;overflow:auto';
          document.body.appendChild(box);
        }
        box.innerHTML = html.replace(/<div class="bar">[\s\S]*?<\/div>/, '');
        return;
      }
      try {
        w.document.open();
        w.document.write(html);
        w.document.close();
      } catch (e) { return; }
      if (!(opts && opts.noPrint)) setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 500);
    }).catch(function () {});
  }

  window.OmdaReport = { printGroup: openGroup, _html: pageHtml };
})();
