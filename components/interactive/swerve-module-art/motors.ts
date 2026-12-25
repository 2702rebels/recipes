import { EDGE, GLINT, tone, type Finish } from "../illustration/materials";
import { rounded, stripe, type Tooth } from "../illustration/outlines";
import type { Layer } from "../illustration/solids";
import { arc, at, circle, polar, radians, spread, TAU, type Axis, type Contour } from "../illustration/space";
import { DRIVE_MOTOR, hatch, STEER_MOTOR, Z } from "./layout";
import { box, cutFace, cuts } from "./stand";
import { barrel, bore, CAMERA_AZIMUTH, lathe, lines, pathOf, ring, screws, toothed, turning } from "./studio";

/* Two finned motors on the bridge. The drive motor's can is cut open to show its rotor. */

interface Can {
  axis: Axis;
  r: number;
  fins: number;
  /** Height of the top of the fins, where the cap starts. */
  top: number;
}
const DRIVE_CAN: Can = { axis: DRIVE_MOTOR, r: 25, fins: 44, top: 151 };
const STEER_CAN: Can = { axis: STEER_MOTOR, r: 19.5, fins: 36, top: 145 };
const CAN_CUT = radians(62);
const FOOT = Z.bridgeTop + 4;

const foot = ({ axis, r }: Can): Layer[] =>
  lathe(
    axis,
    [
      [Z.bridgeTop, r],
      [FOOT - 0.8, r],
      [FOOT, r - 0.8],
    ],
    "aluminum"
  );

const finned = ({ axis, r, fins, top }: Can, keep?: (fin: number) => boolean): Layer[] => {
  const pitch = TAU / fins;
  const fin: Tooth = [
    [r - 2.6, 0.27 * pitch],
    [r, 0.2 * pitch],
  ];
  return toothed(axis, { count: fins, tooth: fin, phase: CAMERA_AZIMUTH }, FOOT, top, "anodized", keep).layers;
};

const cap = ({ axis, r, top }: Can): Layer[] => {
  const front = (radius: number, s: number): Contour => [
    arc(axis, radius, s, CAMERA_AZIMUTH - TAU / 4, CAMERA_AZIMUTH + TAU / 4),
  ];
  return [
    ...lathe(
      axis,
      [
        [top, r],
        [top + 4, r],
        [top + 7, r - 3],
        [top + 7, r * 0.42],
        [top + 9, r * 0.42],
      ],
      "anodized"
    ),
    lines([front(r - 0.2, top + 4.2), front(r * 0.42 - 0.3, top + 9)], GLINT, 0.45, 0.4),
    lines([front(r - 0.1, top + 1.2)], EDGE, 0.4, 0.8),
    turning(axis, [r * 0.55, r * 0.72], top + 7, 0.7),
    ...screws(
      axis,
      spread(6, 20).map((a) => polar(r * 0.72, a)),
      top + 7,
      1.7,
      1
    ),
  ];
};

/** Fixed steering motor housing, behind its rotating shaft end. */
export const steerMotor = (): Layer[] => [
  ...foot(STEER_CAN),
  ...barrel(STEER_MOTOR, STEER_CAN.r - 2.6, FOOT, STEER_CAN.top, "anodized", STEER_CAN.r - 2.6, "root"),
  ...finned(STEER_CAN),
  ...cap(STEER_CAN),
];

/** Behind the rotor: the motor's foot and the dark inside of the can. */
export const driveMotorBack = (): Layer[] => {
  const { r, top } = DRIVE_CAN;
  return [
    ...foot(DRIVE_CAN),
    ...ring(DRIVE_MOTOR, 0, r - 2, FOOT, "aluminum", 1, 0.6),
    ...bore(DRIVE_MOTOR, 22.4, FOOT, top, "cavity"),
  ];
};

const ROTOR = { r: 12.6, bottom: FOOT + 3, top: DRIVE_CAN.top - 1.5, poles: 14 };
const POLE = TAU / ROTOR.poles;
const MAGNET: Tooth = [
  [ROTOR.r - 0.5, 0.46 * POLE],
  [ROTOR.r, 0.41 * POLE],
];
/** The painted magnet shows in the cutaway both before and after three quarters of a turn. */
const MARKED_MAGNET = radians(187);

