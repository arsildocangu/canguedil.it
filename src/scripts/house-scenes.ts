// Servizi: a short building scene on the house for each job (loaded only when the house is near the screen).
// - The crew is the logo intro's crew (hard hat, overalls, no faces), redrawn small for the isometric house
//   and defined once as SVG symbols; every worker on the house is a <use> of one of them.
// - Each scene draws its pieces in the house's own coordinates, so it scales with the drawing and keeps the
//   page's theme; the pins and the caption are HTML around the drawing, so nothing covers them.
// - house.ts never loads this with reduced motion; without JavaScript there is nothing to load.

import { iso } from '../lib/iso';

const NS = 'http://www.w3.org/2000/svg';
const K = 14;
const C = Math.cos(Math.PI / 6);
type Pt = [number, number, number];
/** Screen point of an isometric point (same projection as iso.ts). */
const P = (x: number, y: number, z: number): [number, number] => [(x - y) * C * K, (x + y) * 0.5 * K - z * K];
const f = (n: number) => n.toFixed(1);
/** CSS translate to an isometric point. */
const to = (x: number, y: number, z: number) => { const [a, b] = P(x, y, z); return `translate(${f(a)}px, ${f(b)}px)`; };
/** CSS translate by the screen offset between two isometric points. */
const by = (a: Pt, b: Pt) => { const [x0, y0] = P(...a), [x1, y1] = P(...b); return `translate(${f(x1 - x0)}px, ${f(y1 - y0)}px)`; };

const I = iso(K);

// ---------------------------------------------------------------- the crew
// Raw coordinates are the logo intro's worker (feet at 0,0, about 205 units tall), scaled to about 2.4 m.
// c1: overalls and hard hat, c2: head and hands, c3: bib and legs (the logo's white, light blue and pale blue).
// An arm turns about its shoulder: an invisible square centred on the shoulder makes its box's centre the pivot.
const S = 0.166;
const pivot = (x: number) => `<rect x="${x - 180}" y="-338" width="360" height="360" fill="none"/>`;
const legsOf = (walking = false) => `<g class="cleg${walking ? ' l-b' : ''}"><rect class="cc3" x="-17" y="-92" width="17" height="80" rx="7"/><rect class="cc2" x="-22" y="-18" width="28" height="18" rx="5"/></g>`
  + `<g class="cleg${walking ? ' l-f' : ''}"><rect class="cc3" x="1" y="-92" width="17" height="80" rx="7"/><rect class="cc2" x="-1" y="-18" width="30" height="18" rx="5"/></g>`;
const legs = legsOf();
const body = '<rect class="cc1" x="-27" y="-172" width="54" height="84" rx="16"/><path class="cc3" d="M-23 -138H23V-82H-23Z"/>'
  + '<path class="cs3" d="M-17 -138L-12 -170M17 -138L12 -170" stroke-width="6"/>'
  + '<circle class="cc2" cx="3" cy="-196" r="22"/><path class="cc1" d="M-21 -200A25 25 0 0 1 29 -200Z"/><rect class="cc1" x="-24" y="-205" width="64" height="9" rx="4.5"/>';
const arm = (cls: string, from: [number, number], hand: [number, number], tool = '') =>
  `<g class="carm ${cls}">${pivot(from[0])}<path class="cs1" d="M${from[0]} ${from[1]}L${hand[0]} ${hand[1]}" stroke-width="17" stroke-linecap="round"/><circle class="cc2" cx="${hand[0]}" cy="${hand[1]}" r="9"/>${tool}</g>`;
const backArm = (hand: [number, number] = [-22, -112]) => arm('', [-4, -158], hand);

const POSES: Record<string, string> = {
  stand: legs + backArm() + body + arm('', [6, -158], [26, -112]),
  walk: legsOf(true) + backArm() + body + arm('', [6, -158], [26, -112]),
  hammer: legs + backArm() + body + arm('a-hammer', [6, -158], [26, -112],
    '<path class="cs3" d="M26 -112L40 -170" stroke-width="8" stroke-linecap="round"/><rect class="cc1" x="22" y="-186" width="40" height="17" rx="3" transform="rotate(14 42 -178)"/>'),
  trowel: legs + backArm() + body + arm('a-trowel', [6, -158], [34, -118],
    '<path class="cc1" d="M36 -122L70 -130L66 -112L38 -110Z"/>'),
  roll: legs + backArm() + body + arm('a-roll', [6, -158], [30, -196],
    '<path class="cs3" d="M30 -196L32 -252" stroke-width="7" stroke-linecap="round"/><rect class="cc1" x="6" y="-266" width="52" height="16" rx="6"/>'),
  carry: legs + arm('', [-4, -158], [22, -192]) + body + arm('', [6, -158], [36, -188]),
  sweep: legs + backArm() + body + arm('a-sweep', [6, -158], [24, -112],
    '<path class="cs3" d="M24 -112L64 -14" stroke-width="7" stroke-linecap="round"/><path class="cc1" d="M46 -16H86L80 2H52Z"/>'),
  lay: legs + `<g transform="rotate(32 0 -92)">${backArm([-10, -96])}${body}${arm('a-lay', [6, -158], [30, -86],
    '<rect class="cc1" x="26" y="-86" width="34" height="12" rx="2"/>')}</g>`,
  push: legsOf(true) + backArm([60, -98]) + body + arm('', [6, -158], [64, -100])
    + '<g class="cc3"><path class="cs3" d="M60 -100L104 -76" stroke-width="8" stroke-linecap="round"/></g>'
    + '<path class="cc1" d="M96 -84H200L184 -40H112Z"/><path class="cs3" d="M114 -40L108 0" stroke-width="7" stroke-linecap="round"/>'
    + '<circle class="cc1" cx="176" cy="-19" r="17"/><circle class="cc3" cx="176" cy="-19" r="6"/>'
};
const crewDefs = () => `<defs>${Object.entries(POSES).map(([pose, inner]) =>
  `<symbol id="ce-crew-${pose}" overflow="visible"><g transform="scale(${S})">${inner}</g></symbol>`).join('')}</defs>`;

