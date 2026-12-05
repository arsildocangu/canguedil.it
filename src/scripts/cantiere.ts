// "Cantiere sui titoli": a crane, a wheelbarrow and a bulldozer, drawn in the logo's line, work on three
// section titles. Each plays once per visit, when its title is fully on screen, and lasts about 4 seconds.
// The page is complete without it: with reduced motion, or without JavaScript, nothing moves.

const NS = 'http://www.w3.org/2000/svg';
const ease = 'cubic-bezier(.45,.05,.25,1)';

type Attrs = Record<string, string | number>;
const el = (tag: string, attrs: Attrs, parent: Element) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  parent.appendChild(n);
  return n as SVGElement;
};
const play = (node: Element, frames: Keyframe[], duration: number, easing = 'linear') =>
  node.animate(frames, { duration, easing, fill: 'both' });

/** Box of an element's text (not of the block it sits in), relative to the section. */
const textBox = (node: Element, section: Element) => {
  const range = document.createRange();
  range.selectNodeContents(node);
  const r = range.getBoundingClientRect(), s = section.getBoundingClientRect();
  return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
};

/** An overlay the size of the section, in CSS pixels. */
const overlay = (section: HTMLElement) => {
  const { width: W, height: H } = section.getBoundingClientRect();
  const svg = el('svg', { class: 'ce-fx', 'aria-hidden': 'true', viewBox: `0 0 ${W.toFixed(0)} ${H.toFixed(0)}` }, section) as SVGSVGElement;
  return { svg, W, H };
};

/** A worker like an architect's scale figure, with a hard hat; feet at (0,0). Arms push a wheelbarrow or hang down. */
const worker = (parent: Element, arms: 'push' | 'down' = 'push') => {
  const g = el('g', { class: 'ce-fx__walk' }, parent);
  el('path', { d: 'M0 -26 L-6 0', class: 'ln ce-fx__leg' }, g);
  el('path', { d: 'M0 -26 L6 0', class: 'ln ce-fx__leg ce-fx__leg--b' }, g);
  el('path', { d: 'M0 -26 L5 -46', class: 'ln' }, g);
  el('circle', { cx: 8, cy: -53, r: 5, class: 'ln paper' }, g);
  el('path', { d: 'M2 -55 A6.2 6.2 0 0 1 14.4 -55 Z', class: 'solid' }, g);
  el('path', { d: arms === 'push' ? 'M1 -55 L16 -55 M4 -42 L17 -33' : 'M1 -55 L16 -55 M4 -42 L9 -28', class: 'ln' }, g);
  return g;
};

/** The crane's jib swings in from the right edge (its tower stays off screen, so no text is covered),
 *  brings the section label on its hook and lowers it into place. */
