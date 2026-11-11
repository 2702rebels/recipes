import type { ReactNode } from "react";

import { Figure } from "./vision";

const INK = "var(--color-fd-foreground)";
const MUTED = "var(--color-plot-muted)";
const METAL = "var(--color-metal)";
const MOTION = "var(--color-plot-4)";
/** The reference: the sensor, stop, or encoder that tells the robot where the mechanism is. */
const REF = "var(--color-plot-2)";
const OK = "var(--color-plot-3)";

/** SVG arrowhead marker. Each diagram gives its own `id` so markers don't collide on a page. */
const Arrowhead = ({ id, color }: { id: string; color: string }) => (
  <marker
    id={id}
    viewBox="0 0 10 10"
    refX="8"
    refY="5"
    markerWidth="6"
    markerHeight="6"
    orient="auto-start-reverse">
    <path
      d="M0,0 L10,5 L0,10 z"
      fill={color}
    />
  </marker>
);

/** Point on a circle, `angle` in degrees counterclockwise from +x, with screen y pointing down. */
const onCircle = (cx: number, cy: number, r: number, angle: number): [number, number] => {
  const a = (angle * Math.PI) / 180;
  return [Math.round((cx + r * Math.cos(a)) * 10) / 10, Math.round((cy - r * Math.sin(a)) * 10) / 10];
};

/** Arc path from `a0` to `a1` (degrees, counterclockwise from +x). */
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const [x0, y0] = onCircle(cx, cy, r, a0);
  const [x1, y1] = onCircle(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 0 : 1;
  return `M${x0},${y0} A${r},${r} 0 ${large} ${sweep} ${x1},${y1}`;
};

/** Short tick marks around a gear, one per tooth. */
const teeth = (cx: number, cy: number, r: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const [x0, y0] = onCircle(cx, cy, r, (i * 360) / n);
    const [x1, y1] = onCircle(cx, cy, r + 3, (i * 360) / n);
    return `M${x0},${y0}L${x1},${y1}`;
  }).join("");

/** A horizontal rail with a carriage on it, the base of the hard stop and limit switch panels. */
const Slide = ({ carriage }: { carriage: number }) => (
  <g>
    <line
      x1={20}
      y1={104}
      x2={160}
      y2={104}
      stroke={METAL}
      strokeWidth={6}
      strokeLinecap="round"
    />
    <rect
      x={carriage}
      y={78}
      width={44}
      height={22}
      rx={3}
      fill={METAL}
      fillOpacity={0.35}
      stroke={INK}
      strokeWidth={1.5}
    />
  </g>
);

const PANEL_W = 176;
const BASE = 160;

