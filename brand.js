/* هوية المنصة: ملف واحد بيتحكم في الاسم في كل حاجة الطالب أو ولي الأمر بيشوفها.
   التبديل: من الكونسول omdaSetBrand('omda') أو omdaSetBrand('general')، وبيفضل محفوظ على الجهاز. */
(function () {
  var BRANDS = {
    omda: {
      key: 'omda',
      name: 'العمدة',
      hashtag: '#تيم_العمدة',
      cardTop: 'منصة العمدة',
      cardLine: 'منصة العمدة',
      stamp: true
    },
    general: {
      key: 'general',
      name: 'الچنرال',
      hashtag: '#تيم_الچنرال',
      cardTop: 'منصة الچنرال',
      cardLine: 'منصة الچنرال',
      stamp: false
    }
  };
  window.OMDA_BRANDS = BRANDS;
  /* الافتراضي في الملف: بيتغيّر بنشر بيلد، ومش محتاج تلمس الموبايل */
  var ACTIVE = 'general';
  var saved = null;
  try {
    /* أي قيمة محفوظة من نسخة قديمة بتتشال، عشان الافتراضي في الملف هو اللي يمشي */
    localStorage.removeItem('omda-brand.v1');
    saved = localStorage.getItem('omda-brand.v2');
  } catch (e) {}
  var key = BRANDS[saved] ? saved : (BRANDS[ACTIVE] ? ACTIVE : 'general');
  window.OMDA_BRAND_KEY = key;
  window.OMDA_BRAND = BRANDS[key];
  try { document.documentElement.className = (document.documentElement.className + ' brand-' + key).trim(); } catch (e) {}
  window.omdaSetBrand = function (k) {
    if (!BRANDS[k]) return false;
    try { localStorage.setItem('omda-brand.v2', k); } catch (e) {}
    window.OMDA_BRAND_KEY = k;
    window.OMDA_BRAND = BRANDS[k];
    try { document.documentElement.className = document.documentElement.className.replace(/brand-\w+/g,'').trim() + ' brand-' + k; } catch (e) {}
    try { location.reload(); } catch (e) {}
    return true;
  };
})();
