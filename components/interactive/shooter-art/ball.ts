import { EDGE, GLINT, INK, mix } from "../illustration/materials";
import type { Layer } from "../illustration/solids";
import { arc, at, circle, polar, radians, TAU, type Arc, type Axis, type Flat } from "../illustration/space";
import type { Layout } from "./motion";
import { BALL, CONTACT, crosswise, facing, hubAt, pathOf, project } from "./studio";

export const FUEL = "var(--color-fuel)";

/** Center of the ball, and the tilt of its path in degrees. */
export interface Pose {
  center: Flat;
  tilt: number;
}

/** Place on the ball's path. In a hood the ball rides an arc about the wheel until release. */
export const poseAt = (layout: Layout, bottomMm: number, along: number): Pose => {
  if (layout === "dual" || along >= 0) return { center: [along, 0], tilt: 0 };
  const reach = CONTACT + bottomMm / 2;
  const tilt = (-along / reach) * (360 / TAU);
  const [x, y] = polar(reach, 90 + tilt);
  return { center: [x, y + hubAt(bottomMm, -1)[1]], tilt };
};

/** Painted band around the ball between two parallel cuts. Only the half that faces the viewer shows. */
const stripe = (axis: Axis, from: number, to: number): Arc[] => {
  const across: Axis = { o: axis.o, u: axis.v, v: axis.w, w: axis.u };
  const { near, lean, head } = facing(across);
  const cut = (offset: number, back: boolean) => {
    const r = Math.sqrt(BALL * BALL - offset * offset);
    const half = Math.acos(Math.max(-1, Math.min(1, (-offset * head) / (r * lean))));
    return back ? arc(across, r, offset, near + half, near - half) : arc(across, r, offset, near - half, near + half);
  };
  return [cut(from, false), cut(to, true)];
};

/** Paint on the ball that shows its turn. `turn` is counterclockwise in degrees. */
export const marksFor = (center: Flat, turn: number): Layer[] => {
  const axis = crosswise(center, turn);
  const paint = mix(INK, 78, FUEL);
  /** Depth of the ball's near surface at a distance from its spin axis. */
  const s = (r: number) => Math.sqrt(BALL * BALL - r * r);
  const quadrant = (start: number) => {
    const spoke = (a: number, radii: readonly number[]) => radii.map((r) => at(axis, r, radians(a), s(r)));
    return [
      ...spoke(start, [0, 5, 10, 15]),
      arc(axis, 15, s(15), radians(start), radians(start + 90)),
      ...spoke(start + 90, [15, 10, 5]),
    ];
  };
  return [
    { d: pathOf([stripe(axis, -7, 7)]), fill: paint },
    { d: pathOf([circle(axis, 20, s(20))]), fill: GLINT, stroke: EDGE, width: 0.5 },
    { d: pathOf([quadrant(0), quadrant(180)]), fill: paint },
  ];
};

/** Outline of the ball on the page. */
export const outlineOf = (center: Flat) => {
  const [cx, cy] = project(crosswise(center).o);
  return { cx, cy };
};
