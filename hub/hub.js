(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* reveal */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .08 }) : null;
  $$('.reveal').forEach((el, i) => {
    if (!io || reduce) { el.classList.add('is-in'); return; }
    const sib = el.parentElement ? [...el.parentElement.children].filter(c => c.classList.contains('reveal')) : [];
    const idx = sib.indexOf(el);
    if (idx > 0) el.style.transitionDelay = Math.min(idx, 4) * 70 + 'ms';
    io.observe(el);
  });

  /* generic tablist */
  function tablist(tabSel, onChange) {
    const tabs = $$(tabSel);
    const activate = (t, focus) => {
      tabs.forEach(x => {
        const on = x === t;
        x.classList.toggle('is-active', on);
        x.setAttribute('aria-selected', on);
        x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) { p.hidden = !on; p.classList.toggle('is-active', on); }
      });
      if (focus) t.focus();
      onChange && onChange(t);
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activate(t));
      t.addEventListener('keydown', e => {
        const k = e.key; let n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
        if (k === 'ArrowLeft' || k === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (n) { e.preventDefault(); activate(n, true); }
      });
    });
  }
  tablist('.tab');
  tablist('.lvl');

  /* module items → screenshot */
  $$('.panel').forEach(panel => {
    const img = $('.shot img', panel), label = $('.shot__label', panel);
    $$('.fn', panel).forEach(fn => fn.addEventListener('click', () => {
      $$('.fn', panel).forEach(x => { x.classList.toggle('is-active', x === fn); x.setAttribute('aria-expanded', x === fn); });
      const name = $('.fn__t', fn).textContent.trim();
      const src = `../assets/img/${fn.dataset.shot}.webp`;
      label.textContent = name;
      img.alt = 'Интерфейс ITSMbox: ' + name.toLowerCase();
      if (img.getAttribute('src') !== src) {
        img.classList.add('is-swap');
        const pre = new Image(); pre.src = src;
        pre.onload = pre.onerror = () => { img.src = src; img.classList.remove('is-swap'); };
      }
    }));
  });

  /* carousel */
  const car = $('.car');
  if (car) {
    const cards = $$('.case', car), prev = $('[data-car="prev"]'), next = $('[data-car="next"]');
    const cur = $('[data-car-cur]'), bar = $('.car-bar i');
    const step = () => cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : car.clientWidth;
    const idx = () => Math.round(car.scrollLeft / step());
    const update = () => {
      const max = car.scrollWidth - car.clientWidth - 2;
      let i = car.scrollLeft >= max ? cards.length - 1 : Math.min(idx(), cards.length - 1);
      cur.textContent = String(i + 1).padStart(2, '0');
      prev.disabled = car.scrollLeft <= 2;
      next.disabled = car.scrollLeft >= max;
      bar.style.width = (100 / cards.length) + '%';
      bar.style.transform = `translateX(${i * 100}%)`;
    };
    prev.addEventListener('click', () => car.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => car.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    car.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
    });
    let raf; car.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* count-up */
  const fmt = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0');
  const counters = $$('[data-count]');
  if (counters.length && io && !reduce) {
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, target = +el.dataset.count, t0 = performance.now(), dur = 1300;
      const tick = t => { const p = Math.min(1, (t - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - p, 3))); el.textContent = fmt(v); if (p < 1) requestAnimationFrame(tick); };
      el.textContent = '0'; requestAnimationFrame(tick); cio.unobserve(el);
    }), { threshold: .6 });
    counters.forEach(c => cio.observe(c));
  }

  /* CTA links prefill task */
  $$('[data-task]').forEach(a => a.addEventListener('click', () => {
    const ta = $('#form textarea[name="task"]');
    if (ta && !ta.value) ta.value = a.dataset.task + ': ';
  }));

  /* forms */
  $$('.form').forEach(form => {
    const msg = $('.form__msg', form);
    const okText = form.dataset.ok || 'Спасибо! Заявка принята, мы свяжемся с вами в течение рабочего дня.';
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('.field', form).forEach(f => {
        const i = $('input,textarea', f);
        const bad = i.required && !i.value.trim() || (i.type === 'tel' && i.value.trim() && i.value.replace(/\D/g, '').length < 10);
        f.classList.toggle('is-error', bad); if (bad) ok = false;
      });
      const c = $('.consent', form), cb = c && $('input', c);
      if (cb && !cb.checked) { c.classList.add('is-error'); ok = false; } else if (c) c.classList.remove('is-error');
      msg.textContent = ok ? okText : 'Проверьте обязательные поля и согласие на обработку данных.';
      msg.className = 'form__msg ' + (ok ? 'ok' : 'err');
      if (ok) { form.reset(); }
      else { const first = $('.is-error input, .is-error textarea', form); first && first.focus(); }
    });
    form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f) f.classList.remove('is-error'); });
    form.addEventListener('change', e => { if (e.target.type === 'checkbox') e.target.closest('.consent').classList.remove('is-error'); });
  });
})();
