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
