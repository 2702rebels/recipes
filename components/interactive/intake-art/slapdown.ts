import { INTAKE, type IntakePose } from "@/lib/intake";

import type { Layer } from "../illustration/solids";
import { place, type Flat } from "../illustration/space";
import { headFrame, ROLLER, ROLLER_MOTOR } from "./head";
import type { Machine } from "./machine";
import { crossTie, posts, stop } from "./robot";
import { around, belt, motor, pulley, row, tube, type Round } from "./shapes";
import { barrel, crosswise, PAINT, plate, screws, slideTo } from "./studio";

const { pivot, deployed } = INTAKE;
const LENGTH = Math.hypot(deployed.x - pivot.x, deployed.z - pivot.z);
const HALF = 19;
// Depth intervals from the module centerline, with the belt outside the arm.
const ARM: Flat = [134, 147];
const BELT: Flat = [149, 156];
const MOTOR = { x: -226, z: 200 };
const PULLEY = { arm: 38, motor: 13 };
const PULLEYS: readonly Round[] = [
  [pivot.x, pivot.z, PULLEY.arm],
  [MOTOR.x, MOTOR.z, PULLEY.motor],
];
const SIDE = crosswise(0, 0);
/** Centers of the stops that the arm meets when it is deployed and when it is stowed. */
const STOPS = [
  [-93.4, 269.8],
  [-148.7, 369],
] as const;

const arm = (linkDeg: number, [s0, s1]: Flat): Layer[] =>
  tube(crosswise(pivot.x, pivot.z, linkDeg), [-26, LENGTH - 41], HALF, [s0, s1], PAINT, row(62, LENGTH - 104, 25));

const BELT_LAYERS = belt(SIDE, PULLEYS, BELT);

const FRAME: Layer[] = (() => {
  const [far, near] = posts(pivot.x, 354, 25);
  return [
    ...far,
    ...barrel(crosswise(pivot.x, pivot.z), 8, -134, 148, "steel"),
    ...motor(crosswise(MOTOR.x, MOTOR.z), 130),
    ...crossTie(pivot.x, 238),
    ...near,
    ...plate(
      SIDE,
      around([MOTOR.x, MOTOR.z, 20], [-236, 134, 10], [-112, 134, 10], [-112, 226, 10]),
      130,
      134,
      "steel",
      { holes: [around([-172, 158, 13], [-140, 158, 13], [-140, 190, 13])] }
    ),
    ...screws(
      SIDE,
      [
        [-236, 134],
        [-112, 134],
        [-112, 226],
        [-131, 219],
      ],
      134,
      3.6,
      1.6
    ),
    ...plate(SIDE, around([pivot.x, pivot.z, 30], [...STOPS[0], 11], [...STOPS[1], 11]), 130, 133, "steel"),
    ...STOPS.flatMap(([x, z]) => stop(x, z, [133, 147])),
  ];
})();

/** One arm on each side turns about a shaft on the frame. The head is bolted to the arms, so it turns with them. */
export const slapdown = ({ roller, linkDeg, headDeg }: IntakePose): Machine => {
  const axis = crosswise(pivot.x, pivot.z, linkDeg);
  const at = slideTo(roller);
  const head = headFrame(headDeg);
  const [x, , z] = place(axis, [LENGTH * 0.5, 0], 0);
  return {
    back: [{ layers: ROLLER_MOTOR, at }, { layers: arm(linkDeg, [-ARM[1], -ARM[0]]) }],
    frame: FRAME,
    front: [
      { layers: barrel(crosswise(x, z), 9, -ARM[0], ARM[0], PAINT) },
      { layers: head.back, at },
      { layers: ROLLER, at },
      { layers: head.front, at },
      {
        layers: [
          ...arm(linkDeg, ARM),
          ...screws(
            axis,
            [
              [LENGTH - 52, 0],
              [LENGTH - 76, 9],
              [LENGTH - 76, -9],
            ],
            ARM[1],
            4,
            1.6
          ),
        ],
      },
      { layers: BELT_LAYERS },
      {
        layers: [
          ...pulley(axis, PULLEY.arm, BELT[1]),
          ...pulley(crosswise(MOTOR.x, MOTOR.z, (linkDeg * PULLEY.arm) / PULLEY.motor), PULLEY.motor, BELT[1]),
        ],
      },
    ],
  };
};
