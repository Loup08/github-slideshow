{
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const closed = ['12-25', '12-26', '1-1'];
  const open = d => {
    const w = d.getDay();
    return w > 0 && w < 6 && !closed.includes((d.getMonth() + 1) + '-' + d.getDate());
  };
  const workday = n => {
    const d = new Date(today);
    let k = 0;
    while (k < n) {
      d.setDate(d.getDate() + 1);
      if (open(d)) k++;
    }
    return d;
  };
  const dayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const fullFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' });

  for (const e of document.querySelectorAll('[data-day]')) e.textContent = dayFmt.format(workday(+e.dataset.day));
  for (const e of document.querySelectorAll('[data-today]')) e.textContent = fullFmt.format(today);

  for (const b of document.querySelectorAll('.barcode')) {
    let s = +b.dataset.seed || 214, x = 0, bars = '';
    for (let i = 0; i < 52; i++) {
      s = (s * 9301 + 49297) % 233280;
      const w = 1 + (s % 4);
      if (i % 2 === 0) bars += `<rect x="${x}" width="${w}" height="40"/>`;
      x += w;
    }
    b.innerHTML = `<svg viewBox="0 0 ${x} 40" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // where today's door is, on the workshop timeline
  const tl = document.getElementById('journee');
  if (tl) {
    const rows = [...tl.children];
    rows.forEach((r, i) => r.querySelector('s')?.style.setProperty('--i', i));
    const tick = () => {
      const t = new Date(), m = t.getHours() * 60 + t.getMinutes() - 450;
      const on = m >= 0 && m <= 600 && open(t);
      tl.classList.toggle('live', on);
      tl.style.setProperty('--now', (m / 6) + '%');
      for (const r of rows) {
        const s = r.querySelector('s'), a = parseFloat(s.style.getPropertyValue('--a')), b = parseFloat(s.style.getPropertyValue('--b'));
        r.classList.toggle('cur', on && m / 6 >= a && m / 6 < b);
      }
    };
    tick();
    setInterval(tick, 60000);
  }

  // photos and the timeline print when they reach the screen
  if (!still && 'IntersectionObserver' in window) {
    const els = [...document.querySelectorAll('.ph img'), ...(tl ? [tl] : [])];
    const io = new IntersectionObserver(list => {
      for (const en of list) if (en.isIntersecting) {
        en.target.classList.replace('wait', 'print');
        io.unobserve(en.target);
      }
    }, { rootMargin: '0px 0px -10% 0px' });
    for (const e of els) { e.classList.add('wait'); io.observe(e); }
  }

  // tear the ticket off before going to another page
  const roll = document.querySelector('.roll');
  if (roll && !still) {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href$=".html"]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
      e.preventDefault();
      roll.classList.add('tear');
      setTimeout(() => { location.href = a.href; }, 260);
    });
    addEventListener('pageshow', e => { if (e.persisted) roll.classList.remove('tear'); });
  }

  const form = document.getElementById('demande');
  if (form) {
    const first = 221, ahead = 6;
    let taken = 0;
    try { taken = +sessionStorage.getItem('dp-taken') || 0; } catch (e) {}
    const pad = n => String(n).padStart(4, '0');
    const big = document.getElementById('libre');
    const show = () => { big.textContent = 'n°' + pad(first + taken); };
    show();
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = first + taken;
      const set = (id, v) => { document.getElementById(id).textContent = v; };
      set('o-n', 'n° ' + pad(n));
      set('o-nom', form.nom.value.trim());
      set('o-rue', form.rue.value.trim());
      set('o-type', form.travail.value);
      set('o-jour', dayFmt.format(workday(ahead + 1 + taken)));
      taken++;
      try { sessionStorage.setItem('dp-taken', taken); } catch (e) {}
      show();
      big.classList.remove('call'); void big.offsetWidth; big.classList.add('call');
      const out = document.getElementById('sortie');
      out.hidden = false;
      out.classList.remove('go');
      void out.offsetWidth;
      out.classList.add('go');
      out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      form.reset();
    });
  }
}
