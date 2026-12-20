import { Arrowhead, Comparison, Figure, Key } from "./figure";
import { ArmLink, Hub, Plate, Slide } from "./hardware";

const EDGE = "var(--color-plot-graphite)";
const INK = "var(--color-fd-foreground)";
const MUTED = "var(--color-plot-muted)";
const METAL = "var(--color-metal)";
const MOTION = "var(--color-plot-4)";
/** The reference: the sensor, stop, or encoder that tells the robot where the mechanism is. */
const REF = "var(--color-plot-2)";
const OK = "var(--color-plot-3)";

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

/** The reference is orange in each drawing. */
export const HomingStrategies = () => {
  const panels = [
    ...[false, true].map((sw) => ({
      title: sw ? "Limit switch" : "Hard stop",
      sub: sw ? "Trips on contact" : "Physical end of travel",
      sub2: sw ? "Usually at one end" : "No sensor required",
      body: (
        <g>
          <defs>
            <Arrowhead
              id={sw ? "hs-switch" : "hs-stop"}
              color={MOTION}
            />
          </defs>
          <g transform="translate(16 98)">
            <Slide
              width={144}
              carriage={sw ? 101 : 81}
            />
            {sw ? (
              <>
                <Plate
                  x={9}
                  y={-20}
                  width={32}
                  height={20}
                  color={REF}
                />
                <Hub
                  x={16}
                  y={-7}
                  r={4}
                />
                <Hub
                  x={33}
                  y={-7}
                  r={4}
                />
                <path
                  d="M14 -20 54 -30"
                  stroke={REF}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <Hub
                  x={55}
                  y={-30}
                  r={6}
                />
                <path
                  d="M-6 -5H9M-6 -11H9"
                  stroke={MUTED}
                  strokeWidth={2}
                />
              </>
            ) : (
              <>
                <path
                  d="M4 -3 24 -37V-3Z"
                  fill={REF}
                  stroke={EDGE}
                />
                <Plate
                  x={21}
                  y={-41}
                  width={12}
                  height={43}
                  color={REF}
                />
                <Plate
                  x={1}
                  y={-5}
                  width={34}
                  height={9}
                  color={REF}
                />
                <path
                  d="M34 -35V-8"
                  stroke={EDGE}
                  strokeWidth={3}
                />
                <Hub
                  x={10}
                  y={0}
                  r={4}
                />
                <Hub
                  x={27}
                  y={0}
                  r={4}
                />
              </>
            )}
          </g>
          <path
            d={sw ? "M137 46H80" : "M119 46H61"}
            stroke={MOTION}
            strokeWidth={2.8}
            markerEnd={sw ? "url(#hs-switch)" : "url(#hs-stop)"}
          />
        </g>
      ),
    })),
    {
      title: "Hall effect sensor",
      sub: "Detects a magnet",
      sub2: "Anywhere along the path",
      body: (
        <g>
          <defs>
            <Arrowhead
              id="hs-hall"
              color={MOTION}
            />
          </defs>
          <path
            d={arc(88, 172, 94, 38, 142)}
            stroke={EDGE}
            strokeWidth={20}
            fill="none"
          />
          <path
            d={arc(88, 172, 94, 38, 142)}
            stroke={METAL}
            strokeWidth={17}
            fill="none"
          />
          <path
            d={arc(88, 172, 94, 40, 140)}
            stroke={EDGE}
            strokeWidth={5}
            strokeDasharray="3 8"
            fill="none"
          />
          <Plate
            x={78}
            y={60}
            width={20}
            height={10}
            color={EDGE}
          />
          <path
            d="M22 19H59Q67 19 67 26H76M22 25H56Q61 25 61 32H76"
            fill="none"
            stroke={MUTED}
            strokeWidth={2}
          />
          <Plate
            x={72}
            y={18}
            width={32}
            height={22}
            color={REF}
            radius={3}
          />
          <Hub
            x={79}
            y={28}
            r={4}
          />
          <Hub
            x={97}
            y={28}
            r={4}
          />
          <path
            d="M81 40H95"
            stroke={REF}
            strokeWidth={5}
          />
          {[7, 13].map((r) => (
            <path
              key={r}
              d={arc(88, 60, r, 28, 152)}
              stroke={REF}
              strokeWidth={2}
              fill="none"
            />
          ))}
          <path
            d={arc(88, 172, 67, 126, 54)}
            fill="none"
            stroke={MOTION}
            strokeWidth={2.8}
            markerEnd="url(#hs-hall)"
          />
        </g>
      ),
    },
    {
      title: "Absolute encoder",
      sub: "Reads at startup",
      sub2: "Within one turn",
      body: (
        <g>
          <defs>
            <Arrowhead
              id="hs-joint"
              color={MOTION}
            />
          </defs>
          <path
            d="M21 128 38 94H70L87 128Z"
            fill={METAL}
            stroke={EDGE}
          />
          <Plate
            x={17}
            y={125}
            width={74}
            height={8}
          />
          <g transform="translate(54 92) rotate(-26)">
            <ArmLink length={79} />
            <circle
              r={24}
              fill={EDGE}
              stroke={REF}
              strokeWidth={3}
            />
            <circle
              r={19}
              fill="none"
              stroke={REF}
              strokeWidth={4}
              strokeDasharray="1.5 4.47"
            />
            <path
              d="M0 0H23"
              stroke={REF}
              strokeWidth={4}
            />
            <Hub
              r={11}
              color={REF}
            />
          </g>
          <path
            d={arc(54, 92, 98, 3, 54)}
            fill="none"
            stroke={MOTION}
            strokeWidth={2.8}
            markerEnd="url(#hs-joint)"
          />
        </g>
      ),
    },
    {
      title: "Two encoders",
      sub: "Different tooth counts",
      sub2: "Beyond one turn",
      body: (
        <g>
          <defs>
            <Arrowhead
              id="hs-gear"
              color={MOTION}
            />
          </defs>
          <circle
            cx={89}
            cy={89}
            r={44}
            fill={METAL}
            stroke={EDGE}
            strokeWidth={1.5}
          />
          <path
            d={teeth(89, 89, 44, 60)}
            stroke={MUTED}
            strokeWidth={2.5}
          />
          <circle
            cx={89}
            cy={89}
            r={34}
            fill="var(--color-fd-card)"
            stroke={EDGE}
          />
          <Hub
            x={89}
            y={89}
            r={12}
          />
          {Array.from({ length: 8 }, (_, i) => {
            const [x, y] = onCircle(89, 89, 39, i * 45);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={2}
                fill={EDGE}
              />
            );
          })}
          {[
            { at: 135, r: 12, n: 16 },
            { at: 45, r: 16, n: 22 },
          ].map((p) => {
            const [x, y] = onCircle(89, 89, 44 + p.r + 3, p.at);
            return (
              <g key={p.at}>
                <circle
                  cx={x}
                  cy={y}
                  r={p.r}
                  fill={REF}
                  stroke={EDGE}
                />
                <path
                  d={teeth(x, y, p.r, p.n)}
                  stroke={REF}
                  strokeWidth={2.5}
                />
                <Hub
                  x={x}
                  y={y}
                  r={p.r * 0.65}
                />
              </g>
            );
          })}
          <path
            d={arc(89, 89, 24, 278, 42)}
            stroke={MOTION}
            strokeWidth={2.5}
            fill="none"
            markerEnd="url(#hs-gear)"
          />
        </g>
      ),
    },
  ];
  return (
    <Figure caption="Find the orange part in each mechanism. It gives the robot a reference for its position.">
      <Comparison
        panels={panels}
        viewBox="0 0 176 148"
      />
      <Key
        items={[
          [REF, "Position reference"],
          [MOTION, "Motion"],
        ]}
      />
    </Figure>
  );
};

