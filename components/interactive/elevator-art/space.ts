import { radians, type Flat, type Vec } from "../swerve-module-art/space";

/** Meters to drawing units. Every travel and the drum radius use it, so the machine stays to scale. */
export const PER_METER = 204;

export const VIEW_BOX = { width: 265, height: 400 };
const SCALE = 0.985;
const ORIGIN: Flat = [129.5, 366.5];

// The viewer stands a little to the left and slightly above. Height stays vertical on the page, so lifts are pure translations.
const AZIMUTH = radians(23);
const ELEVATION = radians(14);
const SIDE = Math.sin(AZIMUTH);
const FACE = Math.cos(AZIMUTH);
const RISE = Math.sin(ELEVATION);
const REACH = Math.cos(ELEVATION);

/** Unit vector toward the viewer. x points right, y points out of the frame toward the viewer, z points up. */
export const VIEW: Vec = [-SIDE * REACH, FACE * REACH, RISE];

const round = (value: number) => Math.round(value * 100) / 100;

/** Orthographic projection into viewBox units. */
export const project = ([x, y, z]: Vec): Flat => [
  ORIGIN[0] + SCALE * (x * FACE + y * SIDE),
  ORIGIN[1] + SCALE * ((y * FACE - x * SIDE) * RISE - z * REACH),
];

/** Transform that raises a group by a height in drawing units. */
export const lift = (height: number) => `translate(0 ${round(-height * REACH * SCALE)})`;

/** Transform that moves a part built at the origin to a point. */
export const shift = (to: Vec) => {
  const [x, y] = project(to);
  return `translate(${round(x - ORIGIN[0])} ${round(y - ORIGIN[1])})`;
};

const matrix = (a: number, b: number, c: number, d: number, at: Vec) =>
  `matrix(${[a, b, c, d].map((k) => Math.round(k * SCALE * 1e4) / 1e4).join(" ")} ${project(at).map(round).join(" ")})`;

/** Coordinates on a plane that faces the front. Local x runs right and local y runs down. */
export const frontPlane = (at: Vec) => matrix(FACE, -SIDE * RISE, 0, REACH, at);

/** Coordinates on a plane that faces left. Local x runs toward the viewer and local y runs down. */
export const leftPlane = (at: Vec) => matrix(SIDE, FACE * RISE, 0, REACH, at);

/** Path data through points on the page. Relative steps keep the markup about a third smaller. */
export const trace = (points: readonly Flat[], open = false) => {
  const cents = points.map(([x, y]) => [Math.round(x * 100), Math.round(y * 100)]);
  const steps = cents.slice(1).map(([x, y], i) => `${(x - cents[i][0]) / 100} ${(y - cents[i][1]) / 100}`);
  return `M${cents[0][0] / 100} ${cents[0][1] / 100}l${steps.join(" ")}${open ? "" : "z"}`.replaceAll(" -", "-");
};

/** Path data through world points. */
export const line = (points: readonly Vec[], open = true) => trace(points.map(project), open);
