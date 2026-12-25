"use client";

import { useId, useMemo } from "react";

import { Layers, Ramps, rampsIn } from "./illustration/art";
import { EDGE, FINISH_VARS, GLINT, INK, mix } from "./illustration/materials";
import { place, polar, radians, TAU, type Flat } from "./illustration/space";
import { FUEL, marksFor, outlineOf, poseAt, type Pose } from "./shooter-art/ball";
import { BASE, COLOR, frameFor, hoodFor, wheelFor } from "./shooter-art/machine";
import type { Layout, ShotMotion } from "./shooter-art/motion";
import { BALL, CONTACT, crosswise, plane, project, VIEW_BOX } from "./shooter-art/studio";

/** Arrow length in millimeters for each m/s. */
const PER_SPEED = 6;
const HALO = "var(--color-fd-card)";
const FOREGROUND = "var(--color-fd-foreground)";

/** Arrow along +x from the origin of the current group. */
const Arrow = ({ length, color, width = 7 }: { length: number; color: string; width?: number }) => {
  const size = Math.min(17, Math.abs(length));
  const tip = Math.sign(length) * size;
  const d = `M0 0H${(length - tip * 0.8).toFixed(2)}`;
  const head = `M${length.toFixed(2)} 0l${(-tip).toFixed(2)} ${(size * 0.6).toFixed(2)}v${(-size * 1.2).toFixed(2)}z`;
  if (size < 0.5) return null;
  return (
    <>
      <path
        d={d + head}
        stroke={HALO}
        strokeWidth={width + 5}
      />
      <path
        d={d}
        stroke={color}
        strokeWidth={width}
      />
      <path
        d={head}
        fill={color}
        stroke={color}
      />
    </>
  );
};

/** Speed written beside the tip of an arrow. */
const Speed = ({ at: [x, y], value }: { at: Flat; value: number }) => (
  <text
    x={x.toFixed(1)}
    y={y.toFixed(1)}
    dominantBaseline="central"
    stroke={HALO}
    strokeWidth={5}
    paintOrder="stroke"
    fill={FOREGROUND}>
    {value ? value.toFixed(1) : 0} m/s
  </text>
);