/** Hard stops, soft limits, and setpoints along a mechanism's travel, with the margins between them. */
export const LimitMargins = () => {
  const sides = [false, true];
  return (
    <Figure caption="Leave room for the carriage to overshoot its target before reaching a soft limit. Beyond the soft limit, leave room to coast before the hard stop.">
      <svg
        viewBox="0 0 640 186"
        role="img"
        aria-label="A carriage between two hard stops. Each end has room for overshoot and coasting."
        className="mx-auto h-auto w-full max-w-2xl">
        <defs>
          <pattern
            id="lm-hatch"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)">
            <path
              d="M0 0V7"
              stroke={REF}
              strokeOpacity=".4"
              strokeWidth="3"
            />
          </pattern>
        </defs>
        <rect
          x={220}
          y={43}
          width={200}
          height={78}
          rx={4}
          fill={MOTION}
          fillOpacity={0.13}
        />
        <path
          d="M220 121V43H420V121"
          stroke={MOTION}
          fill="none"
          strokeWidth={1.5}
        />
        <text
          x={320}
          y={31}
          textAnchor="middle"
          fill={INK}
          className="text-sm font-semibold">
          Setpoint range
        </text>
        <g transform="translate(44 92)">
          <Slide
            width={552}
            carriage={276}
          />
        </g>
        {sides.map((right) => (
          <g key={right ? "right" : "left"}>
            <g transform={right ? "translate(640 0) scale(-1 1)" : undefined}>
              <rect
                x={44}
                y={43}
                width={84}
                height={78}
                fill="url(#lm-hatch)"
              />
              <Plate
                x={26}
                y={48}
                width={18}
                height={68}
                color={EDGE}
              />
              <Hub
                x={35}
                y={59}
                r={5}
              />
              <Hub
                x={35}
                y={105}
                r={5}
              />
              <path
                d="M128 37V126"
                stroke={REF}
                strokeDasharray="6 4"
                strokeWidth={2.4}
              />
              <path
                d="M44 129v6H128v-6m0 6H220v-6"
                fill="none"
                stroke={MUTED}
              />
              <circle
                cx={128}
                cy={135}
                r={2.5}
                fill={MUTED}
              />
            </g>
            <g
              textAnchor="middle"
              fill={INK}
              className="text-[13px] font-medium">
              <text
                x={right ? 602 : 38}
                y={31}>
                Hard stop
              </text>
              <text
                x={right ? 512 : 128}
                y={31}
                fill={REF}>
                Soft limit
              </text>
              <text
                x={right ? 554 : 86}
                y={156}>
                Coast
              </text>
              <text
                x={right ? 466 : 174}
                y={156}>
                Overshoot
              </text>
            </g>
          </g>
        ))}
      </svg>
    </Figure>
  );
};

