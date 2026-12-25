import { memo, type ReactNode } from "react";

import { GameBall, Hub, Plate } from "@/components/diagrams/hardware";
import { cn } from "@/lib/cn";
import { initialShot, type Aim, type flight, type FlightPoint, type trajectory } from "@/lib/shooter";

import { fmt } from "./controls";
import { AMBER } from "./illustration/materials";
import { px } from "./vision-views";

type Plan = ReturnType<typeof trajectory>;
type Flight = ReturnType<typeof flight>;

const W = 800;
const H = 440;
/** Page height of the carpet surface. */
const FLOOR = H - 46;
/** Room for labels to the right of the target. */
const MARGIN = 158;
/** Closest view, in page units per meter. */
const MAX_SCALE = 200;
/** Meters from the back bumper to the release point, and from there to the front bumper. */
const ROBOT = { back: 0.86, front: 0.21 };

const BALL = initialShot.ball / 2000;
const WHEEL = initialShot.bottomMm / 2000;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

const REQUIRED = "var(--color-plot-3)";
const PREDICTED = "var(--color-plot-4)";
const MISS = "var(--color-plot-2)";
const FUEL = "var(--color-fuel)";
const METAL = "var(--color-metal)";
const EDGE = "var(--color-plot-graphite)";
const GLINT = "var(--color-plot-glint)";
const MUTED = "var(--color-plot-muted)";

/** Fit the robot, the target, and the required path, with room to see a shot that misses. */
export const viewFor = ({ distance, height, target }: Aim, plan: Plan) => {
  const tallest = Math.max(height + 0.3, target, ...(plan?.points ?? []).map(([, y]) => y));
  const width = W - MARGIN - 10;
  const scale = Math.min(MAX_SCALE, width / (distance + ROBOT.back), (FLOOR - 34) / (1.1 * tallest));
  const left = 10 + ROBOT.back * scale + (width - (distance + ROBOT.back) * scale) * 0.3;
  return {
    scale,
    sx: (x: number) => px(left + x * scale),
    sy: (y: number) => px(FLOOR - y * scale),
    /** Distance from the release point to the right edge, in meters. */
    right: (W - left) / scale,
  };
};

type View = ReturnType<typeof viewFor>;

