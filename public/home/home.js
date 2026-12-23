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
  var stamp = document.querySelector('[data-stamp]');
  var saved = document.querySelector('[data-saved]');
  function slam() {
    if (!stamp || still) return;
    stamp.classList.remove('is-down'); demo.classList.remove('is-hit');
    void stamp.offsetWidth;
    stamp.classList.add('is-down');
    setTimeout(function () { demo.classList.add('is-hit'); }, 200);
  }
  if (demo) demo.addEventListener('animationend', function (e) { if (e.target === demo) demo.classList.remove('is-hit'); });
  function playDemo() {
    if (!demo || still) return;
    demo.classList.remove('is-playing');
    demo.classList.add('is-waiting');
    setTimeout(function () {
      demo.classList.remove('is-waiting');
      void demo.offsetWidth;
      demo.classList.add('is-playing');
      setTimeout(slam, 1900);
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
        err.textContent = 'Type a product name.';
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
  // card picker: the receipt above recounts with the best card you ticked.
  // Sample numbers: $199.00 at checkout and $1.99 Rakuten, rewards rounded to the cent the way the tool does.
  var CHECKOUT = 199, RAKUTEN = 1.99;
  var lineName = document.querySelector('[data-card-name]');
  var lineAmt = document.querySelector('[data-card-amt]');
  var line = document.querySelector('[data-card-line]');
  var total = document.querySelector('[data-total]');
  var shown = 191.04;
  function cents(n) { return Math.round(n * 100) / 100; }
  function recount() {
    var best = null;
    document.querySelectorAll('.pick[aria-pressed="true"]').forEach(function (b) {
      var pct = parseFloat(b.dataset.pct);
      if (!best || pct > best.pct) best = { name: b.dataset.card, pct: pct };
    });
    var reward = best ? cents(CHECKOUT * best.pct / 100) : 0;
    var price = cents(CHECKOUT - RAKUTEN - reward);
    if (saved) saved.textContent = money(cents(249 - price));
    lineName.textContent = best ? best.name + ' ' + best.pct + '%' : 'No card picked';
    lineAmt.textContent = best ? '\u2212' + money(reward) : '$0.00';
    lineAmt.classList.toggle('is-none', !best);
    line.classList.remove('is-swapping'); void line.offsetWidth; if (!still) line.classList.add('is-swapping');
    var from = shown, t0 = null;
    shown = price;
    if (still) { total.textContent = money(price); }
    else {
      requestAnimationFrame(function step(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3);
        total.textContent = money(from + (price - from) * e);
        if (k < 1) requestAnimationFrame(step); else { total.textContent = money(price); total.classList.remove('pop'); void total.offsetWidth; total.classList.add('pop'); slam(); }
      });
    }
    say(best ? 'Best card: ' + best.name + ', ' + best.pct + '%. After rewards: ' + money(price) + '.' : 'No card picked. After rewards: ' + money(price) + '.');
  }
  document.querySelectorAll('.pick').forEach(function (b) {
    b.addEventListener('click', function () {
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      recount();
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

// 3D hero: on wider screens, after the page has loaded, fetch the WebGL card stack (three.js) that takes the phone's place.
// Phones keep the CSS-only depth below; without WebGL the phone screenshot stays.
(function () {
  var stage = document.querySelector('.hero__stage');
  if (!stage || !window.matchMedia('(min-width: 60.01rem)').matches) return;
  var probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
  function load() {
    var s = document.createElement('script');
    s.src = '/home/hero3d.js'; s.async = true;
    document.head.appendChild(s);
  }
  if (document.readyState === 'complete') load(); else window.addEventListener('load', load, { once: true });
})();
