/* ByteFix Laptops — theme, direction, navigation, laptop filters, repair tracker, booking form */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* Theme and direction */
  var themeBtn = $('[data-theme-toggle]');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next); store.set('theme', next);
  });
  var dirBtn = $('[data-dir-toggle]');
  if (dirBtn) dirBtn.addEventListener('click', function () {
    var next = root.getAttribute('dir') === 'rtl' ? 'ltr' : 'rtl';
    root.setAttribute('dir', next); store.set('dir', next);
  });

  /* Mobile drawer */
  var menuBtn = $('[data-menu-toggle]'), nav = $('[data-nav-list]');
  function setMenu(open) {
    if (!menuBtn || !nav) return;
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
  if (nav) $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1180) setMenu(false); });

  /* Home dropdown: click to open, closes on outside click or Escape */
  $$('[data-dropdown]').forEach(function (dd) {
    var btn = $('[data-dropdown-toggle]', dd);
    function set(open) { dd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!dd.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); setMenu(false); } });
  });

  /* Sticky header line and back-to-top */
  var header = $('[data-header]'), toTop = $('[data-to-top]');
  function onScroll() {
    var y = window.scrollY || 0;
    if (header) header.classList.toggle('is-stuck', y > 40);
    if (toTop) toTop.classList.toggle('is-on', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* FAQ accordion */
  $$('[data-accordion] button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.qa__item'), open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* Laptop finder: filter by use and by brand together */
  var finder = $('[data-finder]');
  if (finder) {
    var state = { use: 'all', brand: 'all' };
    var cards = $$('[data-use]', finder), count = $('[data-count]', finder), empty = $('[data-empty]', finder);
    var paint = function () {
      var shown = 0;
      $$('[data-pick]', finder).forEach(function (b) { b.setAttribute('aria-pressed', String(state[b.dataset.pick] === b.dataset.value)); });
      cards.forEach(function (c) {
        var ok = (state.use === 'all' || c.dataset.use === state.use) && (state.brand === 'all' || c.dataset.brand === state.brand);
        c.hidden = !ok; if (ok) shown++;
      });
      if (count) count.textContent = shown + (shown === 1 ? ' laptop' : ' laptops') + ' in stock';
      if (empty) empty.hidden = shown > 0;
    };
    $$('[data-pick]', finder).forEach(function (b) {
      b.addEventListener('click', function () { state[b.dataset.pick] = b.dataset.value; paint(); });
    });
    var reset = $('[data-reset]', finder);
    if (reset) reset.addEventListener('click', function () { state.use = 'all'; state.brand = 'all'; paint(); });
    function fromHash() {
      var hash = (location.hash || '').replace('#', '');
      if ($('[data-pick="use"][data-value="' + hash + '"]', finder)) { state.use = hash; state.brand = 'all'; }
      paint();
    }
    fromHash();
    window.addEventListener('hashchange', function () { fromHash(); finder.scrollIntoView({ block: 'start' }); });
  }

  /* Track a repair: demo lookup by job number */
  var track = $('[data-track]');
  if (track) {
    var stages = [
      ['Diagnosis', 'Your laptop is on the diagnosis bench. A written quote will reach you on WhatsApp within 30 minutes.'],
      ['Waiting for your approval', 'The quote has been sent. No work starts until you reply to approve it.'],
      ['Repair in progress', 'The part is fitted and the technician is reassembling the laptop. Expected ready by 6:00 pm today.'],
      ['Testing', 'Repair is complete. The laptop is on a two-hour stress and battery test before we call you.'],
      ['Ready for collection', 'Your laptop passed testing. Collect it from the counter or reply to the message for free drop.']
    ];
    track.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('input', track), out = $('[data-track-out]', track), field = input.closest('.field');
      var m = input.value.trim().toUpperCase().match(/^BF-?(\d{5})$/);
      field.classList.toggle('has-error', !m);
      if (!m) { out.hidden = true; input.focus(); return; }
      var s = stages[Number(m[1]) % stages.length];
      out.innerHTML = '';
      var a = document.createElement('strong'), b = document.createElement('span');
      a.textContent = 'Job BF-' + m[1] + ': ' + s[0]; b.textContent = s[1];
      out.appendChild(a); out.appendChild(b); out.hidden = false;
    });
  }

  /* Forms: inline validation and a confirmation message */
  $$('form[data-form]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    var date = $('input[type="date"]', form);
    if (date) { var d = new Date(); date.min = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function check(f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value)) || (f.type === 'tel' && f.value.replace(/\D/g, '').length < 10);
      f.closest('.field').classList.toggle('has-error', bad);
      return !bad;
    }
    $$('[required]', form).forEach(function (f) {
      f.addEventListener('blur', function () { if (f.value) check(f); });
      f.addEventListener('input', function () { if (f.closest('.field').classList.contains('has-error')) check(f); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      $$('[required]', form).forEach(function (f) { if (!check(f) && ok) { f.focus(); ok = false; } });
      var done = $('[data-form-done]', form);
      if (!ok) { if (done) done.hidden = true; return; }
      if (done) { done.hidden = false; done.focus(); }
      form.reset();
    });
  });

  /* Reveal on scroll */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add('is-in'); }); }

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

/* Home banner fills the first screen, so no strip of the next section shows under it */
(function () {
  if (!/(^|\/)(index|home2)\.html$|\/$/.test(location.pathname)) return;
  var main = document.querySelector('main'); if (!main) return;
  var hero = Array.prototype.filter.call(main.children, function (e) { return e.offsetHeight > 200; })[0];
  if (!hero) return;
  hero.classList.add('hero-fill');
  var kids = Array.prototype.filter.call(hero.children, function (e) {
    var p = getComputedStyle(e).position; return p !== 'absolute' && p !== 'fixed';
  });
  function fit() {
    hero.style.minHeight = hero.style.paddingTop = '';
    if (kids[0]) kids[0].style.minHeight = '';
    if (window.innerWidth < 900) return;
    var box = hero.getBoundingClientRect();
    var want = Math.min(window.innerHeight - (box.top + window.scrollY), 1100);
    if (want <= hero.offsetHeight) return;
    hero.style.minHeight = want + 'px';
    var cs = getComputedStyle(hero);
    if (cs.display !== 'block' || !kids.length) return;
    /* A plain block banner keeps its content at the top, so share the spare room out */
    box = hero.getBoundingClientRect();
    var last = kids[kids.length - 1].getBoundingClientRect();
    var spare = box.bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth) - last.bottom;
    if (spare < 2) return;
    var bleed = Array.prototype.some.call(hero.querySelectorAll('img, video'), function (m) {
      var r = m.getBoundingClientRect(); return r.height > 200 && r.top - box.top < 2;
    });
    if (bleed) kids[0].style.minHeight = Math.floor(kids[0].getBoundingClientRect().height + spare) + 'px';   /* picture runs edge to edge: stretch it */
    else hero.style.paddingTop = (parseFloat(cs.paddingTop) + spare / 2) + 'px';  /* otherwise centre the content */
  }
  fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