function gru(section: HTMLElement) {
  const label = section.querySelector<HTMLElement>('.ce-label');
  if (!label) return 0;
  const { svg, W, H } = overlay(section);
  const L = textBox(label, section);
  const mastX = W + 40, jibY = Math.max(26, L.y - 110), hookY0 = jibY + 34;
  const crane = el('g', {}, svg);
  el('path', { d: `M${mastX - 8} ${H}L${mastX - 8} ${jibY}M${mastX + 8} ${H}L${mastX + 8} ${jibY}`, class: 'ln' }, crane);
  let zig = `M${mastX - 8} ${H}`;
  for (let y = H, i = 0; y > jibY + 10; y -= 16, i++) zig += `L${mastX + (i % 2 ? -8 : 8)} ${y - 16}`;
  el('path', { d: zig, class: 'ln thin' }, crane);
  el('path', { d: `M24 ${jibY}L${W + 30} ${jibY}M24 ${jibY + 8}L${mastX - 8} ${jibY + 8}M${mastX} ${jibY - 18}L24 ${jibY}M${mastX} ${jibY - 18}L${W + 30} ${jibY}`, class: 'ln' }, crane);
  el('rect', { x: mastX - 12, y: jibY - 18, width: 24, height: 18, class: 'ln paper' }, crane);
  el('rect', { x: mastX + 34, y: jibY + 2, width: 18, height: 14, class: 'solid' }, crane);
  const trolley = el('g', {}, crane);
  el('rect', { x: -7, y: jibY - 2, width: 14, height: 12, class: 'ln paper' }, trolley);
  const cable = el('line', { x1: 0, y1: jibY + 10, x2: 0, y2: hookY0, class: 'ln thin' }, trolley);
  const hook = el('path', { d: `M0 ${hookY0}l0 6a4 4 0 1 1 -4 4`, class: 'ln' }, trolley);

  const T = 3800, tx0 = W - 48, txEnd = L.x + L.w / 2;
  const dx = tx0 - txEnd, dy = hookY0 + 12 - L.y, drop = -dy;
  play(crane, [{ transform: `translateX(${W}px)` }, { transform: 'translateX(0)', offset: 0.16 }, { transform: 'translateX(0)', offset: 0.82 }, { transform: `translateX(${W}px)` }], T, ease);
  play(trolley, [
    { transform: `translateX(${tx0}px)` }, { transform: `translateX(${tx0}px)`, offset: 0.16 },
    { transform: `translateX(${txEnd}px)`, offset: 0.42 }, { transform: `translateX(${txEnd}px)`, offset: 0.72 },
    { transform: `translateX(${tx0}px)`, offset: 0.86 }, { transform: `translateX(${tx0}px)` }
  ], T, ease);
  play(label, [
    { transform: `translate(${dx + W}px, ${dy}px)` }, { transform: `translate(${dx}px, ${dy}px)`, offset: 0.16 },
    { transform: `translate(0px, ${dy}px)`, offset: 0.42 }, { transform: 'translate(0px, 0px)', offset: 0.58 }, { transform: 'none' }
  ], T, ease);
  // the cable pays out while the label goes down, then the empty hook goes back up
  const t0 = performance.now();
  const ext = (t: number) => { const k = t < 0.42 ? 0 : t < 0.58 ? (t - 0.42) / 0.16 : t < 0.66 ? 1 : t < 0.74 ? 1 - (t - 0.66) / 0.08 : 0; return k * k * (3 - 2 * k) * drop; };
  const tick = (now: number) => {
    const t = Math.min(1, (now - t0) / T), e = ext(t);
    cable.setAttribute('y2', String(hookY0 + e));
    hook.setAttribute('transform', `translate(0 ${e})`);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return T;
}

/** A worker pushes a wheelbarrow along the row of bricks under the title; the row appears behind him. */
function carriola(section: HTMLElement) {
  const bricks = section.querySelector<HTMLElement>('.ce-bricks');
  if (!bricks) return 0;
  const { svg, W } = overlay(section);
  const s = section.getBoundingClientRect(), b = bricks.getBoundingClientRect();
  const ground = b.bottom - s.top, x0 = b.left - s.left, x1 = b.right - s.left;
  const crew = el('g', {}, el('g', { transform: `translate(0 ${ground.toFixed(1)}) scale(.72)` }, svg));
  worker(crew);
  el('path', { d: 'M17 -33 L30 -20', class: 'ln' }, crew);
  el('path', { d: 'M26 -24 L60 -24 L52 -10 L32 -10 Z', class: 'ln paper' }, crew);
  el('rect', { x: 34, y: -32, width: 10, height: 7, class: 'brick' }, crew);
  el('rect', { x: 45, y: -32, width: 10, height: 7, class: 'brick' }, crew);
  el('circle', { cx: 50, cy: -5, r: 5, class: 'ln paper' }, crew);
  el('path', { d: 'M38 -10 L40 0', class: 'ln' }, crew);
  const T = 4200, from = -110, to = (W + 40) / 0.72;
  play(crew, [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], T);
  // the bricks are laid just behind the wheel
  const at = (x: number) => Math.min(0.98, Math.max(0, (x / 0.72 - 40 - from) / (to - from)));
  const a = at(x0), z = at(x1);
  play(bricks, [
    { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 100% 0 0)', offset: a },
    { clipPath: 'inset(0 0 0 0)', offset: z }, { clipPath: 'inset(0 0 0 0)' }
  ], T);
  return T;
}

/** A person drawn like the workers, without the hard hat. `arms`: 'down' or 'scratch' (a hand on the head). */
const person = (parent: Element, arms: 'down' | 'scratch' = 'down') => {
  const g = el('g', {}, parent);
  el('path', { d: 'M0 -26 L-6 0', class: 'ln ce-fx__leg' }, g);
  el('path', { d: 'M0 -26 L6 0', class: 'ln ce-fx__leg ce-fx__leg--b' }, g);
  el('path', { d: 'M0 -26 L3 -46', class: 'ln' }, g);
  el('circle', { cx: 5, cy: -53, r: 5.5, class: 'ln paper' }, g);
  el('path', { d: 'M2 -42 L-2 -28', class: 'ln' }, g);
  const arm = el('g', { class: 'ce-fx__arm' }, g);
  el('path', { d: arms === 'scratch' ? 'M3 -42 L14 -50 L10 -58' : 'M3 -42 L8 -28', class: 'ln' }, arm);
  return { g, arm };
};

/** A small speech bubble with three dots, tail down towards (0,0). */
const bubble = (parent: Element, x: number, y: number, flip = false) => {
  const g = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})${flip ? ' scale(-1 1)' : ''}`, class: 'ce-fx__bubble' }, parent);
  el('path', { d: 'M-4 -24 H26 V-8 H6 L0 0 L0 -8 H-4 Z', class: 'ln paper' }, g);
  for (const cx of [4, 11, 18]) el('circle', { cx, cy: -16, r: 1.8, class: 'solid ce-fx__dot' }, g);
  return g;
};

/** FAQ: a person by the label scratches his head while question marks come up. */
function dubbio(section: HTMLElement) {
  const label = section.querySelector<HTMLElement>('.ce-label');
  if (!label) return { duration: 0 };
  const { svg, W } = overlay(section);
  const L = textBox(label, section);
  const x = Math.min(L.x + L.w + 44, W - 40), feet = L.y + L.h + 2;
  const g = el('g', { transform: `translate(${x.toFixed(1)} ${feet.toFixed(1)})` }, svg);
  const { arm } = person(g, 'scratch');
  const marks = [[22, -66, 18], [32, -82, 14], [12, -88, 22]].map(([mx, my, size]) => {
    const t = el('text', { x: mx!, y: my!, class: 'ce-fx__q', 'font-size': size! }, g);
    t.textContent = '?';
    return t;
  });
  const T = 3800;
  play(g, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }], T);
  arm.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(0deg)' }], { duration: 260, iterations: 11, delay: 250 });
  marks.forEach((m, i) => {
    const a = 0.16 + i * 0.16;
    play(m, [
      { opacity: 0, transform: 'translateY(8px)' }, { opacity: 0, transform: 'translateY(8px)', offset: a },
      { opacity: 1, transform: 'translateY(0)', offset: a + 0.1 }, { opacity: 1, transform: 'translateY(-4px)', offset: 0.86 },
      { opacity: 0, transform: 'translateY(-8px)' }
    ], T);
  });
  return { duration: T };
}

/** Footer: the client walks in from the left along the curve, a worker arrives from the right with the van,
 *  gets out and they talk for a moment. The two stay there afterwards, standing on the curve. */
function incontro(footer: HTMLElement) {
  const wave = footer.querySelector<SVGSVGElement>('.ce-wave');
  if (!wave) return { duration: 0 };
  const W = wave.getBoundingClientRect().width, H = wave.getBoundingClientRect().height, UP = 96;
  const svg = el('svg', { class: 'ce-fx ce-fx--footer', 'aria-hidden': 'true', viewBox: `0 0 ${W.toFixed(0)} ${(H + UP).toFixed(0)}` }, footer) as SVGSVGElement;
  svg.style.top = `${-UP}px`;
  svg.style.height = `${H + UP}px`;
  // top edge of the azzurro line in the wave: M0 44 C 420 42 820 30 1200 0, stretched to the footer's width
  const bez = (t: number, a: number, b: number, c: number, d: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
  const tAt = (x: number) => { let lo = 0, hi = 1; const u = (x / W) * 1200; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (bez(m, 0, 420, 820, 1200) < u) lo = m; else hi = m; } return (lo + hi) / 2; };
  const yAt = (x: number) => UP + (bez(tAt(Math.min(W, Math.max(0, x))), 44, 42, 30, 0) * H) / 56;
  const angleAt = (x: number) => (Math.atan2(yAt(x + 20) - yAt(x - 20), 40) * 180) / Math.PI;
  const s = W < 560 ? 0.8 : 1;
  const place = (node: Element, x: number, extra = '') => node.setAttribute('transform', `translate(${x.toFixed(1)} ${yAt(x).toFixed(1)}) scale(${s})${extra}`);

  const client = el('g', {}, svg);
  const clientFig = person(client).g;
  const truck = el('g', {}, svg);
  const body = el('g', { transform: 'translate(0 -6)' }, truck);   // drawn facing left, front bumper at x=0
  el('path', { d: 'M0 -4 L0 -22 L7 -31 L24 -31 L24 -4 Z', class: 'ln paper' }, body);
  el('path', { d: 'M5 -22 L10 -27 L20 -27 L20 -20 L5 -20 Z', class: 'ln glass' }, body);
  el('rect', { x: 24, y: -36, width: 56, height: 32, class: 'ln paper' }, body);
  for (const [bx, by] of [[34, -12], [50, -12], [42, -20]] as [number, number][]) el('rect', { x: bx, y: by, width: 14, height: 6, class: 'brick' }, body);
  el('path', { d: 'M-2 -4 H82', class: 'ln' }, body);
  for (const cx of [14, 64]) { el('circle', { cx, cy: 0, r: 6, class: 'ln paper' }, body); el('circle', { cx, cy: 0, r: 1.6, class: 'solid' }, body); }
  const worker1 = el('g', { opacity: 0 }, svg);
  const workerFig = worker(worker1, 'down');
  workerFig.setAttribute('transform', 'scale(-1 1)');   // faces left, towards the client

  const T = 6600;
  const xc0 = -30, xc = W * 0.4, xt0 = W + 30, xt = W * 0.6, xw = xc + 64 * s;
  const easeOut = (k: number) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
  const bubbles: [number, number, 'c' | 'w'][] = [[3000, 3650, 'c'], [3750, 4400, 'w'], [4500, 5100, 'c'], [5200, 5900, 'w']];
  let shown: SVGElement | null = null, shownKey = '';
  const t0 = performance.now();
  const tick = (now: number) => {
    const t = now - t0;
    const xcNow = xc0 + (xc - xc0) * easeOut(t / 2400);
    place(client, xcNow);
    clientFig.classList.toggle('ce-fx__walk', t < 2400);
    const xtNow = xt0 + (xt - xt0) * easeOut(t / 2000);
    place(truck, xtNow, ` rotate(${angleAt(xtNow + 40).toFixed(2)})`);
    if (t > 2100) {
      worker1.setAttribute('opacity', '1');
      const k = easeOut((t - 2100) / 800);
      const xwNow = xt + 8 * s + (xw - xt - 8 * s) * k;
      place(worker1, xwNow);
      workerFig.classList.toggle('ce-fx__walk', k < 1);
    }
    const b = bubbles.find(([a, z]) => t >= a && t < z);
    const key = b ? `${b[0]}` : '';
    if (key !== shownKey) {
      shown?.remove(); shown = null; shownKey = key;
      if (b) {
        const bx = b[2] === 'c' ? xc + 10 * s : xw - 10 * s;
        shown = bubble(svg, bx, yAt(b[2] === 'c' ? xc : xw) - 66 * s, b[2] === 'w');
      }
    }
    if (t < T) requestAnimationFrame(tick);
    else { shown?.remove(); clientFig.classList.remove('ce-fx__walk'); workerFig.classList.remove('ce-fx__walk'); }
  };
  // place everyone at their start now: until the first frame they would stand at the scene's top-left corner,
  // over the Contatti text
  tick(t0);
  return { duration: T, keep: true };
}

type Scene = (section: HTMLElement) => { duration: number; keep?: boolean };
const RUN: Record<string, Scene> = {
  gru: (s) => ({ duration: gru(s) }),
  carriola: (s) => ({ duration: carriola(s) }),
  dubbio,
  incontro
};

export function cantiere() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  document.querySelectorAll<HTMLElement>('[data-cantiere]').forEach((section) => {
    const name = section.dataset.cantiere ?? '';
    const run = RUN[name];
    if (!run) return;
    const key = `ce-cantiere-${name}`;
    try { if (sessionStorage.getItem(key)) return; } catch { /* storage blocked: play anyway */ }
    // starts when its title (or the footer's wave) is fully on screen
    const target = section.querySelector('[data-cantiere-target]') ?? section.querySelector('.ce-title-block') ?? section;
    const io = new IntersectionObserver((entries) => {
      const e = entries[0];
      if (!e || e.intersectionRatio < 0.9) return;
      io.disconnect();
      try { sessionStorage.setItem(key, '1'); } catch { /* ignore */ }
      // let the section's own rise settle before measuring
      window.setTimeout(() => {
        const clip = name !== 'incontro';
        if (clip) section.classList.add('is-cantiere');
        const { duration, keep } = run(section);
        window.setTimeout(() => {
          if (!keep) section.querySelectorAll('.ce-fx').forEach((n) => n.remove());
          section.classList.remove('is-cantiere');
        }, duration + 50);
      }, 450);
    }, { threshold: [0, 0.9] });
    io.observe(target);
  });
}
