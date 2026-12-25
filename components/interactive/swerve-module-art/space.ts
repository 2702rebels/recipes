/** World point or direction. x and y lie on the bench, z points up. */
export type Vec = readonly [number, number, number];
/** Point on the page, in viewBox units. */
export type Flat = readonly [number, number];

export const TAU = 2 * Math.PI;
/** Convert a drawing dimension in degrees to the radians used by the projection. */
export const radians = (degrees: number) => (degrees * TAU) / 360;

/** Translate a point by a displacement in the same frame. */
export const plus = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** Scale a direction to a signed distance. */
export const times = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
/** Displacement from b to a. */
export const minus = (a: Vec, b: Vec): Vec => plus(a, times(b, -1));
/** Dot product, or signed depth along b when b has unit length. */
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Right-handed surface normal before normalization. */
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** Direction of a nonzero vector. */
export const unit = (a: Vec) => times(a, 1 / Math.hypot(...a));

/** Fixed orthographic camera. The azimuth is where the viewer stands, counterclockwise from +x. */
export const CAMERA_AZIMUTH = radians(232);
const ELEVATION = radians(25);
const RISE = Math.sin(ELEVATION);
const REACH = Math.cos(ELEVATION);

export const VIEW_BOX = { width: 600, height: 440 };
const SCALE = 1.6;
const ORIGIN: Flat = [300, 279.5];

export const RIGHT: Vec = [-Math.sin(CAMERA_AZIMUTH), Math.cos(CAMERA_AZIMUTH), 0];
export const FRONT: Vec = [Math.cos(CAMERA_AZIMUTH), Math.sin(CAMERA_AZIMUTH), 0];
/** Unit vector from the scene toward the viewer. */
export const VIEW: Vec = [FRONT[0] * REACH, FRONT[1] * REACH, RISE];

/** Orthographic projection into SVG coordinates, where y increases downward. */
export const project = (p: Vec): Flat => [
  ORIGIN[0] + SCALE * dot(p, RIGHT),
  ORIGIN[1] + SCALE * (dot(p, FRONT) * RISE - p[2] * REACH),
];

/** Right-handed frame of a round part. It turns counterclockwise about w, measured from u. */
export interface Axis {
  o: Vec;
  u: Vec;
  v: Vec;
  w: Vec;
}

/** Vertical axis whose zero height is level with the wheel axle. */
export const upright = (x = 0, y = 0): Axis => ({ o: [x, y, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] });

/** Point at radius r, angle a, and distance s along the axis. */
export const at = ({ o, u, v, w }: Axis, r: number, a: number, s: number): Vec =>
  plus(plus(o, times(w, s)), plus(times(u, r * Math.cos(a)), times(v, r * Math.sin(a))));

/** Point in the axis frame's own rectangular coordinates. */
export const place = ({ o, u, v, w }: Axis, [x, y]: Flat, s: number): Vec =>
  plus(plus(o, times(w, s)), plus(times(u, x), times(v, y)));

/**
 * How an axis sits relative to the camera. `near` is the angle of the ridge facing the viewer, `lean` is how much of
 * the view direction lies across the axis, and `head` is how much lies along it.
 */
export const facing = ({ u, v, w }: Axis) => {
  const x = dot(VIEW, u);
  const y = dot(VIEW, v);
  return { near: Math.atan2(y, x), lean: Math.hypot(x, y), head: dot(VIEW, w) };
};

/** Circular arc about an axis. It projects to an exact elliptical arc. */
export interface Arc {
  axis: Axis;
  r: number;
  s: number;
  from: number;
  to: number;
}

/** Outline made of straight edges and arcs. */
export type Contour = readonly (Vec | Arc)[];

/** Directed arc in radians at distance s along the axis. */
export const arc = (axis: Axis, r: number, s: number, from: number, to: number): Arc => ({ axis, r, s, from, to });
/** Full circular contour perpendicular to the axis at distance s. */
export const circle = (axis: Axis, r: number, s: number): Contour => [arc(axis, r, s, 0, TAU)];

const hundredths = (value: number) => Math.round(value * 100);
const n = (value: number) => String(hundredths(value) / 100);

/** Collects path data with each point written relative to the last, which keeps the page about a third smaller. */
class Pen {
  d = "";
  private x = 0;
  private y = 0;
  private start = [0, 0];

  /** Moves by a `m`, `l`, or arc command that ends at the given point. */
  to(command: string, end: Flat) {
    const [x, y] = end.map(hundredths);
    this.d += `${command}${(x - this.x) / 100} ${(y - this.y) / 100}`;
    this.x = x;
    this.y = y;
    if (command === "m") this.start = [x, y];
  }

  /** Closes the outline. The next point is relative to where this outline began. */
  close() {
    this.d += "z";
    [this.x, this.y] = this.start;
  }
}

const drawArc = (pen: Pen, { axis, r, s, from, to }: Arc) => {
  const { near, head } = facing(axis);
  const major = project(at(axis, r, near + TAU / 4, s));
  const centre = project(at(axis, 0, 0, s));
  const tilt = (Math.atan2(major[1] - centre[1], major[0] - centre[0]) * 360) / TAU;
  const sweep = to > from === head > 0 ? 0 : 1;
  // SVG can't draw a closed ellipse in one arc, so long arcs are cut into two.
  const parts = Math.abs(to - from) > 3 ? 2 : 1;
  const command = `a${n(r * SCALE)} ${n(r * SCALE * Math.abs(head))} ${n(tilt)} 0 ${sweep} `;
  for (let i = 1; i <= parts; i++) pen.to(command, project(at(axis, r, from + ((to - from) * i) / parts, s)));
};

const isArc = (edge: Vec | Arc): edge is Arc => "axis" in edge;

/** SVG path data for a set of outlines. Open outlines are for line work. */
export const pathOf = (contours: readonly Contour[], open = false) => {
  const pen = new Pen();
  for (const contour of contours) {
    contour.forEach((edge, i) => {
      pen.to(i ? "l" : "m", project(isArc(edge) ? at(edge.axis, edge.r, edge.from, edge.s) : edge));
      if (isArc(edge)) drawArc(pen, edge);
    });
    if (!open) pen.close();
  }
  return pen.d;
};
