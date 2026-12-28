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
  // smooth scrolling (wheel and trackpad, and touch, which Lenis follows 1:1 so the snapping can decide where a swipe lands): paused while the entrance or the menu holds the page
  (function () {
    if (!window.Lenis || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var lenis = new Lenis({ lerp: .09, wheelMultiplier: .9, syncTouch: true, syncTouchLerp: .1, virtualScroll: function (e) { return window.wcStep ? window.wcStep(e) : true; } }), root = document.documentElement;
    function raf(t) {
      var hold = root.classList.contains('intro-on') || document.body.classList.contains('nav-locked');
      if (hold && !lenis.isStopped) lenis.stop(); else if (!hold && lenis.isStopped) lenis.start();
      lenis.raf(t); requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
    // ScrollTrigger reads the scroll from Lenis as it glides
    lenis.on('scroll', function () { if (window.ScrollTrigger) ScrollTrigger.update(); runJobs(); });
    /* while the page moves, the live dashboards in the frames (hero, #dashboard, #athena) hold their looping animations
       and their data ticks (html.wc-hold in the playground): each of those repaints re-blurs every frosted card in the
       frame, which made the glides judder. They resume 200ms after the page stops */
    var held = false, holdT = 0;
    function hold(on) {
      if (on === held) return; held = on;
      document.querySelectorAll('iframe').forEach(function (f) { try { f.contentDocument.documentElement.classList.toggle('wc-hold', on); } catch (e) {} });
    }
    lenis.on('scroll', function () { hold(true); clearTimeout(holdT); holdT = setTimeout(function () { hold(false); }, 200); });

    /* snapping: when a gesture ends the page settles with the nearest screen centred. A section of one screen has one
       stop (its centre), a section of two (--h: 2) has two, and where a screen is taller than the viewport, or the
       roadmap pins, the scroll runs free between its top and bottom stops. A gesture of more than 30px always moves on
       to the next stop in its direction, so a short flick changes section instead of springing back. When the screen is
       too short to show some section's content whole, snapping is off and the page scrolls freely */
    var blocks = [].slice.call(document.querySelectorAll('main > section, body > section, footer.closing'));
    function stops(touch) {
      // touch: any screen taller than the viewport is a free stretch, and snapping never switches off (see touchStep)
      var tall = touch ? innerHeight + 1 : innerHeight * 1.1;
      var vh = innerHeight, max = document.documentElement.scrollHeight - vh, pts = [], free = [], steps = [], y0 = scrollY, ok = true;
      var bar = document.querySelector('header.nav'), room = vh - (bar ? bar.getBoundingClientRect().bottom : 0);
      var clamp = function (v) { return Math.max(0, Math.min(max, Math.round(v))); };
      blocks.forEach(function (s) {
        var r = s.getBoundingClientRect(), top = r.top + y0, h = r.height;
        // a pinned story with its own stops (data-snap, fractions of the pin) settles on them instead of running free
        if (s.dataset.snap && h > tall) {
          var at = s.dataset.snap.split(',').map(function (f) { return clamp(top + parseFloat(f) * (h - vh)); });
          at.id = s.id; steps.push(at); pts.push.apply(pts, at); return;
        }
        if (s.getAttribute('data-sc-act') === 'pin' && h > tall) { free.push([clamp(top), clamp(top + h - vh)]); pts.push(clamp(top), clamp(top + h - vh)); return; }
        var n = Math.max(1, Math.round(h / vh)), part = h / n;
        // the content (without the section's padding) must fit below the bar on each of its screens
        var kids = [].slice.call(s.children);
        if (kids.length && s.getAttribute('data-sc-act') !== 'pin') {
          var ct = Math.min.apply(null, kids.map(function (k) { return k.getBoundingClientRect().top; }));
          // scrollHeight counts content spilling out of a box squeezed to one screen
          var cb = Math.max.apply(null, kids.map(function (k) { var r = k.getBoundingClientRect(); return r.top + Math.max(r.height, k.scrollHeight); }));
          if ((cb - ct) / n > room + 1) ok = false;
        }
        for (var i = 0; i < n; i++) {
          var a = top + i * part;
          if (part > tall) { free.push([clamp(a), clamp(a + part - vh)]); pts.push(clamp(a), clamp(a + part - vh)); }
          else pts.push(clamp(a + part / 2 - vh / 2));
        }
      });
      pts.sort(function (a, b) { return a - b; });
      return { pts: pts.filter(function (v, i) { return i === 0 || v - pts[i - 1] > 2; }), free: free, steps: steps, ok: ok };
    }
    function stopFor(el) {
      var s = el.closest('main > section, body > section, footer.closing') || el, top = s.getBoundingClientRect().top + scrollY;
      var st = stops().pts;
      var first = st.filter(function (p) { return p >= top - innerHeight / 2 - 1; })[0];
      return first === undefined ? st[st.length - 1] : first;   // the top stop is 0, so no ||
    }
    var timer = 0, start = null, snapping = false;
    function settle() {
      timer = 0;
      if (lenis.isStopped || snapping) { start = null; return; }
      var y = lenis.targetScroll, from = start == null ? y : start, d = y - from, s = stops(), target = null;
      start = null;
      if (!s.ok) {
        // a screen too short for some section's content: the page scrolls freely, except inside the story, which
        // still settles on its acts (its stage always fits). At its top or bottom stop the scroll is free again
        var inside = s.steps.filter(function (a) { return y > a[0] + 1 && y < a[a.length - 1] - 1; })[0];
        if (!inside) return;
        s.pts = inside;
      }
      for (var i = 0; i < s.free.length; i++) if (y > s.free[i][0] + 1 && y < s.free[i][1] - 1) return;
      var near = function (list) { return list.reduce(function (b, p) { return b == null || Math.abs(p - y) < Math.abs(b - y) ? p : b; }, null); };
      if (Math.abs(d) < 30) target = near(s.pts);
      else target = near(s.pts.filter(function (p) { return d > 0 ? p > from + 1 : p < from - 1; }));
      if (target == null) target = near(s.pts);
      if (Math.abs(target - y) < 2) return;
      snapping = true;
      lenis.scrollTo(target, { duration: .8, easing: function (t) { return 1 - Math.pow(1 - t, 3); }, onComplete: function () { snapping = false; } });
    }
    function poke(wait) {
      if (start == null) start = lenis.animatedScroll;
      clearTimeout(timer); timer = setTimeout(settle, wait);
    }
    /* wheel and trackpad step from stop to stop: the first movement of a gesture glides straight to the next stop in its
       direction, and the rest of the gesture (a trackpad's momentum tail) is swallowed until the glide is done and the
       wheel has been still for 200ms, so one swipe is one step and never ends half way. Inside a section taller than the
       screen (or the pinned roadmap) the wheel scrolls freely; leaving it at its top or bottom steps again. When the
       screen is too short for snapping, only the story steps */
    var lock = false, glided = true, lastWheel = 0, acc = 0, lastTarget = null, lastAbs = 0, tail = false;
    /* between two stops of the same pinned section (the live demos, the story, the roadmap) the glide eases in and out,
       at one pace for all of them, wheel and touch alike (STEP; each step is also the same .75 screens of scroll), so
       the sub-sections feel the same; elsewhere the wheel's glide is brisk */
    var STEP = 1;
    var inOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var outCubic = function (t) { return 1 - Math.pow(1 - t, 3); };
    function within(steps, a, b) { return steps.filter(function (st) { var lo = st[0] - 2, hi = st[st.length - 1] + 2; return a >= lo && a <= hi && b >= lo && b <= hi; })[0] || null; }
    function release() { if (glided && performance.now() - lastWheel > 200) { lock = false; acc = 0; tail = true; } else setTimeout(release, 60); }
    /* touch snaps hard: the page follows the finger, and the moment it lifts the swipe is decided. More than 24px (or a
       quick flick) glides to the next stop in its direction in .55s; less goes back to the nearest stop. Inside a free
       stretch (a screen taller than the viewport) the swipe keeps its momentum, but never runs past the stretch's edge:
       it stops right on it, so no content is skipped, and the next swipe moves on. On a phone this is always on, also
       where the wheel's snapping is off for a short screen */
    var tStart = null, tZone = false;
    function touchStep(d, ev) {
      // only the pinned sections (the two live demos, the story, the roadmap) snap on touch (client's request): elsewhere the phone scrolls natively.
      // Under 640px the roadmap isn't pinned (its stages light as they scroll by), so it scrolls natively too
      if (ev.type === 'touchstart') {
        var mid = innerHeight / 2;
        tZone = ['dashboard', 'athena', 'paesaggio', 'percorso'].some(function (id) { var el = document.getElementById(id), r = el.getBoundingClientRect(); return el.dataset.snap && r.top <= mid && r.bottom >= mid; });
        lenis.options.syncTouch = tZone; tStart = lenis.actualScroll; return true;
      }
      if (!tZone) return true;
      if (ev.type === 'touchmove') { if (tStart == null) tStart = lenis.actualScroll; return true; }
      if (ev.type !== 'touchend' || lenis.isStopped) return true;
      var from = tStart == null ? lenis.targetScroll : tStart, y = lenis.targetScroll, dist = y - from, v = d.deltaY;
      tStart = null;
      if (Math.abs(dist) < 3 && Math.abs(v) < 3) return true;            // a tap, not a swipe
      var s = stops(true), dir = Math.abs(dist) >= 3 ? Math.sign(dist) : Math.sign(v), target;
      var after = function (p0) { var n = s.pts.filter(function (p) { return dir > 0 ? p > p0 + 2 : p < p0 - 2; }); return dir > 0 ? n[0] : n[n.length - 1]; };
      var stretch = s.free.filter(function (f) { return dir > 0 ? from >= f[0] - 1 && from < f[1] - 1 : from > f[0] + 1 && from <= f[1] + 1; })[0];
      if (stretch) {
        var edge = dir > 0 ? stretch[1] : stretch[0], end = y + (Math.abs(v) > 5 ? lenis.velocity * 35 : 0);
        if (dir > 0 ? end <= edge : end >= edge) return true;            // the momentum stays inside: let it run
        target = edge;
      } else if (Math.abs(dist) > 24 || Math.abs(v) > 6) {
        target = after(from);
      }
      if (target === undefined) target = s.pts.reduce(function (b, p) { return b == null || Math.abs(p - y) < Math.abs(b - y) ? p : b; }, null);
      if (target == null) return true;
      snapping = true; clearTimeout(timer);
      // inside a story: slow, to watch the transition; in or out of one: still smooth, never a jolt
      var st = within(s.steps, from, target);
      lenis.scrollTo(target, { duration: STEP, easing: inOut, onComplete: function () { snapping = false; } });
      return false;
    }
    window.wcStep = function (d) {
      var ev = d.event;
      if (ev && ev.type.indexOf('touch') === 0) return touchStep(d, ev);
      if (!ev || ev.type !== 'wheel' || ev.ctrlKey || lenis.isStopped) return true;
      var dy = d.deltaY, y = lenis.targetScroll, s = null, dir = dy > 0 ? 1 : -1;
      var now = performance.now(), gap = now - lastWheel, prev = lastAbs;
      lastWheel = now; lastAbs = Math.abs(dy);
      /* after a step, a trackpad's momentum may still be fading when the glide ends: events that keep shrinking are
         that tail, and are swallowed; a new gesture starts strong again (or after 400ms of stillness). Without this a
         long swipe out of the roadmap could step twice and skip the market */
      if (tail) {
        // (a mouse wheel's clicks are all the same size, so they never read as a fading tail)
        if (gap < 400 && (lastAbs < prev || lastAbs <= 2)) { ev.preventDefault(); ev.wcStep = true; return false; }
        tail = false;
      }
      if (lock) { ev.preventDefault(); ev.wcStep = true; return false; }   // a glide is running: no layout reads per event
      s = stops();
      if (!lock) {
        // a few px of slack: stops are re-measured each gesture and can drift by a handful of px from where the last
        // glide landed; with no slack a gesture at a story's first stop read as outside it and was lost
        var T = 8, inside = function (a, b) { return dir > 0 ? y >= a - T && y < b - T : y > a + T && y <= b + T; };
        for (var i = 0; i < s.free.length; i++) if (inside(s.free[i][0], s.free[i][1])) return true;
        if (!s.ok) {
          // a short screen snaps only inside the pinned stories; from a story's last (first) stop the next gesture
          // still glides to the next (previous) stop, so the page doesn't run on past the following section
          var st = s.steps.filter(function (a) { return inside(a[0], a[a.length - 1]); })[0];
          var edge = s.steps.filter(function (a) { return Math.abs(y - (dir > 0 ? a[a.length - 1] : a[0])) <= T; })[0];
          if (!st && !edge) return true;
          if (st) s.pts = st;
        }
      }
      ev.preventDefault(); ev.wcStep = true;
      if (lock) return false;
      acc += dy;
      if (Math.abs(acc) < 12) return false;            // ignore a stray nudge
      var next = s.pts.filter(function (p) { return dir > 0 ? p > y + 8 : p < y - 8; });
      var target = dir > 0 ? next[0] : next[next.length - 1];
      // entering the story from a free stretch, momentum may already be past its first stop: land on it ("Today"),
      // not on the second act
      s.steps.forEach(function (a) {
        if (dir > 0 && y > a[0] + 8 && y < a[1] - 8 && a.indexOf(lastTarget) < 0) target = a[0];
        if (dir < 0 && y < a[a.length - 1] - 8 && y > a[a.length - 2] + 8 && a.indexOf(lastTarget) < 0) target = a[a.length - 1];
      });
      lastTarget = target;
      acc = 0;
      if (target === undefined) return false;
      lock = true; glided = false; snapping = true; clearTimeout(timer);
      var inSt = within(s.steps, y, target);
      lenis.scrollTo(target, { duration: inSt ? STEP : .9, easing: inSt ? inOut : outCubic, onComplete: function () { snapping = false; glided = true; } });
      release();
      return false;
    };
    // the rest of the wheel (free stretches) waits for the input to stop; touch, keys and the scrollbar wait for the scroll
    addEventListener('wheel', function (e) { if (e.wcStep) return; lastTarget = null; snapping = false; poke(140); }, { passive: true });
    addEventListener('touchstart', function () { if (snapping) { snapping = false; lenis.scrollTo(scrollY, { immediate: true }); } clearTimeout(timer); start = null; }, { passive: true });
    lenis.on('scroll', function () { if (!snapping && lenis.isScrolling !== 'smooth') poke(160); });

    // a step of a pinned section was picked (a click, a key, a dot): glide to its stop, eased in and out
    window.wcGo = function (y) {
      snapping = true; clearTimeout(timer); lock = false;
      lenis.scrollTo(y, { duration: Math.min(1.6, STEP * .7 + Math.abs(y - lenis.targetScroll) / innerHeight * .4), easing: inOut, onComplete: function () { snapping = false; } });
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'), id = a && a.getAttribute('href');
      if (!id || id.length < 2) return;
      var el = document.querySelector(id); if (!el) return;
      e.preventDefault();
      // from the open menu: the kit has just closed it, but Lenis stays stopped until its next frame and would drop the scroll
      if (lenis.isStopped && !document.body.classList.contains('nav-locked')) lenis.start();
      snapping = true;
      lenis.scrollTo(stops().ok ? stopFor(el) : el, { duration: 1.2, onComplete: function () { snapping = false; } });
    });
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
  if (window.ScrollCraft) ScrollCraft.mount(document);
});
