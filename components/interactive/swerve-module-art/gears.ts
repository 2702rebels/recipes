import { edgeOf, GLINT, INK, tone, type Finish } from "../illustration/materials";
import { kidney, polygon, spurTooth, stripe } from "../illustration/outlines";
import { crest, type Layer } from "../illustration/solids";
import {
  circle,
  dot,
  place,
  plus,
  polar,
  radians,
  spread,
  TAU,
  times,
  UP,
  upright,
  type Axis,
  type Flat,
} from "../illustration/space";
import { bevel, type Cone } from "./bevel";
import {
  BEVEL_GEAR,
  BEVEL_MODULE,
  BEVEL_PINION,
  CENTER,
  DRIVE_ANGLE,
  DRIVE_GEAR,
  DRIVE_MOTOR,
  DRIVE_PINION,
  SPUR_MODULE,
  STEER_ANGLE,
  STEER_GEAR,
  STEER_MOTOR,
  STEER_PINION,
  TRANSFER,
  Z,
} from "./layout";
import {
  barrel,
  bore,
  brushed,
  CAMERA_AZIMUTH,
  fall,
  lathe,
  lit,
  openings,
  pathOf,
  plate,
  RIGHT,
  ring,
  screws,
  shadow,
  toothed,
  turning,
  VIEW,
} from "./studio";

/* The gear train: two spur pairs above the deck, a 1:1 pair over the tire, and the bevel pair beside the wheel. */

/** Openings between the hub and the rim of a large gear. */
interface Windows {
  r0: number;
  r1: number;
  half: number;
  count: number;
}

interface Spur {
  count: number;
  /** Inner radius of the raised rim, for gears large enough to have one. */
  rim?: number;
  windows?: Windows;
  /** Painted teeth, counted from the tooth that starts closest to the viewer. */
  marks?: readonly number[];
}

const DRIVEN: Spur = { count: DRIVE_GEAR, rim: 38.5, windows: { r0: 16, r1: 34.5, half: radians(24), count: 5 } };
/** The steering gear also has two marks half a turn from the first, so a mark faces the viewer at any angle. */
const STEERED: Spur = {
  count: STEER_GEAR,
  rim: 53.5,
  windows: { r0: 37, r1: 49.5, half: radians(19.5), count: 6 },
  marks: [0, STEER_GEAR / 2 - 1, STEER_GEAR / 2 + 1],
};

const WIDTH = Z.ringTop - Z.ring;

/** Tooth that points closest to an angle on a gear that starts at `phase`. */
const toothAt = (angle: number, count: number, phase: number) =>
  ((Math.round(((angle - phase) / TAU) * count) % count) + count) % count;

/** Spur gear with its lower face at s0 and white paint on its marked teeth. */
const spurGear = (
  axis: Axis,
  { count, rim, windows, marks = [0] }: Spur,
  start: number,
  turn: number,
  s0: number,
  finish: Finish
): Layer[] => {
  const s1 = s0 + WIDTH;
  const phase = start + turn;
  const tooth = spurTooth(count, SPUR_MODULE);
  const [root, tip] = [tooth[0][0], tooth[tooth.length - 1][0]];
  const { layers, low, high } = toothed(axis, { count, tooth, phase }, s0, s1, finish);
  const holes = windows
    ? spread(windows.count).map((a) => kidney(windows.r0, windows.r1, radians(a) + phase, windows.half, 2.6))
    : [];
  const shine = (dim: number, metal: Finish) => {
    const middle = plus(axis.o, times(UP, s1));
    return brushed(metal, plus(middle, times(RIGHT, -tip)), plus(middle, times(RIGHT, tip)), dim);
  };
  const points = 2 * tooth.length;
  const paint = marks.flatMap((offset) => {
    const mark = (toothAt(CAMERA_AZIMUTH, count, start) + offset) % count;
    const angle = phase + (mark * TAU) / count;
    return [
      stripe(axis, rim ? rim + 1.2 : root * 0.6, root + 0.1, s1, angle, 1.25),
      high.slice(mark * points, (mark + 1) * points),
      ...(Math.cos(angle - CAMERA_AZIMUTH) > 0 ? [crest(low, high, count, mark)] : []),
    ];
  });
  return [
    ...openings(axis, holes, s0, s1, "steel"),
    ...barrel(axis, root - 0.3, s0, s1, "cavity"),
    ...layers,
    ...(rim
      ? [
          {
            d: pathOf([circle(axis, rim + 0.2, s1), ...holes.map((hole) => hole.map((p) => place(axis, p, s1)))]),
            fill: shine(0.86, "steel"),
            stroke: edgeOf("steel"),
            width: 0.4,
            hollow: true,
          },
        ]
      : []),
    {
      d: pathOf(rim ? [high, circle(axis, rim, s1)] : [high]),
      fill: shine(1, finish),
      stroke: edgeOf(finish),
      width: 0.45,
      hollow: true,
    },
    turning(axis, rim ? [rim + 1.2, root - 1.2] : [root - 1.2], s1),
    { d: pathOf(paint), fill: GLINT, stroke: edgeOf(finish), width: 0.25 },
  ];
};

