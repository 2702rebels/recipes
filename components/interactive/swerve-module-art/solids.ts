import { across, EDGE, edgeOf, lit, type Finish, type Gradient, type Wall } from "./finish";
import {
  arc,
  at,
  circle,
  cross,
  dot,
  facing,
  minus,
  place,
  plus,
  TAU,
  times,
  unit,
  VIEW,
  type Axis,
  type Contour,
  type Flat,
  type Vec,
} from "./space";

/** One path of the drawing. A part is a list of layers, painted from first to last. */
export interface Layer {
  shape: readonly Contour[];
  /** Layers without a fill are line work on a surface. */
  fill?: string | Gradient;
  edge?: string;
  width?: number;
  opacity?: number;
  /** Inner outlines cut holes. */
  hollow?: boolean;
  /** Paint only inside this outline. */
  clip?: readonly Contour[];
}

const FINE = 0.4;

interface Face {
  face: Contour;
  normal: Vec;
}

const depthOf = ({ face }: Face) => dot(face[0] as Vec, VIEW) + dot(face[2] as Vec, VIEW);

/** Flat faces that don't cover each other. Faces in the same light share a path. */
const byTone = (faces: readonly Face[], finish: Finish, dim = 1): Layer[] => {
  const groups = new Map<string, Contour[]>();
  for (const { face, normal } of faces) {
    const color = lit(finish, normal, dim);
    const group = groups.get(color);
    if (group) group.push(face);
    else groups.set(color, [face]);
  }
  return [...groups].map(([color, shape]) => ({ shape, fill: color, edge: color, width: 0.3 }));
};

/** Flat faces from far to near. Only neighbors in the same light share a path, so the painting order holds. */
const inOrder = (faces: readonly Face[], finish: Finish): Layer[] => {
  const layers: { shape: Contour[]; fill: string }[] = [];
  for (const { face, normal } of faces) {
    const fill = lit(finish, normal);
    const last = layers.at(-1);
    if (last?.fill === fill) last.shape.push(face);
    else layers.push({ shape: [face], fill });
  }
  return layers.map((layer) => ({ ...layer, edge: layer.fill, width: 0.3 }));
};

/** Open contours with a stroke width in projected viewBox units. */
export const lines = (shape: readonly Contour[], edge: string, width = FINE, opacity?: number): Layer => ({
  shape,
  edge,
  width,
  opacity,
});

/** Flat ring or disc that faces along the axis, or against it when `out` is -1. Empty when it faces away. */
export const ring = (axis: Axis, inner: number, outer: number, s: number, finish: Finish, out = 1, dim = 1): Layer[] =>
  dot(VIEW, axis.w) * out <= 0
    ? []
    : [
        {
          shape: inner ? [circle(axis, outer, s), circle(axis, inner, s)] : [circle(axis, outer, s)],
          fill: lit(finish, times(axis.w, out), dim),
          edge: edgeOf(finish),
          width: FINE,
          hollow: true,
        },
      ];

/** Outer wall of a cylinder, or of a cone when `end` gives a second radius. */
export const barrel = (
  axis: Axis,
  r: number,
  s0: number,
  s1: number,
  finish: Finish,
  end = r,
  wall?: Wall
): Layer[] => {
  const edge = edgeOf(finish);
  const { near, lean, head } = facing(axis);
  const slope = (r - end) / (s1 - s0);
  const limit = (-slope * head) / lean;
  if (limit >= 1) return [];
  const fill = across(axis, Math.max(r, end), (s0 + s1) / 2, finish, wall);
  if (limit <= -1) {
    return [{ shape: [circle(axis, r, s0), circle(axis, end, s1)], fill, edge, width: FINE, hollow: true }];
  }
  const half = Math.acos(limit);
  return [
    {
      shape: [[arc(axis, r, s0, near - half, near + half), arc(axis, end, s1, near + half, near - half)]],
      fill,
      edge,
      width: FINE,
    },
  ];
};

/** Inner wall of a round bore. The far side faces the viewer. */
export const bore = (axis: Axis, r: number, s0: number, s1: number, finish: Finish): Layer[] => {
  const { near } = facing(axis);
  const [a, b] = [near + TAU / 4, near + (3 * TAU) / 4];
  return [
    {
      shape: [[arc(axis, r, s0, a, b), arc(axis, r, s1, b, a)]],
      fill: across(axis, r, (s0 + s1) / 2, finish, "root"),
      edge: EDGE,
      width: FINE,
    },
  ];
};

/** A turned part, listed as [distance along the axis, radius] from one end to the other. */
export const lathe = (axis: Axis, profile: readonly Flat[], finish: Finish): Layer[] => {
  const up = dot(VIEW, axis.w) > 0;
  const steps = profile.slice(1).map((next, i) => [profile[i], next] as const);
  const [first, last] = [profile[0], profile[profile.length - 1]];
  const walls = (up ? steps : steps.reverse()).flatMap(([[s0, r0], [s1, r1]]) => {
    if (s0 !== s1) return barrel(axis, r0, s0, s1, finish, r1);
    return ring(axis, Math.min(r0, r1), Math.max(r0, r1), s0, finish, r0 > r1 ? 1 : -1);
  });
  return [...walls, ...(up ? ring(axis, 0, last[1], last[0], finish) : ring(axis, 0, first[1], first[0], finish, -1))];
};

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