/** A worker standing at an isometric point. `flip` faces left; `d` offsets his loop so two workers don't move in step. */
const man = (pose: string, at: Pt, cls = '', flip = false, d = 0) =>
  `<g class="ce-man ${cls}" style="transform:${to(...at)}"><use href="#ce-crew-${pose}"${flip ? ' transform="scale(-1 1)"' : ''} style="--d:${-d}s"/></g>`;

// ---------------------------------------------------------------- machines and bits
/** A tower crane on the ground at (x, y): mast, cab, a jib along the x axis at height z, counterweight. */
const crane = (x: number, y: number, z: number, jib0: number, jib1: number, cls = '') => {
  let s = I.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, z);
  for (let h = 0.8; h < z - 0.4; h += 1.2) s += I.line([x + 0.4, y - 0.4, h], [x + 0.4, y + 0.4, h + 0.6]) + I.line([x - 0.4, y + 0.4, h + 0.6], [x + 0.4, y + 0.4, h]);
  s += I.box(jib0, y - 0.2, z, jib1, y + 0.2, z + 0.5);
  s += I.line([x, y, z + 2.6], [jib0, y, z + 0.5], 'ln') + I.line([x, y, z + 2.6], [jib1, y, z + 0.5], 'ln') + I.line([x, y, z + 0.5], [x, y, z + 2.6], 'ln');
  s += I.box(jib1 - 1.8, y - 0.5, z - 0.8, jib1 - 0.2, y + 0.5, z) + I.box(x - 0.6, y + 0.4, z - 1.2, x + 0.6, y + 1.3, z) + I.winY(y + 1.3, x - 0.4, x + 0.4, z - 0.9, z - 0.3);
  return `<g class="${cls}">${s}</g>`;
};
/** A hook hanging from the jib at (x, y, z) with `len` metres of cable, carrying `load` (drawn at the hook). */
const hook = (x: number, y: number, z: number, len: number, load = '') => {
  const [hx, hy] = P(x, y, z), drop = len * K;
  return `<g class="ce-trolley">${I.box(x - 0.4, y - 0.3, z - 0.3, x + 0.4, y + 0.3, z)}`
    + `<path class="ln thin ce-cable" d="M${f(hx)} ${f(hy)}L${f(hx)} ${f(hy + drop)}"/>`
    + `<g class="ce-load">${load}<path class="ln" d="M${f(hx)} ${f(hy + drop - 2)}l0 4a3 3 0 1 1 -3 3"/></g></g>`;
};
/** A pallet of roof tiles, top at height z, centred on (x, y). */
const pallet = (x: number, y: number, z: number) => {
  let s = I.box(x - 0.8, y - 0.5, z - 0.7, x + 0.8, y + 0.5, z - 0.55);
  for (let i = 0; i < 3; i++) s += I.box(x - 0.7, y - 0.4, z - 0.55 + i * 0.18, x + 0.7, y + 0.4, z - 0.4 + i * 0.18);
  return s;
};
/** Ladder leaning on the front-left wall (y = 14) at x, top at height z. */
const ladder = (x: number, z: number) => {
  let s = I.line([x - 0.4, 15.6, 0], [x - 0.4, 14.1, z], 'ln') + I.line([x + 0.4, 15.6, 0], [x + 0.4, 14.1, z], 'ln');
  for (let t = 0.12; t < 1; t += 0.14) s += I.line([x - 0.4, 15.6 - 1.5 * t, z * t], [x + 0.4, 15.6 - 1.5 * t, z * t]);
  return s;
};
/** Cement mixer on the ground at (x, y): base, and a drum whose stripes turn. */
const mixer = (x: number, y: number) => {
  const [cx, cy] = P(x, y, 1.7);
  return I.box(x - 1.1, y - 0.8, 0, x + 1.1, y + 0.8, 0.7)
    + `<g transform="rotate(-24 ${f(cx)} ${f(cy)})"><ellipse class="ln f-r" cx="${f(cx)}" cy="${f(cy)}" rx="17" ry="12"/>`
    + `<g class="ce-spin" style="transform-origin:${f(cx)}px ${f(cy)}px"><path class="ln thin" d="M${f(cx - 15)} ${f(cy - 5)}L${f(cx + 15)} ${f(cy + 5)}M${f(cx - 8)} ${f(cy - 10)}L${f(cx + 8)} ${f(cy + 10)}"/></g>`
    + `<ellipse class="ln f-top" cx="${f(cx + 15)}" cy="${f(cy - 1)}" rx="4" ry="7"/></g>`;
};
/** An excavator on its tracks at (x, y), facing -x; its arm is a separate group that digs. */
const excavator = (x: number, y: number) => {
  const pv = P(x - 1, y, 2.1);
  const [b0, b1, b2] = [P(x - 1, y, 2.1), P(x - 3.4, y, 4), P(x - 4.8, y, 1.4)];
  const arm = `<path class="ce-boom" d="M${b0.map(f).join(' ')}L${b1.map(f).join(' ')}L${b2.map(f).join(' ')}"/>`
    + `<path class="ce-boom ce-boom--in" d="M${b0.map(f).join(' ')}L${b1.map(f).join(' ')}L${b2.map(f).join(' ')}"/>`
    + I.box(x - 5.4, y - 0.5, 0.4, x - 4.4, y + 0.5, 1.2);
  return I.box(x - 1.3, y - 1.4, 0, x + 1.3, y + 1.4, 0.6) + I.box(x - 1, y - 1, 0.6, x + 1, y + 1, 2.4)
    + I.winY(y + 1, x - 0.7, x + 0.4, 1.2, 2.1) + I.box(x + 0.3, y - 0.9, 2.4, x + 0.9, y - 0.3, 2.9)
    + `<g class="ce-arm" style="transform-origin:${f(pv[0])}px ${f(pv[1])}px">${arm}</g>`;
};
/** A wheelbarrow-free mound of earth at (x, y). */
const mound = (x: number, y: number) => {
  const [mx, my] = P(x, y, 0);
  return `<path class="ln f-l ce-mound" style="transform-origin:${f(mx)}px ${f(my)}px" d="M${f(mx - 26)} ${f(my)}C${f(mx - 18)} ${f(my - 16)} ${f(mx - 4)} ${f(my - 22)} ${f(mx + 4)} ${f(my - 20)}C${f(mx + 16)} ${f(my - 18)} ${f(mx + 24)} ${f(my - 8)} ${f(mx + 28)} ${f(my)}Z"/>`;
};
const wallFace = (y: number, x0: number, x1: number, z0: number, z1: number, cls: string) => I.winY(y, x0, x1, z0, z1, cls);
const crack = (pts: Pt[]) => `<path class="ce-crack" d="M${pts.map((p) => P(...p).map(f).join(' ')).join('L')}"/>`;

