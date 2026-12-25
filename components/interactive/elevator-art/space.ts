import { cameraAt, radians, type Vec } from "../illustration/space";

/** Meters to drawing units. Every travel and the drum radius use it, so the machine stays to scale. */
export const PER_METER = 204;

export const VIEW_BOX = { width: 265, height: 400 };

// The viewer stands a little to the left and slightly above. x points right, and y points out of the frame toward them.
const CAMERA = cameraAt({
  azimuth: radians(113),
  elevation: radians(14),
  scale: 0.985,
  origin: [129.5, 366.5],
  mirrored: true,
});
export const { view: VIEW, project, facing, move } = CAMERA;

/** Transform that raises a group by a height in drawing units. Lifts are pure translations on the page. */
export const lift = (height: number) => move([0, 0, height]);

/** Coordinates on a plane that faces the front. Local x runs right and local y runs down. */
export const frontPlane = (at: Vec) => CAMERA.plane(at, [1, 0, 0], [0, 0, -1]);

/** Coordinates on a plane that faces left. Local x runs toward the viewer and local y runs down. */
export const leftPlane = (at: Vec) => CAMERA.plane(at, [0, 1, 0], [0, 0, -1]);

/** Path data through world points. */
export const line = (points: readonly Vec[], open = true) => CAMERA.pathOf([points], open);
