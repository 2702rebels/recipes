import { EDGE, GLINT, INK, tone, type Finish } from "../swerve-module-art/finish";
import { dot, plus, TAU, times, unit, type Flat, type Vec } from "../swerve-module-art/space";
import { line, project, trace, VIEW } from "./space";

/** One painted path. `barrel` picks a gradient that rounds a cylinder. */
export interface Layer {
  d: string;
  fill?: string;
  barrel?: Barrel;
  stroke?: string;
  width?: number;
  opacity?: number;
  /** Leaves the inner outlines of the path open. */
  hollow?: boolean;
}

export type AxisName = "x" | "y" | "z";
export type Barrel = `${Finish}-${AxisName}`;

/** Light direction, high over the viewer's left shoulder. */
const KEY = unit([-0.5, 0.5, 0.78]);

/** Light level from 0 to 1 on a surface with normal n. */
const level = (n: Vec) => {
  const mirror = 2 * dot(n, VIEW) * dot(n, KEY) - dot(VIEW, KEY);
  return 0.16 + 0.56 * Math.max(0, dot(n, KEY)) + 0.3 * Math.max(0, mirror) ** 8;
};

/** Color of a flat face. */
export const lit = (finish: Finish, n: Vec, dim = 1) => tone(finish, level(n) * dim);

/** Planes an outline can be drawn on. Each one maps outline coordinates and a depth to a world point. */
const PLANES = {
  /** Outline in x and z, pushed out toward the viewer. */
  front: { point: ([x, z]: Flat, y: number): Vec => [x, y, z], normal: [0, 1, 0] as Vec },
  /** Outline in x and y, pushed up. */
  top: { point: ([x, y]: Flat, z: number): Vec => [x, y, z], normal: [0, 0, 1] as Vec },
  /** Outline in y and z, pushed out to the left. */
  left: { point: ([y, z]: Flat, x: number): Vec => [x, y, z], normal: [-1, 0, 0] as Vec },
};

/** Rectangle between two corners with rounded or chamfered corners. */
export const block = (x0: number, y0: number, x1: number, y1: number, r = 0, steps = 3): Flat[] =>
  r === 0
    ? [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]
    : [
        [x0 + r, y0 + r, 0.5],
        [x1 - r, y0 + r, 0.75],
        [x1 - r, y1 - r, 0],
        [x0 + r, y1 - r, 0.25],
      ].flatMap(([x, y, from]) =>
        Array.from({ length: steps + 1 }, (_, i): Flat => {
          const a = (from + i / steps / 4) * TAU;
          return [x + r * Math.cos(a), y + r * Math.sin(a)];
        })
      );

const area = (outline: readonly Flat[]) =>
  outline.reduce((sum, [x, y], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    return sum + x * v - u * y;
  }, 0);

interface PrismOptions {
  holes?: readonly (readonly Flat[])[];
  /** Darkens or brightens every face. */
  dim?: number;
}

/** Solid with a constant section. `near` is the end that faces the viewer. */
export const prism = (
  plane: keyof typeof PLANES,
  outline: readonly Flat[],
  far: number,
  near: number,
  finish: Finish,
  { holes = [], dim = 1 }: PrismOptions = {}
): Layer[] => {
  const { point, normal } = PLANES[plane];
  const walls = new Map<string, string>();
  for (const [index, contour] of [outline, ...holes].entries()) {
    const turn = Math.sign(area(contour)) * (index ? -1 : 1);
    contour.forEach((a, i) => {
      const b = contour[(i + 1) % contour.length];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 1e-6) return;
      const out: Flat = [((b[1] - a[1]) * turn) / length, ((a[0] - b[0]) * turn) / length];
      const n = point(out, 0);
      if (dot(n, VIEW) <= 0.001) return;
      const fill = lit(finish, n, dim * (index ? 0.7 : 1));
      const quad = line([point(a, near), point(b, near), point(b, far), point(a, far)], false);
      walls.set(fill, (walls.get(fill) ?? "") + quad);
    });
  }
  const face = [outline, ...holes]
    .map((c) =>
      line(
        c.map((p) => point(p, near)),
        false
      )
    )
    .join("");
  return [
    { d: [...walls.values()].join("") + face, stroke: EDGE, width: 1.1 },
    ...[...walls].map(([fill, d]): Layer => ({ d, fill, stroke: fill, width: 0.25 })),
    { d: face, fill: lit(finish, normal, dim), hollow: holes.length > 0 },
    { d: face, stroke: GLINT, width: 0.45, opacity: finish === "aluminum" ? 0.7 : 0.28 },
  ];
};