/** One panel of {@link EncoderWrap}: an arm's travel around its pivot and where the absolute reading jumps. */
const WrapPanel = ({ wrap, title, sub, good }: { wrap: number; title: string; sub: string; good: boolean }) => {
  const cx = 167;
  const cy = 140;
  const r = 78;
  const [jumpX, jumpY] = onCircle(cx, cy, r, wrap);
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
      <path
        d={`M${cx} ${cy}L${cx + r} ${cy} A${r} ${r} 0 1 0 ${onCircle(cx, cy, r, 200).join(" ")}Z`}
        fill={MOTION}
        fillOpacity={0.1}
      />
      {Array.from({ length: 36 }, (_, i) => {
        const [x, y] = onCircle(cx, cy, i % 3 === 0 ? r - 14 : r - 10, i * 10);
        const [u, v] = onCircle(cx, cy, r - 6, i * 10);
        return (
          <line
            key={i}
            x1={x}
            y1={y}
            x2={u}
            y2={v}
            stroke={MUTED}
            strokeWidth={i % 3 === 0 ? 1.5 : 1}
            strokeOpacity=".65"
          />
        );
      })}
      <path
        d={`M${cx - 53} ${cy}h106`}
        stroke={MUTED}
        strokeDasharray="3 4"
      />
      <g transform={`translate(${cx} ${cy}) rotate(-60)`}>
        <ArmLink length={56} />
      </g>
      <circle
        cx={jumpX}
        cy={jumpY}
        r={12}
        fill={color}
        fillOpacity=".2"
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
  <Figure caption="The blue arc shows a 200° swing from horizontal. At 180° the encoder reading jumps a full turn during the move. Moving the jump to 270° puts it outside the arm’s travel.">
    <div className="grid gap-2 @md:grid-cols-2">
      {[180, 270].map((wrap) => (
        <svg
          key={wrap}
          viewBox="0 0 320 268"
          role="img"
          aria-label={`Arm travel from 0 to 200 degrees with the encoder jump at ${wrap} degrees`}
          className="mx-auto h-auto w-full max-w-xs">
          <WrapPanel
            wrap={wrap}
            title={wrap === 180 ? "Jump inside travel" : "Jump outside travel"}
            sub={`AbsoluteSensorDiscontinuityPoint = ${wrap / 360}`}
            good={wrap === 270}
          />
        </svg>
      ))}
    </div>
  </Figure>
);