/** Curved arrow in the lane behind the ball. It only shows the direction of the spin. */
const SpinArrow = ({ clockwise }: { clockwise: boolean }) => {
  const r = BALL + 13;
  const [x, y] = polar(r, 153);
  const d = `M${(-r * Math.cos(radians(27))).toFixed(2)} ${(-y).toFixed(2)}A${r} ${r} 0 0 0 ${x.toFixed(2)} ${y.toFixed(2)}`;
  const head = "M-9 -4L0 11L9 -4z";
  return (
    <g transform={`scale(1 ${clockwise ? 1 : -1})`}>
      {[true, false].map((halo) => (
        <g
          key={String(halo)}
          stroke={halo ? HALO : FOREGROUND}
          strokeWidth={halo ? 10 : 5}>
          <path d={d} />
          <path
            d={head}
            transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(-27)`}
            fill={FOREGROUND}
            strokeWidth={halo ? 6 : 1}
          />
        </g>
      ))}
    </g>
  );
};

interface ShooterArtProps {
  layout: Layout;
  topMm: number;
  bottomMm: number;
  motion: ShotMotion;
  /** Describes the drawing for screen readers. */
  label: string;
}

/** Side view of a shooter with its near plate removed, drawn from a 3D model with a fixed camera. */
export const ShooterArt = ({ layout, topMm, bottomMm, motion, label }: ShooterArtProps) => {
  const id = useId();
  const dual = layout === "dual";
  const frame = useMemo(() => frameFor(dual ? topMm : null, bottomMm), [dual, topMm, bottomMm]);
  const hood = useMemo(() => (dual ? [] : hoodFor(bottomMm)), [dual, bottomMm]);
  const bottom = useMemo(() => wheelFor(bottomMm, -1, motion.bottom.turn), [bottomMm, motion.bottom.turn]);
  const topTurn = motion.top?.turn ?? 0;
  const top = useMemo(() => (dual ? wheelFor(topMm, 1, topTurn) : null), [dual, topMm, topTurn]);
  const ramps = useMemo(() => {
    const wheels = [wheelFor(bottomMm, -1, 0), wheelFor(topMm, 1, 0)].flatMap(({ back, front }) => [...back, ...front]);
    return rampsIn([...BASE, ...frame.layers, ...hood, ...wheels]);
  }, [frame, hood, topMm, bottomMm]);
  const pose = useMemo(() => poseAt(layout, bottomMm, motion.along), [layout, bottomMm, motion.along]);
  const contact = poseAt(layout, bottomMm, Math.min(0, motion.along));
  const ball = useMemo(
    () => ({
      ...outlineOf(pose.center),
      marks: marksFor(pose.center, (-motion.ball.turn * 360) / TAU),
      shade: [frame.shade(pose.center, BALL)],
    }),
    [pose, motion.ball.turn, frame]
  );

  /** Moves a group to a point in the middle of the shooter, with x along the ball's path. */
  const local = ({ center, tilt }: Pose) => {
    const { o, u, v } = crosswise(center, tilt);
    return plane(o, u, v);
  };
  const pointAt = ({ center, tilt }: Pose, along: number, across: number) =>
    project(place(crosswise(center, tilt), [along, across], 0));
  const { speed, spin } = motion.ball;
  const topRim = motion.top?.rim ?? 0;
  const above = (speed + spin) * PER_SPEED;
  const below = (speed - spin) * PER_SPEED;
  const mark = { cx: ball.cx.toFixed(2), cy: ball.cy.toFixed(2), r: BALL * 1.12 };

  return (
    <svg
      viewBox={VIEW_BOX[layout].join(" ")}
      role="img"
      aria-label={label}
      className="h-auto w-full"
      fill="none"
      strokeLinejoin="round"
      style={FINISH_VARS}>
      <defs>
        <Ramps
          id={id}
          ramps={ramps}
        />
        <radialGradient
          id={`${id}-shade`}
          cx="0.36"
          cy="0.28"
          r="0.76">
          <stop
            offset="0"
            stopColor={mix(GLINT, 62, "transparent")}
          />
          <stop
            offset="0.3"
            stopColor={mix(GLINT, 8, "transparent")}
          />
          <stop
            offset="0.62"
            stopColor={mix(INK, 8, "transparent")}
          />
          <stop
            offset="1"
            stopColor={mix(INK, 55, "transparent")}
          />
        </radialGradient>
      </defs>
      <Layers
        layers={BASE}
        id={id}
      />
      <Layers
        layers={frame.layers}
        id={id}
      />
      <Layers
        layers={ball.shade}
        id={id}
      />
      <Layers
        layers={bottom.back}
        id={id}
      />
      <circle
        {...mark}
        fill={FUEL}
      />
      <Layers
        layers={ball.marks}
        id={id}
      />
      <circle
        {...mark}
        fill={`url(#${id}-shade)`}
        stroke={EDGE}
        strokeWidth={0.7}
      />
      <Layers
        layers={bottom.front}
        id={id}
      />
      {top && (
        <Layers
          layers={top.back}
          id={id}
        />
      )}
      {top && (
        <Layers
          layers={top.front}
          id={id}
        />
      )}
      <Layers
        layers={hood}
        id={id}
      />
      <g transform={local(pose)}>
        <path
          d={`M0 ${CONTACT}H${above.toFixed(2)}L${below.toFixed(2)} ${-CONTACT}H0z`}
          fill={mix(FOREGROUND, 18, "transparent")}
        />
        <path
          d={`M0 ${CONTACT}V${-CONTACT}M${above.toFixed(2)} ${CONTACT}L${below.toFixed(2)} ${-CONTACT}`}
          stroke={FOREGROUND}
          strokeWidth={1.8}
          strokeDasharray="5 4"
        />
        {Math.round(motion.ball.spinRpm) !== 0 && <SpinArrow clockwise={spin > 0} />}
      </g>
      <g transform={local(contact)}>
        <g transform={`translate(0 ${CONTACT})`}>
          {dual ? (
            <Arrow
              length={topRim * PER_SPEED}
              color={COLOR.top}
            />
          ) : (
            <circle
              r={7}
              fill={COLOR.top}
              stroke={HALO}
              strokeWidth={2.5}
            />
          )}
        </g>
        <g transform={`translate(0 ${-CONTACT})`}>
          <Arrow
            length={motion.bottom.rim * PER_SPEED}
            color={COLOR.bottom}
          />
        </g>
      </g>
      <g transform={local(pose)}>
        <Arrow
          length={speed * PER_SPEED}
          color={FOREGROUND}
        />
      </g>
      <g className="text-[21px] font-semibold tabular-nums @md:text-[17px] @xl:text-[15px]">
        <Speed
          at={pointAt(contact, topRim * PER_SPEED + 12, CONTACT + 12)}
          value={topRim}
        />
        <Speed
          at={pointAt(contact, motion.bottom.rim * PER_SPEED + 12, -CONTACT - 8)}
          value={motion.bottom.rim}
        />
        <Speed
          at={pointAt(pose, Math.max(BALL, speed * PER_SPEED) + 12, 0)}
          value={speed}
        />
      </g>
    </svg>
  );
};
