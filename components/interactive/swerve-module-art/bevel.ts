import { PRESSURE, type Tooth } from "../illustration/outlines";
import { toothRim, type Face } from "../illustration/solids";
import { at, dot, minus, TAU, type Axis, type Vec } from "../illustration/space";
import { byTone, toothWalls, VIEW } from "./studio";

import type { Finish } from "../illustration/materials";

const depthOf = ({ face }: Face) => dot(face[0] as Vec, VIEW) + dot(face[2] as Vec, VIEW);

const WALL_ORDER = ["root", "rise", "fall", "tip"] as const;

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
  const walls = toothWalls(toe, heel, points);
  const layers = WALL_ORDER.flatMap((wall) =>
    byTone(
      walls[wall].sort((a, b) => depthOf(a) - depthOf(b)),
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
