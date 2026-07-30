// Hand-written, not build output. Loaded synchronously right after the #was-theme checkbox so
// the theme is settled before first paint; body stays at opacity 0 until boot-done regardless.
//
// An explicit choice wins and persists. With no stored choice the OS setting decides, and keeps
// deciding — a later OS switch is followed live, until the visitor touches the toggle.
(function () {
  var KEY = 'was-theme';
  var toggle = document.getElementById('was-theme');
  if (!toggle) return;

  var systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function read() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function followSystem(event) {
    toggle.checked = event.matches;
  }

  var stored = read();
  if (stored === 'dark' || stored === 'light') {
    toggle.checked = stored === 'dark';
  } else if (systemDark) {
    toggle.checked = systemDark.matches;
    systemDark.addEventListener('change', followSystem);
  }

  toggle.addEventListener('change', function () {
    if (systemDark) systemDark.removeEventListener('change', followSystem);
    // Private browsing can refuse writes; the toggle still works for this page view.
    try { localStorage.setItem(KEY, toggle.checked ? 'dark' : 'light'); } catch (e) {}
  });
})();
