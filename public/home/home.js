// Rewards home page motion. Everything here is an enhancement: the page reads complete without it.
(function () {
  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // hero: letters rise, phone settles, then the price card lands and counts down
  var stage = document.querySelector('.hero__stage');
  var card = document.querySelector('.paycard');
  var num = document.querySelector('[data-count-to]');
  function money(v) { return '$' + v.toFixed(2); }
  function countDown() {
    if (!num || still) return;
    var from = parseFloat(num.dataset.countFrom), to = parseFloat(num.dataset.countTo), t0 = null, dur = 1100;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      num.textContent = money(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step); else { num.textContent = money(to); num.classList.add('pop'); }
    }
    num.textContent = money(from);
    requestAnimationFrame(step);
  }
  function ready() {
    if (stage) stage.classList.add('is-ready');
    setTimeout(function () { if (card) card.classList.add('is-in'); setTimeout(countDown, 350); }, still ? 0 : 650);
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { requestAnimationFrame(ready); });

  // 3D tilt on the price card, fine pointers only
  if (card && !still && window.matchMedia('(pointer: fine)').matches) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (y * -14).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', function () { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  }

  // staggered reveals and the receipt demo, when they scroll in
  var demo = document.querySelector('[data-demo]');
  var replay = document.querySelector('.replay');
  function playDemo() {
    if (!demo || still) return;
    demo.classList.remove('is-playing');
    demo.classList.add('is-waiting');
    if (replay) replay.setAttribute('aria-busy', 'true');
    setTimeout(function () {
      demo.classList.remove('is-waiting');
      void demo.offsetWidth;
      demo.classList.add('is-playing');
      setTimeout(function () { if (replay) replay.removeAttribute('aria-busy'); }, 1900);
    }, 1100);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        if (en.target === demo) playDemo(); else en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.25 });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
    if (demo && !still) { demo.classList.add('is-waiting'); io.observe(demo); }
  } else {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('in'); });
  }
  if (replay && !still) { replay.hidden = false; replay.addEventListener('click', playDemo); }

  // search forms: clear with a dissolve, shake on empty, swap the label while it loads
  document.querySelectorAll('[data-search]').forEach(function (form) {
    var input = form.querySelector('input');
    var clear = form.querySelector('.search__clear');
    var err = form.querySelector('.search__error');
    var submit = form.querySelector('button[type="submit"]');
    form.noValidate = true;
    function sync() { clear.hidden = !input.value; }
    input.addEventListener('input', function () { sync(); if (input.value.trim()) { form.classList.remove('is-error'); err.textContent = ''; } });
    clear.addEventListener('click', function () {
      input.classList.add('dissolve');
      setTimeout(function () { input.value = ''; input.classList.remove('dissolve'); sync(); input.focus(); }, still ? 0 : 220);
    });
    form.addEventListener('submit', function (e) {
      if (!input.value.trim()) {
        e.preventDefault();
        err.textContent = 'Type a product or paste a link.';
        form.classList.remove('is-error'); void form.offsetWidth; form.classList.add('is-error');
        input.focus();
        return;
      }
      submit.setAttribute('aria-busy', 'true');
    });
    window.addEventListener('pageshow', function () { submit.removeAttribute('aria-busy'); });
  });

  // card picker preview with a toast
  var toast = document.querySelector('.toast');
  var toastText = toast && toast.querySelector('.toast__text');
  var timer;
  function say(msg) {
    if (!toast) return;
    toastText.textContent = msg;
    toast.classList.add('is-open');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('is-open'); }, 3200);
  }
  if (toast) toast.querySelector('.toast__close').addEventListener('click', function () { toast.classList.remove('is-open'); });
  document.querySelectorAll('.pick').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      say(on ? b.dataset.card + ' picked. In the tool, it stays in your browser.' : b.dataset.card + ' removed.');
    });
  });

  // phone menu: morphs open from the button
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.querySelector('.nav__menu');
  if (menuBtn) {
    function setMenu(open) { menuBtn.setAttribute('aria-expanded', String(open)); menu.classList.toggle('menu-open', open); }
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); } });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) setMenu(false); });
  }
})();
