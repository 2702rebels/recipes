import { place, radians, TAU, type Axis, type Contour, type Flat } from "./space";

/** Closed polygon with rounded corners. Each corner may give its own radius. */
export const rounded = (corners: readonly (readonly [number, number, number?])[], radius: number, steps = 5): Flat[] =>
  corners.flatMap(([x, y, own = radius], i) => {
    if (!own) return [[x, y] as Flat];
    const [px, py] = corners[(i + corners.length - 1) % corners.length];
    const [qx, qy] = corners[(i + 1) % corners.length];
    const [a, b] = [Math.atan2(py - y, px - x), Math.atan2(qy - y, qx - x)];
    let turn = b - a;
    if (turn > Math.PI) turn -= TAU;
    if (turn < -Math.PI) turn += TAU;
    const reach = own / Math.tan(Math.abs(turn) / 2);
    const middle = a + turn / 2;
    const depth = own / Math.sin(Math.abs(turn) / 2);
    const [cx, cy] = [x + depth * Math.cos(middle), y + depth * Math.sin(middle)];
    const start = Math.atan2(y + reach * Math.sin(a) - cy, x + reach * Math.cos(a) - cx);
    const sweep = turn > 0 ? turn - Math.PI : turn + Math.PI;
    return Array.from({ length: steps + 1 }, (_, k): Flat => {
      const angle = start + (sweep * k) / steps;
      return [cx + own * Math.cos(angle), cy + own * Math.sin(angle)];
    });
  });

/** Rounded slot in a disc, between two radii, centered on angle `middle`. */
export const kidney = (r0: number, r1: number, middle: number, half: number, corner: number): Flat[] => {
  const mean = (r0 + r1) / 2;
  const span = half * mean;
  const between = [-0.7, -0.35, 0, 0.35, 0.7].map((k) => k * span);
  const flat = rounded(
    [
      [-span, r0],
      ...between.map((x) => [x, r0, 0] as const),
      [span, r0],
      [span, r1],
      ...between.map((x) => [-x, r1, 0] as const),
      [-span, r1],
    ],
    corner,
    3
  );
  return flat.map(([x, r]): Flat => [r * Math.cos(middle - x / mean), r * Math.sin(middle - x / mean)]).reverse();
};

/** Regular polygon centered on the origin, with its first vertex at angle `turn` in radians. */
export const polygon = (count: number, r: number, turn = 0): Flat[] =>
  Array.from({ length: count }, (_, i): Flat => {
    const a = turn + (i * TAU) / count;
    return [r * Math.cos(a), r * Math.sin(a)];
  });

/** Area inside an outline. It is positive when the outline runs counterclockwise. */
export const area = (outline: readonly Flat[]) =>
  outline.reduce((sum, [x, y], i) => {
    const [nx, ny] = outline[(i + 1) % outline.length];
    return sum + x * ny - nx * y;
  }, 0) / 2;

/** Painted stripe along a radius of a flat face. */
export const stripe = (axis: Axis, r0: number, r1: number, s: number, angle: number, half: number): Contour => {
  const [c, k] = [Math.cos(angle), Math.sin(angle)];
  return [
    [r0, -half],
    [r1, -half],
    [r1, half],
    [r0, half],
  ].map(([r, x]) => place(axis, [r * c - x * k, r * k + x * c], s));
};

/** Tooth outline as [radius, half angle] pairs from root to tip. */
export type Tooth = readonly Flat[];

/** Pressure angle of every gear tooth. */
export const PRESSURE = radians(20);
const involute = (a: number) => Math.tan(a) - a;

/** Involute tooth with a 20° pressure angle, for a given tooth count and module. */
export const spurTooth = (count: number, module: number): Tooth => {
  const pitch = (count * module) / 2;
  const base = pitch * Math.cos(PRESSURE);
  const root = pitch - 1.25 * module;
  const tip = pitch + module;
  const half = (r: number) =>
    TAU / (4 * count) + involute(PRESSURE) - involute(Math.acos(Math.min(1, base / Math.max(r, base))));
  return [root, Math.max(root, pitch - 0.45 * module), pitch + 0.3 * module, tip].map((r): Flat => [r, half(r)]);
};

/** Convex outline. Ignore turns whose cross product is at most `tolerance` in squared drawing units. */
export const hull = (points: readonly Flat[], tolerance = 0) => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly Flat[]) => {
    const kept: Flat[] = [];
    for (const p of list) {
      while (kept.length > 1) {
        const [a, b] = kept.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > tolerance) break;
        kept.pop();
      }
      kept.push(p);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
};
