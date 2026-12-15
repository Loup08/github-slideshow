{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  for (const e of document.querySelectorAll('[data-day]')) e.textContent = dayFmt.format(workday(+e.dataset.day));

  // where today's door is, on the workshop timeline
  const tl = document.getElementById('journee');
  if (tl) {
    const rows = [...tl.children];
    const tick = () => {
      const t = new Date(), m = t.getHours() * 60 + t.getMinutes() - 450;
      const on = m >= 0 && m <= 600 && open(t);
      tl.classList.toggle('live', on);
      tl.style.setProperty('--now', (m / 6) + '%');
      for (const r of rows) {
        const s = r.querySelector('s');
        const a = parseFloat(s.style.getPropertyValue('--a')), b = parseFloat(s.style.getPropertyValue('--b'));
        r.classList.toggle('cur', on && m / 6 >= a && m / 6 < b);
      }
    };
    tick();
    setInterval(tick, 60000);
  }

  // photos are scraped in, bars and coats peel in, when they reach the screen
  for (const g of document.querySelectorAll('.tl, .strata')) [...g.children].forEach((c, i) => (c.querySelector('s') || c).style.setProperty('--i', i));
  if (!still && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(list => {
      for (const en of list) if (en.isIntersecting) {
        en.target.classList.replace('wait', 'print');
        io.unobserve(en.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (const e of document.querySelectorAll('.ph img, .tl, .strata')) { e.classList.add('wait'); io.observe(e); }
  }

  // a fresh coat of the next page's colour before leaving
  if (!still) {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href$=".html"]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
      e.preventDefault();
      const c = document.createElement('div');
      c.className = 'coat go';
      c.style.setProperty('--c', a.dataset.c || 'var(--bois)');
      document.body.append(c);
      setTimeout(() => { location.href = a.href; }, 300);
    });
    addEventListener('pageshow', e => { if (e.persisted) for (const c of document.querySelectorAll('.coat.go')) c.remove(); });
  }

  // booking
  const form = document.getElementById('demande');
  if (form) {
    const ahead = 6;
    let taken = 0;
    try { taken = +sessionStorage.getItem('dp-taken') || 0; } catch (e) {}
    const free = () => workday(ahead + 1 + taken);
    const set = (id, v) => { document.getElementById(id).textContent = v; };
    const showFree = () => {
      set('libre', dayFmt.format(free()));
      const li = document.querySelector('.carnet .libre b');
      if (li) li.textContent = dayFmt.format(free());
    };
    showFree();
    form.addEventListener('submit', e => {
      e.preventDefault();
      set('o-jour', dayFmt.format(free()));
      set('o-nom', form.nom.value.trim());
      set('o-rue', form.rue.value.trim());
      set('o-type', form.travail.value);
      taken++;
      try { sessionStorage.setItem('dp-taken', taken); } catch (e) {}
      showFree();
      document.getElementById('avant').hidden = true;
      const out = document.getElementById('sortie');
      out.hidden = false;
      out.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      form.reset();
    });
  }
}
