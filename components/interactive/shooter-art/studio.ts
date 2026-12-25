import { initialShot } from "@/lib/shooter";

import { solidsFor } from "../illustration/solids";
import { cameraAt, polar, radians, type Axis, type Flat } from "../illustration/space";
import type { Layout } from "./motion";

/*
 * World units are millimeters. The ball leaves along +x and z points up. The release point is the origin. The depth s
 * points across the shooter toward the viewer and is zero in the middle of the ball.
 */

export const VIEW_BOX: Record<Layout, readonly [x: number, y: number, width: number, height: number]> = {
  hood: [0, 146, 600, 468],
  dual: [0, 0, 600, 614],
};

const CAMERA = cameraAt({ azimuth: radians(-109), elevation: radians(13), scale: 1.12, origin: [256, 290] });
export const { pathOf, plane, project, facing } = CAMERA;

export const { across, shaded, brushed, lines, ring, barrel, bore, lathe, openings, plate, screws, shadow } =
  solidsFor(CAMERA);

/** Axis across the shooter through a point in the side view, turned counterclockwise by an angle in degrees. */
export const crosswise = ([x, z]: Flat, degrees = 0): Axis => {
  const [c, s] = polar(1, degrees);
  return { o: [x, 0, z], u: [c, 0, s], v: [-s, 0, c], w: [0, -1, 0] };
};

export const BALL = initialShot.ball / 2;
/** Distance from the ball's center to each contact. The drawing squeezes the ball a little on each side. */
export const CONTACT = BALL - 4;

/** Center of a wheel below the release point, or above it when `side` is 1. */
export const hubAt = (mm: number, side: 1 | -1): Flat => [0, side * (CONTACT + mm / 2)];
