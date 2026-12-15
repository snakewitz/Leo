/* ============================================================
   Sprache / Language (Deutsch ↔ English)
   - Statische Texte: Deutsch steht im HTML, Englisch in data-en="..."
     (Attribute wie placeholder oder aria-label: data-en-placeholder="...")
   - Texte in JavaScript: T('Deutsch', 'English')
   - Beim Wechseln lädt die Seite neu (Fortschritt bleibt gespeichert).
   ============================================================ */
(function () {
  'use strict';
  let lang = 'de';
  try { lang = localStorage.getItem('leo.lang') === 'en' ? 'en' : 'de'; } catch (e) {}
  window.LANG = lang;
  window.T = function (de, en) { return lang === 'en' ? en : de; };
  document.documentElement.lang = lang;

  if (lang === 'en') {
    document.title = "Leo's Cosmic Circus 🎪🚀";
    document.querySelectorAll('[data-en]').forEach(function (el) { el.innerHTML = el.getAttribute('data-en'); });
    document.querySelectorAll('*').forEach(function (el) {
      Array.prototype.slice.call(el.attributes).forEach(function (a) {
        if (a.name.indexOf('data-en-') === 0) el.setAttribute(a.name.slice(8), a.value);
      });
    });
  }

  // Sprache wechseln: erst alles sichern lassen, dann neu laden
  window.setLang = function (l) {
    try { localStorage.setItem('leo.lang', l === 'en' ? 'en' : 'de'); } catch (e) {}
    window.dispatchEvent(new Event('leo:flush'));
    location.reload();
  };
})();
