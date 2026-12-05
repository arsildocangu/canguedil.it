// Small enhancements for canguedil.it. The page works without them.

// Header shadow once scrolled
const header = document.querySelector<HTMLElement>('[data-header]');
const heroMark = document.querySelector<SVGElement>('.ce-hero__mark');
const heroCta = document.querySelector<HTMLElement>('[data-hero-cta]');
const onScroll = () => {
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 24);
  // The header's small mark appears once the hero's big logo has scrolled away
  if (heroMark) header.classList.toggle('is-over-hero', heroMark.getBoundingClientRect().bottom > header.offsetHeight);
  // Its button rises in once the hero's own "Chiedi un sopralluogo" has scrolled away (no hero button: always shown)
  header.classList.toggle('is-cta-hidden', !!heroCta && heroCta.getBoundingClientRect().bottom > header.offsetHeight);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// On phones the header button calls instead of scrolling
const headerCta = document.querySelector<HTMLAnchorElement>('[data-short-href]');
const phoneQuery = window.matchMedia('(max-width: 520px)');
const syncHeaderCta = () => {
  if (!headerCta) return;
  headerCta.href = phoneQuery.matches ? (headerCta.dataset.shortHref ?? '#sopralluogo') : '#sopralluogo';
};
phoneQuery.addEventListener('change', syncHeaderCta);
syncHeaderCta();

// Gentle rise of sections as they come into view (content is visible at rest)
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const risers = document.querySelectorAll<HTMLElement>('.ce-rise');
if (!reduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  );
  risers.forEach((el) => io.observe(el));
} else {
  risers.forEach((el) => el.classList.add('is-in'));
}

// Rating count-up when it comes into view (the final value is in the HTML)
const rating = document.querySelector<HTMLElement>('[data-count]');
if (rating && !reduced && 'IntersectionObserver' in window) {
  const target = Number((rating.dataset.count ?? '').replace(',', '.'));
  if (Number.isFinite(target)) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 900);
        const eased = 1 - Math.pow(1 - t, 3);
        rating.textContent = (target * eased).toFixed(1).replace('.', ',');
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(rating);
  }
}

// Sopralluogo in 3 passi → WhatsApp or email with the message already written
const form = document.querySelector<HTMLFormElement>('[data-wizard]');
if (form) {
  const steps = Array.from(form.querySelectorAll<HTMLFieldSetElement>('fieldset[data-step]'));
  const bars = Array.from(form.querySelectorAll<HTMLLIElement>('.ce-wizard__progress li'));
  const summary = form.querySelector<HTMLElement>('[data-summary]');
  let current = 0;

  const value = (name: string) => (form.elements.namedItem(name) as RadioNodeList | HTMLInputElement | null)?.value?.trim() ?? '';

  const show = (index: number, focus = true) => {
    current = Math.max(0, Math.min(steps.length - 1, index));
    steps.forEach((s, i) => s.classList.toggle('is-current', i === current));
    bars.forEach((b, i) => b.classList.toggle('is-done', i <= current));
    if (summary) summary.textContent = `Lavoro: ${value('lavoro') || '—'} · Quando: ${value('quando') || '—'}`;
    if (focus) steps[current]?.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
  };

  form.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.type === 'radio') window.setTimeout(() => show(current + 1), 180);
  });
  form.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => show(current - 1)));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const work = value('lavoro') || 'un lavoro';
    const viaEmail = (event.submitter as HTMLButtonElement | null)?.value === 'email';
    if (viaEmail) {
      const lines = ['Buongiorno,', '', `vorrei un sopralluogo per: ${work}.`];
      if (value('quando')) lines.push(`Quando: ${value('quando').toLowerCase()}.`);
      if (value('comune')) lines.push(`Zona: ${value('comune')}.`);
      lines.push('', value('nome') ? `Grazie, ${value('nome')}` : 'Grazie', '', 'Messaggio dal sito canguedil.it');
      const subject = `Richiesta di sopralluogo: ${work}${value('comune') ? `, ${value('comune')}` : ''}`;
      window.location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      return;
    }
    const parts = [`Ciao Cangu Edil, vorrei un sopralluogo per: ${work}.`];
    if (value('quando')) parts.push(`Quando: ${value('quando').toLowerCase()}.`);
    if (value('comune')) parts.push(`Zona: ${value('comune')}.`);
    if (value('nome')) parts.push(`Sono ${value('nome')}.`);
    const url = `https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(parts.join(' '))}`;
    window.open(url, '_blank', 'noopener');
  });

  // A service card preselects the matching work type
  document.querySelectorAll<HTMLAnchorElement>('[data-work]').forEach((card) =>
    card.addEventListener('click', () => {
      const radio = form.querySelector<HTMLInputElement>(`input[name="lavoro"][data-icon="${card.dataset.work}"]`);
      if (radio) {
        radio.checked = true;
        show(1, false);
      }
    })
  );

  show(0, false);
}