/** Turns a pinion so that one of its gaps takes the large gear's tooth when that gear is at zero. */
const meshed = (pinion: number, gear: number, degrees: number) =>
  radians(degrees) + TAU / 2 - (TAU / 2 - gear * radians(degrees)) / pinion;

const hexShaft = (axis: Axis, turn: number, s0: number, s1: number) =>
  plate(axis, polygon(6, 5.77, turn), s0, s1, "amber", { chamfer: 0.6 });

/** Steering pinion and fork gear. Azimuth is in radians and the motor position is in turns. */
export const steerGears = (azimuth: number, steerTurns: number): Layer[] => {
  const [x, y] = fall([0, 0, Z.drive], Z.ringTop);
  return [
    ...spurGear(
      STEER_MOTOR,
      { count: STEER_PINION },
      meshed(STEER_PINION, STEER_GEAR, STEER_ANGLE),
      -TAU * steerTurns,
      Z.ring,
      "blue"
    ),
    ...lathe(
      STEER_MOTOR,
      [
        [Z.ringTop, 6.4],
        [Z.ringTop + 3, 6.4],
        [Z.ringTop + 3, 3.4],
        [Z.bridge, 3.4],
      ],
      "steel"
    ),
    ...spurGear(CENTER, STEERED, 0, azimuth, Z.ring, "blue"),
    shadow([circle(upright(x, y), 47, Z.ringTop)], [circle(CENTER, 57.5, Z.ringTop)], 0.4),
    ...lathe(
      CENTER,
      [
        [Z.ringTop, 31],
        [Z.ringTop + 2.4, 31],
        [Z.ringTop + 2.4, 14],
        [Z.ringTop + 4.4, 14],
        [Z.ringTop + 4.4, 9.5],
      ],
      "aluminum"
    ),
    ...screws(
      CENTER,
      spread(6, (azimuth * 360) / TAU + 30).map((a) => polar(25, a)),
      Z.ringTop + 2.4
    ),
  ];
};

/** Upper drive pair. The central shaft angle is in radians and the motor position is in turns. */
export const driveGears = (shaft: number, driveTurns: number): Layer[] => {
  const end = Z.driveTop + 8.6;
  return [
    ...hexShaft(CENTER, shaft, Z.ringTop + 4.4, Z.drive),
    ...spurGear(
      DRIVE_MOTOR,
      { count: DRIVE_PINION },
      meshed(DRIVE_PINION, DRIVE_GEAR, DRIVE_ANGLE),
      -TAU * driveTurns,
      Z.drive,
      "amber"
    ),
    ...lathe(
      DRIVE_MOTOR,
      [
        [Z.driveTop, 7.6],
        [Z.driveTop + 3, 7.6],
        [Z.driveTop + 3, 4.4],
        [Z.bridge, 4.4],
      ],
      "steel"
    ),
    ...spurGear(CENTER, DRIVEN, 0, shaft, Z.drive, "amber"),
    ...lathe(
      CENTER,
      [
        [Z.driveTop, 12],
        [Z.driveTop + 2, 12],
        [Z.driveTop + 2, 9],
        [Z.driveTop + 3.4, 9],
      ],
      "aluminum"
    ),
    ...hexShaft(CENTER, shaft, Z.driveTop + 3.4, end),
    { d: pathOf([stripe(CENTER, 0, 4.8, end, shaft + CAMERA_AZIMUTH, 0.9)]), fill: INK },
  ];
};