/** The common ways to find a mechanism's zero, side by side, with the reference part highlighted. */
export const HomingStrategies = () => {
  const panels: { title: string; sub: string; sub2: string; body: ReactNode }[] = [
    {
      title: "Hard stop",
      sub: "Start on it, or drive into it",
      sub2: "No sensor needed",
      body: (
        <g>
          <Slide carriage={74} />
          <rect
            x={22}
            y={66}
            width={14}
            height={34}
            fill={REF}
            fillOpacity={0.8}
            stroke={REF}
          />
          <line
            x1={112}
            y1={64}
            x2={52}
            y2={64}
            stroke={MOTION}
            strokeWidth={2.5}
            markerEnd="url(#hs-motion)"
          />
        </g>
      ),
    },
    {
      title: "Limit switch",
      sub: "Pressed at one position",
      sub2: "Usually at an end of travel",
      body: (
        <g>
          <Slide carriage={84} />
          <rect
            x={24}
            y={80}
            width={22}
            height={18}
            rx={2}
            fill={REF}
            fillOpacity={0.8}
            stroke={REF}
          />
          <line
            x1={44}
            y1={82}
            x2={66}
            y2={70}
            stroke={REF}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <circle
            cx={67}
            cy={70}
            r={3}
            fill={REF}
          />
          <line
            x1={122}
            y1={62}
            x2={74}
            y2={62}
            stroke={MOTION}
            strokeWidth={2.5}
            markerEnd="url(#hs-motion)"
          />
        </g>
      ),
    },
    {
      title: "Hall effect sensor",
      sub: "Sees a magnet",
      sub2: "Anywhere in the travel",
      body: (
        <g>
          <path
            d={arc(88, 170, 96, 35, 145)}
            fill="none"
            stroke={METAL}
            strokeWidth={10}
          />
          <rect
            x={81}
            y={58}
            width={14}
            height={10}
            fill={INK}
            fillOpacity={0.7}
          />
          <rect
            x={78}
            y={24}
            width={20}
            height={14}
            rx={2}
            fill={REF}
            fillOpacity={0.8}
            stroke={REF}
          />
          {[7, 13].map((r) => (
            <path
              key={r}
              d={arc(88, 58, r, 35, 145)}
              fill="none"
              stroke={REF}
              strokeWidth={1.2}
              strokeDasharray="2 2"
            />
          ))}
          <path
            d={arc(88, 170, 72, 120, 60)}
            fill="none"
            stroke={MOTION}
            strokeWidth={2.5}
            markerEnd="url(#hs-motion)"
          />
        </g>
      ),
    },
    {
      title: "Absolute encoder",
      sub: "Knows its angle at power-up",
      sub2: "Within one turn",
      body: (
        <g>
          <line
            x1={56}
            y1={110}
            x2={130}
            y2={72}
            stroke={METAL}
            strokeWidth={9}
            strokeLinecap="round"
          />
          <circle
            cx={56}
            cy={110}
            r={17}
            fill={REF}
            fillOpacity={0.25}
            stroke={REF}
            strokeWidth={2}
          />
          <line
            x1={56}
            y1={110}
            x2={69}
            y2={103.4}
            stroke={REF}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <circle
            cx={56}
            cy={110}
            r={3}
            fill={INK}
          />
          <path
            d={arc(56, 110, 100, 10, 48)}
            fill="none"
            stroke={MOTION}
            strokeWidth={2.5}
            markerEnd="url(#hs-motion)"
          />
        </g>
      ),
    },
    {
      title: "Two encoders",
      sub: "Different tooth counts",
      sub2: "More than one turn",
      body: (
        <g>
          <circle
            cx={88}
            cy={114}
            r={40}
            fill={METAL}
            fillOpacity={0.25}
            stroke={METAL}
            strokeWidth={1.5}
          />
          <path
            d={teeth(88, 114, 40, 60)}
            stroke={METAL}
          />
          {[
            { at: 132, r: 12, n: 12 },
            { at: 48, r: 14, n: 14 },
          ].map((p) => {
            const [x, y] = onCircle(88, 114, 40 + p.r + 3, p.at);
            return (
              <g key={p.at}>
                <circle
                  cx={x}
                  cy={y}
                  r={p.r}
                  fill={REF}
                  fillOpacity={0.3}
                  stroke={REF}
                  strokeWidth={1.5}
                />
                <path
                  d={teeth(x, y, p.r, p.n)}
                  stroke={REF}
                />
              </g>
            );
          })}
          <path
            d={arc(88, 114, 26, 300, 240)}
            fill="none"
            stroke={MOTION}
            strokeWidth={2.5}
            markerEnd="url(#hs-motion)"
          />
        </g>
      ),
    },
  ];
  return (
    <Figure
      caption={
        <>
          What a mechanism can zero against. Orange marks the reference, the part that tells the robot where the
          mechanism is. Blue arrows show the motion.
        </>
      }>
      <svg
        viewBox={`0 0 ${PANEL_W * 5} 220`}
        role="img"
        aria-label="Hard stop, limit switch, hall effect sensor and magnet, absolute encoder, and two encoders on a turret gear"
        className="mx-auto h-auto w-full max-w-4xl">
        <defs>
          <Arrowhead
            id="hs-motion"
            color={MOTION}
          />
        </defs>
        {panels.map((p, i) => (
          <g
            key={p.title}
            transform={`translate(${i * PANEL_W} 0)`}>
            {p.body}
            <text
              x={PANEL_W / 2}
              y={BASE + 16}
              textAnchor="middle"
              className="fill-fd-foreground text-sm font-semibold">
              {p.title}
            </text>
            <text
              x={PANEL_W / 2}
              y={BASE + 36}
              textAnchor="middle"
              className="fill-fd-muted-foreground text-[13px]">
              {p.sub}
            </text>
            <text
              x={PANEL_W / 2}
              y={BASE + 54}
              textAnchor="middle"
              className="fill-fd-muted-foreground text-[13px]">
              {p.sub2}
            </text>
          </g>
        ))}
      </svg>
    </Figure>
  );
};

