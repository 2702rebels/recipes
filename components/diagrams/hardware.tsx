import { useId } from "react";

const STEEL = "var(--color-metal)";
const EDGE = "var(--color-plot-graphite)";
const LIGHT = "var(--color-plot-glint)";
const BLUE = "var(--color-plot-4)";

/** Machined plate with a small bevel. The top left corner is (x, y). */
export const Plate = ({
  x,
  y,
  width,
  height,
  radius = 2,
  color = STEEL,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  radius?: number;
  color?: string;
}) => {
  const id = useId();
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <linearGradient
          id={id}
          x2="0%"
          y2="100%">
          <stop stopColor={`color-mix(in oklab, ${color} 55%, ${LIGHT})`} />
          <stop
            offset="0.4"
            stopColor={color}
          />
          <stop
            offset="1"
            stopColor={`color-mix(in oklab, ${color} 72%, ${EDGE})`}
          />
        </linearGradient>
      </defs>
      <rect
        width={width}
        height={height}
        rx={radius}
        fill={`url(#${id})`}
        stroke={EDGE}
        strokeWidth={1.3}
      />
      <path
        d={`M${radius} 1.4H${width - radius}`}
        stroke={LIGHT}
        strokeOpacity={0.62}
        strokeLinecap="round"
      />
      <path
        d={`M${radius} ${height - 1.6}H${width - radius}`}
        stroke={EDGE}
        strokeOpacity={0.36}
      />
    </g>
  );
};

/** A shaft end seen through a bearing, scaled to its outer radius. */
export const Hub = ({
  x = 0,
  y = 0,
  r = 10,
  color = STEEL,
}: {
  x?: number;
  y?: number;
  r?: number;
  color?: string;
}) => (
  <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
    <circle
      r={10}
      fill={EDGE}
      stroke={STEEL}
      strokeWidth={1}
    />
    <circle
      r={8}
      fill={color}
    />
    <path
      d="M-7 0A7 7 0 0 1 6 -3"
      stroke={LIGHT}
      strokeOpacity={0.8}
      strokeWidth={1.4}
      fill="none"
    />
    <circle
      r={5.3}
      fill={EDGE}
    />
    <path
      d="M-3 0 -1.5 -2.6H1.5L3 0 1.5 2.6H-1.5Z"
      fill={LIGHT}
    />
  </g>
);

/** Lightweight arm in local coordinates, extending right from the pivot. */
export const ArmLink = ({ length, color = STEEL }: { length: number; color?: string }) => (
  <g>
    <Plate
      x={-8}
      y={-8}
      width={length + 16}
      height={16}
      radius={8}
      color={color}
    />
    <path
      d={`M14 0H${length - 12}`}
      stroke={EDGE}
      strokeWidth={7}
      strokeLinecap="round"
      opacity={0.65}
    />
    <path
      d={`M14 0H${length - 12}`}
      stroke={LIGHT}
      strokeWidth={3}
      strokeDasharray="3 9"
      opacity={0.8}
    />
    <Hub
      x={length}
      r={6}
    />
    <Hub r={12} />
  </g>
);

/** Guide rail and sliding block, with the top of the rail at y = 0. */
export const Slide = ({ width, carriage }: { width: number; carriage: number }) => (
  <g>
    <Plate
      x={0}
      y={0}
      width={width}
      height={14}
    />
    <path
      d={`M4 6H${width - 4}`}
      stroke={EDGE}
      strokeWidth={4}
    />
    <path
      d={`M5 6H${width - 5}`}
      stroke={STEEL}
      strokeWidth={2}
      strokeDasharray="3 10"
    />
    <g transform={`translate(${carriage} 0)`}>
      <Plate
        x={-24}
        y={-25}
        width={48}
        height={27}
        radius={4}
      />
      <path
        d="M-25 -19H25V-14H-25Z"
        fill={BLUE}
      />
      {[-14, 14].map((x) => (
        <Hub
          key={x}
          x={x}
          y={-7}
          r={4}
        />
      ))}
      <Plate
        x={-18}
        y={0}
        width={36}
        height={6}
      />
    </g>
  </g>
);

