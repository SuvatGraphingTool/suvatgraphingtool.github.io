// legal.js — the one script of the legal and trust pages (privacy.html, terms.html, …;
// tools/legal-pages.mjs writes them). A classic script in each page's head, not a
// module, so it runs before the first paint; a file, not inline, so the site's
// Content-Security-Policy allows it as the site's own.
//
// It reads the choices the app made (js/app.js, js/i18n.js, index.html): the theme,
// the look, and the language. In Arabic the page shows its Arabic version, right to
// left (css/legal.css). It changes nothing else, and sends nothing anywhere.
(function () {
  var d = document.documentElement, h = document.head;
  var add = function (href) { var k = document.createElement('link'); k.rel = 'stylesheet'; k.href = href; h.appendChild(k); };
  var ar = false;
  add('https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap');   // the app's own face
  try {
    var s = localStorage;
    d.dataset.theme = s.getItem('suvat-theme') === 'light' ? 'light' : 'dark';
    var l = s.getItem('suvat-look');
    var dev = location.hostname === 'suvat-redesign.suvatgraphingtool.workers.dev';
    var look = l === 'meridian' || l === 'scoreboard' ? l : l === 'floodlit' ? '' : dev ? 'meridian' : '';
    if (look) d.dataset.look = look;
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'ar' || q === 'en') s.setItem('suvat-lang', q);
    ar = (q === 'ar' || q === 'en' ? q : s.getItem('suvat-lang')) === 'ar';
    if (!ar && look === 'meridian') add('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap');
  } catch (e) { /* storage shut: English, the dark theme */ }
  if (ar) {
    d.lang = 'ar'; d.dir = 'rtl'; d.classList.add('lg-in-ar');
    var t = document.querySelector('meta[name="suvat-title-ar"]');
    if (t) document.title = t.content;
    add('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap');
  }
  // the language link goes to the other language, on this page; the landmarks' names in Arabic
  document.addEventListener('DOMContentLoaded', function () {
    var a = document.querySelector('.lg-lang');
    if (a && ar) { a.href = '?lang=en'; a.hreflang = 'en'; a.lang = 'en'; }
    if (ar) document.querySelectorAll('[data-label-ar]').forEach(function (n) { n.setAttribute('aria-label', n.getAttribute('data-label-ar')); });
  });
})();
