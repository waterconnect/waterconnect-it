/* the hero's dashboard goes live once the entrance is done (and the page has settled): the playground loads in the
   frame, scaled from its 1360x860 desktop layout; its screenshot stays until the live one is ready. Its wheel moves
   the page (the playground passes it up), its data rests while the hero is off screen */
(function () {
  var html = document.documentElement, box = document.querySelector('.hero-scene__screen'); if (!box) return;
  var frame = box.querySelector('iframe');
  function fit() { frame.style.transform = 'scale(' + (box.clientWidth / 1360).toFixed(4) + ')'; }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(box); fit();
  function api() { try { return frame.contentWindow && frame.contentWindow.wcDemo; } catch (e) { return null; } }
  addEventListener('message', function (e) { if (e.source === frame.contentWindow && e.data && e.data.wcDemo === 'ready') box.classList.add('is-live'); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (l) { var d = api(); if (d) d.pause(!l[0].isIntersecting); }).observe(box);
  function load() { if (frame.src) return; var go = function () { frame.src = frame.dataset.src; }; ('requestIdleCallback' in window) ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 600); }
  if (!html.classList.contains('intro-on')) addEventListener('load', function () { setTimeout(load, 400); });
  else new MutationObserver(function (m, o) { if (!html.classList.contains('intro-on')) { o.disconnect(); setTimeout(load, 900); } }).observe(html, { attributes: true, attributeFilter: ['class'] });
})();
