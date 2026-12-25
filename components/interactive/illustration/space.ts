/** World point or direction. x and y are level, z points up. */
export type Vec = readonly [number, number, number];
/** Point on the page in viewBox units, or a point in a part's own plane. */
export type Flat = readonly [number, number];

export const TAU = 2 * Math.PI;
/** Convert a drawing dimension in degrees to radians. */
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

export const UP: Vec = [0, 0, 1];

/** Right-handed frame of a round part. It turns counterclockwise about w, measured from u. */
export interface Axis {
  o: Vec;
  u: Vec;
  v: Vec;
  w: Vec;
}

/** Vertical axis that starts at height zero. */
export const upright = (x = 0, y = 0): Axis => ({ o: [x, y, 0], u: [1, 0, 0], v: [0, 1, 0], w: UP });

/** Point at radius r, angle a, and distance s along the axis. */
export const at = ({ o, u, v, w }: Axis, r: number, a: number, s: number): Vec =>
  plus(plus(o, times(w, s)), plus(times(u, r * Math.cos(a)), times(v, r * Math.sin(a))));

/** Point in the axis frame's own rectangular coordinates. */
export const place = ({ o, u, v, w }: Axis, [x, y]: Flat, s: number): Vec =>
  plus(plus(o, times(w, s)), plus(times(u, x), times(v, y)));

/** Parallel axis offset in the part's local plane. */
export const shift = (axis: Axis, x: number, y: number): Axis => ({ ...axis, o: place(axis, [x, y], 0) });

/** Point in a part's local plane, measured counterclockwise from its first axis. */
export const polar = (r: number, degrees: number): Flat => [
  r * Math.cos(radians(degrees)),
  r * Math.sin(radians(degrees)),
];

/** Evenly spaced angles around a circle, in degrees. */
export const spread = (count: number, start = 0) => Array.from({ length: count }, (_, i) => start + (i * 360) / count);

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

const isArc = (edge: Vec | Arc): edge is Arc => "axis" in edge;

const hundredths = (value: number) => Math.round(value * 100);
const n = (value: number) => String(hundredths(value) / 100);

/** Collects path data. Steps are relative, which keeps the page about a third smaller. */
class Pen {
  private d = "";
  private last = "";
  private x = 0;
  private y = 0;
  private start = [0, 0];

  /** Begins an outline. The first one is absolute, so finished paths can be joined end to end. */
  move(to: Flat) {
    this.step(this.d ? "m" : "M", to);
    this.start = [this.x, this.y];
  }

  /** Draws a line or an arc to a point. Straight edges in a row share one command letter. */
  step(command: string, to: Flat) {
    const [x, y] = to.map(hundredths);
    this.d += `${command === "l" && this.last === "l" ? " " : command}${(x - this.x) / 100} ${(y - this.y) / 100}`;
    this.last = command;
    this.x = x;
    this.y = y;
  }

  /** Closes the outline. The next one is relative to where this one began. */
  close() {
    this.d += "z";
    this.last = "z";
    [this.x, this.y] = this.start;
  }

  finish() {
    return this.d.replaceAll(" -", "-");
  }
}

/** Path data through points that are already on the page. */
export const trace = (points: readonly Flat[], open = false) => {
  const pen = new Pen();
  points.forEach((point, i) => (i ? pen.step("l", point) : pen.move(point)));
  if (!open) pen.close();
  return pen.finish();
};

/** Path data for a disc that is already on the page. */
export const disc = ([x, y]: Flat, r: number) =>
  `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

interface CameraOptions {
  /** Where the viewer stands, in radians from +x toward +y. */
  azimuth: number;
  /** How far the viewer looks down, in radians. */
  elevation: number;
  /** ViewBox units per world unit. */
  scale: number;
  /** Where the world's origin lands in the viewBox. */
  origin: Flat;
  /** Draws +y toward the viewer when +x points right, so the world is left-handed on the page. */
  mirrored?: boolean;
}

/** Fixed orthographic camera. */
export const cameraAt = ({ azimuth, elevation, scale, origin, mirrored = false }: CameraOptions) => {
  const [rise, reach] = [Math.sin(elevation), Math.cos(elevation)];
  const front: Vec = [Math.cos(azimuth), Math.sin(azimuth), 0];
  const right: Vec = mirrored ? [front[1], -front[0], 0] : [-front[1], front[0], 0];
  /** Unit vector from the scene toward the viewer. */
  const view: Vec = [front[0] * reach, front[1] * reach, rise];
  const up: Vec = [-front[0] * rise, -front[1] * rise, reach];

  /** Page displacement of a world displacement, where page y increases downward. */
  const flatten = (v: Vec): Flat => [scale * dot(v, right), scale * (dot(v, front) * rise - v[2] * reach)];
  const project = (p: Vec): Flat => {
    const [x, y] = flatten(p);
    return [origin[0] + x, origin[1] + y];
  };

  /**
   * How an axis sits relative to the camera. `near` is the angle of the ridge facing the viewer, `lean` is how much of
   * the view direction lies across the axis, and `head` is how much lies along it.
   */
  const facing = ({ u, v, w }: Axis) => {
    const [x, y] = [dot(view, u), dot(view, v)];
    return { near: Math.atan2(y, x), lean: Math.hypot(x, y), head: dot(view, w) };
  };

  const drawArc = (pen: Pen, { axis, r, s, from, to }: Arc) => {
    const { near, head } = facing(axis);
    const major = project(at(axis, r, near + TAU / 4, s));
    const centre = project(at(axis, 0, 0, s));
    const tilt = (Math.atan2(major[1] - centre[1], major[0] - centre[0]) * 360) / TAU;
    const sweep = (to > from === head > 0) !== mirrored ? 0 : 1;
    // SVG can't draw a closed ellipse in one arc, so long arcs are cut into two.
    const parts = Math.abs(to - from) > 3 ? 2 : 1;
    const command = `a${n(r * scale)} ${n(r * scale * Math.abs(head))} ${n(tilt)} 0 ${sweep} `;
    for (let i = 1; i <= parts; i++) pen.step(command, project(at(axis, r, from + ((to - from) * i) / parts, s)));
  };

  /** SVG path data for a set of outlines. Open outlines are for line work. */
  const pathOf = (contours: readonly Contour[], open = false) => {
    const pen = new Pen();
    for (const contour of contours) {
      contour.forEach((edge, i) => {
        const point = project(isArc(edge) ? at(edge.axis, edge.r, edge.from, edge.s) : edge);
        if (i) pen.step("l", point);
        else pen.move(point);
        if (isArc(edge)) drawArc(pen, edge);
      });
      if (!open) pen.close();
    }
    return pen.finish();
  };

  const round = (value: number, places: number) => Math.round(value * places) / places;

  /** Transform that moves a drawn part by a world displacement. */
  const move = (by: Vec) =>
    `translate(${flatten(by)
      .map((v) => round(v, 100))
      .join(" ")})`;

  /** Transform from coordinates on a flat face to the page. `x` and `y` are the face's own unit directions. */
  const plane = (o: Vec, x: Vec, y: Vec) =>
    `matrix(${[...flatten(x), ...flatten(y)].map((v) => round(v, 1e4)).join(" ")} ${project(o)
      .map((v) => round(v, 100))
      .join(" ")})`;

  return { front, right, up, view, project, facing, pathOf, move, plane };
};

/** Fixed camera made by {@link cameraAt}. */
export type Camera = ReturnType<typeof cameraAt>;
