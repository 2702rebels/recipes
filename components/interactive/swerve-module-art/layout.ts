import { MODULE_GEARS } from "@/lib/swerve-module";

import { at, polar, upright, type Axis, type Contour } from "../illustration/space";

/*
 * Where things are. One unit is a twentieth of an inch, so the wheel is 4 in across and the hex shaft is 1/2 in.
 * The steering axis is the z axis, and the wheel's center is the origin.
 */

export const [DRIVE_PINION, DRIVE_GEAR] = MODULE_GEARS.drive;
export const [STEER_PINION, STEER_GEAR] = MODULE_GEARS.steer;
export const [BEVEL_PINION, BEVEL_GEAR] = MODULE_GEARS.bevel;

/** Tooth size: pitch diameter divided by the number of teeth. */
export const SPUR_MODULE = 2;
export const BEVEL_MODULE = 1.6;

/** Teeth on each gear of the 1:1 pair that carries the drive over the tire. */
export const TRANSFER = 16;
/** Distance from the steering axis to the drive shaft beside the wheel. */
export const SIDE = SPUR_MODULE * TRANSFER;

/** Heights of the horizontal levels, from the bench up. */
export const Z = {
  foot: -58,
  baseBottom: -52.5,
  baseTop: -43.5,
  transfer: 42.5,
  transferTop: 50.5,
  crown: 52,
  crownTop: 58.5,
  race: 61.5,
  raceTop: 68.5,
  deck: 61,
  deckTop: 69,
  ring: 78,
  ringTop: 86,
  drive: 94,
  driveTop: 102,
  bridge: 113,
  bridgeTop: 118,
};

/** Direction from the steering axis to each motor, in degrees. */
export const DRIVE_ANGLE = 100;
export const STEER_ANGLE = 0;

export const CENTER = upright();
export const DRIVE_MOTOR = upright(...polar((SPUR_MODULE * (DRIVE_PINION + DRIVE_GEAR)) / 2, DRIVE_ANGLE));
export const STEER_MOTOR = upright(...polar((SPUR_MODULE * (STEER_PINION + STEER_GEAR)) / 2, STEER_ANGLE));

/** 45° hatching for a cut rectangular face between two radii. */
export const hatch = (axis: Axis, angle: number, r0: number, r1: number, s0: number, s1: number, gap: number) => {
  const rows: Contour[] = [];
  for (let r = r0 - (s1 - s0) + gap; r < r1; r += gap) {
    const low = Math.max(r, r0);
    const high = Math.min(r + s1 - s0, r1);
    rows.push([at(axis, low, angle, s0 + low - r), at(axis, high, angle, s0 + high - r)]);
  }
  return rows;
};
