// Servizi: the house in the middle of the six jobs (HouseServices.astro).
// - It builds itself once per visit, phase by phase, when it comes on screen ("dalla A alla Z").
// - Tapping a job (its card or its numbered pin) lights up its parts and plays its short building scene
//   (house-scenes.ts, loaded only when the house is near the screen); "Nuove costruzioni" rebuilds the whole house.
//   Tapping it again plays the scene again.
// - The one button below says the chosen job and opens the site-visit form with it already chosen (event "ce:preselect").
// With reduced motion the house stays finished, every card shows its text (site.css), a job only lights up its part
// and no scene is loaded.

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
  const pageLink = root.querySelector<HTMLAnchorElement>('[data-house-page]');
  const hint = caption?.textContent ?? '';
  const ctaText = cta?.textContent ?? '';
  const svg = root.querySelector<SVGSVGElement>('.ce-house__canvas svg');

  // The scenes, loaded once when the house comes near the screen (or at the first tap)
  type Scenes = ReturnType<typeof import('./house-scenes').scenes>;
  let scenes: Promise<Scenes> | null = null;
  let ready: Scenes | null = null;
  const loadScenes = () => (scenes ??= import('./house-scenes').then((m) => (ready = m.scenes(svg!, root, layers, phases.length))));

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
    // "Chiedi un sopralluogo per tetti e facciate"; for "Altro lavoro" the button has its own words (data-cta)
    if (cta) {
      const work = button.dataset.cta ?? (button.dataset.work ?? '');
      cta.textContent = `${ctaText} per ${work.charAt(0).toLowerCase()}${work.slice(1)}`;
    }
    // "Vedi il lavoro": the chosen job's own page ("Altro lavoro" has none)
    if (pageLink) {
      const href = button.dataset.page;
      pageLink.hidden = !href;
      if (href) pageLink.href = href;
    }
    if (reduced || !svg) return;
    run++;                // stops a build in progress
    ready?.stop();        // and the scene playing, before the house changes
    if (part === 'nuove') void build((p) => `${p} · ${phases[p - 1] ?? ''}`);
    else showPhase(6);
    loadScenes().then((s) => s.play(part)).catch(() => { if (part !== 'nuove') void rebuild(part); });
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

  // First build: once per visit, when the drawing and its caption are whole on screen, clear of the sticky header
  // and, on phones, of the action bar, so every phase name is seen as it changes
  if (reduced) return;
  if (svg && 'IntersectionObserver' in window) {
    const near = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      void loadScenes();
    }, { rootMargin: '0px 0px 100px' });     // a scroll away: not with the first screen
    near.observe(root);
  }
  let built = false;
  try { built = sessionStorage.getItem('ce-house') === '1'; } catch { /* storage blocked: build anyway */ }
  const draw = root.querySelector<HTMLElement>('.ce-house__draw');
  if (built || !draw || !caption) { showPhase(6); return; }
  const header = document.querySelector<HTMLElement>('[data-header]');
  const bar = document.querySelector<HTMLElement>('.ce-mobilebar');
  // 'build' when the drawing and its caption are whole in the clear part of the screen; 'skip' once they have
  // gone up past the header without that happening (a fast fling, a jump from a link): then the house shows finished
  const state = (): 'wait' | 'build' | 'skip' => {
    const top = header?.getBoundingClientRect().bottom ?? 0;
    const bottom = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : window.innerHeight;
    const d = draw.getBoundingClientRect(), c = caption.getBoundingClientRect();
    if (c.bottom < top) return 'skip';
    // when the two only just fit (or do not), the caption whole is enough: the moment to start is never a few pixels wide
    const roomy = c.bottom - d.top <= bottom - top - 24;
    return c.top >= top - 1 && c.bottom <= bottom + 1 && (!roomy || d.top >= top - 1) ? 'build' : 'wait';
  };
  let frame = 0;
  const check = () => {
    frame = 0;
    const now = state();
    if (now === 'wait') return;
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    try { sessionStorage.setItem('ce-house', '1'); } catch { /* ignore */ }
    if (now === 'skip') showPhase(6);
    else void build((p) => `${p} · ${phases[p - 1] ?? ''}`);
  };
  const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(check); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();
}
