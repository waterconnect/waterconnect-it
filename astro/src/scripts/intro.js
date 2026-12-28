/* the entrance, one GSAP timeline on the same plan as before (seconds):
   0      the drop falls from above the screen, speeding up, long and thin (to -1175 at .79)
   .8     it enters the water: droplets thrown up (.7 s), three ripples (1.5 s, .16 s apart); it sinks, slowed and
          rounding out, until 2.2, the logo's outline making the same journey under the waterline
   1–2    the level climbs until the surface meets the page's top edge, then dissolves (1.9 to 2.35)
   2.2    the logo's five parts fill, .06 s apart (.55 s each)
   3.39   the name: the lockup slides to centre the pair while the name is revealed left to right (.8 s, from +.1)
   5.19   the flight onto the bar's logo (.8 s), the backdrop clearing; then the page is handed over
   GSAP's clock slows down rather than skipping when the first frames are slow (a scaled high-DPI display), so every
   step lands in order. A click or a key jumps to the flight. Without GSAP the page simply opens */
(function () {
  var html = document.documentElement, intro = document.querySelector('.intro');
  if (!intro || !html.classList.contains('intro-on') || !window.gsap || !window.CustomEase) { html.classList.remove('intro-on'); intro && intro.remove(); return; }
  clearTimeout(window.wcIntroSafe);
  gsap.registerPlugin(CustomEase);
  var E = function (n, b) { return CustomEase.get(n) || CustomEase.create(n, b); };
  var fallIn = E('wc-fall-air', '.11,0,.5,0'), fallWater = E('wc-fall-water', '.15,.6,.3,1'), css = E('wc-ease', '.25,.1,.25,1');
  var level = E('wc-level', '.45,0,.55,1'), move = E('wc-move', '.65,0,.25,1'), ripple = E('wc-ripple', '.2,.7,.3,1');
  var up = E('wc-splash-up', '.2,.7,.4,1'), down = E('wc-splash-down', '.6,0,.9,.5');
  var q = function (c) { return intro.querySelector(c); }, qa = function (c) { return [].slice.call(intro.querySelectorAll(c)); };
  var lockup = q('.intro__lockup'), name = q('.intro__name'), mark = q('.intro__mark'), drop = q('.intro__drop'), logo = q('.intro__logo');
  var phone = matchMedia('(max-width: 639px)').matches;
  // the fall starts above the screen's top edge, and the surface (y 40 in the mark) climbs to just past it: in the mark's own units
  var r = mark.getBoundingClientRect(), k = r.height ? 1143 / r.height : 1;
  if (phone) { gsap.set(mark, { scale: 2.2, transformOrigin: '50% 50%' }); r = mark.getBoundingClientRect(); k = r.height ? 1143 / r.height : 1; }
  var fall = -(r.bottom + 40) * k, rise = -(r.top + (40 - 74) / k + 8) * k;
  // half the name's width (plus the gap): the lockup starts shifted so the mark alone sits centred
  var shift = function () { return (name.offsetWidth + parseFloat(getComputedStyle(lockup).columnGap)) / 2; };
  gsap.set(lockup, { x: shift() });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (tl.time() < 3.39) gsap.set(lockup, { x: shift() }); });

  var tl = gsap.timeline({ paused: true });
  // the drop, and the logo's outline on the same path (origin at the bottom centre of each)
  gsap.set([drop, logo], { y: fall, scaleX: .8, scaleY: 1.3, transformOrigin: '50% 100%' });
  gsap.set(drop, { opacity: 1 });
  [drop, logo].forEach(function (el) {
    tl.to(el, { y: -1175, scaleX: .84, scaleY: 1.22, duration: .792, ease: fallIn }, 0)
      .to(el, { y: -520, scaleX: 1.04, scaleY: .94, duration: .418, ease: fallWater }, .792)
      .to(el, { y: 0, scaleX: 1, scaleY: 1, duration: .99, ease: 'none' }, 1.21);
  });
  tl.to(drop, { opacity: 0, duration: .99, ease: 'none' }, 1.21);
  var trail = q('.intro__trail');
  tl.to(trail, { opacity: 1, duration: .264, ease: 'none' }, 0).to(trail, { opacity: 0, duration: .088, ease: 'none' }, .726);
  // the splash: droplets thrown up and falling back, ripples spreading
  qa('.intro__splash circle').forEach(function (c) {
    var dx = parseFloat(c.style.getPropertyValue('--dx')), dy = parseFloat(c.style.getPropertyValue('--dy'));
    gsap.set(c, { scale: 0, transformOrigin: '50% 50%' });
    tl.set(c, { scale: 1 }, .8)
      .to(c, { x: dx * .6, y: dy, duration: .315, ease: up }, .8)
      .to(c, { x: dx, y: 20, scale: .5, opacity: 0, duration: .385, ease: down }, 1.115);
  });
  qa('.intro__ripples ellipse').forEach(function (e) {
    var d = parseFloat(e.style.getPropertyValue('--d')) || 0;
    gsap.set(e, { scale: 0, transformOrigin: '50% 50%' });
    tl.fromTo(e, { scale: .1, opacity: 1 }, { scale: 3.4, opacity: 0, duration: 1.5, ease: ripple, immediateRender: false }, .8 + d);
  });
  // the level rises (the water and the line that cuts the drop from the logo), then the water dissolves
  tl.to(q('.intro__water'), { y: rise, duration: 1, ease: level }, 1).to(qa('.intro__cut'), { y: rise, duration: 1, ease: level }, 1)
    .to(q('.intro__water'), { opacity: 0, duration: .45, ease: css }, 1.9);
  // the logo fills
  qa('.intro__shape').forEach(function (p, i) { tl.to(p, { fillOpacity: 1, strokeOpacity: 0, duration: .55, ease: css }, 2.2 + .06 * i); });
  // the name
  tl.addLabel('name', 3.39)
    .to(lockup, { x: 0, duration: .8, ease: move }, 'name')
    .to(name, { clipPath: 'inset(0% 0% 0% 0%)', duration: .8, ease: move }, 'name+=.1');
  if (phone) tl.to(mark, { scale: 1, duration: .8, ease: move }, 'name');
  // the flight: measured as it starts (also after a skip, which seeks past callbacks), onto the bar's logo
  var to = { x: 0, y: 0, s: 1 };
  function aim() {
    var t = document.querySelector('.nav__logo .logo-mark'); if (!t) return;
    t = t.getBoundingClientRect();
    // offsetLeft/Top give the lockup's own box, whatever transform it is in
    to.s = t.height / (mark.getBoundingClientRect().height / gsap.getProperty(lockup, 'scale'));
    to.x = t.left - lockup.offsetLeft; to.y = t.top + t.height / 2 - (lockup.offsetTop + lockup.offsetHeight / 2);
  }
  tl.addLabel('fly', 5.19)
    .to(lockup, { x: function () { aim(); return to.x; }, y: function () { return to.y; }, scale: function () { return to.s; }, duration: .8, ease: move }, 'fly')
    .to(intro, { backgroundColor: 'rgba(0, 0, 0, 0)', duration: .5, ease: css }, 'fly')
    .set(intro, { backgroundImage: 'none' }, 'fly+=.25')
    .call(land, null, 'fly+=.8');
  function land() {
    if (!intro.isConnected || intro.classList.contains('is-gone')) return;
    html.classList.remove('intro-on'); intro.classList.add('is-gone'); setTimeout(function () { intro.remove(); }, 700);
  }
  function skip() { if (tl.time() < 5.19) tl.seek('fly'); }
  tl.play();
  // a backstop well past the end, in case the page never gets a frame
  setTimeout(function () { tl.progress(1); land(); }, 15000);
  intro.addEventListener('click', skip, { once: true });
  addEventListener('keydown', function k() { removeEventListener('keydown', k); if (intro.isConnected) skip(); });
})();
