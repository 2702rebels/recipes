import { ArrowDown, ArrowRight, Camera as CameraIcon, Crosshair, LocateFixed, Radio, Scan, Bot } from "lucide-react";

import { cn } from "@/lib/cn";

import { Arrowhead as Arrow, Figure } from "./figure";
import { Camera, GameBall, Plate } from "./hardware";

const MUTED = "var(--color-plot-muted)";
/** The color pipeline's stages. */
const COLOR = "var(--color-plot-2)";
/** The neural network's stages. */
const ML = "var(--color-plot-4)";
/** Stages both share. */
const SHARED = "var(--color-plot-3)";

/** Three views of one frame for either detector. Only the scored boxes change on the network path. */
const DetectionStage = ({ stage, mask }: { stage: number; mask: boolean }) => {
  const color = mask ? COLOR : ML;
  const balls = [
    [33, 48, 13],
    [83, 27, 9],
  ];
  const duplicates = [
    [23, 32, 30, 27],
    [72, 20, 19, 19],
  ];
  return (
    <svg
      viewBox="0 0 116 76"
      className="mx-auto w-full max-w-32"
      aria-hidden>
      <rect
        x={1}
        y={1}
        width={114}
        height={74}
        rx={6}
        fill="var(--color-plot-graphite)"
        stroke="var(--color-metal)"
      />
      {(!mask || stage === 2) && (
        <>
          <path
            d="M2 8Q2 2 8 2H108Q114 2 114 8V16H2Z"
            fill="var(--color-metal)"
            opacity=".4"
          />
          <path
            d="M4 54 63 17M64 17 108 74M2 33H114 M2 64H114"
            stroke="var(--color-metal)"
            strokeOpacity=".34"
            fill="none"
          />
        </>
      )}
      {balls.map(([x, y, r]) =>
        mask && stage < 2 ? (
          <circle
            key={x}
            cx={x}
            cy={y}
            r={r}
            fill="var(--color-plot-glint)"
          />
        ) : (
          <GameBall
            key={x}
            x={x}
            y={y}
            r={r}
          />
        )
      )}
      {mask && stage === 0 && (
        <>
          <path
            d="M10 17h2M58 22h4M92 57h3M27 27h2M49 58h1M77 42h2"
            stroke="var(--color-plot-glint)"
            strokeWidth={3}
          />
          <circle
            cx={29}
            cy={45}
            r={3}
            fill="var(--color-plot-graphite)"
          />
          <circle
            cx={86}
            cy={26}
            r={2}
            fill="var(--color-plot-graphite)"
          />
        </>
      )}
      {!mask && stage < 2 && (
        <g
          fill="none"
          stroke={ML}
          strokeWidth={1.7}
          strokeDasharray="3 2">
          {duplicates.map(([x, y, w, h]) => (
            <rect
              key={x}
              x={x}
              y={y}
              width={w}
              height={h}
            />
          ))}
          {stage === 0 && (
            <rect
              x={56}
              y={48}
              width={13}
              height={12}
            />
          )}
        </g>
      )}
      {(!mask || stage === 2) &&
        balls.map(([x, y, r]) => (
          <rect
            key={x}
            x={x - r - 2}
            y={y - r - 2}
            width={2 * r + 4}
            height={2 * r + 4}
            stroke={color}
            strokeWidth={2.3}
            fill="none"
          />
        ))}
    </svg>
  );
};

