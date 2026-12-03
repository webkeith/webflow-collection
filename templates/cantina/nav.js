(function () {
  var nav = document.querySelector('.navbar7_component');
  if (!nav) return;
  var toggles = [].slice.call(nav.querySelectorAll('.navbar7_dropdown-toggle'));
  function closeAll(except) {
    toggles.forEach(function (t) {
      if (t === except) return;
      t.setAttribute('aria-expanded', 'false');
      var l = document.getElementById(t.getAttribute('aria-controls'));
      if (l) l.classList.remove('is-open');
    });
  }
  toggles.forEach(function (t) {
    t.setAttribute('role', 'button');
    t.addEventListener('click', function (e) {
      e.preventDefault();
      var open = t.getAttribute('aria-expanded') === 'true';
      closeAll(t);
      t.setAttribute('aria-expanded', String(!open));
      document.getElementById(t.getAttribute('aria-controls')).classList.toggle('is-open', !open);
    });
    t.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); t.click(); } });
  });
  var btn = nav.querySelector('.navbar7_menu-button');
  var menu = btn && document.getElementById(btn.getAttribute('aria-controls'));
  if (btn && menu) {
    btn.setAttribute('role', 'button');
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      btn.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
      menu.classList.toggle('is-open', !open);
      if (open) closeAll();
    });
  }
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) closeAll(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = toggles.filter(function (t) { return t.getAttribute('aria-expanded') === 'true'; })[0];
    closeAll();
    if (open) open.focus();
  });
})();
