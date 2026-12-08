(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gbp = n => '£' + n.toFixed(2);

  /* ---------- Header state ---------- */
  const header = $('[data-header]');
  const onScrollHeader = () => header.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', onScrollHeader, { passive: true }); onScrollHeader();

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('[data-menu-btn]'), mobileNav = $('#mobile-nav');
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', open);
    mobileNav.hidden = !open;
    header.classList.toggle('is-scrolled', open || scrollY > 40);
  });
  $$('a', mobileNav).forEach(a => a.addEventListener('click', () => { menuBtn.click(); }));

  /* ---------- Bag ---------- */
  const IMG = {
    green: 'https://static.wixstatic.com/media/eb3689_876641938b374ce3ad74d7a0a3936c2c~mv2.jpg',
    white: 'https://static.wixstatic.com/media/eb3689_2238af36de584433b8cdcd5014d89f0e~mv2.jpg',
    blue:  'https://static.wixstatic.com/media/eb3689_2e10aa8e14314d809cd146c8ef2324d9~mv2.jpg'
  };
  const bag = new Map(); // id -> {name, price, qty}
  const bagEl = $('[data-bag]'), scrim = $('.bag-scrim'), itemsEl = $('[data-bag-items]');
  const countEl = $('[data-bag-count]'), subEl = $('[data-bag-sub]'), emptyEl = $('[data-bag-empty]');
  const bagBtn = $('[data-bag-open]');
  let lastFocus = null;

  function renderBag() {
    itemsEl.innerHTML = '';
    let count = 0, sub = 0;
    bag.forEach((it, id) => {
      count += it.qty; sub += it.qty * it.price;
      const li = document.createElement('li');
      li.className = 'bag-item';
      li.innerHTML = `<img src="${IMG[id]}" alt=""><div><b>${it.name}</b><small>Eau de parfum · ${gbp(it.price)}</small><div class="qty"><button aria-label="Remove one ${it.name}" data-q="-1">−</button><span>${it.qty}</span><button aria-label="Add one ${it.name}" data-q="1">+</button></div></div><strong>${gbp(it.qty * it.price)}</strong>`;
      $$('[data-q]', li).forEach(b => b.addEventListener('click', () => {
        it.qty += +b.dataset.q; if (it.qty <= 0) bag.delete(id); renderBag();
      }));
      itemsEl.append(li);
    });
    countEl.textContent = count;
    subEl.textContent = gbp(sub);
    emptyEl.hidden = count > 0;
    bagBtn.setAttribute('aria-label', `Open bag, ${count} item${count === 1 ? '' : 's'}`);
  }
  function add(id, name, price, qty = 1) {
    const it = bag.get(id) || { name, price, qty: 0 };
    it.qty += qty; bag.set(id, it); renderBag();
    countEl.classList.remove('bump'); void countEl.offsetWidth; countEl.classList.add('bump');
  }
  function openBag() {
    lastFocus = document.activeElement;
    scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add('is-open'));
    bagEl.classList.add('is-open'); bagEl.removeAttribute('inert'); bagEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('.bag-x', bagEl).focus(), 50);
  }
  function closeBag() {
    scrim.classList.remove('is-open'); setTimeout(() => (scrim.hidden = true), 400);
    bagEl.classList.remove('is-open'); bagEl.setAttribute('inert', ''); bagEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lastFocus && lastFocus.focus();
  }
  bagBtn.addEventListener('click', openBag);
  $$('[data-bag-close]').forEach(b => b.addEventListener('click', closeBag));
  addEventListener('keydown', e => { if (e.key === 'Escape' && bagEl.classList.contains('is-open')) closeBag(); });
  $$('[data-add]').forEach(b => b.addEventListener('click', () => { add(b.dataset.add, b.dataset.name, +b.dataset.price); openBag(); }));
  renderBag();

  /* ---------- Origins pinned trilogy ---------- */
  const origins = $('[data-origins]');
  if (origins) {
    const chapters = $$('.chapter', origins), imgs = $$('.stage-img', origins), dots = $$('.origins-progress li', origins);
    const num = $('[data-stage-num]', origins);
    let step = -1;
    const set = i => {
      if (i === step) return; step = i;
      origins.dataset.step = i;
      chapters.forEach((c, k) => c.classList.toggle('is-on', k === i));
      imgs.forEach((c, k) => c.classList.toggle('is-on', k === i));
      dots.forEach((c, k) => c.classList.toggle('is-on', k === i));
      num.textContent = '0' + (i + 1);
    };
    const onScroll = () => {
      const r = origins.getBoundingClientRect();
      const total = r.height - innerHeight;
      const p = Math.min(Math.max(-r.top / total, 0), 0.999);
      set(Math.floor(p * 3));
    };
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
    // Hash links (#chapter-white) scroll to the right part of the pinned section.
    $$('a[href^="#chapter-"]').forEach(a => a.addEventListener('click', e => {
      const i = ['green', 'white', 'blue'].indexOf(a.getAttribute('href').replace('#chapter-', ''));
      if (i < 0) return; e.preventDefault();
      const top = origins.offsetTop + (origins.offsetHeight - innerHeight) * (i + 0.5) / 3;
      scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    }));
  }

  /* ---------- Values accordion ---------- */
  const values = $$('[data-values] li');
  values.forEach(li => $('button', li).addEventListener('click', () => {
    values.forEach(o => { const on = o === li; o.classList.toggle('is-on', on); $('button', o).setAttribute('aria-expanded', on); });
  }));

  /* ---------- Builder ---------- */
  const builder = $('[data-builder]');
  if (builder) {
    const boxes = $$('input', builder), addBtn = $('[data-builder-add]', builder);
    const cnt = $('[data-builder-count]', builder), tot = $('[data-builder-total]', builder);
    const upd = () => {
      const n = boxes.filter(b => b.checked).length;
      cnt.textContent = `${n} of 3 chosen`;
      tot.textContent = gbp(n * 50);
      addBtn.disabled = n === 0;
      $('span', addBtn).textContent = n === 3 ? 'Add the full trilogy to bag' : n ? `Add ${n} to bag` : 'Add set to bag';
    };
    boxes.forEach(b => b.addEventListener('change', upd));
    addBtn.addEventListener('click', () => {
      boxes.filter(b => b.checked).forEach(b => { add(b.value, b.dataset.name, 50); b.checked = false; });
      upd(); openBag();
    });
    upd();
  }

  /* ---------- Reveal (story image only) ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: .25 });
  $$('[data-reveal]').forEach(el => io.observe(el));

  /* ---------- After dark: words light up with scroll ---------- */
  const words = $('[data-words]');
  if (words) {
    words.innerHTML = words.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    const ws = $$('.w', words);
    const onW = () => {
      const r = words.getBoundingClientRect();
      const p = Math.min(Math.max((innerHeight * 0.85 - r.top) / (innerHeight * 0.5), 0), 1);
      const n = Math.round(p * ws.length);
      ws.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    if (reduce) ws.forEach(w => w.classList.add('on'));
    else { addEventListener('scroll', onW, { passive: true }); onW(); }
  }

  /* ---------- Impressions ---------- */
  const imp = $('[data-impressions]');
  if (imp) {
    const items = $$('.imp', imp), dotsI = $$('.imp-dots button', imp), pause = $('[data-imp-pause]', imp);
    let i = 0, timer = null, paused = reduce, visible = false;
    const show = k => {
      i = k; items.forEach((el, j) => el.classList.toggle('is-on', j === k));
      dotsI.forEach((d, j) => d.setAttribute('aria-current', j === k));
    };
    const run = () => { clearInterval(timer); if (!paused && visible) timer = setInterval(() => show((i + 1) % items.length), 4500); };
    dotsI.forEach((d, j) => d.addEventListener('click', () => { show(j); run(); }));
    pause.addEventListener('click', () => {
      paused = !paused; pause.setAttribute('aria-pressed', paused); pause.textContent = paused ? 'Play' : 'Pause'; run();
    });
    if (reduce) { pause.textContent = 'Play'; pause.setAttribute('aria-pressed', 'true'); }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(imp);
  }

  /* ---------- Newsletter (concept: not connected) ---------- */
  const form = $('[data-news]');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const input = $('input', form), msg = $('[data-news-msg]', form);
    if (!input.validity.valid || !input.value) {
      msg.textContent = 'Enter an email address such as name@domain.com.'; msg.className = 'news-msg err'; input.focus(); return;
    }
    msg.className = 'news-msg';
    msg.textContent = 'This is a design preview, so the sign-up is not connected yet.';
  });
})();