/** The 1:1 pair under the fork's crown, listed as the gear on the steering axis and the gear beside the wheel. */
export const transferGears = (side: Axis, shaft: number, sideTurn: number): [Layer[], Layer[]] => {
  const boss = (axis: Axis) => barrel(axis, 10.5, Z.transferTop, Z.crown, "aluminum");
  return [
    [...spurGear(CENTER, { count: TRANSFER }, 0, shaft, Z.transfer, "amber"), ...boss(CENTER)],
    [
      // Half a tooth of phase, so a gap takes the other gear's tooth.
      ...spurGear(side, { count: TRANSFER }, TAU / 2 / TRANSFER, sideTurn, Z.transfer, "amber"),
      ...boss(side),
    ],
  ];
};

const DRIVER: Cone = {
  count: BEVEL_PINION,
  module: BEVEL_MODULE,
  distance: (BEVEL_GEAR * BEVEL_MODULE) / 2,
  face: 0.34,
};
const FOLLOWER: Cone = {
  count: BEVEL_GEAR,
  module: BEVEL_MODULE,
  distance: (BEVEL_PINION * BEVEL_MODULE) / 2,
  face: 0.34,
};

/** The shaft beside the wheel: the small bevel gear at its lower end, its hub, and the hex up to the 1:1 pair. */
export const sideShaft = (side: Axis, turn: number): Layer[] => {
  const { layers, heel } = bevel(side, DRIVER, turn, "amber");
  return [
    ...barrel(side, 7, 19, 29, "cavity", 11),
    ...layers,
    { d: pathOf([heel]), fill: lit("amber", UP, 0.95), stroke: edgeOf("amber"), width: 0.4 },
    ...lathe(
      side,
      [
        [29.5, 8.6],
        [34, 8.6],
        [34.8, 7.8],
      ],
      "amber"
    ),
    ...hexShaft(side, turn, 34.8, Z.transfer),
  ];
};

/** Angle of the paint mark across the wheel and its gear. At zero roll it points at the floor, clear of the fork. */
export const WHEEL_MARK = radians(180);

/** Hub of the large bevel gear: its radius, and its distance from the side shaft where the teeth start. */
export const HUB = { r: 9, front: 7.5 };

/** The large bevel gear, bolted to the wheel. Its axis is the axle, starting where the axle meets the side shaft. */
export const wheelGear = (axle: Axis, roll: number): Layer[] => {
  // Half a tooth of phase, so a gap takes the side shaft's tooth.
  const phase = roll + TAU / 2 / BEVEL_GEAR;
  const { layers, toe, heel, ends, back, root } = bevel(axle, FOLLOWER, phase, "amber");
  const body = [...barrel(axle, root, back, 17.5, "steel", 26), ...ends];
  if (dot(VIEW, axle.w) > 0) return [...layers, ...body, ...ring(axle, 0, 26, 17.5, "steel")];
  const floor = 11.6;
  const lip = (1 - FOLLOWER.face) * back;
  const paint = { fill: GLINT, stroke: edgeOf("amber"), width: 0.3 };
  return [
    ...body,
    ...ring(axle, 0, 17, floor, "steel", -1),
    ...bore(axle, 17, lip, floor, "steel"),
    turning(axle, [15.8], floor),
    { d: pathOf([stripe(axle, 9.6, 16.9, floor, WHEEL_MARK + roll, 1.2)]), ...paint },
    ...screws(
      axle,
      spread(6, (roll * 360) / TAU + 30).map((a): Flat => polar(13, a)),
      floor,
      1.8,
      1.3
    ),
    ...barrel(axle, HUB.r, HUB.front, floor, "steel"),
    ...layers,
    {
      d: pathOf([toe, circle(axle, 17, lip)]),
      fill: tone("amber", 0.42),
      stroke: edgeOf("amber"),
      width: 0.35,
      hollow: true,
    },
    { d: pathOf([crest(toe, heel, BEVEL_GEAR, toothAt(WHEEL_MARK + roll, BEVEL_GEAR, phase))]), ...paint },
  ];
};
