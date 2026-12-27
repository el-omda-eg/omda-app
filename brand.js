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
  var saved = null;
  try { saved = localStorage.getItem('omda-brand.v1'); } catch (e) {}
  var key = BRANDS[saved] ? saved : 'general';
  window.OMDA_BRAND_KEY = key;
  window.OMDA_BRAND = BRANDS[key];
  window.omdaSetBrand = function (k) {
    if (!BRANDS[k]) return false;
    try { localStorage.setItem('omda-brand.v1', k); } catch (e) {}
    window.OMDA_BRAND_KEY = k;
    window.OMDA_BRAND = BRANDS[k];
    try { location.reload(); } catch (e) {}
    return true;
  };
})();