const area = (outline: readonly Flat[]) =>
  outline.reduce((sum, [x, y], i) => {
    const [nx, ny] = outline[(i + 1) % outline.length];
    return sum + x * ny - nx * y;
  }, 0) / 2;

/** Side walls of a flat outline that face the viewer, sorted from far to near. */
const sides = (axis: Axis, outline: readonly Flat[], s0: number, s1: number, inward = false) => {
  const turn = area(outline) > 0 !== inward ? 1 : -1;
  return outline
    .map((from, i) => {
      const to = outline[(i + 1) % outline.length];
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
      const size = Math.hypot(dx, dy) || 1;
      const normal = plus(times(axis.u, (turn * dy) / size), times(axis.v, (-turn * dx) / size));
      const face: Vec[] = [place(axis, from, s0), place(axis, to, s0), place(axis, to, s1), place(axis, from, s1)];
      return { face, normal, depth: dot(plus(face[0], face[1]), VIEW) };
    })
    .filter(({ normal }) => dot(normal, VIEW) > 1e-3)
    .sort((a, b) => a.depth - b.depth);
};

/** Walls of openings cut through a plate from s0 to s1. Paint them before the plate's own face. */
export const openings = (axis: Axis, holes: readonly (readonly Flat[])[], s0: number, s1: number, finish: Finish) =>
  byTone(
    holes.flatMap((hole) => sides(axis, hole, s0, s1, true)),
    finish,
    0.72
  );

interface PlateOptions {
  holes?: readonly (readonly Flat[])[];
  chamfer?: number;
  /** Replaces the plain color of the large face. */
  face?: Gradient;
}

/** Flat plate cut from an outline, with openings and a chamfer around the edge that the viewer can see. */
export const plate = (
  axis: Axis,
  outline: readonly Flat[],
  s0: number,
  s1: number,
  finish: Finish,
  { holes = [], chamfer = 0.7, face }: PlateOptions = {}
): Layer[] => {
  const out = dot(VIEW, axis.w) > 0 ? 1 : -1;
  const [far, near] = out > 0 ? [s0, s1] : [s1, s0];
  const shoulder = near - out * chamfer;
  const turn = Math.sign(area(outline));
  const count = outline.length;
  const inset = outline.map(([x, y], i): Flat => {
    const [px, py] = outline[(i + count - 1) % count];
    const [qx, qy] = outline[(i + 1) % count];
    const a = unit([x - px, y - py, 0]);
    const b = unit([qx - x, qy - y, 0]);
    const k = (turn * chamfer) / (1 + dot(a, b));
    return [x - k * (a[1] + b[1]), y + k * (a[0] + b[0])];
  });
  const bevels = (chamfer ? outline : []).flatMap((from, i) => {
    const j = (i + 1) % count;
    const face: Vec[] = [
      place(axis, from, shoulder),
      place(axis, outline[j], shoulder),
      place(axis, inset[j], near),
      place(axis, inset[i], near),
    ];
    const normal = times(unit(cross(minus(face[1], face[0]), minus(face[3], face[0]))), turn);
    return dot(normal, VIEW) > 1e-3 ? [{ face, normal }] : [];
  });
  const flat = (points: readonly Flat[], s: number) => points.map((p) => place(axis, p, s));
  return [
    ...openings(axis, holes, far, near, finish),
    ...inOrder(sides(axis, outline, far, shoulder), finish),
    ...byTone(bevels, finish, 1.15),
    {
      shape: [flat(inset, near), ...holes.map((hole) => flat(hole, near))],
      fill: face ?? lit(finish, times(axis.w, out)),
      edge: edgeOf(finish),
      width: FINE,
      hollow: true,
    },
    ...(chamfer ? [lines([flat(outline, shoulder)], EDGE, 0.3, 0.45)] : []),
  ];
};

/** Regular polygon centered on the origin, with its first vertex at angle `turn` in radians. */
export const polygon = (count: number, r: number, turn = 0): Flat[] =>
  Array.from({ length: count }, (_, i): Flat => {
    const a = turn + (i * TAU) / count;
    return [r * Math.cos(a), r * Math.sin(a)];
  });

/** Tooth outline as [radius, half angle] pairs from root to tip. */
export type Tooth = readonly Flat[];

const PRESSURE = TAU / 18;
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

type Rim = readonly Vec[];

/** Sorts the walls between two matching tooth outlines by the side of the tooth they are on. */
const toothWalls = (near: Rim, far: Rim, perTooth: number, keep?: (tooth: number) => boolean) => {
  const walls: Record<Wall, Contour[]> = { tip: [], root: [], rise: [], fall: [] };
  const normals: Record<Wall, Vec[]> = { tip: [], root: [], rise: [], fall: [] };
  const middle = perTooth / 2 - 1;
  for (let i = 0; i < near.length; i++) {
    const tooth = Math.floor(i / perTooth);
    if (keep && !keep(tooth)) continue;
    const j = (i + 1) % near.length;
    const normal = cross(minus(near[j], far[i]), minus(far[j], near[i]));
    if (dot(normal, VIEW) <= 1e-6) continue;
    const step = i % perTooth;
    const wall = step === perTooth - 1 ? "root" : step === middle ? "tip" : step < middle ? "rise" : "fall";
    walls[wall].push([near[i], near[j], far[j], far[i]]);
    normals[wall].push(unit(normal));
  }
  return { walls, normals };
};