/** Hard stops, soft limits, and setpoints along a mechanism's travel, with the margins between them. */
export const LimitMargins = () => {
  const rail = 98;
  const stops = [
    { x0: 26, x1: 42 },
    { x0: 598, x1: 614 },
  ];
  const soft = [112, 528];
  const set = { x0: 196, x1: 444 };
  const label = (x: number, y: number, text: string, color = MUTED, anchor: "start" | "middle" | "end" = "middle") => (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fill={color}
      className="text-[12px]">
      {text}
    </text>
  );
  const bracket = (x0: number, x1: number, y: number) => (
    <path
      d={`M${x0},${y - 5}V${y}H${x1}V${y - 5}`}
      fill="none"
      stroke={MUTED}
      strokeWidth={1.2}
    />
  );
  return (
    <Figure
      caption={
        <>
          Layers of limits along the travel. Setpoints stay inside the soft limits, so an overshoot doesn&apos;t trip
          them. Soft limits stay inside the hard stops, so the mechanism can coast to a stop before it hits metal. The
          zero is often the lower hard stop itself.
        </>
      }>
      <svg
        viewBox="0 36 640 156"
        role="img"
        aria-label="A mechanism's travel with hard stops at each end, soft limits just inside them, and the setpoint range inside the soft limits"
        className="mx-auto h-auto w-full max-w-2xl">
        <line
          x1={42}
          y1={rail}
          x2={598}
          y2={rail}
          stroke={METAL}
          strokeWidth={6}
        />
        <rect
          x={set.x0}
          y={rail - 12}
          width={set.x1 - set.x0}
          height={24}
          fill={MOTION}
          fillOpacity={0.18}
        />
        {label((set.x0 + set.x1) / 2, rail - 20, "Setpoints", MOTION)}
        <rect
          x={298}
          y={rail - 10}
          width={44}
          height={20}
          rx={3}
          fill={METAL}
          fillOpacity={0.5}
          stroke={INK}
          strokeWidth={1.5}
        />
        {stops.map((s) => (
          <rect
            key={s.x0}
            x={s.x0}
            y={rail - 34}
            width={s.x1 - s.x0}
            height={68}
            fill={INK}
            fillOpacity={0.75}
          />
        ))}
        {label(34, rail - 44, "Hard stop", INK)}
        {label(606, rail - 44, "Hard stop", INK)}
        {soft.map((x) => (
          <line
            key={x}
            x1={x}
            y1={rail - 34}
            x2={x}
            y2={rail + 34}
            stroke={REF}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        ))}
        {label(soft[0], rail - 44, "Soft limit", REF)}
        {label(soft[1], rail - 44, "Soft limit", REF)}
        {bracket(42, soft[0], rail + 48)}
        {label((42 + soft[0]) / 2, rail + 64, "Room to coast")}
        {bracket(soft[0], set.x0, rail + 48)}
        {label((soft[0] + set.x0) / 2, rail + 82, "Room to overshoot")}
        {bracket(soft[1], 598, rail + 48)}
        {label((soft[1] + 598) / 2, rail + 64, "Room to coast")}
        {bracket(set.x1, soft[1], rail + 48)}
        {label((set.x1 + soft[1]) / 2, rail + 82, "Room to overshoot")}
      </svg>
    </Figure>
  );
};

/** One panel of {@link EncoderWrap}: an arm's travel around its pivot and where the absolute reading jumps. */
const WrapPanel = ({ wrap, title, sub, good }: { wrap: number; title: string; sub: string; good: boolean }) => {
  const cx = 176;
  const cy = 140;
  const r = 78;
  const [ax, ay] = onCircle(cx, cy, 70, 60);
  const [w0x, w0y] = onCircle(cx, cy, r - 14, wrap);
  const [w1x, w1y] = onCircle(cx, cy, r + 14, wrap);
  const [lx, ly] = onCircle(cx, cy, r + 20, wrap);
  const [zx, zy] = onCircle(cx, cy, r + 14, 0);
  const [ex, ey] = onCircle(cx, cy, r + 16, 200);
  const color = good ? OK : REF;
  return (
    <g>
      <text
        x={cx}
        y={18}
        textAnchor="middle"
        className="fill-fd-foreground text-sm font-semibold">
        {title}
      </text>
      <text
        x={cx}
        y={36}
        textAnchor="middle"
        className="fill-fd-muted-foreground font-mono text-[11px]">
        {sub}
      </text>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={MUTED}
        strokeWidth={1}
        strokeDasharray="3 4"
      />
      <path
        d={arc(cx, cy, r, 0, 200)}
        fill="none"
        stroke={MOTION}
        strokeWidth={6}
        strokeOpacity={0.7}
      />
      <line
        x1={cx}
        y1={cy}
        x2={ax}
        y2={ay}
        stroke={METAL}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill={INK}
      />
      <line
        x1={w0x}
        y1={w0y}
        x2={w1x}
        y2={w1y}
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <text
        x={lx}
        y={ly + (wrap === 270 ? 12 : 4)}
        textAnchor={wrap === 270 ? "middle" : "end"}
        fill={color}
        className="text-[12px] font-semibold">
        Jump
      </text>
      <text
        x={zx}
        y={zy + 4}
        textAnchor="start"
        className="fill-fd-muted-foreground text-[11px]">
        0°
      </text>
      <text
        x={ex}
        y={ey + 14}
        textAnchor="end"
        className="fill-fd-muted-foreground text-[11px]">
        200°
      </text>
    </g>
  );
};

/** An arm that swings over the top, with the absolute encoder's wrap point inside and outside its travel. */
export const EncoderWrap = () => (
  <Figure
    caption={
      <>
        An arm that swings over the top, from 0° (level, in front) to 200° (blue). The absolute reading jumps by a full
        turn at the wrap point. Left: the default wrap point, half a turn from zero, is inside the travel, so an arm
        that powers up past 180° reads a full turn off. Right: the wrap point moved to straight down, where the arm
        never goes.
      </>
    }>
    <svg
      viewBox="0 0 640 260"
      role="img"
      aria-label="Two views of an arm's 200 degree travel: with the encoder's wrap point at 180 degrees, inside the travel, and at 270 degrees, outside it"
      className="mx-auto h-auto w-full max-w-2xl">
      <WrapPanel
        wrap={180}
        title="Default: jump inside the travel"
        sub="AbsoluteSensorDiscontinuityPoint = 0.5"
        good={false}
      />
      <g transform="translate(320 0)">
        <WrapPanel
          wrap={270}
          title="Moved: jump outside the travel"
          sub="AbsoluteSensorDiscontinuityPoint = 0.75"
          good
        />
      </g>
    </svg>
  </Figure>
);