// The house's windows on its two visible walls (HouseServices.astro)
const WIN_Y: [number, number, number, number][] = [[5.5, 7, 4.2, 5.9], [9, 10.5, 4.2, 5.9], [16, 17.5, 4.2, 5.9], [5.5, 7, 1.3, 3], [16, 17.5, 1.3, 3]];
const WIN_X: [number, number, number, number][] = [[6, 7.4, 4.2, 5.9], [11.6, 13, 4.2, 5.9], [6, 7.4, 1.3, 3], [11.6, 13, 1.3, 3]];

// ---------------------------------------------------------------- scenes
type Anim = { sel: string; frames: Keyframe[]; at: number; dur: number; stagger?: number; ease?: string };
/** markup is drawn over the house; back (optional) right above the ground, so the house and the trees cover it. */
type Scene = { markup: string; back?: string; ms: number; anims: Anim[]; hide?: string[]; scaffold?: boolean; dim?: boolean };
const ease = 'cubic-bezier(.45,.05,.25,1)';
const popIn: Keyframe[] = [{ opacity: 0, translate: '0 -10px' }, { opacity: 1, translate: '0 0' }];
const fadeIn: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
const fadeOut: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }];
/** A worker that walks from a to b (his pose is in the markup). */
const walk = (sel: string, a: Pt, b: Pt, at: number, dur: number): Anim => ({ sel, frames: [{ transform: to(...a) }, { transform: to(...b) }], at, dur, ease: 'linear' });

/** Tetti e facciate: the scaffolding goes up, the crane brings a pallet of tiles, two workers lay the rows. */
function tetti(): Scene {
  let rows = '';
  for (let t = 4; t >= 0; t--) for (let x = 4; x < 20; x += 4)
    rows += `<path class="ln f-r ce-row" d="M${[[x, 9 + t, 10.5 - 0.7 * t], [x + 4, 9 + t, 10.5 - 0.7 * t], [x + 4, 10 + t, 9.8 - 0.7 * t], [x, 10 + t, 9.8 - 0.7 * t]].map((p) => P(...(p as Pt)).map(f).join(' ')).join('L')}Z"/>`;
  return {
    scaffold: true,
    ms: 3300,
    markup: `<g class="is-lit">${rows}</g>`
      + crane(32, 9, 13, 10, 38, 'ce-crane')
      + `<g class="ce-hook-move">${hook(14, 9, 13, 1.9, pallet(14, 9, 11.4))}</g>`
      + man('lay', [9, 12.2, 8.6], 'm1', false, 0) + man('lay', [17, 12.2, 8.6], 'm2', true, 0.25)
      // on the scaffolding, the facades: two roll the long wall, one plasters the side
      + man('roll', [6, 15.1, 2.4], 'mf mf1', false, 0.1) + man('roll', [14, 15.1, 4.8], 'mf mf2', true, 0.3) + man('trowel', [21.1, 6, 2.4], 'mf mf3', false, 0.2),
    anims: [
      { sel: '.ce-crane', frames: [{ opacity: 0, transform: 'translateY(-24px)' }, { opacity: 1, transform: 'none' }], at: 0, dur: 450, ease },
      { sel: '.ce-hook-move', frames: [{ opacity: 0, transform: by([14, 9, 13], [29, 9, 13]) }, { opacity: 1, transform: by([14, 9, 13], [29, 9, 13]), offset: 0.15 }, { opacity: 1, transform: 'none' }], at: 250, dur: 1000, ease },
      { sel: '.ce-hook-move .ce-load', frames: [{ transform: 'translateY(-20px)' }, { transform: 'none' }], at: 1250, dur: 450, ease },
      { sel: '.ce-hook-move .ce-cable', frames: [{ transform: 'scaleY(.25)' }, { transform: 'none' }], at: 1250, dur: 450, ease },
      { sel: '.ce-man', frames: popIn, at: 1200, dur: 300, stagger: 120 },
      { sel: '.m1', frames: [{ transform: to(6, 12.2, 8.6) }, { transform: to(11, 12.2, 8.6) }], at: 1500, dur: 1400, ease: 'linear' },
      { sel: '.m2', frames: [{ transform: to(19, 12.2, 8.6) }, { transform: to(14, 12.2, 8.6) }], at: 1500, dur: 1400, ease: 'linear' },
      { sel: '.mf', frames: popIn, at: 500, dur: 300, stagger: 120 },
      walk('.mf1', [5, 15.1, 2.4], [12, 15.1, 2.4], 700, 2200),
      walk('.mf2', [18.5, 15.1, 4.8], [11, 15.1, 4.8], 700, 2200),
      walk('.mf3', [21.1, 5, 2.4], [21.1, 12.5, 2.4], 700, 2200),
      { sel: '.ce-row', frames: [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], at: 1550, dur: 160, stagger: 62 },
      { sel: '.ce-crane, .ce-hook-move', frames: fadeOut, at: 2800, dur: 400 }
    ]
  };
}

