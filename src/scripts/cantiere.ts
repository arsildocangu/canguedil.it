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

/** A worker like an architect's scale figure, with a hard hat; feet at (0,0). */
const worker = (parent: Element) => {
  const g = el('g', { class: 'ce-fx__walk' }, parent);
  el('path', { d: 'M0 -26 L-6 0', class: 'ln ce-fx__leg' }, g);
  el('path', { d: 'M0 -26 L6 0', class: 'ln ce-fx__leg ce-fx__leg--b' }, g);
  el('path', { d: 'M0 -26 L5 -46', class: 'ln' }, g);
  el('circle', { cx: 8, cy: -53, r: 5, class: 'ln paper' }, g);
  el('path', { d: 'M2 -55 A6.2 6.2 0 0 1 14.4 -55 Z', class: 'solid' }, g);
  el('path', { d: 'M1 -55 L16 -55 M4 -42 L17 -33', class: 'ln' }, g);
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

/** A bulldozer comes from the right and pushes the title into place, then backs away. */
function ruspa(section: HTMLElement) {
  const head = section.querySelector<HTMLElement>('.ce-h2');
  if (!head) return 0;
  const { svg, W } = overlay(section);
  const Hd = textBox(head, section);
  const g = el('g', { transform: `translate(0 ${(Hd.y + Hd.h - 4).toFixed(1)})` }, svg);
  const dz = el('g', {}, g);
  const body = el('g', { transform: 'scale(-1 1)' }, dz);   // drawn facing left, blade edge at x=0
  el('rect', { x: -96, y: -16, width: 66, height: 16, rx: 8, class: 'ln paper' }, body);
  const tread = el('rect', { x: -96, y: -16, width: 66, height: 16, rx: 8, class: 'ln ce-fx__tread' }, body);
  for (const cx of [-88, -63, -38]) el('circle', { cx, cy: -8, r: 4, class: 'ln' }, body);
  el('path', { d: 'M-92 -16 L-92 -34 L-46 -34 L-38 -16 Z', class: 'ln paper' }, body);
  el('path', { d: 'M-86 -34 L-86 -56 L-60 -56 L-56 -34', class: 'ln paper' }, body);
  el('path', { d: 'M-80 -38 L-80 -51 L-64 -51 L-61 -38 Z M-52 -34 L-52 -46 M-40 -24 L-10 -14 M-40 -12 L-10 -6', class: 'ln' }, body);
  el('path', { d: 'M-10 -34 Q-2 -18 -6 0 L0 0 Q4 -18 -4 -34 Z', class: 'solid' }, body);
  const T = 3400;
  const shift = Math.min(Hd.w * 0.5, Math.max(80, W - Hd.x - Hd.w - 110));
  const end = Hd.x + Hd.w + 3, start = end + shift;
  play(dz, [
    { transform: `translateX(${W + 40}px)` }, { transform: `translateX(${start}px)`, offset: 0.2 },
    { transform: `translateX(${end}px)`, offset: 0.62 }, { transform: `translateX(${end}px)`, offset: 0.7 },
    { transform: `translateX(${W + 140}px)` }
  ], T, ease);
  play(head, [
    { transform: `translateX(${shift}px)` }, { transform: `translateX(${shift}px)`, offset: 0.2 },
    { transform: 'translateX(0)', offset: 0.62 }, { transform: 'none' }
  ], T, ease);
  window.setTimeout(() => tread.classList.add('is-stopped'), T * 0.62);
  window.setTimeout(() => tread.classList.remove('is-stopped'), T * 0.7);
  return T;
}

const RUN: Record<string, (section: HTMLElement) => number> = { gru, carriola, ruspa };

export function cantiere() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  document.querySelectorAll<HTMLElement>('[data-cantiere]').forEach((section) => {
    const name = section.dataset.cantiere ?? '';
    const run = RUN[name];
    if (!run) return;
    const key = `ce-cantiere-${name}`;
    try { if (sessionStorage.getItem(key)) return; } catch { /* storage blocked: play anyway */ }
    const io = new IntersectionObserver((entries) => {
      const e = entries[0];
      if (!e || e.intersectionRatio < 0.9) return;
      io.disconnect();
      try { sessionStorage.setItem(key, '1'); } catch { /* ignore */ }
      // let the section's own rise settle before measuring
      window.setTimeout(() => {
        section.classList.add('is-cantiere');
        const T = run(section);
        window.setTimeout(() => {
          section.querySelectorAll('.ce-fx').forEach((n) => n.remove());
          section.classList.remove('is-cantiere');
        }, T + 50);
      }, 450);
    }, { threshold: [0, 0.9] });
    io.observe(section.querySelector('.ce-title-block') ?? section);
  });
}