/** Drive rotor in the cutaway, with its physical angle in radians. */
export const rotor = (turn: number): Layer[] => {
  const [low, high] = [ROTOR.bottom + 4, ROTOR.top - 4];
  const magnets = (metal: Finish, keep: (magnet: number) => boolean) =>
    toothed(DRIVE_MOTOR, { count: ROTOR.poles, tooth: MAGNET, phase: MARKED_MAGNET + turn }, low, high, metal, keep);
  const poles = [
    magnets("aluminum", (i) => i > 0 && i % 2 === 0),
    magnets("anodized", (i) => i % 2 === 1),
    magnets("amber", (i) => i === 0),
  ];
  const sleeve = (s0: number, s1: number) => barrel(DRIVE_MOTOR, ROTOR.r + 0.3, s0, s1, "steel");
  return [
    ...barrel(DRIVE_MOTOR, 5, FOOT, ROTOR.bottom, "steel"),
    ...barrel(DRIVE_MOTOR, ROTOR.r - 0.5, ROTOR.bottom, ROTOR.top, "cavity"),
    ...poles.flatMap(({ under }) => under),
    ...poles.flatMap(({ tips }) => tips),
    ...sleeve(ROTOR.bottom, low),
    ...sleeve(high, ROTOR.top),
    ...ring(DRIVE_MOTOR, 5, ROTOR.r + 0.3, ROTOR.top, "steel"),
  ];
};

const radial = (angle: number) => [Math.cos(angle), Math.sin(angle), 0] as const;
const across = ({ angle, opens }: { angle: number; opens: number }) =>
  [-opens * Math.sin(angle), opens * Math.cos(angle), 0] as const;

/** In front of the rotor: the cut faces of the can and windings, the remaining fins, and the cap. */
export const driveMotorFront = (): Layer[] => {
  const { axis, r, top, fins } = DRIVE_CAN;
  const [low, high] = [FOOT + 7, top - 6];
  const windings = [
    [FOOT + 1, low - 0.6],
    [high + 0.6, top - 1],
  ];
  return [
    ...cuts(CAN_CUT).flatMap((side) => [
      cutFace(axis, side, box(14, 22.4, FOOT, top), "cavity"),
      cutFace(axis, side, box(14, 21.6, low, high), "steel"),
      lines(
        Array.from({ length: 13 }, (_, i): Contour => {
          const s = low + ((high - low) * (i + 1)) / 14;
          return [at(axis, 14, side.angle, s), at(axis, 21.6, side.angle, s)];
        }),
        EDGE,
        0.3,
        0.75
      ),
      ...windings.map(([s0, s1]) => cutFace(axis, side, rounded(box(14.6, 21, s0, s1), 1.8, 4), "anodized", 1.4)),
      {
        d: pathOf(
          windings.flatMap(([s0, s1]) =>
            [0, 1, 2].flatMap((row) =>
              [0, 1, 2, 3].map((column) => {
                const [r0, s] = [15.6 + column * 1.5, s0 + 1 + ((s1 - s0 - 2) * row) / 2];
                const spot: Axis = {
                  o: at(axis, r0, side.angle, s),
                  u: axis.w,
                  v: radial(side.angle),
                  w: across(side),
                };
                return circle(spot, 0.6, 0);
              })
            )
          )
        ),
        fill: tone("aluminum", 0.7),
      },
      cutFace(axis, side, box(22.4, r - 1, FOOT, top), "aluminum"),
      lines(hatch(axis, side.angle, 22.4, r - 1, FOOT, top, 1.6), EDGE, 0.25, 0.6),
    ]),
    ...finned(DRIVE_CAN, (i) => Math.cos((i * TAU) / fins) < Math.cos(CAN_CUT)),
    ...cap(DRIVE_CAN),
  ];
};

const shaftEnd = ({ axis, r, top }: Can, turn: number, paint: Finish): Layer[] => [
  ...lathe(
    axis,
    [
      [top + 9, r * 0.27],
      [top + 11, r * 0.27],
    ],
    "steel"
  ),
  { d: pathOf([stripe(axis, 0, r * 0.27, top + 11, MARKED_MAGNET + turn, 0.9)]), fill: tone(paint, 0.56) },
];

/** Rotor shaft ends on top of both motors. Their paint marks show how far each rotor has turned. */
export const shaftEnds = (driveTurn: number, steerTurn: number): Layer[] => [
  ...shaftEnd(STEER_CAN, steerTurn, "blue"),
  ...shaftEnd(DRIVE_CAN, driveTurn, "amber"),
];
