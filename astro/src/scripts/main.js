/* scroll: mount the engine (parallax, the modules' wipes, the roadmap pin), then the page's own moves: the sensor
   that turns through the roadmap and lights its stages, the live demos' steps, the market bars */
addEventListener('DOMContentLoaded', function () {
  // one scroll loop: the scroll-driven jobs below (the bar at the footer, the "source to tap" sway, the story steps,
  // the chart) run together once per frame, however many scroll events the frame brings
  // With Lenis the jobs run right as it moves the page (lenis.on('scroll') below), in the same frame, so the doodle
  // ground never trails the page by a frame; the native scroll event (a frame later) then finds them done. Jobs that
  // only write (late: the doodles' transform) run after the ones that read the layout, so no read is forced
  var scrollJobs = [], lateJobs = [], scrollRaf = 0, ranAt = null;
  function onScroll(fn, late) { (late ? lateJobs : scrollJobs).push(fn); }
  function runJobs() {
    ranAt = scrollY;
    for (var i = 0; i < scrollJobs.length; i++) scrollJobs[i]();
    for (var j = 0; j < lateJobs.length; j++) lateJobs[j]();
  }
  addEventListener('scroll', function () {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(function () { scrollRaf = 0; if (scrollY !== ranAt) runJobs(); });
  }, { passive: true });
  // the doodle ground follows the page, minus the scroll spent inside pinned stories (their stage stands still, so the
  // doodles do too). Which sections pin is checked on resize; where they are is read each frame (layout settles late)
  (function () {
    var layer = document.querySelector('.doodles'), pins = [];
    function measure() {
      var vh = innerHeight;
      pins = [].slice.call(document.querySelectorAll('[data-sc-act="pin"]')).filter(function (s) {
        var st = s.querySelector('[data-sc-stage]'); return st && getComputedStyle(st).position === 'sticky' && s.offsetHeight > vh + 1;
      });
      place();
    }
    function place() {
      var y = scrollY, vh = innerHeight, held = 0;
      for (var i = 0; i < pins.length; i++) {
        var r = pins[i].getBoundingClientRect();   // -r.top is how far into the pin the page has scrolled
        held += Math.max(0, Math.min(r.height - vh, -r.top));
      }
      layer.style.transform = 'translate3d(0,' + -((y - held) % 600) + 'px,0)';
    }
    onScroll(place, true); addEventListener('resize', measure); addEventListener('load', measure); measure();
  })();
  // the menu's closing animation: a tap on the cross first plays .is-closing, then lets the kit close the menu
  (function () {
    var nav = document.querySelector('header.nav'), btn = nav && nav.querySelector('.nav__toggle'), pass = false;
    if (!btn || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    btn.addEventListener('click', function (e) {
      if (pass || !nav.classList.contains('is-open')) return;
      e.stopImmediatePropagation();
      if (nav.classList.contains('is-closing')) return;   // a second tap while it closes: already on its way
      nav.classList.add('is-closing');
      setTimeout(function () {
        // (a link, Escape or a wider window may have closed it meanwhile: a click then would open it again)
        if (nav.classList.contains('is-open')) { pass = true; btn.click(); pass = false; }
        nav.classList.remove('is-closing');
      }, 220);
    }, true);
  })();
  // the sun / moon switch: flips the theme, remembers it on this browser
  (function () {
    var btn = document.querySelector('.theme-toggle'), root = document.documentElement, meta = document.querySelector('meta[name=theme-color]');
    if (!btn) return;
    function sync() {
      var light = root.getAttribute('data-theme') === 'light';
      btn.setAttribute('aria-pressed', String(light));
      btn.setAttribute('aria-label', light ? btn.dataset.toDark : btn.dataset.toLight);
      if (meta) meta.setAttribute('content', light ? '#f8fafc' : '#0e0637');
    }
    btn.addEventListener('click', function () {
      var light = root.getAttribute('data-theme') !== 'light';
      root.classList.add('theme-anim');
      if (light) root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
      try { localStorage.setItem('wc-theme', light ? 'light' : 'dark'); } catch (e) {}
      sync(); setTimeout(function () { root.classList.remove('theme-anim'); }, 450);
    });
    sync();
  })();
  // the bar leaves once the footer takes the screen, and comes back above it
  (function () {
    var nav = document.querySelector('header.nav'), foot = document.querySelector('footer.closing');
    if (!nav || !foot) return;
    function check() { nav.classList.toggle('is-away', !nav.classList.contains('is-open') && foot.getBoundingClientRect().top < innerHeight * .55); }
    onScroll(check); addEventListener('resize', check); check();
  })();
});
