import { exceedsGap, INTAKE, type IntakePose } from "@/lib/intake";

import type { Layer } from "../illustration/solids";
import { mix } from "../illustration/materials";
import { hull } from "../illustration/outlines";
import { trace, type Flat, type Vec } from "../illustration/space";
import { HALF as ROLLER_HALF } from "./head";
import { floorMark } from "./robot";
import { pathOf, project, VIEW_BOX } from "./studio";

/* The space limit: an upright sheet parallel to the bumper face. It is only a reference, so the roller can pass it. */

const TOP = 610;
/** The sheet's near edge sits just outside the roller's end plate. */
const HALF = 135;
const PAGE = `M0 0H${VIEW_BOX.width}V${VIEW_BOX.height}H0Z`;

const colorOf = (over: boolean) => (over ? "var(--color-plot-danger-line)" : "var(--color-plot-muted)");
const veil = (over: boolean) => ({
  key: over ? "limit-over" : "limit",
  stops: [
    [0, over ? 20 : 15],
    [0.6, over ? 13 : 9],
    [1, 0],
  ].map(([offset, percent]) => ({
    offset,
    color: mix(colorOf(over), percent, "transparent"),
  })),
});

/** Outline on the page of the part of the roller beyond the limit. It is nearer the viewer than the sheet. */
const beyond = ({ roller: { x, z } }: IntakePose, limit: number) => {
  const reach = Math.acos(Math.max(-1, Math.min(1, (limit - x) / INTAKE.radius)));
  const section = Array.from({ length: 33 }, (_, i): Flat => {
    const a = reach * (i / 16 - 1);
    return [x + INTAKE.radius * Math.cos(a), z + INTAKE.radius * Math.sin(a)];
  });
  return trace(hull([-ROLLER_HALF, ROLLER_HALF].flatMap((s) => section.map(([px, pz]) => project([px, -s, pz])))));
};

/** Length of a dash, and the distance from one dash to the next. */
const DASH = { length: 14, pitch: 22 };

/** Reference sheet at the end of the free space. It turns red when the roller reaches past it. */
export const limitFor = (pose: IntakePose, gapMm: number) => {
  const x = INTAKE.bumper.front + gapMm;
  const over = exceedsGap(pose.reachMm, gapMm);
  const color = colorOf(over);
  const corner = (s: number, z: number): Vec => [x, -s, z];
  const outside = over ? beyond(pose, x) : undefined;
  const clip = outside && PAGE + outside;
  const edge = (s: number) =>
    pathOf(
      Array.from({ length: Math.floor(TOP / DASH.pitch) }, (_, i) => [
        corner(s, i * DASH.pitch),
        corner(s, i * DASH.pitch + DASH.length),
      ]),
      true
    );
  const layers: Layer[] = [
    {
      d: pathOf([[corner(HALF, 0), corner(-HALF, 0), corner(-HALF, TOP), corner(HALF, TOP)]]),
      fill: { ramp: veil(over), from: project(corner(0, 0)), to: project(corner(0, TOP)) },
      clip,
    },
    { d: floorMark(x, -HALF, 1.4), fill: color },
    { d: edge(-HALF), stroke: color, width: 1, opacity: 0.65, clip },
    { d: edge(HALF), stroke: color, width: 1.2 },
    ...(outside ? [{ d: outside, stroke: color, width: 1.5 }] : []),
  ];
  return { over, layers };
};

/** Ramps of the sheet in both colors. */
export const LIMIT_RAMPS = [false, true].map((over) => ({ fill: veil(over) }));
