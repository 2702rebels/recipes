import type { Layer } from "../illustration/solids";

/** Parts that move together. `at` is the transform that puts them in place. */
export interface Group {
  layers: readonly Layer[];
  at?: string;
}

/** One way to deploy the intake, split where the robot's own parts are painted. */
export interface Machine {
  /** Moving parts beyond the far side of the frame. */
  back: readonly Group[];
  /** Fixed parts on the frame. */
  frame: readonly Layer[];
  /** Moving parts above, ahead of, or on the near side of the robot. */
  front: readonly Group[];
}
