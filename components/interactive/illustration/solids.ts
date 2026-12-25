import { area, polygon, type Tooth } from "./outlines";
import { EDGE, edgeOf, tone, type Finish } from "./materials";
import { paintsFor, type Gradient, type Ramp, type Wall } from "./paint";
import {
  arc,
  at,
  circle,
  cross,
  dot,
  minus,
  place,
  plus,
  shift,
  TAU,
  times,
  unit,
  upright,
  type Axis,
  type Camera,
  type Contour,
  type Flat,
  type Vec,
} from "./space";

/** One painted path. A part is a list of layers, painted from first to last. */
export interface Layer {
  d: string;
  fill?: string | Ramp | Gradient;
  stroke?: string;
  width?: number;
  opacity?: number;
  /** Inner outlines cut holes. */
  hollow?: boolean;
  /** Path data. The layer shows only inside it. */
  clip?: string;
}

const FINE = 0.4;

/** Flat side of a solid with its outward unit normal. */
export interface Face {
  face: Contour;
  normal: Vec;
}

interface PlateOptions {
  holes?: readonly (readonly Flat[])[];
  chamfer?: number;
  /** Replaces the plain color of the large face. */
  face?: Gradient;
}

type Rim = readonly Vec[];

/** Points around a toothed outline. `point` places each one from its radius, its angle, and its index in the tooth. */
export const toothRim = (
  count: number,
  tooth: Tooth,
  phase: number,
  point: (r: number, a: number, k: number) => Vec
) => {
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

/** Solid parts as one fixed camera sees them, with the paints that light them. */
export const solidsFor = (camera: Camera) => {
  const { right, front, view, facing, pathOf } = camera;
  const paints = paintsFor(camera);
  const { lit, across } = paints;

  /** Flat faces that don't cover each other. Faces in the same light share a path. */
  const byTone = (faces: readonly Face[], finish: Finish, dim = 1): Layer[] => {
    const groups = new Map<string, Contour[]>();
    for (const { face, normal } of faces) {
      const color = lit(finish, normal, dim);
      const group = groups.get(color);
      if (group) group.push(face);
      else groups.set(color, [face]);
    }
    return [...groups].map(([color, shape]) => ({ d: pathOf(shape), fill: color, stroke: color, width: 0.3 }));
  };

  /** Flat faces from far to near. Only neighbors in the same light share a path, so the painting order holds. */
  const inOrder = (faces: readonly Face[], finish: Finish): Layer[] => {
    const runs: { shape: Contour[]; fill: string }[] = [];
    for (const { face, normal } of faces) {
      const fill = lit(finish, normal);
      const last = runs.at(-1);
      if (last?.fill === fill) last.shape.push(face);
      else runs.push({ shape: [face], fill });
    }
    return runs.map(({ shape, fill }) => ({ d: pathOf(shape), fill, stroke: fill, width: 0.3 }));
  };

  /** Open contours with a stroke width in viewBox units. */
  const lines = (shape: readonly Contour[], stroke: string, width = FINE, opacity?: number): Layer => ({
    d: pathOf(shape, true),
    stroke,
    width,
    opacity,
  });

  /** Flat ring or disc that faces along the axis, or against it when `out` is -1. Empty when it faces away. */
  const ring = (axis: Axis, inner: number, outer: number, s: number, finish: Finish, out = 1, dim = 1): Layer[] =>
    dot(view, axis.w) * out <= 0
      ? []
      : [
          {
            d: pathOf(inner ? [circle(axis, outer, s), circle(axis, inner, s)] : [circle(axis, outer, s)]),
            fill: lit(finish, times(axis.w, out), dim),
            stroke: edgeOf(finish),
            width: FINE,
            hollow: true,
          },
        ];

  /** Outer wall of a cylinder, or of a cone when `end` gives a second radius. */
  const barrel = (axis: Axis, r: number, s0: number, s1: number, finish: Finish, end = r, wall?: Wall): Layer[] => {
    const { near, lean, head } = facing(axis);
    const slope = (r - end) / (s1 - s0);
    const limit = (-slope * head) / lean;
    if (limit >= 1) return [];
    const paint = {
      fill: across(axis, Math.max(r, end), (s0 + s1) / 2, finish, wall),
      stroke: edgeOf(finish),
      width: FINE,
    };
    if (limit <= -1) return [{ d: pathOf([circle(axis, r, s0), circle(axis, end, s1)]), ...paint, hollow: true }];
    const half = Math.acos(limit);
    return [
      {
        d: pathOf([[arc(axis, r, s0, near - half, near + half), arc(axis, end, s1, near + half, near - half)]]),
        ...paint,
      },
    ];
  };

  /** Inner wall of a round bore. The far side faces the viewer. */
  const bore = (axis: Axis, r: number, s0: number, s1: number, finish: Finish): Layer[] => {
    const { near } = facing(axis);
    const [a, b] = [near + TAU / 4, near + (3 * TAU) / 4];
    return [
      {
        d: pathOf([[arc(axis, r, s0, a, b), arc(axis, r, s1, b, a)]]),
        fill: across(axis, r, (s0 + s1) / 2, finish, "root"),
        stroke: EDGE,
        width: FINE,
      },
    ];
  };

  /** A turned part, listed as [distance along the axis, radius] from one end to the other. */
  const lathe = (axis: Axis, profile: readonly Flat[], finish: Finish): Layer[] => {
    const up = dot(view, axis.w) > 0;
    const steps = profile.slice(1).map((next, i) => [profile[i], next] as const);
    const [first, last] = [profile[0], profile[profile.length - 1]];
    const walls = (up ? steps : steps.reverse()).flatMap(([[s0, r0], [s1, r1]]) => {
      if (s0 !== s1) return barrel(axis, r0, s0, s1, finish, r1);
      return ring(axis, Math.min(r0, r1), Math.max(r0, r1), s0, finish, r0 > r1 ? 1 : -1);
    });
    return [
      ...walls,
      ...(up ? ring(axis, 0, last[1], last[0], finish) : ring(axis, 0, first[1], first[0], finish, -1)),
    ];
  };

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
        return { face, normal, depth: dot(plus(face[0], face[1]), view) };
      })
      .filter(({ normal }) => dot(normal, view) > 1e-3)
      .sort((a, b) => a.depth - b.depth);
  };

  /** Walls of openings cut through a plate from s0 to s1. Paint them before the plate's own face. */
  const openings = (axis: Axis, holes: readonly (readonly Flat[])[], s0: number, s1: number, finish: Finish) =>
    byTone(
      holes.flatMap((hole) => sides(axis, hole, s0, s1, true)),
      finish,
      0.72
    );

  /** Flat plate cut from an outline, with openings and a chamfer around the edge that the viewer can see. */
  const plate = (
    axis: Axis,
    outline: readonly Flat[],
    s0: number,
    s1: number,
    finish: Finish,
    { holes = [], chamfer = 0.7, face }: PlateOptions = {}
  ): Layer[] => {
    const out = dot(view, axis.w) > 0 ? 1 : -1;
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
      return dot(normal, view) > 1e-3 ? [{ face, normal }] : [];
    });
    const flat = (points: readonly Flat[], s: number) => points.map((p) => place(axis, p, s));
    return [
      ...openings(axis, holes, far, near, finish),
      ...inOrder(sides(axis, outline, far, shoulder), finish),
      ...byTone(bevels, finish, 1.15),
      {
        d: pathOf([flat(inset, near), ...holes.map((hole) => flat(hole, near))]),
        fill: face ?? lit(finish, times(axis.w, out)),
        stroke: edgeOf(finish),
        width: FINE,
        hollow: true,
      },
      ...(chamfer ? [lines([flat(outline, shoulder)], EDGE, 0.3, 0.45)] : []),
    ];
  };

  /** Sorts the walls between two matching tooth outlines by the side of the tooth they are on. */
  const toothWalls = (near: Rim, far: Rim, perTooth: number, keep?: (tooth: number) => boolean) => {
    const walls: Record<Wall, Face[]> = { tip: [], root: [], rise: [], fall: [] };
    const middle = perTooth / 2 - 1;
    for (let i = 0; i < near.length; i++) {
      if (keep && !keep(Math.floor(i / perTooth))) continue;
      const j = (i + 1) % near.length;
      const normal = cross(minus(near[j], far[i]), minus(far[j], near[i]));
      if (dot(normal, view) <= 1e-6) continue;
      const step = i % perTooth;
      const wall = step === perTooth - 1 ? "root" : step === middle ? "tip" : step < middle ? "rise" : "fall";
      walls[wall].push({ face: [near[i], near[j], far[j], far[i]], normal: unit(normal) });
    }
    return walls;
  };

  /**
   * Straight-toothed cylinder: spur gears, motor fins, tire lugs, and magnets. Where one row of teeth mixes finishes,
   * paint every tooth's `under` layers before any `tips`, because a tip can cover the flank of the next tooth.
   */
  const toothed = (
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
    const walls = toothWalls(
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
              d: pathOf(walls[wall].map(({ face }) => face)),
              fill: across(axis, radius[wall], (s0 + s1) / 2, finish, wall),
              stroke: wall === "tip" ? edgeOf(finish) : undefined,
              width: 0.3,
            },
          ]
        : [];
    const [under, tips] = [(["root", "rise", "fall"] as const).flatMap(paint), paint("tip")];
    return { layers: [...under, ...tips], under, tips, low, high };
  };

  /** Faint concentric marks left by turning a face on a lathe. */
  const turning = (axis: Axis, radii: readonly number[], s: number, opacity = 0.28): Layer =>
    lines(
      radii.map((r) => circle(axis, r, s)),
      EDGE,
      0.25,
      opacity
    );

  /** Socket head screws standing on a face at distance s. */
  const screws = (axis: Axis, points: readonly Flat[], s: number, r = 2.6, height = 2): Layer[] => {
    const heads = points.map(([x, y]) => shift(axis, x, y));
    const out = dot(view, axis.w) > 0 ? 1 : -1;
    const top = s + out * height;
    const { near } = facing(axis);
    const [a, b] = [near - TAU / 4, near + TAU / 4];
    return [
      {
        d: pathOf(heads.map((head) => [arc(head, r, s, a, b), arc(head, r, top, b, a)])),
        fill: tone("anodized", 0.42),
        stroke: EDGE,
        width: 0.3,
      },
      {
        d: pathOf(heads.map((head) => circle(head, r, top))),
        fill: lit("steel", times(axis.w, out), 0.95),
        stroke: EDGE,
        width: 0.3,
      },
      {
        d: pathOf(heads.map((head) => polygon(6, r * 0.52).map((p) => place(head, p, top)))),
        fill: tone("cavity", 0.2),
      },
    ];
  };

  /** Polished balls of one size that don't cover each other. */
  const spheres = (centers: readonly Vec[], r: number): Layer[] => {
    const lift = camera.up;
    const k = r / 2.75;
    const discs = (radius: number, x: number, y: number) =>
      pathOf(
        centers.map((o) => {
          const middle = plus(o, plus(times(right, x * k), times(lift, y * k)));
          return circle({ o: middle, u: right, v: lift, w: view }, radius * k, 0);
        })
      );
    return [
      { d: discs(2.75, 0, 0), fill: tone("steel", 0.32), stroke: EDGE, width: 0.4 },
      { d: discs(1.9, -0.45, 0.5), fill: tone("steel", 0.62) },
      { d: discs(0.75, -0.85, 1), fill: tone("steel", 1) },
    ];
  };

  /** Smooth cable between two points, leaving and arriving along the given handles. */
  const cable = (from: Vec, out: Vec, into: Vec, to: Vec, width: number): Layer[] => {
    const points = Array.from({ length: 25 }, (_, i): Vec => {
      const t = i / 24;
      const k = 1 - t;
      return plus(
        plus(times(from, k * k * k), times(out, 3 * k * k * t)),
        plus(times(into, 3 * k * t * t), times(to, t * t * t))
      );
    });
    const glint = points.map((p) => plus(p, times(camera.up, width * 0.16)));
    return [
      lines([points], EDGE, width),
      lines([points], tone("rubber", 0.62), width * 0.72),
      lines([glint], tone("rubber", 1), width * 0.18),
    ];
  };

  /** How far a shadow moves for each unit it falls: to the right and toward the back. */
  const slant = plus(times(right, 0.5), times(front, -0.1));

  /** Where the shadow of a point lands on the level at height z. */
  const fall = (p: Vec, z: number): Vec => {
    const landed = plus(p, times(slant, p[2] - z));
    return [landed[0], landed[1], z];
  };

  /** Shadow of an upright cylinder on the level at z. The cylinder runs from `bottom` to `top`. */
  const roundShadow = ({ o }: Axis, r: number, bottom: number, top: number, z: number): Contour => {
    const [x0, y0] = fall([o[0], o[1], bottom], z);
    const [x1, y1] = fall([o[0], o[1], top], z);
    const along = Math.atan2(slant[1], slant[0]);
    return [
      arc(upright(x0, y0), r, z, along + TAU / 4, along + (3 * TAU) / 4),
      arc(upright(x1, y1), r, z, along - TAU / 4, along + TAU / 4),
    ];
  };

  /** Shadows that fall together on one metal face. */
  const shadow = (shape: readonly Contour[], clip: readonly Contour[], opacity = 0.42): Layer => ({
    d: pathOf(shape),
    fill: EDGE,
    opacity,
    clip: pathOf(clip),
  });

  return {
    ...paints,
    byTone,
    lines,
    ring,
    barrel,
    bore,
    lathe,
    openings,
    plate,
    toothWalls,
    toothed,
    turning,
    screws,
    spheres,
    cable,
    fall,
    shadow,
    roundShadow,
  };
};
