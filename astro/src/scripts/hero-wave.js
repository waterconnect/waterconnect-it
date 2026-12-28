/* the hero's wave (.hero__flow): its lines draw in and its pulses run once the entrance is done and the tab is in
   view, on every load (also a reload or a page restored from the back/forward cache, whose finished animations would
   otherwise stay finished); the pulses run twice and rest while the hero is off screen; when the hero has
   been wholly off screen, the wave draws in again on its return. Reduced motion: the lines stand still, no pulses */
(function () {
  var f = document.querySelector('.hero__flow'), html = document.documentElement;
  if (!f || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  f.classList.add('is-js');
  var pending = true, inView = true;
  function play() { f.classList.remove('is-play'); void f.getBoundingClientRect(); f.classList.add('is-play'); }
  function tryPlay() { if (pending && inView && !html.classList.contains('intro-on') && document.visibilityState === 'visible') { pending = false; play(); } }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (l) {
    var e = l[l.length - 1]; inView = e.isIntersecting;
    if (!inView) pending = true;
    f.classList.toggle('is-paused', !inView); tryPlay();
  }).observe(f);
  new MutationObserver(tryPlay).observe(html, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', tryPlay);
  addEventListener('pageshow', function (e) { if (e.persisted) { pending = true; f.classList.remove('is-play'); tryPlay(); } });
  tryPlay();
})();
