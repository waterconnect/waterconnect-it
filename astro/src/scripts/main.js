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
  // the market chart, built from its data: gridlines, one column per year (value + bar), the year row
  document.querySelectorAll('.chart[data-chart]').forEach(function (fig) {
    var rows = JSON.parse(fig.getAttribute('data-chart')), max = +fig.getAttribute('data-max') || Math.max.apply(null, rows.map(function (r) { return r[1]; }));
    fig.style.setProperty('--n', rows.length); fig.style.setProperty('--max', max);
    var grid = [0, 20, 40, 60].filter(function (g) { return g <= max; }).map(function (g) {
      return '<li style="--at:' + (g / max * 100) + '%"><span>' + g + '</span></li>'; }).join('');
    var cols = rows.map(function (r, i) {
      return '<div class="chart__col" style="--i:' + i + ';--v:' + r[1] + '"><div class="chart__bar"></div></div>'; }).join('');   // no figure over each bar: the card gives it
    var years = rows.map(function (r) { return '<li>' + r[0] + '</li>'; }).join('');
    fig.innerHTML = '<p class="chart__unit" aria-hidden="true">' + fig.getAttribute('data-unit') + '</p>' +
      '<div class="chart__plot" aria-hidden="true"><ul class="chart__grid">' + grid + '</ul><div class="chart__bars">' + cols + '</div></div>' +
      '<ul class="chart__years" aria-hidden="true">' + years + '</ul><p class="chart__live sr-only" aria-live="polite"></p>';
    // interactive: pointing at a year (mouse, pen or a tap) or stepping with the arrow keys picks its bar: the others
    // dim and a card shows the year, the value and the change on the year before
    var plot = fig.querySelector('.chart__plot'), colsEl = [].slice.call(fig.querySelectorAll('.chart__col')), yearsEl = [].slice.call(fig.querySelectorAll('.chart__years li'));
    var tip = document.createElement('div'); tip.className = 'chart__tip'; tip.setAttribute('aria-hidden', 'true'); plot.appendChild(tip);
    var live = fig.querySelector('.chart__live'), cur = -1;
    fig.tabIndex = 0;
    // the card's words, in the page's language, come from the figure's data-* (src/i18n)
    var w = fig.dataset, num = function (v) { return String(v).replace('.', w.decimal); };
    function pick(i) {
      if (i === cur) return; cur = i;
      fig.classList.toggle('is-picking', i >= 0);
      colsEl.forEach(function (c, j) { c.classList.toggle('is-on', j === i); });
      yearsEl.forEach(function (y, j) { y.classList.toggle('is-on', j === i); });
      if (i < 0) { tip.classList.remove('is-shown'); return; }
      var r = rows[i], prev = rows[i - 1];
      var delta = prev ? ((r[1] / prev[1] - 1) * 100) : null;
      var dtxt = delta == null ? w.base : (delta >= 0 ? '+' : '') + num(delta.toFixed(1)) + '% ' + w.before;
      tip.innerHTML = '<span class="chart__tip-year">' + r[0] + '</span><span class="chart__tip-val">' + w.value.replace('{n}', num(r[1])) + '</span><span class="chart__tip-delta">' + dtxt + '</span>';
      var c = colsEl[i], pr = plot.getBoundingClientRect(), cr = c.getBoundingClientRect();
      var x = cr.left + cr.width / 2 - pr.left, half = tip.offsetWidth / 2;
      tip.style.left = Math.max(half, Math.min(pr.width - half, x)) + 'px';
      tip.style.top = Math.max(0, cr.top - pr.top - 10) + 'px';
      tip.classList.add('is-shown');
      live.textContent = r[0] + ': ' + num(r[1]) + ' ' + w.unit + (delta == null ? '' : ', ' + dtxt);
    }
    function at(x) { var pr = plot.getBoundingClientRect(); return Math.max(0, Math.min(rows.length - 1, Math.floor((x - pr.left) / pr.width * rows.length))); }
    plot.addEventListener('pointermove', function (e) { pick(at(e.clientX)); });
    plot.addEventListener('pointerdown', function (e) { pick(at(e.clientX)); });
    plot.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') pick(-1); });
    fig.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(Math.max(0, Math.min(rows.length - 1, (cur < 0 ? (e.key === 'ArrowRight' ? -1 : rows.length) : cur) + (e.key === 'ArrowRight' ? 1 : -1)))); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); pick(e.key === 'Home' ? 0 : rows.length - 1); }
      else if (e.key === 'Escape') pick(-1);
    });
    fig.addEventListener('focus', function () { if (cur < 0) pick(rows.length - 1); });
    fig.addEventListener('blur', function () { pick(-1); });
    document.addEventListener('pointerdown', function (e) { if (!fig.contains(e.target)) pick(-1); });
  });
  if (window.ScrollCraft) ScrollCraft.mount(document);
  var html = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sec = document.getElementById('percorso'), steps = [].slice.call(sec.querySelectorAll('.steps > li'));
  var land = sec.querySelector('.device-stage .dev3d'), chart = document.querySelector('.chart');
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  // the landscape story: one GSAP timeline scrubbed over the pin, paced as five equal acts, each followed by a rest
  // on its finished state, in the deck's order: Poseidon clears the water (with a glint across it), Hygea spreads the
  // green out from the water, Echo grows the trees, Athena raises the sun from behind the hills, Olympus brings the
  // flowers. No overshoot and no zooming in and out: the view only
  // drifts slowly closer across the whole story. The step in view changes as its act starts, so words and picture
  // move together. Without GSAP the finished valley shows, still
  (function () {
    var st = document.getElementById('paesaggio'); if (!st) return;
    var items = [].slice.call(st.querySelectorAll('.story__steps > li')), q = function (c) { return st.querySelector(c); }, cur = 0;
    var gs = window.gsap && window.ScrollTrigger;
    // timeline of 10 units: each act takes 1.3 between two stops 2 apart (acts start at .5, 2.5, 4.5, 6.5, 8.5), so every
    // step is the same length of scroll as the live demos' and the roadmap's (.75 screens: data-sc-span 4.75)
    var ACT = [.5, 2.5, 4.5, 6.5, 8.5], LEN = 1.3, TOTAL = 10;
    // snap stops (fractions of the pin): the start, the rest after each of the first four acts, and the end, which
    // shows the last act finished (all evenly spaced). The snapping reads them, so a scroll never stops on a half-done transition
    st.dataset.snap = [0].concat(ACT.slice(0, -1).map(function (a) { return ((a + LEN + .2) / TOTAL).toFixed(3); }), [1]).join(',');
    function mark() {
      var r = st.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight)) * TOTAL;
      var on = 0; ACT.forEach(function (t, i) { if (p >= t - .15) on = i + 1; });
      if (on === cur) return; cur = on;
      items.forEach(function (li, i) { li.classList.toggle('is-on', i === on); });
      if (gs && !reduce) gsap.fromTo(items[on].querySelectorAll('.story__tag, h3, p'), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .06, ease: 'power2.out', overwrite: true });
    }
    onScroll(mark); addEventListener('resize', mark); mark();
    if (!gs) { st.classList.add('is-static'); return; }
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add({ motion: '(prefers-reduced-motion: no-preference)', still: '(prefers-reduced-motion: reduce)' }, function (ctx) {
      var m = ctx.conditions.motion;
      var tl = gsap.timeline({ defaults: { ease: 'power2.inOut', duration: LEN }, scrollTrigger: { trigger: st, start: 'top top', end: 'bottom bottom', scrub: m ? .4 : true } });
      // Poseidon: clearer water
      tl.to(q('.story__dirty'), { opacity: 0 }, ACT[0]).to(q('.story__clean'), { opacity: 1 }, ACT[0]);
      if (m) tl.fromTo(q('.story__shine'), { opacity: .8, backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0', duration: LEN, ease: 'none' }, ACT[0] + .3)
        .to(q('.story__shine'), { opacity: 0, duration: .3 }, ACT[0] + LEN - .1);
      // Hygea: the green spreads out from the water
      tl.fromTo(q('.story__green'), { '--g': -15 }, { '--g': 120, ease: 'power1.inOut' }, ACT[1]);
      // Echo: the trees grow from their trunks, one after the other
      tl.fromTo(st.querySelectorAll('.story__tree'), { opacity: 0, scale: m ? .4 : 1 }, { opacity: 1, scale: 1, duration: LEN * .75, stagger: LEN * .25, ease: 'power3.out' }, ACT[2]);
      // Athena: the sun rises from behind the hills to its place, clear of everything (no overshoot)
      tl.fromTo(q('.story__sun'), { xPercent: 7.68, yPercent: 26.17, x: 0, y: 0 }, { xPercent: 0, yPercent: 0, ease: 'power2.out' }, ACT[3]);
      // the sensors: each lands on the valley in its own act (Poseidon, Hygea, Echo), a ring spreading under it
      [['poseidon', 0], ['hygea', 1], ['echo', 2]].forEach(function (d) {
        var el = q('.story__sensor--' + d[0]), at = ACT[d[1]] + .15;
        tl.fromTo(el, { opacity: 0, y: m ? -40 : 0, scale: m ? .85 : 1 }, { opacity: 1, y: 0, scale: 1, duration: LEN * .6, ease: 'power3.out' }, at);
        if (m) tl.fromTo(el.querySelector('.story__ping'), { opacity: .9, scale: .3 }, { opacity: 0, scale: 1.4, duration: LEN * .6, ease: 'power2.out' }, at + LEN * .45);
      });
      // Olympus's screen rises from behind the valley with Athena (the Athena view), and turns to the map with Olympus
      tl.fromTo(q('.story__screen'), { opacity: 0, yPercent: m ? 45 : 0 }, { opacity: 1, yPercent: 0, duration: LEN, ease: 'power2.out' }, ACT[3]);
      tl.to(q('.story__view-olympus'), { opacity: 1, duration: LEN * .6, ease: 'power1.inOut' }, ACT[4]);
      // Olympus: the flowers, one cluster after another
      tl.fromTo(st.querySelectorAll('.story__flower'), { opacity: 0, scale: m ? .6 : 1, y: m ? 8 : 0 }, { opacity: 1, scale: 1, y: 0, duration: LEN * .6, stagger: LEN * .2, ease: 'power3.out' }, ACT[4]);
      // the view: one slow drift closer over the whole story, never back and forth
      if (m) tl.fromTo(q('.story__scene'), { scale: 1 }, { scale: 1.04, duration: TOTAL, ease: 'none' }, 0);
      tl.to({}, { duration: .01 }, TOTAL - .01);   // the timeline runs to the end of the pin, so the last act gets its rest
    });
  })();
  // the live demos (#dashboard, #athena): the playground in a frame laid out at 1360x860 and scaled to the box; the
  // pin's progress picks the step in view (the stops sit at 0, 1/(n-1) ... 1, set in data-snap) and the step drives the
  // dashboard (window.wcDemo inside the frame) to its view, lighting that panel. Off screen, the frame's live data rests
  (function () {
    [].slice.call(document.querySelectorAll('.demo')).forEach(function (sec) {
      var items = [].slice.call(sec.querySelectorAll('.demo__steps > li')), frame = sec.querySelector('iframe'), box = sec.querySelector('.demo__screen');
      var phones = [].slice.call(sec.querySelectorAll('.mock__phone img'));
      var cur = -1, shown = null, seen = false;
      function fit() { var k = box.clientWidth / 1360; frame.style.transform = 'scale(' + k.toFixed(4) + ')'; }
      if (window.ResizeObserver) new ResizeObserver(fit).observe(box); fit();
      function api() { try { return frame.contentWindow && frame.contentWindow.wcDemo; } catch (e) { return null; } }
      function drive() { var d = api(), key = items[cur] && items[cur].dataset.demo; if (d && key && key !== shown) { shown = key; d.show(key); } }
      function mark() {
        var r = sec.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight));
        var on = Math.round(p * (items.length - 1));
        var vis = r.bottom > 0 && r.top < innerHeight;
        if (vis !== seen) { seen = vis; var d = api(); if (d) d.pause(!vis); }
        if (on === cur) return; cur = on;
        items.forEach(function (li, i) { li.classList.toggle('is-on', i === on); });
        phones.forEach(function (im) { im.classList.toggle('is-on', im.dataset.demo === (items[on] && items[on].dataset.demo)); });
        drive();
      }
      // the frame says when its dashboard is ready; then it takes the step in view
      addEventListener('message', function (e) { if (e.source === frame.contentWindow && e.data && e.data.wcDemo === 'ready') { shown = null; drive(); var d = api(); if (d) d.pause(!seen); } });
      onScroll(mark); addEventListener('resize', mark); mark();
    });
    // without smooth scrolling (reduced motion) the wheel the frames pass up still has to scroll the page
    addEventListener('wheel', function (e) { if (!e.isTrusted && !document.documentElement.classList.contains('lenis')) scrollBy(0, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY); });
  })();
  // the steps of the pinned sections answer the pointer and the keyboard: picking one glides the page to its stop (the
  // story's acts, the dashboard's and Athena's points, the roadmap's stages). Below 1024px, where the story and the
  // demos show only the step in view, a row of dots under it does the same
  (function () {
    function go(sec, i) {
      var stops = (sec.dataset.snap || '').split(',').filter(Boolean).map(parseFloat);
      var top = sec.getBoundingClientRect().top + scrollY, span = sec.offsetHeight - innerHeight, y;
      if (stops.length > i && span > 1) y = top + stops[i] * span;
      else { var li = sec.querySelectorAll('[data-go]')[i]; if (!li) return; y = li.getBoundingClientRect().top + scrollY - innerHeight * .4; }
      y = Math.max(0, Math.round(y));
      if (window.wcGo) window.wcGo(y); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
    [['#paesaggio', '.story__steps > li'], ['#dashboard', '.demo__steps > li'], ['#athena', '.demo__steps > li'], ['#percorso', '.steps > li']].forEach(function (d) {
      var sec = document.querySelector(d[0]); if (!sec) return;
      var items = [].slice.call(sec.querySelectorAll(d[1]));
      items.forEach(function (li, i) {
        li.setAttribute('data-go', ''); li.tabIndex = 0; li.setAttribute('role', 'button');
        li.addEventListener('click', function (e) { if (e.target.closest('a')) return; go(sec, i); });
        li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(sec, i); } });
      });
      var host = sec.querySelector(d[0] === '#paesaggio' ? '.story__steps' : d[0] === '#percorso' ? '.steps' : '.demo__steps');
      var dots = document.createElement('div'); dots.className = 'stepdots';
      dots.innerHTML = items.map(function (li, i) { return '<button type="button" aria-label="' + (li.querySelector('h3, .rows__name') || li).firstChild.textContent.trim() + '"></button>'; }).join('');
      host.after(dots);
      var btns = [].slice.call(dots.children);
      btns.forEach(function (b, i) { b.addEventListener('click', function () { go(sec, i); }); });
      function mark() { var on = items.findIndex(function (li) { return li.classList.contains('is-cur'); }); if (on < 0) on = items.findIndex(function (li) { return li.classList.contains('is-on'); }); btns.forEach(function (b, i) { b.classList.toggle('is-on', i === on); }); }
      new MutationObserver(mark).observe(host, { subtree: true, attributes: true, attributeFilter: ['class'] }); mark();
    });
  })();
  if (reduce) { steps.forEach(function (li) { li.classList.add('is-on'); }); return; }
  if (chart) {
    chart.classList.add('is-grow');
    // the bars rise the moment the chart's top edge enters the screen, and drop back to zero once it is wholly out of
    // view (above or below), so they grow again every time you scroll back to it
    var go = function () {
      var r = chart.getBoundingClientRect(), vh = innerHeight;
      if (r.top < vh && r.bottom > 0) chart.classList.add('is-in');
      else if (r.top >= vh || r.bottom <= 0) chart.classList.remove('is-in');
    };
    onScroll(go); go();
  }
  var LIT = steps.map(function (li, i) { return .04 + i * .3; });   // pin progress at which each stage lights (its stop, .06 later: .1, .4, .7, 1, steps of .75 screens)
  // the 3D sensor's turn through the roadmap (js/devices3d.js adds it to the stage pose): one full revolution, a
  // pose held at each stage's snap stop. S1 three-quarter on the logo, S2 the other side, S3 from behind and above
  // (antenna, fixing bracket), S4 round to the front again. [yaw, pitch] in radians; between stops it eases in and out
  var KEY = LIT.map(function (t) { return Math.min(1, t + .06); });
  var TURN = [[0, 0], [-1.35, .05], [-2.9, .43], [-2 * Math.PI, 0]];
  function turnAt(p) {
    if (p <= KEY[0]) return TURN[0];
    for (var i = 1; i < KEY.length; i++) if (p <= KEY[i]) {
      var t = ease((p - KEY[i - 1]) / (KEY[i] - KEY[i - 1])), A = TURN[i - 1], B = TURN[i];
      return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    }
    return TURN[TURN.length - 1];
  }
  var turnKey = '';
  // the sensor's stages: the ring's arcs light with the stages, its bead follows the scroll round it, the stage's code
  // stands behind the sensor. When a stage lights the LED flares and eases back (el.wcLed); in S2 signal rings leave
  // the antenna (pinned to it with window.wcProject as the sensor turns), in S3 a scan line runs over the housing
  var hud = sec.querySelector('.hud'), orbit = sec.querySelector('.orbit'), arcs = orbit ? [].slice.call(orbit.querySelectorAll('.orbit__arc')) : [];
  var code = orbit && orbit.querySelector('.orbit__code'), bead = orbit && orbit.querySelector('.orbit__bead'), hudOn = -2, flare = 0, swapT = 0;
  function placeHud() {
    if (!hud || !window.wcProject) return;
    hud.style.left = land.offsetLeft + 'px'; hud.style.top = land.offsetTop + 'px';
    hud.style.width = land.offsetWidth + 'px'; hud.style.height = land.offsetHeight + 'px';
    if (hudOn !== 1) return;
    var pt = window.wcProject(land, 'antenna'), w = hud.querySelector('.hud__waves');
    if (pt) w.style.transform = 'translate3d(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px,0)';
  }
  function flareLed() {
    cancelAnimationFrame(flare);
    var t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / 1100);
      land.wcLed = 1 + 5 * Math.pow(1 - k, 2);
      if (window.wcRedraw) window.wcRedraw(land);
      if (k < 1) flare = requestAnimationFrame(step);
    })(t0);
  }
  function stageHud(i) {
    if (i === hudOn) return;
    hudOn = i;
    arcs.forEach(function (a, j) { a.classList.toggle('is-lit', j <= i); });
    if (code) {
      clearTimeout(swapT); code.classList.add('is-swap');
      swapT = setTimeout(function () { code.textContent = 'S' + (Math.max(0, i) + 1); code.classList.remove('is-swap'); }, 250);
    }
    if (hud) { hud.classList.toggle('is-waves', i === 1); hud.classList.toggle('is-scan', i === 2); }
    if (i >= 0) flareLed();
    placeHud();
  }
  land.addEventListener('wc-drawn', placeHud);
  function frame() {
    var vh = innerHeight, s = sec.getBoundingClientRect();
    // the roadmap: pin progress lights the stages
    var p = clamp(-s.top / Math.max(1, s.height - vh));
    steps.forEach(function (li, i) { li.classList.toggle('is-on', p >= LIT[i]); });
    // the ring and the sensor's moves: the last stage lit (none before S1); on a phone only that stage shows (is-cur)
    var lit = -1; LIT.forEach(function (t, i) { if (p >= t) lit = i; });
    steps.forEach(function (li, i) { li.classList.toggle('is-cur', i === Math.max(0, lit)); });
    stageHud(land.offsetParent !== null ? lit : -1);
    if (bead) bead.style.setProperty('--turn', (clamp((p - LIT[0] + .06) / (1 - LIT[0] + .06)) * 360).toFixed(1) + 'deg');
    // snap stops just after each stage lights (pinned layouts only), so S4 is held before the page moves on
    var want = LIT.map(function (t) { return Math.min(1, t + .06).toFixed(2); }).join(',');
    if (sec.dataset.snap !== want) sec.dataset.snap = want;
    // the sensor turns in 3D as the stages pass
    var tq = turnAt(p), key = tq[0].toFixed(4) + ',' + tq[1].toFixed(4);
    if (key !== turnKey) { turnKey = key; land.wcTurn = tq; if (window.wcTurn) window.wcTurn(land); }
  }
  // it runs with the scroll loop (and on resize and once things have loaded), not on every frame while the page is still
  onScroll(frame); addEventListener('resize', frame); addEventListener('load', frame);
  requestAnimationFrame(frame);
});
