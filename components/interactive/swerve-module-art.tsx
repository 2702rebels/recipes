"use client";

import { memo, useId } from "react";

import { FINISH_VARS, type Ramp } from "./swerve-module-art/finish";
import { useMachine, type Group, type Pose } from "./swerve-module-art/machine";
import { pathOf, VIEW_BOX } from "./swerve-module-art/space";

/** One run of painted layers. Groups that never move keep their identity, so React skips them. */
const Layers = memo(({ group, id }: { group: Group; id: string }) => (
  <g>
    {group.layers.map(({ shape, fill, edge, width, opacity, hollow, clip }, i) => {
      const round = typeof fill === "object" ? fill : null;
      const paint = `${id}-${group.name}-${i}`;
      return [
        round && (
          <linearGradient
            key={`${i}-paint`}
            id={paint}
            href={`#${id}-${round.ramp.key}`}
            gradientUnits="userSpaceOnUse"
            x1={round.from[0].toFixed(2)}
            y1={round.from[1].toFixed(2)}
            x2={round.to[0].toFixed(2)}
            y2={round.to[1].toFixed(2)}
          />
        ),
        clip && (
          <clipPath
            key={`${i}-clip`}
            id={`${paint}-clip`}>
            <path
              d={pathOf(clip)}
              clipRule="evenodd"
            />
          </clipPath>
        ),
        <path
          key={i}
          d={pathOf(shape, !fill)}
          fill={round ? `url(#${paint})` : typeof fill === "string" ? fill : undefined}
          fillRule={hollow ? "evenodd" : undefined}
          stroke={edge}
          strokeWidth={width}
          opacity={opacity}
          clipPath={clip && `url(#${paint}-clip)`}
        />,
      ];
    })}
  </g>
));
Layers.displayName = "Layers";

/** Cutaway swerve module on a stand, drawn from a 3D model with a fixed camera. Every prop is in turns. */
export const SwerveModuleArt = (pose: Pose) => {
  const id = useId();
  const groups = useMachine(pose);
  const ramps = new Map<string, Ramp>();
  for (const { layers } of groups) {
    for (const { fill } of layers) if (typeof fill === "object") ramps.set(fill.ramp.key, fill.ramp);
  }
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
        {[...ramps.values()].map(({ key, stops }) => (
          <linearGradient
            key={key}
            id={`${id}-${key}`}>
            {stops.map(({ offset, color }) => (
              <stop
                key={offset}
                offset={offset}
                stopColor={color}
              />
            ))}
          </linearGradient>
        ))}
      </defs>
      {groups.map((group) => (
        <Layers
          key={group.name}
          group={group}
          id={id}
        />
      ))}
    </svg>
  );
};
