// Isometric line drawings, rendered to SVG markup at build time (no JavaScript in the page).
// Units are metres-ish; x runs to the lower right, y to the lower left, z up.
// Only the faces seen from the front (+x, +y, top) are drawn, back to front, like a pen drawing.

type Pt = [number, number, number];

export function iso(K = 14) {
  const C = Math.cos(Math.PI / 6);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const track = (x: number, y: number) => {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  };
  const point = (x: number, y: number, z: number): [number, number] => {
    const sx = (x - y) * C * K, sy = (x + y) * 0.5 * K - z * K;
    track(sx, sy);
    return [sx, sy];
  };
  const P = (p: Pt) => point(...p).map((n) => n.toFixed(1)).join(' ');
  const poly = (pts: Pt[]) => 'M' + pts.map(P).join('L') + 'Z';

  const face = (pts: Pt[], cls: string) => `<path class="ln ${cls}" d="${poly(pts)}"/>`;
  const line = (a: Pt, b: Pt, cls = 'ln thin') => `<path class="${cls}" d="M${P(a)}L${P(b)}"/>`;
  const dashed = (pts: Pt[]) => `<path class="ln dash" d="${poly(pts)}"/>`;

  /** The three visible faces of a box; `courses` adds stone courses on the side faces. */
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, courses = 0) => {
    let s = face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], 'f-l')
      + face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], 'f-r')
      + face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], 'f-top');
    for (let i = 1; i <= courses; i++) {
      const z = z0 + ((z1 - z0) * i) / (courses + 1);
      s += line([x0, y1, z], [x1, y1, z]) + line([x1, y0, z], [x1, y1, z]);
    }
    return s;
  };
  /** A window or door on the front-left face (y fixed) or the front-right face (x fixed). */
  const winY = (y: number, x0: number, x1: number, z0: number, z1: number, cls = 'f-glass') =>
    face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const winX = (x: number, y0: number, y1: number, z0: number, z1: number, cls = 'f-glass') =>
    face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls);

  /** A pool sunk in the ground: water, inner walls and the coping ring. */
  const pool = (a: number, b: number, c: number, e: number, w = 0.7) => {
    const ring = poly([[a, c, 0.1], [b, c, 0.1], [b, e, 0.1], [a, e, 0.1]]) + poly([[a + w, c + w, 0.1], [a + w, e - w, 0.1], [b - w, e - w, 0.1], [b - w, c + w, 0.1]]);
    return face([[a + w, c + w, -0.5], [b - w, c + w, -0.5], [b - w, e - w, -0.5], [a + w, e - w, -0.5]], 'f-water')
      + face([[a + w, c + w, -0.5], [b - w, c + w, -0.5], [b - w, c + w, 0.1], [a + w, c + w, 0.1]], 'f-l')
      + face([[a + w, c + w, -0.5], [a + w, e - w, -0.5], [a + w, e - w, 0.1], [a + w, c + w, 0.1]], 'f-r')
      + `<path class="ln f-top" fill-rule="evenodd" d="${ring}"/>`;
  };

  /** A Tuscan cypress standing at (x, y), h metres tall. */
  const cypress = (x: number, y: number, h = 7) => {
    const [bx, by] = point(x, y, 0);
    const top = by - h * K;
    track(bx - 10, top); track(bx + 10, by);
    const f = (n: number) => n.toFixed(1);
    return `<path class="ln tree" d="M${f(bx)} ${f(by - 2)}C${f(bx - 13)} ${f(by - h * K * 0.35)} ${f(bx - 6)} ${f(by - h * K * 0.85)} ${f(bx)} ${f(top)}C${f(bx + 6)} ${f(by - h * K * 0.85)} ${f(bx + 13)} ${f(by - h * K * 0.35)} ${f(bx)} ${f(by - 2)}Z"/>`;
  };
  /** An olive tree: short trunk and a soft crown. */
  const olive = (x: number, y: number) => {
    const [bx, by] = point(x, y, 0);
    track(bx - 30, by - 44); track(bx + 22, by);
    const f = (n: number) => n.toFixed(1);
    return `<path class="ln" d="M${f(bx)} ${f(by)}L${f(bx)} ${f(by - 16)}M${f(bx)} ${f(by - 10)}L${f(bx - 6)} ${f(by - 18)}"/>`
      + `<path class="ln tree" d="M${f(bx - 26)} ${f(by - 24)}c-4 -12 8 -20 16 -16c4 -10 20 -8 22 2c10 -2 16 10 8 16c2 8 -8 12 -14 8c-6 6 -20 6 -24 -2c-8 2 -12 -4 -8 -8z"/>`;
  };

  /** Where a point lands, as a percentage of the viewBox (for HTML placed over the drawing). Call after drawing. */
  const at = (x: number, y: number, z: number, pad = 8) => {
    const sx = (x - y) * C * K, sy = (x + y) * 0.5 * K - z * K;
    return [((sx - minX + pad) / (maxX - minX + pad * 2)) * 100, ((sy - minY + pad) / (maxY - minY + pad * 2)) * 100] as const;
  };

  /** The viewBox around everything drawn so far. */
  const viewBox = (pad = 8) =>
    `${(minX - pad).toFixed(0)} ${(minY - pad).toFixed(0)} ${(maxX - minX + pad * 2).toFixed(0)} ${(maxY - minY + pad * 2).toFixed(0)}`;

  return { face, line, dashed, box, winY, winX, pool, cypress, olive, viewBox, at };
}