const toothRim = (count: number, tooth: Tooth, phase: number, point: (r: number, a: number, k: number) => Vec) => {
  const rim: Vec[] = [];
  for (let i = 0; i < count; i++) {
    const middle = phase + (i * TAU) / count;
    tooth.forEach(([r, half], k) => rim.push(point(r, middle - half, k)));
    for (let k = tooth.length - 1; k >= 0; k--) rim.push(point(tooth[k][0], middle + tooth[k][1], k));
  }
  return rim;
};

/** Outer face of one tooth, between two matching rims of `count` teeth. */
export const crest = (near: Rim, far: Rim, count: number, tooth: number): Contour => {
  const points = near.length / count;
  const i = tooth * points + points / 2 - 1;
  return [near[i], near[i + 1], far[i + 1], far[i]];
};

const WALL_ORDER = ["root", "rise", "fall", "tip"] as const;

/**
 * Straight-toothed cylinder: spur gears, motor fins, tire lugs, and magnets. Where one row of teeth mixes finishes,
 * paint every tooth's `under` layers before any `tips`, because a tip can cover the flank of the next tooth.
 */
export const toothed = (
  axis: Axis,
  { count, tooth, phase = 0 }: { count: number; tooth: Tooth; phase?: number },
  s0: number,
  s1: number,
  finish: Finish,
  keep?: (tooth: number) => boolean
) => {
  const [root, tip] = [tooth[0][0], tooth[tooth.length - 1][0]];
  const low = toothRim(count, tooth, phase, (r, a) => at(axis, r, a, s0));
  const high = toothRim(count, tooth, phase, (r, a) => at(axis, r, a, s1));
  const { near } = facing(axis);
  // The part's own body hides teeth on the far side, even where one flank faces the viewer.
  const { walls } = toothWalls(
    low,
    high,
    2 * tooth.length,
    (i) => Math.cos(phase + (i * TAU) / count - near) > -0.25 && (keep?.(i) ?? true)
  );
  const radius = { root, tip, rise: (root + tip) / 2, fall: (root + tip) / 2 };
  const paint = (wall: Wall): Layer[] =>
    walls[wall].length
      ? [
          {
            shape: walls[wall],
            fill: across(axis, radius[wall], (s0 + s1) / 2, finish, wall),
            edge: wall === "tip" ? edgeOf(finish) : undefined,
            width: 0.3,
          },
        ]
      : [];
  const [under, tips] = [(["root", "rise", "fall"] as const).flatMap(paint), paint("tip")];
  return { layers: [...under, ...tips], under, tips, low, high };
};

/** Pitch cone of a bevel gear, given as the radius and the distance from the cone's point at the outer end. */
export interface Cone {
  count: number;
  module: number;
  /** Pitch radius of the mating gear, which is this gear's distance from the point where the axes meet. */
  distance: number;
  /** Tooth length as a share of the cone's length. */
  face: number;
}

/** Straight-toothed bevel gear whose cone comes to a point at the axis origin and opens along w. */
export const bevel = (axis: Axis, { count, module, distance, face }: Cone, phase: number, finish: Finish) => {
  const pitch = (count * module) / 2;
  const slant = Math.hypot(pitch, distance);
  const [sin, cos] = [pitch / slant, distance / slant];
  const heights = [-1.2, -0.35, 0.35, 1].map((h) => h * module);
  const tooth: Tooth = heights.map((h) => [
    pitch + h * cos,
    ((TAU * module) / 8 - h * Math.tan(PRESSURE)) / (pitch + h * cos),
  ]);
  const rimAt = (scale: number) =>
    toothRim(count, tooth, phase, (r, a, k) => at(axis, r * scale, a, (distance - heights[k] * sin) * scale));
  const [heel, toe] = [rimAt(1), rimAt(1 - face)];
  const points = 2 * tooth.length;
  const { walls, normals } = toothWalls(toe, heel, points);
  const layers = WALL_ORDER.flatMap((wall) =>
    byTone(
      walls[wall].map((face, i) => ({ face, normal: normals[wall][i] })).sort((a, b) => depthOf(a) - depthOf(b)),
      finish,
      wall === "root" ? 0.55 : 1
    )
  );
  // The outer ends of the teeth face away from the cone's point.
  const ends = byTone(
    Array.from({ length: count }, (_, i) => {
      const normal = minus(at(axis, sin, phase + (i * TAU) / count, cos), axis.o);
      return { face: heel.slice(i * points, (i + 1) * points), normal };
    }).filter(({ normal }) => dot(normal, VIEW) > 0),
    finish,
    0.85
  );
  return { layers, ends, heel, toe, root: tooth[0][0], back: distance - heights[0] * sin };
};