/** Axis-aligned box from its low corner to its high corner. */
export const box = (low: Vec, high: Vec, finish: Finish, dim = 1): Layer[] => {
  const top = line(
    [low, [high[0], low[1], 0], [high[0], high[1], 0], [low[0], high[1], 0]].map(([x, y]) => [x, y, high[2]]),
    false
  );
  const left = line(
    [
      [low[0], low[1], low[2]],
      [low[0], high[1], low[2]],
      [low[0], high[1], high[2]],
      [low[0], low[1], high[2]],
    ],
    false
  );
  const front = line(
    block(low[0], low[2], high[0], high[2]).map(([x, z]) => [x, high[1], z]),
    false
  );
  return [
    { d: top + left + front, stroke: EDGE, width: 1.1 },
    { d: top, fill: lit(finish, [0, 0, 1], dim) },
    { d: left, fill: lit(finish, [-1, 0, 0], dim) },
    { d: front, fill: lit(finish, [0, 1, 0], dim) },
    {
      d: line([
        [low[0], high[1], low[2]],
        [low[0], high[1], high[2]],
        [high[0], high[1], high[2]],
      ]),
      stroke: GLINT,
      width: 0.5,
      opacity: finish === "aluminum" ? 0.8 : 0.35,
    },
  ];
};

const SPOKES: Record<AxisName, { u: Vec; v: Vec; w: Vec }> = {
  x: { u: [0, 1, 0], v: [0, 0, -1], w: [-1, 0, 0] },
  y: { u: [1, 0, 0], v: [0, 0, -1], w: [0, 1, 0] },
  z: { u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] },
};

/** Point on a round part at angle a. */
const rim = (axis: AxisName, centre: Vec, r: number, a: number) => {
  const { u, v } = SPOKES[axis];
  return plus(centre, plus(times(u, r * Math.cos(a)), times(v, r * Math.sin(a))));
};

const ring = (axis: AxisName, centre: Vec, r: number, steps = 28) =>
  Array.from({ length: steps }, (_, i) => rim(axis, centre, r, (i / steps) * TAU));

/** Angle on a round part that faces the viewer most directly. */
const nearest = (axis: AxisName) => Math.atan2(dot(SPOKES[axis].v, VIEW), dot(SPOKES[axis].u, VIEW));

/** Angles where the front of a cylinder along x starts and ends, measured down from the side facing the viewer. */
export const VISIBLE_X = [nearest("x") - TAU / 4, nearest("x") + TAU / 4] as const;

/** Line around the visible half of a round part. */
export const band = (axis: AxisName, centre: Vec, r: number) =>
  line(Array.from({ length: 13 }, (_, i) => rim(axis, centre, r, nearest(axis) + (i / 12 - 0.5) * (TAU / 2))));

const hull = (points: readonly Flat[]) => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly Flat[]) => {
    const kept: Flat[] = [];
    for (const p of list) {
      while (kept.length > 1) {
        const [a, b] = kept.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        kept.pop();
      }
      kept.push(p);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
};

const along = (axis: AxisName, [x, y, z]: Vec, s: number): Vec =>
  axis === "x" ? [s, y, z] : axis === "y" ? [x, s, z] : [x, y, s];

/** Round bar along an axis. `near` is the end that faces the viewer. */
export const rod = (
  axis: AxisName,
  centre: Vec,
  r: number,
  far: number,
  near: number,
  finish: Finish,
  dim = 1
): Layer[] => {
  const steps = r > 6 ? 40 : 20;
  const cap = ring(axis, along(axis, centre, near), r, steps).map(project);
  const body = trace(hull([...cap, ...ring(axis, along(axis, centre, far), r, steps).map(project)]));
  return [
    { d: body, barrel: `${finish}-${axis}`, stroke: EDGE, width: 0.6 },
    { d: trace(cap), fill: lit(finish, SPOKES[axis].w, dim), stroke: GLINT, width: 0.35, opacity: 0.45 },
  ];
};

const disc = ([x, y]: Flat, r: number) =>
  `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const discs = (points: readonly Vec[], r: number, dx = 0, dy = 0) =>
  points
    .map((p) => project(p))
    .map(([x, y]) => disc([x + dx, y + dy], r))
    .join("");

/** Row of evenly spaced points. */
export const row = (from: Vec, to: Vec, count: number): Vec[] =>
  Array.from({ length: count }, (_, i) => plus(times(from, 1 - i / (count - 1)), times(to, i / (count - 1))));

/** Drilled holes. The light catches the lower right lip. */
export const drilled = (points: readonly Vec[], r: number): Layer[] => [
  { d: discs(points, r, 0.35, 0.4), fill: GLINT, opacity: 0.6 },
  { d: discs(points, r), fill: INK, opacity: 0.85 },
];

/** Button head screws with a hex socket. */
export const screws = (points: readonly Vec[], r = 1.7): Layer[] => [
  { d: discs(points, r + 0.45), fill: EDGE },
  { d: discs(points, r), fill: tone("steel", 0.62) },
  { d: discs(points, r * 0.62, -0.25, -0.35), fill: tone("steel", 0.85) },
  { d: discs(points, r * 0.4), fill: INK },
];

/** Colors down or across the visible half of a cylinder. */
export const barrelStops = (axis: AxisName, finish: Finish) =>
  Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10 - 0.5) * 0.97 * Math.PI;
    const { u, v } = SPOKES[axis];
    const angle = nearest(axis) + a;
    const n = plus(times(u, Math.cos(angle)), times(v, Math.sin(angle)));
    return { offset: Math.round((0.5 + Math.sin(a) / 2) * 1000) / 1000, color: lit(finish, n) };
  });
