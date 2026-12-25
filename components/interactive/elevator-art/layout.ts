import { ELEVATOR } from "@/lib/elevator";

import { TAU } from "../swerve-module-art/space";
import { PER_METER } from "./space";

/** Travel of each sliding joint, in drawing units. */
export const STROKE = ELEVATOR.stageTurns * ELEVATOR.metersPerTurn * PER_METER;

/** Radius from the drum center to the cable center. */
export const DRUM_R = (ELEVATOR.metersPerTurn * PER_METER) / TAU;

/** Radius from a sheave center to the cable center. */
export const SHEAVE_R = 13;

/** Depth of the plane that holds every cable run. It is in front of the frame, stage, and carriage. */
export const CABLE_Y = 24;

/** Cable runs from left to right. Neighboring runs share a sheave. */
export const RUN = [-81, -55, -29, -3] as const;

/** Sheave centers with everything lowered. */
export const SHEAVES = {
  fixed: { x: (RUN[0] + RUN[1]) / 2, z: 204 },
  lower: { x: (RUN[1] + RUN[2]) / 2, z: 45 },
  upper: { x: (RUN[2] + RUN[3]) / 2, z: 234 },
} as const;

/** Heights where a cable leaves its end fitting, with everything lowered. */
export const ENDS = { stage: 60, carriage: 98.5, anchor: 27 } as const;

/** Drum center and the space between its flanges. */
export const DRUM = { y: CABLE_Y - DRUM_R, z: 17, left: -92.5, right: -71 } as const;
/** Axial distance between neighboring wraps. */
export const PITCH = 2.1;
/** Wraps that stay on the drum when everything is lowered. */
export const DEAD_WRAPS = 1.7;

/** Height of the zero line on the scale. */
export const ZERO = 55;

/** Height of the carriage shelf and thickness of one payload plate. */
export const SHELF = 56.5;
export const PLATE = 4.2;
export const MAX_PLATES = ELEVATOR.maxPayloadKg;
