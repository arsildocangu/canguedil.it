// Small enhancements for canguedil.it. The page works without them.

// Header shadow once scrolled
const header = document.querySelector<HTMLElement>('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 24);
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

// Sopralluogo in 3 passi → WhatsApp with the message already written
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

  // A choice moves to the next step. Clicking the choice that is already selected
  // (e.g. after "Indietro") fires no change event, so a click without a change also moves on.
  let changed = false;
  form.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.type !== 'radio') return;
    changed = true;
    window.setTimeout(() => show(current + 1), 180);
  });
  form.addEventListener('click', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.type !== 'radio' || !input.checked) return;
    changed = false;
    window.setTimeout(() => {
      if (!changed) show(current + 1);
    }, 0);
  });
  form.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => show(current - 1)));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const parts = [`Ciao Cangu Edil, vorrei un sopralluogo per: ${value('lavoro') || 'un lavoro'}.`];
    if (value('quando')) parts.push(`Quando: ${value('quando').toLowerCase()}.`);
    if (value('comune')) parts.push(`Zona: ${value('comune')}.`);
    if (value('nome')) parts.push(`Sono ${value('nome')}.`);
    const url = `https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(parts.join(' '))}`;
    window.open(url, '_blank', 'noopener');
  });

  // On a service page the work is already chosen: start from "Quando vorresti iniziare?"
  const preselected = form.hasAttribute('data-preselected') && form.querySelector('input[name="lavoro"]:checked');
  show(preselected ? 1 : 0, false);
}