/** Ristrutturazioni: the house starts old (grey, cracked, peeling, worn windows); cracks are filled, the walls are
 *  rolled white strip by strip, the old windows go out and the new ones come in. */
function ristr(): Scene {
  let skinY = '', skinX = '', oldWin = '', newWin = '';
  for (let x = 4; x < 20; x += 2) skinY += wallFace(14, x, x + 2, 0.4, 7, 'f-old ce-skin');
  for (let y = 4; y < 14; y += 2.5) skinX += I.winX(20, y, y + 2.5, 0.4, 7, 'f-old2 ce-skin2');
  const patches = [[[6.2, 14, 3.4], [7.6, 14, 3.6], [8.1, 14, 2.6], [7.0, 14, 2.1], [6.0, 14, 2.6]], [[12.4, 14, 6.4], [14.2, 14, 6.5], [14.6, 14, 5.6], [13.0, 14, 5.2]], [[20, 8.2, 3.6], [20, 10.2, 3.9], [20, 10.6, 2.8], [20, 8.6, 2.4]]] as Pt[][];
  const peel = patches.map((pts) => `<path class="ln thin f-patch ce-skin3" d="M${pts.map((p) => P(...p).map(f).join(' ')).join('L')}Z"/>`).join('');
  const cracks = crack([[7.8, 14, 6.9], [8.2, 14, 6.2], [7.7, 14, 5.6], [8.3, 14, 4.8], [8.0, 14, 4.2]])
    + crack([[14.6, 14, 3.6], [15.1, 14, 3.0], [14.7, 14, 2.4], [15.3, 14, 1.6], [15.0, 14, 0.8]])
    + crack([[20, 9.4, 6.6], [20, 9.9, 5.9], [20, 9.3, 5.2], [20, 10.0, 4.5]]);
  for (const [a, b, z0, z1] of WIN_Y) {
    oldWin += `<g class="ce-oldwin">${wallFace(14.02, a, b, z0, z1, 'f-oldglass')}${I.line([a, 14.02, z0], [b, 14.02, z1])}${I.line([(a + b) / 2, 14.02, z0], [(a + b) / 2, 14.02, z1])}</g>`;
    newWin += wallFace(14.03, a, b, z0, z1, 'f-glass ce-newwin');
  }
  for (const [a, b, z0, z1] of WIN_X) {
    oldWin += `<g class="ce-oldwin">${I.winX(20.02, a, b, z0, z1, 'f-oldglass')}${I.line([20.02, a, z0], [20.02, b, z1])}</g>`;
    newWin += I.winX(20.03, a, b, z0, z1, 'f-glass ce-newwin');
  }
  const door = wallFace(14.02, 11.6, 14.2, 0.4, 3.3, 'f-oldglass ce-olddoor');
  return {
    ms: 3500,
    markup: `<g class="ce-old">${skinY}${skinX}${peel}${door}</g><g class="ce-cracks">${cracks}</g>${oldWin}<g class="is-lit">${newWin}</g>`
      + man('trowel', [8.6, 15, 0], 'm1', true) + man('roll', [4.5, 15.2, 0], 'm2', false, 0.2)
      + `<g class="ce-carried">${wallFace(15.2, 16, 17.5, 1.6, 3.3, 'f-oldglass')}</g>` + man('carry', [16.8, 15.6, 0], 'm3', false),
    anims: [
      { sel: '.ce-old, .ce-oldwin', frames: fadeIn, at: 0, dur: 250 },
      { sel: '.ce-cracks', frames: fadeIn, at: 0, dur: 250 },
      { sel: '.m1, .m2', frames: popIn, at: 350, dur: 300, stagger: 120 },
      // cracks filled one by one, the trowel worker moving to each
      { sel: '.m1', frames: [{ transform: to(8.6, 15, 0) }, { transform: to(8.6, 15, 0), offset: 0.25 }, { transform: to(15.6, 15, 0), offset: 0.55 }, { transform: to(19.8, 15.4, 0) }], at: 600, dur: 1500, ease },
      { sel: '.ce-crack', frames: fadeOut, at: 800, dur: 250, stagger: 480 },
      // the roller worker paints the long wall from left to right, then the side
      walk('.m2', [4.8, 15.2, 0], [19.4, 15.2, 0], 900, 1500),
      { sel: '.ce-skin', frames: fadeOut, at: 950, dur: 260, stagger: 180 },
      { sel: '.ce-skin3', frames: fadeOut, at: 1300, dur: 260, stagger: 380 },
      { sel: '.ce-skin2, .ce-olddoor', frames: fadeOut, at: 2300, dur: 300, stagger: 110 },
      // old windows out, new windows in; one worker carries an old window away
      { sel: '.ce-oldwin', frames: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate(-6px, 6px)' }], at: 1500, dur: 300, stagger: 110 },
      { sel: '.ce-newwin', frames: [{ opacity: 0 }, { opacity: 1 }], at: 1700, dur: 250, stagger: 110 },
      { sel: '.m3, .ce-carried', frames: fadeIn, at: 1450, dur: 200 },
      walk('.m3', [16.8, 15.6, 0], [24, 15.6, 0], 1600, 1300),
      { sel: '.ce-carried', frames: [{ transform: 'none' }, { transform: by([16.8, 15.6, 0], [24, 15.6, 0]) }], at: 1600, dur: 1300, ease: 'linear' },
      { sel: '.m3, .ce-carried', frames: fadeOut, at: 2700, dur: 250 }
    ]
  };
}

/** Nuove costruzioni: house.ts rebuilds the house phase by phase; here two workers act in each phase. */
export const BUILD = { start: 350, step: 620 };
function nuove(phases: number): Scene {
  const crew: [string, Pt, boolean][][] = [
    [['lay', [6, 15.6, 0], false], ['hammer', [18, 15.6, 0], true]],
    [['carry', [8, 15, 2.4], false], ['hammer', [16, 15, 4.8], true]],
    [['lay', [8.5, 12.2, 8.6], false], ['hammer', [15.5, 12.2, 8.6], true]],
    [['trowel', [8, 15.4, 0], false], ['roll', [17, 15.4, 0], true]],
    [['lay', [9, 17.6, 0], false], ['lay', [17, 17.6, 0], true]],
    [['sweep', [12, 19, 0], false], ['lay', [25, 14.4, 0], true]]
  ];
  let markup = '';
  const anims: Anim[] = [];
  crew.slice(0, phases).forEach((pair, i) => {
    markup += `<g class="ce-ph${i}">${pair.map(([pose, at, flip], j) => man(pose, at, '', flip, j * 0.2)).join('')}</g>`;
    anims.push({ sel: `.ce-ph${i}`, frames: [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], at: BUILD.start + i * BUILD.step, dur: BUILD.step + 120 });
  });
  return { ms: BUILD.start + phases * BUILD.step + 200, markup, anims, dim: false };
}

/** Piscine: the excavator digs while a worker wheels the earth away; three workers set the coping on every side;
 *  then a hose fills it and the water rises. */
function piscine(): Scene {
  const a = 24, b = 36, c = 15, e = 23, w = 0.7;
  const pit = I.face([[a + w, c + w, -0.5], [b - w, c + w, -0.5], [b - w, e - w, -0.5], [a + w, e - w, -0.5]], 'f-earth')
    + I.face([[a + w, c + w, -0.5], [b - w, c + w, -0.5], [b - w, c + w, 0.1], [a + w, c + w, 0.1]], 'f-l')
    + I.face([[a + w, c + w, -0.5], [a + w, e - w, -0.5], [a + w, e - w, 0.1], [a + w, c + w, 0.1]], 'f-r');
  // the coping in pieces of about 2 m, side by side, in the order the workers lay them
  const pieces: Pt[][] = [];
  for (let x = a; x < b; x += 2) pieces.push([[x, c, 0.1], [Math.min(b, x + 2), c, 0.1], [Math.min(b, x + 2), c + w, 0.1], [x, c + w, 0.1]]);
  for (let y = c + w; y < e; y += 2) pieces.push([[b - w, y, 0.1], [b, y, 0.1], [b, Math.min(e, y + 2), 0.1], [b - w, Math.min(e, y + 2), 0.1]]);
  for (let x = b - w; x > a; x -= 2) pieces.push([[Math.max(a, x - 2), e - w, 0.1], [x, e - w, 0.1], [x, e, 0.1], [Math.max(a, x - 2), e, 0.1]]);
  for (let y = e - w; y > c + w; y -= 2) pieces.push([[a, Math.max(c + w, y - 2), 0.1], [a + w, Math.max(c + w, y - 2), 0.1], [a + w, y, 0.1], [a, y, 0.1]]);
  const water = I.face([[a + w, c + w, 0], [b - w, c + w, 0], [b - w, e - w, 0], [a + w, e - w, 0]], 'f-water');
  const [hx, hy] = P(37.4, 24.4, 1.1), [wx, wy] = P(34.6, 21.6, 0);
  const hose = `<path class="ce-hose" d="M${f(hx)} ${f(hy)}C${f(hx - 10)} ${f(hy + 12)} ${f(wx + 6)} ${f(wy + 4)} ${f(wx)} ${f(wy)}"/>`;
  return {
    hide: ['piscine'],
    ms: 3600,
    markup: `<g class="ce-pit">${pit}</g>${mound(21.4, 21.6)}<g class="ce-digger">${excavator(38.2, 19)}</g>`
      + man('push', [25, 24.4, 0], 'm-barrow', true)
      + `<g class="is-lit"><g class="ce-water">${water}</g>${pieces.map((pts) => I.face(pts, 'f-top ce-coping')).join('')}</g>`
      + man('lay', [27, 14.2, 0], 'm1 ce-crew-in', false, 0) + man('lay', [36.9, 18, 0], 'm2 ce-crew-in', true, 0.2) + man('trowel', [31, 23.9, 0], 'm3 ce-crew-in', true, 0.1)
      + `<g class="ce-hosing">${man('stand', [37.4, 24.6, 0], '', true)}${hose}</g>`,
    anims: [
      { sel: '.ce-digger', frames: [{ opacity: 0, transform: by([38.2, 19, 0], [38.2, 26, 0]) }, { opacity: 1, transform: 'none' }], at: 0, dur: 450, ease },
      { sel: '.ce-arm', frames: [{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(0)' }], at: 350, dur: 1300, ease: 'ease-in-out' },
      { sel: '.ce-pit', frames: [{ opacity: 0 }, { opacity: 1 }], at: 400, dur: 1200, ease: 'steps(4, end)' },
      { sel: '.ce-mound', frames: [{ transform: 'scale(0)' }, { transform: 'none' }], at: 450, dur: 1200, ease: 'steps(4, end)' },
      { sel: '.m-barrow', frames: [{ opacity: 0, transform: to(25, 24.4, 0) }, { opacity: 1, transform: to(25, 24.4, 0), offset: 0.1 }, { opacity: 1, transform: to(21.8, 23.4, 0), offset: 0.5 }, { opacity: 1, transform: to(25, 24.4, 0), offset: 0.9 }, { opacity: 0, transform: to(25, 24.4, 0) }], at: 300, dur: 1700, ease: 'linear' },
      { sel: '.ce-digger', frames: [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: by([38.2, 19, 0], [38.2, 12, 0]) }], at: 1650, dur: 450, ease },
      { sel: '.ce-crew-in', frames: popIn, at: 1500, dur: 300, stagger: 90 },
      { sel: '.m1', frames: [{ transform: to(25, 14.2, 0) }, { transform: to(35, 14.2, 0) }], at: 1700, dur: 900, ease: 'linear' },
      { sel: '.m2', frames: [{ transform: to(36.9, 16, 0) }, { transform: to(36.9, 22, 0) }], at: 1700, dur: 900, ease: 'linear' },
      { sel: '.m3', frames: [{ transform: to(34, 23.9, 0) }, { transform: to(25, 23.9, 0) }], at: 1700, dur: 900, ease: 'linear' },
      { sel: '.ce-coping', frames: [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], at: 1700, dur: 180, stagger: 950 / pieces.length },
      { sel: '.ce-hosing', frames: fadeIn, at: 2350, dur: 250 },
      { sel: '.ce-water', frames: [{ opacity: 0.3, transform: `translateY(${f(0.5 * K)}px)` }, { opacity: 1, transform: 'none' }], at: 2500, dur: 750, ease: 'ease-out' },
      { sel: '.ce-mound', frames: fadeOut, at: 2900, dur: 400 }
    ]
  };
}

/** Lavori in pietra: the stone walls go up on every side at once, stone by stone, each side with its own worker. */
function pietra(): Scene {
  // Stones of about 2.5 m in courses; a side is [axis, fixed coordinate range, from, to, height, courses]
  const side = (cls: string, along: 'x' | 'y', a: number, b: number, from: number, to: number, h: number, courses: number) => {
    let out = '';
    const ch = h / courses;
    for (let c = 0; c < courses; c++) {
      const off = c % 2 ? 1.25 : 0;
      const z0 = c * ch, z1 = z0 + ch - 0.04;
      for (let t = from - off; t < to; t += 2.5) {
        const t0 = Math.max(from, t), t1 = Math.min(to, t + 2.46);
        if (t1 - t0 < 0.3) continue;
        out += `<g class="${cls}">${along === 'x' ? I.box(t0, a, z0, t1, b, z1) : I.box(a, t0, z0, b, t1, z1)}</g>`;
      }
    }
    return out;
  };
  const back = side('st-b', 'x', 0, 0.5, 0, 40, 1.4, 2) + side('st-l', 'y', 0, 0.5, 0.5, 30, 1.4, 2);
  const front = side('st-f', 'x', 29.5, 30, 0.5, 8, 1, 2) + side('st-f', 'x', 29.5, 30, 11, 40, 1, 2) + side('st-r', 'y', 39.5, 40, 0.5, 29.5, 1, 2);
  const posts = I.box(7.4, 29.4, 0, 8, 30, 1.6) + I.box(11, 29.4, 0, 11.6, 30, 1.6);
  const stone = (sel: string, n: number): Anim => ({ sel, frames: [{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'translateY(1px)', offset: 0.8 }, { opacity: 1, transform: 'none' }], at: 250, dur: 200, stagger: 2200 / n });
  return {
    hide: ['pietra'],
    ms: 3300,
    back: man('hammer', [2, 1.2, 0], 'm-b', false, 0) + man('lay', [1.3, 4, 0], 'm-l', true, 0.15) + `<g class="is-lit">${back}</g>`,
    markup: man('trowel', [1.5, 28.6, 0], 'm-f', false, 0.1) + man('hammer', [38.6, 2, 0], 'm-r', true, 0.25)
      + `<g class="is-lit">${front}<g class="st-p">${posts}</g></g>`,
    anims: [
      { sel: '.ce-man', frames: popIn, at: 0, dur: 300, stagger: 60 },
      walk('.m-b', [2, 1.2, 0], [38, 1.2, 0], 250, 2300),
      walk('.m-l', [1.3, 4, 0], [1.3, 28, 0], 250, 2300),
      walk('.m-f', [1.5, 28.6, 0], [37, 28.6, 0], 250, 2300),
      walk('.m-r', [38.6, 2, 0], [38.6, 27.5, 0], 250, 2300),
      stone('.st-b', 32), stone('.st-l', 24), stone('.st-f', 30), stone('.st-r', 24),
      { sel: '.st-p', frames: popIn, at: 900, dur: 300 }
    ]
  };
}

/** Esterni e giardino: the tiles of the terrace and of the path are laid one by one (the pattern advances),
 *  and a fence goes up between the terrace and the pool, post by post. */
function pavim(): Scene {
  let tiles = '';
  for (let x = 4; x < 22; x += 1.5) for (const [y0, y1] of [[14.4, 15.4], [15.4, 16.4], [16.4, 17.4], [17.4, 18]] as [number, number][])
    tiles += I.face([[x, y0, 0], [x + 1.5, y0, 0], [x + 1.5, y1, 0], [x, y1, 0]], 'f-top ce-tile');
  let path = '';
  for (let y = 18; y < 30; y += 1.5) for (const x of [8, 9.5]) path += I.face([[x, y, 0], [x + 1.5, y, 0], [x + 1.5, y + 1.5, 0], [x, y + 1.5, 0]], 'f-top ce-ptile');
  // the fence: a post every 1.25 m along x = 23, with two rails back to the post before
  let fence = '';
  for (let y = 15, prev = 0; y <= 24.01; prev = y, y += 1.25) {
    const rails = prev ? I.line([23, prev, 0.45], [23, y, 0.45], 'ln') + I.line([23, prev, 0.95], [23, y, 0.95], 'ln') : '';
    fence += `<g class="ce-post">${rails}${I.box(22.88, y - 0.12, 0, 23.12, y + 0.12, 1.15)}</g>`;
  }
  return {
    hide: ['pavim'],
    ms: 3200,
    markup: `<g class="is-lit">${tiles}${path}</g>` + man('lay', [4.5, 18.8, 0], 'm1') + man('lay', [12, 19, 0], 'm2', true, 0.25)
      + man('hammer', [23.7, 14.6, 0], 'm3', true, 0.1) + `<g class="is-lit">${fence}</g>`,
    anims: [
      { sel: '.m1', frames: popIn, at: 0, dur: 300 },
      walk('.m1', [4.5, 18.8, 0], [21.5, 18.8, 0], 250, 1300),
      { sel: '.ce-tile', frames: [{ opacity: 0, transform: 'translateY(-5px)' }, { opacity: 1, transform: 'none' }], at: 300, dur: 140, stagger: 26 },
      { sel: '.m2', frames: popIn, at: 1400, dur: 300 },
      walk('.m2', [12, 19, 0], [12, 29.5, 0], 1550, 900),
      { sel: '.m3', frames: popIn, at: 500, dur: 300 },
      walk('.m3', [23.7, 14.6, 0], [23.7, 24.4, 0], 700, 1800),
      { sel: '.ce-post', frames: [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], at: 750, dur: 200, stagger: 1750 / 8 },
      { sel: '.ce-ptile', frames: [{ opacity: 0, transform: 'translateY(-5px)' }, { opacity: 1, transform: 'none' }], at: 1600, dur: 140, stagger: 52 },
      { sel: '.ce-man', frames: fadeOut, at: 2700, dur: 300 }
    ]
  };
}

/** Altro lavoro: a busy, cheerful site for three seconds; then everybody leaves and the house stays finished. */
function altro(): Scene {
  const parts = [
    crane(32, 9, 13, 12, 38, 'ce-a') + `<g class="ce-a"><g class="ce-hook-swing">${hook(20, 9, 13, 3, I.box(19.3, 8.6, 9.2, 20.7, 9.4, 9.8))}</g></g>`,
    crane(14, 23.5, 11, -0.5, 17, 'ce-a'),
    `<g class="ce-a">${mixer(25.5, 11)}</g>`,
    `<g class="ce-a">${ladder(18.6, 5.4)}</g>`,
    man('roll', [18.6, 15, 2.6], 'ce-a', false, 0.1),
    man('hammer', [11.5, 12.2, 8.6], 'ce-a', true, 0.3),
    man('hammer', [6.5, 12.2, 8.6], 'ce-a', false),
    man('sweep', [14, 16.6, 0], 'ce-a m-sweep', false),
    man('push', [9.5, 29, 0], 'ce-a m-push'),
    man('carry', [27, 13.6, 0], 'ce-a m-carry', true) + `<g class="ce-a ce-plank">${I.box(26, 13.4, 2, 28.4, 13.8, 2.15)}</g>`
  ];
  return {
    dim: false,
    ms: 3600,
    markup: parts.join(''),
    anims: [
      { sel: '.ce-a', frames: popIn, at: 0, dur: 320, stagger: 60 },
      { sel: '.ce-hook-swing', frames: [{ transform: 'none' }, { transform: by([20, 9, 13], [27, 9, 13]) }, { transform: 'none' }, { transform: by([20, 9, 13], [27, 9, 13]) }], at: 300, dur: 2500, ease: 'ease-in-out' },
      walk('.m-push', [9.5, 29, 0], [9.5, 19.2, 0], 300, 2400),
      { sel: '.m-sweep', frames: [{ transform: to(14, 16.6, 0) }, { transform: to(19, 16.6, 0) }, { transform: to(14, 16.6, 0) }], at: 300, dur: 2400, ease: 'ease-in-out' },
      walk('.m-carry', [27, 13.6, 0], [23.4, 13.6, 0], 300, 2400),
      { sel: '.ce-plank', frames: [{ transform: 'none' }, { transform: by([27, 13.6, 0], [23.4, 13.6, 0]) }], at: 300, dur: 2400, ease: 'linear' },
      { sel: '.ce-a', frames: [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 8px' }], at: 2900, dur: 450, stagger: 25 }
    ]
  };
}

// ---------------------------------------------------------------- styles (only loaded with the scenes)
const CSS = `
.ce-house { --old: #c9c6bf; --old2: #b4b1a9; --old-patch: #e6e3dc; --old-glass: #8f8c86; --crack: #5e5b55; --earth: #c7b9a3;
  --crew-1: #141f5c; --crew-2: #9cb8ea; --crew-3: #3d4f9e; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .ce-house { --old: #3d3f4c; --old2: #333542; --old-patch: #555866; --old-glass: #26283a; --crack: #a3a5b2; --earth: #4b4235;
  --crew-1: #ffffff; --crew-2: #c9d4ef; --crew-3: #9cb8ea; } }
:root[data-theme="dark"] .ce-house { --old: #3d3f4c; --old2: #333542; --old-patch: #555866; --old-glass: #26283a; --crack: #a3a5b2; --earth: #4b4235;
  --crew-1: #ffffff; --crew-2: #c9d4ef; --crew-3: #9cb8ea; }
.ce-scene { pointer-events: none; }
.ce-scene .f-old { fill: var(--old); } .ce-scene .f-old2 { fill: var(--old2); }
.ce-scene .f-patch { fill: var(--old-patch); } .ce-scene .f-oldglass { fill: var(--old-glass); } .ce-scene .f-earth { fill: var(--earth); }
.ce-scene .ce-hose { fill: none; stroke: var(--crew-3); stroke-width: 2.2; stroke-linecap: round; }
.ce-scene .ce-crack { fill: none; stroke: var(--crack); stroke-width: 1.4; stroke-linejoin: round; }
.cc1 { fill: var(--crew-1); } .cc2 { fill: var(--crew-2); } .cc3 { fill: var(--crew-3); }
.cs1 { stroke: var(--crew-1); fill: none; } .cs3 { stroke: var(--crew-3); fill: none; }
.carm { transform-box: fill-box; transform-origin: 50% 50%; animation-delay: var(--d, 0s); }
.cleg { transform-box: fill-box; transform-origin: 50% 0; animation-delay: var(--d, 0s); }
.l-f { animation: ce-leg .5s ease-in-out var(--d, 0s) infinite alternate; }
.l-b { animation: ce-leg .5s ease-in-out var(--d, 0s) infinite alternate-reverse; }
.a-hammer { animation: ce-hammer .3s ease-in var(--d, 0s) infinite alternate; }
.a-trowel { animation: ce-trowel .4s ease-in-out var(--d, 0s) infinite alternate; }
.a-roll { animation: ce-roll .5s ease-in-out var(--d, 0s) infinite alternate; }
.a-sweep { animation: ce-sweep .45s ease-in-out var(--d, 0s) infinite alternate; }
.a-lay { animation: ce-lay .42s ease-in-out var(--d, 0s) infinite alternate; }
@keyframes ce-leg { from { transform: rotate(-18deg); } to { transform: rotate(18deg); } }
@keyframes ce-hammer { from { transform: rotate(-42deg); } to { transform: rotate(22deg); } }
@keyframes ce-trowel { from { transform: rotate(-22deg); } to { transform: rotate(14deg); } }
@keyframes ce-roll { from { transform: rotate(-16deg); } to { transform: rotate(14deg); } }
@keyframes ce-sweep { from { transform: rotate(-16deg); } to { transform: rotate(18deg); } }
@keyframes ce-lay { from { transform: rotate(-26deg); } to { transform: rotate(8deg); } }
.ce-scene .ce-spin { transform-box: view-box; animation: ce-spin .7s linear infinite; }
@keyframes ce-spin { to { transform: rotate(360deg); } }
.ce-scene .ce-arm, .ce-scene .ce-mound { transform-box: view-box; }
.ce-scene .ce-boom { fill: none; stroke: var(--draw-line); stroke-width: 6; stroke-linejoin: round; stroke-linecap: round; }
.ce-scene .ce-boom--in { stroke: var(--draw-r); stroke-width: 3.4; }
.ce-scene .ce-cable { transform-box: fill-box; transform-origin: 50% 0; }
.ce-house.is-scene .ce-house__ph.is-in:not(.is-lit):not(.is-keep) { opacity: .6; }
.ce-house .ce-house__ph { transition-property: opacity, transform; }
`;

// ---------------------------------------------------------------- the player
type Layer = { g: SVGGElement; build: string; to: number };
export function scenes(svg: SVGSVGElement, root: HTMLElement, layers: Layer[], phases: number) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  svg.insertAdjacentHTML('afterbegin', crewDefs());
  const SCENES: Record<string, () => Scene> = { tetti, ristr, nuove: () => nuove(phases), piscine, pietra, pavim, altro };

  let current: { g: SVGGElement; gs: SVGGElement[]; anims: Animation[]; timer: number; restore: () => void } | null = null;
  const stop = () => {
    if (!current) return;
    window.clearTimeout(current.timer);
    current.anims.forEach((a) => a.cancel());
    current.gs.forEach((x) => x.remove());
    current.restore();
    current = null;
    root.classList.remove('is-scene');
  };
  const pick = (name: string) => {
    if (name === 'pietra:last') return layers.filter((l) => l.build === 'pietra').slice(-1);
    return layers.filter((l) => l.build === name);
  };

  const play = (part: string) => {
    stop();
    const make = SCENES[part];
    if (!make) return;
    const scene = make();
    const hidden = (scene.hide ?? []).flatMap(pick);
    const scaffold = scene.scaffold ? layers.filter((l) => l.to === 5) : [];
    hidden.forEach((l) => { l.g.style.transition = 'none'; l.g.classList.remove('is-in'); });
    scaffold.forEach((l) => l.g.classList.add('is-in', 'is-keep'));
    if (scene.dim !== false) root.classList.add('is-scene');

    const group = (markup: string) => {
      const x = document.createElementNS(NS, 'g') as SVGGElement;
      x.setAttribute('class', 'ce-scene');
      x.innerHTML = markup;
      return x;
    };
    const g = group(scene.markup);
    svg.appendChild(g);
    const gs = [g];
    if (scene.back) {
      const b = group(scene.back);
      svg.insertBefore(b, svg.querySelector('.ce-house__ph'));
      gs.unshift(b);
    }
    const anims: Animation[] = [];
    // An element's first animation also holds its first frame before it starts; later ones take over when they start
    const seen = new WeakSet<Element>();
    for (const a of scene.anims) {
      gs.flatMap((x) => Array.from(x.querySelectorAll(a.sel))).forEach((node, i) => {
        anims.push(node.animate(a.frames, { duration: a.dur, delay: a.at + i * (a.stagger ?? 0), easing: a.ease ?? 'ease-out', fill: seen.has(node) ? 'forwards' : 'both' }));
        seen.add(node);
      });
    }
    const restore = () => {
      hidden.forEach((l) => { l.g.classList.add('is-in'); l.g.style.transition = ''; });
      scaffold.forEach((l) => l.g.classList.remove('is-in', 'is-keep'));
    };
    // At the end the real house comes back under the scene, then the scene fades away
    const timer = window.setTimeout(() => {
      restore();
      root.classList.remove('is-scene');
      gs.forEach((x) => { x.animate(fadeOut, { duration: 350, fill: 'both' }); });
      window.setTimeout(() => { if (current?.g === g) current = null; gs.forEach((x) => x.remove()); }, 360);
      if (current) current.restore = () => {};
    }, scene.ms - 350);
    current = { g, gs, anims, timer, restore };
  };

  return { play, stop };
}
