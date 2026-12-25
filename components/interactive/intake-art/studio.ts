import type { IntakeKind, Point } from "@/lib/intake";

import { AMBER, BLUE, paintVars } from "../illustration/materials";
import { solidsFor } from "../illustration/solids";
import { cameraAt, polar, radians, type Axis } from "../illustration/space";

/*
 * World units are millimeters. x points out of the robot, z points up, and the bumper face is at x = 0. The depth s
 * points across the robot toward the viewer. It is zero in the middle.
 */

export const VIEW_BOX = { width: 352, height: 390 };

const CAMERA = cameraAt({ azimuth: radians(-65), elevation: radians(15), scale: 0.4, origin: [162, 335] });
export const { project, facing, pathOf, move } = CAMERA;

export const { brushed, lines, barrel, lathe, plate, toothed, screws, fall, shadow } = solidsFor(CAMERA);

/** Axis that runs across the robot through a point in the side view, turned counterclockwise by an angle in degrees. */
export const crosswise = (x: number, z: number, degrees = 0): Axis => {
  const [c, s] = polar(1, degrees);
  return { o: [x, 0, z], u: [c, 0, s], v: [-s, 0, c], w: [0, -1, 0] };
};

/** Transform that moves a part from the origin of the side view to a point. */
export const slideTo = ({ x, z }: Point) => move([x, 0, z]);

/** Palette slot recolored for each design's moving links. */
export const PAINT = "amber";
/** Palette slot recolored for the bumper fabric. */
export const CLOTH = "blue";

/** Color of each design. The chart beside the drawing uses the same ones. */
export const COLORS: Record<IntakeKind, string> = { slapdown: AMBER, slide: BLUE, fourBar: "var(--color-plot-3)" };

/** Custom properties that dye one drawing. Spread them after the shared finishes. */
export const dyesFor = (kind: IntakeKind) => ({
  ...paintVars(PAINT, COLORS[kind]),
  ...paintVars(CLOTH, "var(--color-bumper)"),
});
