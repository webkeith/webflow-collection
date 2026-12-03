(function (c) {
  var root = document.currentScript.parentNode.parentNode;
  if (!root) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var PAUSE = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 5v14M17 5v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
  [].forEach.call(root.querySelectorAll(c.host), function (host) {
    var tracks = [].slice.call(host.querySelectorAll(c.track));
    if (!tracks.length) return;
    var user = false, focus = false;
    var b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'position:absolute;top:50%;right:0.5rem;z-index:2;display:flex;align-items:center;justify-content:center;width:1.75rem;height:1.75rem;margin-top:-0.875rem;padding:0;border:0;border-radius:50%;background:rgba(20,20,20,0.78);color:#fff;cursor:pointer;';
    function draw() {
      var paused = user || focus;
      tracks.forEach(function (t) { t.style.animationPlayState = paused ? 'paused' : ''; });
      b.setAttribute('aria-pressed', String(user));
      b.setAttribute('aria-label', user ? 'Play animation' : 'Pause animation');
      b.innerHTML = user ? PLAY : PAUSE;
    }
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    b.addEventListener('click', function () { user = !user; draw(); });
    host.addEventListener('focusin', function (e) { if (e.target !== b) { focus = true; draw(); } });
    host.addEventListener('focusout', function () { focus = false; draw(); });
    host.appendChild(b);
    draw();
  });
})(__CFG__);