const pathOf = ({ sx, sy }: View, points: readonly FlightPoint[]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${sx(x)} ${sy(y)}`).join("");

/** Text with an outline in the panel color, so it stays readable over the paths. */
const Label = ({
  x,
  y,
  anchor = "start",
  from,
  children,
}: {
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
  /** Narrowest drawing that shows the label. Text is larger on small screens, so it needs more room there. */
  from?: "md" | "xl";
  children: ReactNode;
}) => (
  <text
    x={px(x)}
    y={px(y)}
    textAnchor={anchor}
    dominantBaseline="central"
    stroke="var(--color-fd-card)"
    strokeWidth={5}
    strokeLinejoin="round"
    paintOrder="stroke"
    className={cn(
      "fill-fd-foreground text-[13px] font-semibold tabular-nums @max-xl:text-[18px] @max-md:text-[24px]",
      from === "md" && "@max-md:hidden",
      from === "xl" && "@max-xl:hidden"
    )}>
    {children}
  </text>
);

const Floor = ({ view: { sx, right }, distance }: { view: View; distance: number }) => (
  <g>
    <rect
      y={FLOOR}
      width={W}
      height={H - FLOOR}
      fill={MUTED}
      fillOpacity={0.12}
    />
    <path
      d={Array.from({ length: Math.ceil(W / 9) + 2 }, (_, i) => `M${i * 9} ${FLOOR}l-8 8`).join("")}
      stroke={MUTED}
      strokeOpacity={0.4}
    />
    <path
      d={`M0 ${FLOOR}H${W}`}
      stroke="var(--color-fd-foreground)"
      strokeOpacity={0.7}
      strokeWidth={1.5}
    />
    <path
      d={Array.from({ length: Math.floor(right) }, (_, i) => `M${sx(i + 1)} ${FLOOR}v9`).join("")}
      stroke="var(--color-fd-foreground)"
      strokeOpacity={0.55}
    />
    <path
      d={`M${sx(0)} ${FLOOR + 25}H${sx(distance)}M${sx(0)} ${FLOOR + 18}v14M${sx(distance)} ${FLOOR + 18}v14`}
      stroke={MUTED}
      strokeWidth={1.3}
    />
    <Label
      x={(sx(0) + sx(distance)) / 2}
      y={FLOOR + 25}
      anchor="middle">
      {fmt(distance)} m
    </Label>
  </g>
);

/** Shooter tower in centimeters, with the flywheel at the origin and y pointing down. */
const Launcher = ({ angle, base }: { angle: number; base: number }) => {
  const inner = 100 * (WHEEL + 2 * BALL);
  const lane = 100 * (WHEEL + BALL);
  const hood = (r: number) => {
    const a = radians(90 + angle);
    return `M${px(r * Math.cos(a))} ${px(-r * Math.sin(a))}A${r} ${r} 0 0 0 ${-r} 0V${px(base - 3)}`;
  };
  return (
    <g strokeLinejoin="round">
      <path
        d={`M-26 ${base}V4Q-26 -2 -20 -4L-4 -9A10 10 0 0 1 10 0V8Q10 13 6 15V${base}Z`}
        fill={METAL}
        fillOpacity={0.3}
        stroke={EDGE}
        strokeOpacity={0.55}
        strokeWidth={0.8}
      />
      {Array.from({ length: Math.max(0, Math.floor((base - 22) / 15.6) + 1) }, (_, i) => (
        <GameBall
          key={i}
          x={-lane}
          y={14 + 15.6 * i}
          r={100 * BALL}
        />
      ))}
      <path
        d={hood(inner + 1.1)}
        fill="none"
        stroke={EDGE}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d={hood(inner + 1.1)}
        fill="none"
        stroke={AMBER}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <Plate
        x={-3}
        y={3}
        width={6}
        height={px(base - 3)}
        radius={1}
      />
      <circle
        r={100 * WHEEL}
        fill={EDGE}
        stroke="var(--color-tag-ink)"
        strokeWidth={0.8}
      />
      <circle
        r={100 * WHEEL - 0.9}
        fill="none"
        stroke={METAL}
        strokeOpacity={0.75}
        strokeWidth={1.1}
        strokeDasharray="0.7 0.9"
      />
      <Hub r={3} />
    </g>
  );
};

const Robot = ({ view, aim }: { view: View; aim: Aim }) => {
  const { sx, sy, scale } = view;
  const reach = WHEEL + BALL;
  const wheel = [reach * Math.sin(radians(aim.angle)), aim.height - reach * Math.cos(radians(aim.angle))] as const;
  const deck = 0.235;
  const length = ROBOT.back + ROBOT.front;
  const u = scale / 100;
  return (
    <g>
      <ellipse
        cx={sx((ROBOT.front - ROBOT.back) / 2)}
        cy={FLOOR + 2}
        rx={px((length * scale) / 2)}
        ry={3.5}
        fill="var(--color-tag-ink)"
        opacity={0.22}
      />
      <g transform={`translate(${sx(wheel[0])} ${sy(wheel[1])}) scale(${u.toFixed(4)})`}>
        <Launcher
          angle={aim.angle}
          base={px(100 * (wheel[1] - deck))}
        />
      </g>
      <g transform={`translate(${sx(-ROBOT.back)} ${FLOOR}) scale(${u.toFixed(4)})`}>
        <Plate
          x={5}
          y={-24.5}
          width={100 * length - 10}
          height={6}
          radius={1}
        />
        {[22, 100 * length - 22].map((x) => (
          <g key={x}>
            <circle
              cx={x}
              cy={-5}
              r={5}
              fill={EDGE}
            />
            <Hub
              x={x}
              y={-5}
              r={3.4}
            />
          </g>
        ))}
        <Plate
          x={0}
          y={-19}
          width={100 * length}
          height={13}
          radius={4}
          color="var(--color-bumper)"
        />
        <text
          x={50 * length}
          y={-12.2}
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--color-coral)"
          className="text-[10px] font-bold tracking-widest">
          2702
        </text>
      </g>
    </g>
  );
};

/** Stand with a ring the size of the ball. The ring's center is the target point. */
const Target = ({ view: { sx, sy, scale }, aim }: { view: View; aim: Aim }) => {
  const [x, y] = [sx(aim.distance), sy(aim.target)];
  const r = px(BALL * scale);
  const width = Math.max(4, px(0.045 * scale));
  return (
    <g>
      <path
        d={`M${x} 0V${px(y - r)}`}
        stroke={MUTED}
        strokeOpacity={0.35}
        strokeDasharray="2 6"
      />
      <Plate
        x={px(x - width / 2)}
        y={px(y + r)}
        width={width}
        height={px(FLOOR - y - r)}
        radius={1}
      />
      <Plate
        x={px(x - 0.16 * scale)}
        y={FLOOR - 6}
        width={px(0.32 * scale)}
        height={6}
      />
      <circle
        cx={x}
        cy={y}
        r={px(r + 1.5)}
        fill={REQUIRED}
        fillOpacity={0.14}
        stroke={REQUIRED}
        strokeWidth={3}
      />
      <path
        d={`M${px(x - r - 6)} ${y}h${px(2 * r + 12)}M${x} ${px(y - r - 6)}v${px(2 * r + 12)}`}
        stroke={REQUIRED}
        strokeWidth={1.2}
      />
    </g>
  );
};

/** Page position of the release height dimension, just ahead of the robot. */
const postAt = (sx: View["sx"]) => Math.max(sx(ROBOT.front) + 14, sx(0) + 52);

/** Smallest drawing where a label fits in `room`, given the widths it needs at each text size. Undefined always fits. */
const fits = (room: number, [xl, md, base]: readonly [number, number, number]) =>
  room >= base ? undefined : room >= md ? "md" : room >= xl ? "xl" : null;

/** Launch angle and release height, measured in the open space ahead of the robot. */
const ReleaseMarks = ({ view: { sx, sy, scale }, aim }: { view: View; aim: Aim }) => {
  const [x, y] = [sx(0), sy(aim.height)];
  const post = postAt(sx);
  const a = radians(aim.angle);
  const narrow = aim.angle < 30;
  const heightFrom = fits(sx(aim.distance) - post, [58, 74, 96]);
  return (
    <g>
      <path
        d={`M${x} ${y}H${post + 7}M${post} ${y}V${FLOOR}`}
        stroke={MUTED}
        strokeWidth={1.2}
        strokeDasharray="3 4"
      />
      <path
        d={`M${x + 42} ${y}A42 42 0 0 0 ${px(x + 42 * Math.cos(a))} ${px(y - 42 * Math.sin(a))}`}
        fill="none"
        stroke="var(--color-fd-foreground)"
        strokeWidth={1.4}
      />
      {/* A narrow wedge has no room for its label, so the label moves above the ball. */}
      <Label
        x={narrow ? x : x + 52 * Math.cos(a / 2)}
        y={narrow ? y - Math.max(38, BALL * scale + 24) : y - 52 * Math.sin(a / 2)}
        anchor={narrow ? "middle" : "start"}>
        {aim.angle}°
      </Label>
      {heightFrom !== null && (
        <Label
          x={post + 8}
          y={(y + FLOOR) / 2}
          from={heightFrom}>
          {fmt(aim.height)} m
        </Label>
      )}
    </g>
  );
};

interface ArrivalAngleProps {
  view: View;
  aim: Aim;
  /** Page height of the ball as it reaches the target's distance. */
  y: number;
  angle: number;
  hit?: boolean;
}

/** Angle between the ball's direction of travel and horizontal as it reaches the target's distance. */
const ArrivalAngle = ({ view: { sx, sy }, aim, y, angle, hit }: ArrivalAngleProps) => {
  const x = sx(aim.distance);
  const a = radians(angle);
  const labelY = y + (angle > 0 ? -17 : 17);
  // The release labels fill the space ahead of the robot, up to just above the launch angle.
  const crowded = labelY > sy(aim.height) - 80;
  const from = fits(x - (crowded ? postAt(sx) + 50 : 0), [112, 150, 205]);
  if (from === null || labelY < 18 || labelY > FLOOR - 12) return null;
  const shown = hit ? from : (from ?? "md");
  return (
    <g className={shown === "xl" ? "@max-xl:hidden" : shown === "md" ? "@max-md:hidden" : undefined}>
      <path
        d={`M${x} ${y}h-64`}
        stroke={MUTED}
        strokeWidth={1.2}
        strokeDasharray="3 4"
      />
      <path
        d={`M${px(x - 46)} ${y}A46 46 0 0 ${angle > 0 ? 0 : 1} ${px(x - 46 * Math.cos(a))} ${px(y + 46 * Math.sin(a))}M${x} ${y}L${px(x - 54 * Math.cos(a))} ${px(y + 54 * Math.sin(a))}`}
        fill="none"
        stroke="var(--color-fd-foreground)"
        strokeWidth={1.4}
      />
      <Label
        x={x - 20}
        y={labelY}
        anchor="end">
        {arrivalText(angle)}
      </Label>
    </g>
  );
};

/** Direction of travel in words, because the sign of an angle is easy to misread. */
export const arrivalText = (angle: number) => {
  const size = Math.abs(angle).toFixed(1);
  return size === "0.0" ? "Level" : `${size}° ${angle > 0 ? "rising" : "falling"}`;
};

/** How far above or below the target the ball passes. */
const MissMark = ({ view, aim, shot }: { view: View; aim: Aim; shot: NonNullable<Flight> }) => {
  if (!shot.arrival || shot.outcome === "hit") return null;
  const { sx, sy, scale } = view;
  const [x, y] = [sx(aim.distance), sy(aim.target)];
  const passes = sy(shot.arrival.height);
  const visible = passes > 12;
  const end = visible ? passes : 8;
  const side = Math.sign(end - y);
  const r = px(BALL * scale);
  // Keep the label off the target's own label and the rest of the path, which rises past a low label if the ball does.
  const below = shot.arrival.angle > 0 ? Math.max(end + 24, y + 48) : y + Math.max(34, (end - y) / 2);
  const labelY = side < 0 || below > FLOOR - 16 ? y - Math.max(34, (y - end) / 2) : below;
  return (
    <g>
      {visible && (
        <ArrivalAngle
          view={view}
          aim={aim}
          y={end}
          angle={shot.arrival.angle}
        />
      )}
      <path
        d={`M${x} ${y}V${end}${visible ? "" : `m-6 9 6 -9 6 9`}`}
        fill="none"
        stroke={MISS}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {visible && (
        <circle
          cx={x}
          cy={end}
          r={Math.max(4, r)}
          fill={FUEL}
          stroke={MISS}
          strokeWidth={2.5}
        />
      )}
      <Label
        x={x + Math.max(14, r + 9)}
        y={labelY}>
        {Math.abs(shot.arrival.miss).toFixed(2)} m {shot.outcome}
      </Label>
    </g>
  );
};

/** Where the ball meets the floor, or a pointer to it when the drawing ends first. */
const Landing = ({ view, aim, shot }: { view: View; aim: Aim; shot: NonNullable<Flight> }) => {
  if (shot.outcome === "hit") return null;
  const { sx, sy, scale } = view;
  const x = sx(shot.landing);
  const r = px(BALL * scale);
  const inView = x <= W - 6;
  const text = (
    <>
      <tspan className="@max-md:hidden">lands at </tspan>
      {shot.landing.toFixed(2)} m{inView ? "" : " →"}
    </>
  );
  if (!inView) {
    const last = Math.max(
      0,
      shot.points.findLastIndex(([x, y]) => sx(x) <= W - 14 && sy(y) >= 14)
    );
    const [a, b] = [shot.points[last], shot.points[last + 1]];
    const heading = (Math.atan2(sy(b[1]) - sy(a[1]), sx(b[0]) - sx(a[0])) * 180) / Math.PI;
    return (
      <g>
        <path
          d="M-9 -7 0 0 -9 7"
          transform={`translate(${sx(a[0])} ${sy(a[1])}) rotate(${px(heading)})`}
          fill="none"
          stroke={MISS}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Label
          x={W - 10}
          y={FLOOR + 25}
          anchor="end">
          {text}
        </Label>
      </g>
    );
  }
  const pole = sx(aim.distance);
  const edge = x + 90 > W - 10;
  // A ball that falls short lands between the release labels and the target. Use the side with more room.
  const clear = postAt(sx) + 62;
  const [start, stop] = [Math.max(clear, x + r + 26), x - r - 26];
  const [ahead, behind] = [pole - 14 - start, stop - clear];
  const shortFrom = fits(Math.max(ahead, behind), [100, 136, Infinity]);
  return (
    <g>
      <path
        d={`M${px(x - r - 10)} ${FLOOR - 3}l-9 -7M${px(x - r - 3)} ${FLOOR - 12}l-5 -9M${px(x + r + 10)} ${FLOOR - 3}l9 -7M${px(x + r + 3)} ${FLOOR - 12}l5 -9`}
        stroke={MISS}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <path
        d={`M${px(x - r - 14)} ${FLOOR}h${px(2 * r + 28)}`}
        stroke={MISS}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle
        cx={x}
        cy={sy(BALL)}
        r={Math.max(4, r)}
        fill={FUEL}
        stroke={MISS}
        strokeWidth={2.5}
      />
      {shot.arrival ? (
        <Label
          x={edge ? W - 10 : Math.max(pole + 12, x - 45)}
          y={FLOOR + 25}
          anchor={edge ? "end" : "start"}>
          {text}
        </Label>
      ) : (
        shortFrom && (
          <Label
            x={ahead >= behind ? start : stop}
            y={FLOOR - 18}
            anchor={ahead >= behind ? "start" : "end"}
            from={shortFrom}>
            {text}
          </Label>
        )
      )}
    </g>
  );
};

/** Everything except the moving ball. */
const Scene = memo(({ view, aim, plan, shot }: { view: View; aim: Aim; plan: Plan; shot: Flight }) => {
  const { sx, sy, scale } = view;
  const hit = shot?.outcome === "hit" ? shot.arrival : null;
  const slope = Math.tan(radians(aim.angle));
  const trail = shot ? Array.from({ length: Math.ceil(shot.time / 0.1) - 1 }, (_, i) => shot.at((i + 1) / 10)) : [];
  return (
    <g>
      <Floor
        view={view}
        distance={aim.distance}
      />
      <Target
        view={view}
        aim={aim}
      />
      <Robot
        view={view}
        aim={aim}
      />
      <ReleaseMarks
        view={view}
        aim={aim}
      />
      {trail.map(([x, y], i) => (
        <circle
          key={i}
          cx={sx(x)}
          cy={sy(y)}
          r={px(BALL * scale)}
          fill={FUEL}
          fillOpacity={0.32}
          stroke={EDGE}
          strokeOpacity={0.4}
        />
      ))}
      {shot && (
        <path
          d={pathOf(view, shot.points)}
          fill="none"
          stroke={PREDICTED}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
      )}
      <path
        d={pathOf(
          view,
          plan?.points ?? [
            [0, aim.height],
            [aim.distance, aim.height + aim.distance * slope],
          ]
        )}
        fill="none"
        stroke={REQUIRED}
        strokeWidth={2.2}
        strokeDasharray={plan ? "9 6" : "2 6"}
        strokeLinecap="round"
      />
      <Label
        x={sx(aim.distance) + BALL * scale + 14}
        y={sy(aim.target)}>
        {fmt(aim.target)} m
      </Label>
      {hit && (
        <ArrivalAngle
          view={view}
          aim={aim}
          y={sy(aim.target)}
          angle={hit.angle}
          hit
        />
      )}
      {shot && (
        <>
          <MissMark
            view={view}
            aim={aim}
            shot={shot}
          />
          <Landing
            view={view}
            aim={aim}
            shot={shot}
          />
        </>
      )}
    </g>
  );
});
Scene.displayName = "Scene";

/** Game ball with a tracking mark that shows its spin, or a pointer at the edge while it is out of view. */
const Ball = ({ view: { sx, sy, scale }, at, turn }: { view: View; at: FlightPoint; turn: number }) => {
  const [x, y] = [sx(at[0]), sy(at[1])];
  const r = px(BALL * scale);
  const [edgeX, edgeY] = [Math.min(W - 12, x), Math.max(12, y)];
  if (x - r > W || y + r < 0)
    return (
      <path
        d="M-8 -8 7 0 -8 8Z"
        transform={`translate(${edgeX} ${edgeY}) rotate(${px((Math.atan2(y - edgeY, x - edgeX) * 180) / Math.PI)})`}
        fill={FUEL}
        stroke={EDGE}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    );
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={px(Math.max(r + 3.5, 8))}
        fill="none"
        stroke={FUEL}
        strokeWidth={1.8}
      />
      <GameBall
        x={x}
        y={y}
        r={r}
      />
      <g transform={`translate(${x} ${y}) rotate(${px(turn)}) scale(${px(10 * r) / 10})`}>
        <circle
          r={0.62}
          fill={GLINT}
          stroke={EDGE}
          strokeWidth={0.1}
        />
        <path
          d="M0 0V-.62A.62 .62 0 0 1 .62 0H-.62A.62 .62 0 0 0 0 .62Z"
          fill={EDGE}
        />
      </g>
    </g>
  );
};

interface ShooterFlightArtProps {
  view: View;
  aim: Aim;
  plan: Plan;
  shot: Flight;
  /** Seconds since launch. The ball waits in the launcher at zero. */
  clock: number;
  /** Ball spin in RPM. Positive turns clockwise. */
  spinRpm: number;
  /** Describes the result for screen readers. */
  summary: string;
}

/** Side view of one shot, with the required path, the predicted path, and a ball part of the way along it. */
export const ShooterFlightArt = ({ view, aim, plan, shot, clock, spinRpm, summary }: ShooterFlightArtProps) => (
  <svg
    viewBox={`0 0 ${W} ${H}`}
    role="img"
    aria-label={`Side view of a robot shooting at a target ${fmt(aim.distance)} meters away and ${fmt(aim.target)} meters high. The ball leaves ${fmt(aim.height)} meters above the floor at ${aim.angle} degrees. ${summary}`}
    className="block h-auto w-full">
    <Scene
      view={view}
      aim={aim}
      plan={plan}
      shot={shot}
    />
    <Ball
      view={view}
      at={shot ? shot.at(Math.min(clock, shot.time)) : [0, aim.height]}
      turn={spinRpm * 6 * clock}
    />
  </svg>
);
