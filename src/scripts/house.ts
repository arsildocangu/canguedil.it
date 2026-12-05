// Servizi: the house in the middle of the six jobs (HouseServices.astro).
// - It builds itself once per visit, phase by phase, when it comes on screen ("dalla A alla Z").
// - Tapping a job (its card or its numbered pin) lights up its parts and rebuilds the main one;
//   "Nuove costruzioni" rebuilds the whole house.
// - The one button below opens the site-visit form with that job already chosen (event "ce:preselect").
// With reduced motion the house stays finished and a job only lights up its part.

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export function house() {
  const root = document.querySelector<HTMLElement>('[data-house]');
  if (!root) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phases: string[] = JSON.parse(root.dataset.phases ?? '[]');
  const layers = Array.from(root.querySelectorAll<SVGGElement>('[data-from]')).map((g) => ({
    g,
    from: Number(g.dataset.from),
    to: Number(g.dataset.to ?? 99),
    parts: (g.dataset.parts ?? '').split(' ').filter(Boolean),
    build: g.dataset.build ?? ''
  }));
  const pins = Array.from(root.querySelectorAll<HTMLElement>('[data-pin]'));
  const picks = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pick]'));
  const caption = root.querySelector<HTMLElement>('[data-house-caption]');
  const detail = root.querySelector<HTMLElement>('[data-house-detail]');
  const stage = root.querySelector<HTMLElement>('.ce-house__stage');
  const cta = root.querySelector<HTMLAnchorElement>('[data-house-cta]');
  const hint = caption?.textContent ?? '';

  const showPhase = (phase: number) => layers.forEach((l) => l.g.classList.toggle('is-in', phase >= l.from && phase < l.to));
  let run = 0;          // a newer build cancels an older one
  let chosen: HTMLButtonElement | null = null;

  const build = async (label: (phase: number) => string) => {
    const id = ++run;
    showPhase(0);
    await sleep(350);
    for (let p = 1; p <= phases.length; p++) {
      if (id !== run) return;
      showPhase(p);
      if (caption) caption.textContent = label(p);
      await sleep(620);
    }
    if (id === run && caption) caption.textContent = chosen ? chosen.textContent ?? '' : hint;
  };

  const rebuild = async (part: string) => {
    const id = ++run;
    showPhase(6);
    const mine = layers.filter((l) => l.build === part);
    mine.forEach((l) => l.g.classList.remove('is-in'));
    await sleep(380);
    if (id === run) mine.forEach((l) => l.g.classList.add('is-in'));
  };

  const choose = (button: HTMLButtonElement) => {
    chosen = button;
    const part = button.dataset.pick ?? '';
    picks.forEach((b) => {
      const on = b === button;
      b.setAttribute('aria-pressed', String(on));
      b.closest('.ce-pick')?.classList.toggle('is-on', on);
    });
    layers.forEach((l) => l.g.classList.toggle('is-lit', l.parts.includes(part)));
    pins.forEach((p) => p.classList.toggle('is-on', p.dataset.pin === part));
    if (caption) caption.textContent = button.textContent ?? '';
    if (detail) detail.textContent = button.closest('.ce-pick')?.querySelector('.ce-pick__text')?.textContent ?? '';
    // on phones the jobs are under the house: bring the house back into view
    if (stage && window.matchMedia('(max-width: 640px)').matches) stage.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    if (reduced) return;
    if (part === 'nuove') void build((p) => `${p} · ${phases[p - 1] ?? ''}`);
    else void rebuild(part);
  };
  picks.forEach((b) => b.addEventListener('click', () => choose(b)));
  // the pins on the drawing choose the same job as their card
  pins.forEach((p) => p.addEventListener('click', () => {
    const b = picks.find((x) => x.dataset.pick === p.dataset.pin);
    if (b) choose(b);
  }));

  // The button takes the chosen job to the form (the link itself scrolls to it)
  cta?.addEventListener('click', () => {
    if (chosen) document.dispatchEvent(new CustomEvent('ce:preselect', { detail: chosen.dataset.work ?? '' }));
  });

  // First build: once per visit, when most of the drawing is on screen
  if (reduced) return;
  let built = false;
  try { built = sessionStorage.getItem('ce-house') === '1'; } catch { /* storage blocked: build anyway */ }
  if (built || !('IntersectionObserver' in window)) { showPhase(6); return; }
  const draw = root.querySelector('.ce-house__draw') ?? root;
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.intersectionRatio >= 0.6)) return;
    io.disconnect();
    try { sessionStorage.setItem('ce-house', '1'); } catch { /* ignore */ }
    void build((p) => `${p} · ${phases[p - 1] ?? ''}`);
  }, { threshold: [0, 0.6] });
  io.observe(draw);
}
