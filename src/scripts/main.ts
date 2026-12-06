// Small enhancements for canguedil.it. The page works without them.
import { house } from './house';

// Header shadow once scrolled
const header = document.querySelector<HTMLElement>('[data-header]');
const heroMark = document.querySelector<SVGElement>('.ce-hero__mark');
const heroCta = document.querySelector<HTMLElement>('[data-hero-cta]');
const mobileBar = document.querySelector<HTMLElement>('[data-mobilebar]');
const onScroll = () => {
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 24);
  // The header's small mark appears once the hero's big logo has scrolled away
  if (heroMark) header.classList.toggle('is-over-hero', heroMark.getBoundingClientRect().bottom > header.offsetHeight);
  // Its button rises in once the hero's own "Chiedi un sopralluogo" has scrolled away (no hero button: always shown)
  const heroCtaOnScreen = !!heroCta && heroCta.getBoundingClientRect().bottom > header.offsetHeight;
  header.classList.toggle('is-cta-hidden', heroCtaOnScreen);
  // On phones the bottom bar does the same: its "Chiedi un sopralluogo" joins "Chiama" once the hero's has gone
  mobileBar?.classList.toggle('is-cta-hidden', heroCtaOnScreen);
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

// Servizi: the house with the six jobs around it
house();

// Sopralluogo: one request message, opened in WhatsApp or in the email app, ready to send
const request = document.querySelector<HTMLFormElement>('[data-request]');
if (request) {
  const field = (name: string) => (request.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null)?.value.trim() ?? '';
  const workSelect = request.querySelector<HTMLSelectElement>('select[name="lavoro"]');
  // The name is required: without it the message does not open, the field says so and takes the cursor
  const nameInput = request.querySelector<HTMLInputElement>('input[name="nome"]');
  const nameError = request.querySelector<HTMLElement>('[data-error]');
  const showNameError = (on: boolean) => {
    nameInput?.setAttribute('aria-invalid', String(on));
    if (nameError) nameError.hidden = !on;
  };
  nameInput?.addEventListener('input', () => { if (nameInput.value.trim()) showNameError(false); });

  request.addEventListener('submit', (event) => {
    event.preventDefault();
    const work = field('lavoro'), text = field('messaggio'), place = field('comune'), when = field('quando'), name = field('nome');
    if (!name) {
      showNameError(true);
      nameInput?.focus();
      return;
    }
    const viaEmail = (event.submitter as HTMLButtonElement | null)?.value === 'email';
    if (viaEmail) {
      const lines = ['Buongiorno,', '', `vorrei un sopralluogo${work ? ` per: ${work}` : ''}.`];
      if (text) lines.push('', text);
      lines.push('');
      if (place) lines.push(`Zona: ${place}.`);
      if (when) lines.push(`Quando: ${when.toLowerCase()}.`);
      lines.push('', `Grazie, ${name}`, '', 'Messaggio dal sito canguedil.it');
      const subject = `Richiesta di sopralluogo${work ? `: ${work}` : ''}${place ? `, ${place}` : ''}`;
      window.location.href = `mailto:${request.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      return;
    }
    const lines = [`Ciao Cangu Edil, vorrei un sopralluogo${work ? ` per: ${work}` : ''}.`];
    if (text) lines.push(text);
    const facts = [place && `Zona: ${place}.`, when && `Quando: ${when.toLowerCase()}.`, `Sono ${name}.`].filter(Boolean);
    if (facts.length) lines.push(facts.join(' '));
    window.open(`https://wa.me/${request.dataset.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });

  // A job chosen on the house in Servizi arrives already selected
  document.addEventListener('ce:preselect', (event) => {
    const work = (event as CustomEvent<string>).detail;
    if (!workSelect || !Array.from(workSelect.options).some((o) => o.value === work)) return;
    workSelect.value = work;
    showProblems();
    workSelect.classList.remove('is-preset');
    void workSelect.offsetWidth;
    workSelect.classList.add('is-preset');
  });

  // A problem ("Infiltrazioni dal tetto") starts the description, unless the visitor already wrote their own;
  // the cursor waits after it for the details
  const chips = Array.from(request.querySelectorAll<HTMLButtonElement>('[data-problem]'));
  const text = request.querySelector<HTMLTextAreaElement>('textarea');
  // The suggestions follow the job: each job has its own set, the general set shows when none is chosen
  function showProblems() {
    const job = workSelect?.value ?? '';
    const sets = Array.from(request!.querySelectorAll<HTMLElement>('[data-problems-for]'));
    const match = sets.some((s) => s.dataset.problemsFor === job) ? job : '';
    sets.forEach((s) => { s.hidden = s.dataset.problemsFor !== match; });
  }
  workSelect?.addEventListener('change', showProblems);
  showProblems();
  chips.forEach((chip) => chip.addEventListener('click', () => {
    if (!text) return;
    const problem = chip.dataset.problem ?? '';
    const mine = text.dataset.problem;
    if (!text.value.trim() || (mine && text.value.trim() === `${mine}:`)) text.value = `${problem}: `;
    text.dataset.problem = problem;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    text.focus({ preventScroll: true });
    text.setSelectionRange(text.value.length, text.value.length);
  }));

  // Every "Chiedi un sopralluogo" goes straight to the form; on a computer the cursor waits in the description
  document.querySelectorAll<HTMLAnchorElement>('a[href="#sopralluogo"]').forEach((link) =>
    link.addEventListener('click', (event) => {
      if (link.getAttribute('href') !== '#sopralluogo') return;   // the header button calls on phones
      event.preventDefault();
      const message = request.querySelector<HTMLTextAreaElement>('textarea');
      request.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', '#sopralluogo');
      if (window.matchMedia('(pointer: fine)').matches) {
        window.setTimeout(() => { message?.focus({ preventScroll: true }); message?.setSelectionRange(message.value.length, message.value.length); }, reduced ? 0 : 700);
      }
    })
  );
}

// Theme switch in the footer: Automatico follows the device, Chiaro and Scuro are remembered on this device
const themeSwitch = document.querySelector<HTMLElement>('[data-theme-switch]');
if (themeSwitch) {
  const root = document.documentElement;
  const buttons = Array.from(themeSwitch.querySelectorAll<HTMLButtonElement>('[data-set]'));
  const sync = () => {
    const current = root.dataset.theme ?? 'auto';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === current)));
  };
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      const choice = b.dataset.set;
      try {
        if (choice === 'light' || choice === 'dark') localStorage.setItem('ce-theme', choice);
        else localStorage.removeItem('ce-theme');
      } catch { /* storage blocked: the choice lasts until the page closes */ }
      if (choice === 'light' || choice === 'dark') root.dataset.theme = choice;
      else delete root.dataset.theme;
      sync();
    })
  );
  themeSwitch.hidden = false;
  sync();
}

// Crane, wheelbarrow and bulldozer on three section titles (once per visit).
// Their code loads only when one of those sections comes near the screen, so the first view stays light.
const cantiereSections = document.querySelectorAll('[data-cantiere]');
if (cantiereSections.length && !reduced && 'IntersectionObserver' in window) {
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      void import('./cantiere').then((m) => m.cantiere());
    },
    { rootMargin: '600px 0px' }
  );
  cantiereSections.forEach((section) => near.observe(section));
}
