"use client";

import { useId } from "react";

import { Layers, Ramps, rampsIn } from "./illustration/art";
import { FINISH_VARS } from "./illustration/materials";
import { useMachine, type Pose } from "./swerve-module-art/machine";
import { VIEW_BOX } from "./swerve-module-art/studio";

/** Cutaway swerve module on a stand, drawn from a 3D model with a fixed camera. Every prop is in turns. */
export const SwerveModuleArt = (pose: Pose) => {
  const id = useId();
  const groups = useMachine(pose);
  return (
    <svg
      viewBox={`0 0 ${VIEW_BOX.width} ${VIEW_BOX.height}`}
      role="img"
      aria-label="Cutaway swerve module on a stand. The drive gears run in orange from one motor down to the wheel. The steering gears run in blue from the other motor to the fork that holds the wheel."
      className="h-auto w-full"
      fill="none"
      strokeLinejoin="round"
      style={FINISH_VARS}>
      <defs>
        <Ramps
          id={id}
          ramps={rampsIn(groups.flatMap(({ layers }) => layers))}
        />
      </defs>
      {groups.map(({ name, layers }) => (
        <Layers
          key={name}
          layers={layers}
          id={id}
        />
      ))}
    </svg>
  );
};
