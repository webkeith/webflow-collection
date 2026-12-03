(function (c) {
  var root = document.currentScript.parentNode.parentNode;
  if (!root) return;
  var items = [].slice.call(root.querySelectorAll('.' + c.item));
  if (!items.length) return;
  var prefix = 'acc-' + Math.random().toString(36).slice(2, 8), n = 0;
  function apply(item, steps) {
    steps.forEach(function (s) {
      [].forEach.call(item.querySelectorAll('.' + s.target), function (el) {
        if (s.type === 'size') el.style.display = s.value === 0 ? 'none' : '';
        else if (s.type === 'opacity') el.style.opacity = s.value;
        else if (s.type === 'rotate') el.style.transform = s.value ? 'rotate(' + s.value + 'deg)' : '';
      });
    });
  }
  function start() {
    var first = items[0].querySelector('.' + c.panel);
    var engine = !!first && first.style.height === '0px';
    items.forEach(function (item) {
      var panel = item.querySelector('.' + c.panel), head = panel && panel.previousElementSibling;
      if (!panel || !head) return;
      var open = false, id = panel.id || (panel.id = prefix + '-' + (++n));
      var heading = head.querySelector('h1, h2, h3, h4, h5, h6'), btn = head;
      if (heading) {
        btn = document.createElement('span');
        while (heading.firstChild) btn.appendChild(heading.firstChild);
        heading.appendChild(btn);
      }
      btn.id = btn.id || id + '-label';
      btn.setAttribute('role', 'button');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', id);
      btn.tabIndex = 0;
      head.style.cursor = 'pointer';
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', btn.id);
      if (!engine) apply(item, c.closed);
      item.addEventListener('click', function () {
        open = !open;
        btn.setAttribute('aria-expanded', String(open));
        if (!engine) apply(item, open ? c.open : c.closed);
      });
      panel.addEventListener('click', function (e) { e.stopPropagation(); });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
      });
    });
  }
  if (document.readyState === 'complete') setTimeout(start, 60);
  else window.addEventListener('load', function () { setTimeout(start, 60); });
})(__CFG__);
