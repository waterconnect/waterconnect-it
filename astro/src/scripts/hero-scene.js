/* the hero scene comes in once the entrance hands the page over: the valley grows from small with the story's tree
   ease (power3.out), then the dashboard and the sensor rise from behind it, staggered. Without the entrance (reduced
   motion, no GSAP, or the language just switched: wcIntroSkipped, set in the head) the scene is simply there */
(function () {
  var html = document.documentElement, scene = document.querySelector('.hero-scene');
  if (!scene || !window.gsap || window.wcIntroSkipped || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var valley = scene.querySelector('.hero-scene__valley'), dash = scene.querySelector('.hero-scene__dash'), dev = scene.querySelector('.hero-scene__device'), phone = scene.querySelector('.hero-scene__phone');
  gsap.set(valley, { opacity: 0, scale: .4 });
  gsap.set(dash, { opacity: 0, scale: .7, xPercent: 18 });
  gsap.set(dev, { opacity: 0, scale: .7, xPercent: -18 });
  if (phone) gsap.set(phone, { opacity: 0, y: 30 });
  var played = false;
  function play() {
    if (played) return; played = true;
    gsap.timeline({ delay: .15 })
      .to(valley, { opacity: 1, scale: 1, duration: 1, ease: 'power3.out' }, 0)
      .to(dash, { opacity: 1, scale: 1, xPercent: 0, duration: .9, ease: 'power3.out' }, .35)
      .to(dev, { opacity: 1, scale: 1, xPercent: 0, duration: .9, ease: 'power3.out' }, .5)
      .to(phone || {}, { opacity: 1, y: 0, duration: .8, ease: 'power3.out' }, .65);
  }
  if (!html.classList.contains('intro-on')) { play(); return; }
  new MutationObserver(function (m, o) { if (!html.classList.contains('intro-on')) { o.disconnect(); play(); } }).observe(html, { attributes: true, attributeFilter: ['class'] });
})();