/** Radial shading for a spherical game piece. */
export const GameBall = ({
  x,
  y,
  r,
  color = "var(--color-fuel)",
}: {
  x: number;
  y: number;
  r: number;
  color?: string;
}) => {
  const id = useId();
  return (
    <g>
      <defs>
        <radialGradient
          id={id}
          cx="32%"
          cy="27%"
          r="76%">
          <stop stopColor={`color-mix(in oklab, ${color} 53%, ${LIGHT})`} />
          <stop
            offset=".57"
            stopColor={color}
          />
          <stop
            offset="1"
            stopColor={`color-mix(in oklab, ${color} 72%, ${EDGE})`}
          />
        </radialGradient>
      </defs>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={`url(#${id})`}
        stroke={EDGE}
        strokeOpacity={0.65}
      />
    </g>
  );
};

/** Treaded wheel seen from above, centered at the origin and rolling along local y. */
export const Tread = () => (
  <g>
    <rect
      x={-8}
      y={-17}
      width={16}
      height={34}
      rx={4}
      fill={EDGE}
      stroke={STEEL}
      strokeWidth={1.4}
    />
    <path
      d="M-5 -14V14M5 -14V14"
      stroke={STEEL}
      strokeOpacity={0.5}
    />
    <path
      d="M0 -14V15"
      stroke={STEEL}
      strokeWidth={12}
      strokeDasharray="2 3"
      strokeOpacity={0.72}
    />
  </g>
);

/** A 120-unit square chassis from above. The bumper stripe marks the front, at the top. */
export const Chassis = ({ wheels = false }: { wheels?: boolean }) => (
  <g>
    <rect
      x={-60}
      y={-60}
      width={120}
      height={120}
      rx={9}
      fill={STEEL}
      fillOpacity={0.15}
      stroke={STEEL}
      strokeWidth={3}
    />
    <path
      d="M-57 -32H57 M-57 32H57 M-33 -57V57 M33 -57V57"
      fill="none"
      stroke={STEEL}
      strokeWidth={5}
    />
    <path
      d="M-57 -32H57 M-57 32H57 M-33 -57V57 M33 -57V57"
      stroke={EDGE}
      strokeOpacity={0.72}
      strokeDasharray="2 6"
      strokeWidth={2}
    />
    <rect
      x={-56}
      y={-56}
      width={112}
      height={112}
      rx={4}
      stroke={STEEL}
      strokeWidth={2}
      fill="none"
    />
    <path
      d="M-54 -60H54"
      stroke="var(--color-fd-foreground)"
      strokeWidth={7}
      strokeLinecap="round"
    />
    <path
      d="M-9 -47 0 -54 9 -47"
      fill="none"
      stroke="var(--color-fd-foreground)"
      strokeWidth={3}
      strokeLinecap="round"
    />
    {wheels &&
      [-44, 44].flatMap((x) =>
        [-41, 41].map((y) => (
          <g
            key={x + "-" + y}
            transform={`translate(${x} ${y})`}>
            <Tread />
          </g>
        ))
      )}
  </g>
);

/** Camera in profile, pointing right with its optical center at (0, 0). */
export const Camera = () => (
  <g>
    <Plate
      x={-42}
      y={-15}
      width={32}
      height={30}
      radius={4}
    />
    <path
      d="M-12 -9H-3V9H-12Z"
      fill={EDGE}
    />
    <rect
      x={-5}
      y={-12}
      width={7}
      height={24}
      rx={2}
      fill={EDGE}
      stroke={STEEL}
    />
    <path
      d="M1 -8V8"
      stroke={BLUE}
      strokeWidth={3}
      strokeLinecap="round"
    />
    <path
      d="M-35 -6V6M-30 -6V6M-25 -6V6"
      stroke={EDGE}
      strokeWidth={2}
      strokeLinecap="round"
    />
    <circle
      cx={-17}
      cy={-8}
      r={2}
      fill="var(--color-plot-3)"
    />
  </g>
);
