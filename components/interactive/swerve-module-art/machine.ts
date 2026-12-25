import { useMemo } from "react";

import type { Layer } from "../illustration/solids";
import { TAU } from "../illustration/space";
import { fork, wheelShadow } from "./fork";
import { driveGears, steerGears } from "./gears";
import { DRIVE_GEAR, DRIVE_PINION } from "./layout";
import { driveMotorBack, driveMotorFront, rotor, shaftEnds, steerMotor } from "./motors";
import { balls, base, bridge, collar, deck, posts, raceEnds, spacers } from "./stand";

/** Positions of the moving parts, in turns. */
export interface Pose {
  azimuthTurns: number;
  wheelTurns: number;
  driveTurns: number;
  steerTurns: number;
}

/** Layers in painting order. */
export interface Group {
  name: string;
  layers: readonly Layer[];
}

const fixed = (name: string, layers: readonly Layer[]): Group => ({ name, layers });
const BASE = fixed("base", base());
const POSTS = fixed("posts", posts());
const DECK = fixed("deck", deck());
const RACE_ENDS = fixed("race-ends", [...raceEnds(), ...spacers()]);
const BRIDGE = fixed("bridge", [...bridge(), ...steerMotor(), ...driveMotorBack()]);
const DRIVE_CAN = fixed("drive-can", driveMotorFront());

/**
 * The whole drawing, from the farthest group to the nearest. A group stays the same object until one of its own inputs
 * changes, so a held shaft or gear costs nothing while the rest of the machine moves.
 */
export const useMachine = ({ azimuthTurns, wheelTurns, driveTurns, steerTurns }: Pose): Group[] => {
  const azimuth = TAU * azimuthTurns;
  const shaft = (TAU * driveTurns * DRIVE_PINION) / DRIVE_GEAR;
  const shadow = useMemo(() => fixed("wheel-shadow", wheelShadow(azimuth)), [azimuth]);
  const bearing = useMemo(() => fixed("bearing", [...collar(azimuth), ...balls(azimuth)]), [azimuth]);
  const lower = useMemo(() => fixed("fork", fork(azimuth, TAU * wheelTurns, shaft)), [azimuth, wheelTurns, shaft]);
  const steering = useMemo(() => fixed("steer-gears", steerGears(azimuth, steerTurns)), [azimuth, steerTurns]);
  const driving = useMemo(() => fixed("drive-gears", driveGears(shaft, driveTurns)), [shaft, driveTurns]);
  const driveRotor = useMemo(() => fixed("rotor", rotor(-TAU * driveTurns)), [driveTurns]);
  const ends = useMemo(
    () => fixed("shaft-ends", shaftEnds(-TAU * driveTurns, -TAU * steerTurns)),
    [driveTurns, steerTurns]
  );
  return [BASE, shadow, POSTS, lower, DECK, bearing, RACE_ENDS, steering, driving, BRIDGE, driveRotor, DRIVE_CAN, ends];
};
