import { memo, useId } from "react";

import type { Ramp } from "./paint";
import type { Layer } from "./solids";

/** Ramps that some layers use, each listed once. */
export const rampsIn = (layers: readonly Pick<Layer, "fill">[]) => {
  const ramps = new Map<string, Ramp>();
  for (const { fill } of layers) {
    if (typeof fill !== "object") continue;
    const ramp = "ramp" in fill ? fill.ramp : fill;
    ramps.set(ramp.key, ramp);
  }
  return [...ramps.values()];
};

/** Definitions of the ramps in one drawing. `id` is the drawing's own prefix. */
export const Ramps = memo(({ id, ramps }: { id: string; ramps: readonly Ramp[] }) =>
  ramps.map(({ key, stops, box }) => (
    <linearGradient
      key={key}
      id={`${id}-${key}`}
      x1={box?.[0]}
      y1={box?.[1]}
      x2={box?.[2]}
      y2={box?.[3]}>
      {stops.map(({ offset, color }) => (
        <stop
          key={offset}
          offset={offset}
          stopColor={color}
        />
      ))}
    </linearGradient>
  ))
);
Ramps.displayName = "Ramps";

interface LayersProps {
  layers: readonly Layer[];
  /** Prefix of the drawing's ramps. */
  id: string;
}

/** One run of painted layers. React skips it until its array changes. */
export const Layers = memo(({ layers, id }: LayersProps) => {
  const groupId = useId();
  return layers.map(({ d, fill, stroke, width, opacity, hollow, clip }, i) => {
    const paint = `${groupId}-${i}`;
    const stretched = typeof fill === "object" && "ramp" in fill ? fill : null;
    const color = typeof fill === "object" ? `url(#${"ramp" in fill ? paint : `${id}-${fill.key}`})` : fill;
    return [
      stretched && (
        <linearGradient
          key={`${i}-paint`}
          id={paint}
          href={`#${id}-${stretched.ramp.key}`}
          gradientUnits="userSpaceOnUse"
          x1={stretched.from[0].toFixed(2)}
          y1={stretched.from[1].toFixed(2)}
          x2={stretched.to[0].toFixed(2)}
          y2={stretched.to[1].toFixed(2)}
        />
      ),
      clip && (
        <clipPath
          key={`${i}-clip`}
          id={`${paint}-clip`}>
          <path
            d={clip}
            clipRule="evenodd"
          />
        </clipPath>
      ),
      <path
        key={i}
        d={d}
        fill={color}
        fillRule={hollow ? "evenodd" : undefined}
        stroke={stroke}
        strokeWidth={width}
        opacity={opacity}
        clipPath={clip && `url(#${paint}-clip)`}
      />,
    ];
  });
});
Layers.displayName = "Layers";