/** Both detectors share the camera and all steps after the list of boxes. */
export const DetectionPipelineDiagram = () => (
  <Figure caption="Read from top to bottom. Both paths start with the same camera frame. The color pipeline removes speckles and fills holes. The neural network filters weak and duplicate boxes. Both send detections to the same targeting code.">
    <div className="grid gap-2 text-center text-xs">
      <div className="flex items-center justify-center gap-3">
        <CameraIcon
          size={20}
          color={SHARED}
        />
        <span>Frame and timestamp</span>
        <ArrowRight
          size={15}
          className="shrink-0 text-fd-muted-foreground"
        />
        <Scan
          size={20}
          color={SHARED}
        />
        <span>Preprocess</span>
      </div>
      <svg
        viewBox="0 0 400 18"
        aria-hidden
        className="h-5 w-full"
        preserveAspectRatio="none">
        <path
          d="M200 0V7M100 17V12Q100 7 105 7H295Q300 7 300 12V17"
          fill="none"
          stroke={MUTED}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="grid grid-cols-2 divide-x divide-fd-border">
        {[
          {
            title: "Color pipeline",
            steps: [
              ["HSV threshold", "Keep the piece color"],
              ["Clean up", "Open and close the mask"],
              ["Filter blobs", "Check size, shape and location"],
            ],
          },
          {
            title: "Neural network",
            steps: [
              ["Run the model", "Predict boxes and scores"],
              ["Set confidence", "Drop weak detections"],
              ["Apply NMS", "Remove duplicate boxes"],
            ],
          },
        ].map(({ title, steps }, branch) => (
          <div
            key={title}
            className="row-span-4 grid grid-rows-subgrid px-1.5 @lg:px-4">
            <div className="mb-3 text-[13px] font-semibold">{title}</div>
            {steps.map(([name, note], i) => (
              <div key={name}>
                {i > 0 && (
                  <ArrowDown
                    size={15}
                    className="mx-auto my-1.5 text-fd-muted-foreground"
                  />
                )}
                <div
                  className={cn(
                    "grid items-center gap-1.5 @lg:gap-3",
                    branch === 0 ? "@lg:grid-cols-[1fr_40%] @lg:text-end" : "@lg:grid-cols-[40%_1fr] @lg:text-start"
                  )}>
                  <DetectionStage
                    stage={i}
                    mask={branch === 0}
                  />
                  <div className={cn(branch === 0 && "@lg:order-first")}>
                    <div className="font-semibold">{name}</div>
                    <div className="mt-0.5 text-pretty text-fd-muted-foreground">{note}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <svg
        viewBox="0 0 400 18"
        aria-hidden
        className="h-5 w-full"
        preserveAspectRatio="none">
        <path
          d="M100 0V5Q100 10 105 10H295Q300 10 300 5V0M200 10V18"
          fill="none"
          stroke={MUTED}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="font-semibold">List of boxes</div>
      <div className="mt-1 grid grid-cols-4 gap-2">
        {(
          [
            [Crosshair, "Pick a target", "Closest or largest"],
            [LocateFixed, "Locate", "Angle and distance"],
            [Radio, "Publish", "With capture time"],
            [Bot, "Robot code", "Track, aim, drive"],
          ] as const
        ).map(([Icon, name, note], i) => (
          <div
            key={name}
            className="relative grid content-start justify-items-center gap-1">
            {i > 0 && (
              <ArrowRight
                size={15}
                className="absolute top-1 -left-1 -translate-x-1/2 text-fd-muted-foreground"
              />
            )}
            <Icon
              size={22}
              color={SHARED}
            />
            <span className="font-semibold">{name}</span>
            <span className="hidden text-balance text-fd-muted-foreground @sm:block">{note}</span>
          </div>
        ))}
      </div>
    </div>
  </Figure>
);

/** Side view of a camera looking down at a ball on the floor, with the angles used to find its distance. */
export const GroundRangeDiagram = () => {
  const floor = 200;
  const cam = { x: 109, y: 50 };
  const ball = { x: 520, r: 26 };
  const ballY = floor - ball.r;
  // Keep the two directions far enough apart to read the angles.
  const tilt = 7;
  const axisEnd = { x: 640, y: cam.y + (640 - cam.x) * Math.tan((tilt * Math.PI) / 180) };
  return (
    <Figure
      caption={
        <>
          The orange ray drops by h − r on its way to the ball. Its angle below horizontal is α. The blue dashed line
          shows the camera’s optical axis. The angles are separated here so you can see the difference.
        </>
      }>
      <svg
        viewBox="0 0 660 240"
        role="img"
        aria-label="Side view: a camera at height h, tilted down, sees a ball of radius r at horizontal distance d"
        className="mx-auto h-auto w-full max-w-2xl">
        <defs>
          <Arrow
            id="gr-dim"
            color={MUTED}
          />
        </defs>
        <path
          d={`M${cam.x} ${cam.y}H${ball.x}V${ballY}Z`}
          fill={COLOR}
          fillOpacity=".08"
        />
        <path
          d={`M${cam.x} ${cam.y}V${ballY}H${ball.x}Z`}
          fill={ML}
          fillOpacity=".065"
        />
        <path
          d="M20 204H640"
          stroke="var(--color-metal)"
          strokeWidth={6}
          strokeDasharray="2 4"
        />
        {/* Floor. */}
        <line
          x1={20}
          y1={floor}
          x2={640}
          y2={floor}
          className="stroke-fd-foreground"
          strokeWidth={2}
        />
        <text
          x={636}
          y={floor + 16}
          textAnchor="end"
          className="fill-fd-muted-foreground text-[12px]">
          carpet
        </text>
        {/* Horizontal through the camera, the optical axis, and the ray to the ball. */}
        <line
          x1={cam.x}
          y1={cam.y}
          x2={600}
          y2={cam.y}
          stroke={MUTED}
          strokeDasharray="4 4"
        />
        <text
          x={600}
          y={cam.y - 6}
          textAnchor="end"
          className="fill-fd-muted-foreground text-[11px]">
          horizontal
        </text>
        <line
          x1={cam.x}
          y1={cam.y}
          x2={axisEnd.x}
          y2={axisEnd.y}
          stroke={ML}
          strokeDasharray="7 4"
        />
        <text
          x={axisEnd.x}
          y={axisEnd.y - 10}
          textAnchor="end"
          fill={ML}
          className="text-[11px]">
          optical axis
        </text>
        <line
          x1={cam.x}
          y1={cam.y}
          x2={ball.x}
          y2={ballY}
          stroke={COLOR}
          strokeWidth={2}
        />
        {/* Level plane at the ball's center height. */}
        <line
          x1={cam.x}
          y1={ballY}
          x2={ball.x + 40}
          y2={ballY}
          stroke={MUTED}
          strokeDasharray="2 4"
        />
        <Plate
          x={76}
          y={cam.y + 6}
          width={14}
          height={floor - cam.y - 8}
        />
        <path
          d="M83 75V187"
          stroke="var(--color-plot-graphite)"
          strokeWidth={4}
          strokeDasharray="3 6"
        />
        <Plate
          x={55}
          y={192}
          width={56}
          height={8}
        />
        <g transform={`translate(${cam.x} ${cam.y}) rotate(${tilt})`}>
          <Camera />
        </g>
        <path
          d="M109 56V222 M520 200V222"
          stroke={MUTED}
          strokeDasharray="3 4"
        />
        <ellipse
          cx={ball.x}
          cy={floor - 1}
          rx={34}
          ry={4}
          fill="var(--color-plot-graphite)"
          opacity={0.22}
        />
        <GameBall
          x={ball.x}
          y={ballY}
          r={ball.r}
        />
        <circle
          cx={ball.x}
          cy={ballY}
          r={2.5}
          className="fill-fd-foreground"
        />
        {/* Angle arc for the ray below horizontal. */}
        <path
          d={`M${cam.x + 120},${cam.y} A120,120 0 0 1 ${cam.x + 120 * Math.cos(Math.atan2(ballY - cam.y, ball.x - cam.x))},${cam.y + 120 * Math.sin(Math.atan2(ballY - cam.y, ball.x - cam.x))}`}
          fill="none"
          stroke={COLOR}
        />
        <text
          x={cam.x + 132}
          y={cam.y + 32}
          fill={COLOR}
          className="text-[13px] italic">
          α
        </text>
        {/* Dimensions: h, r, d. */}
        <line
          x1={36}
          y1={cam.y}
          x2={36}
          y2={floor}
          stroke={MUTED}
          markerStart="url(#gr-dim)"
          markerEnd="url(#gr-dim)"
        />
        <text
          x={28}
          y={(cam.y + floor) / 2 + 4}
          textAnchor="end"
          className="fill-fd-foreground text-[13px] italic">
          h
        </text>
        <line
          x1={ball.x + 46}
          y1={ballY}
          x2={ball.x + 46}
          y2={floor}
          stroke={MUTED}
          markerStart="url(#gr-dim)"
          markerEnd="url(#gr-dim)"
        />
        <text
          x={ball.x + 54}
          y={ballY + 18}
          className="fill-fd-foreground text-[13px] italic">
          r
        </text>
        <line
          x1={cam.x}
          y1={floor + 22}
          x2={ball.x}
          y2={floor + 22}
          stroke={MUTED}
          markerStart="url(#gr-dim)"
          markerEnd="url(#gr-dim)"
        />
        <text
          x={(cam.x + ball.x) / 2}
          y={floor + 18}
          textAnchor="middle"
          className="fill-fd-foreground text-[13px] italic">
          d
        </text>
        <text
          x={cam.x - 44}
          y={cam.y - 26}
          className="fill-fd-foreground text-[12px]">
          camera
        </text>
      </svg>
    </Figure>
  );
};
