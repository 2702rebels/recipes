import { Arrowhead, Comparison, Figure, Key } from "./figure";
import { Chassis, Tread } from "./hardware";

const PUSH = "var(--color-plot-3)";
const SUM = "var(--color-plot-2)";
const STEEL = "var(--color-metal)";
const EDGE = "var(--color-plot-graphite)";

/** A straight arrow from `(x1, y1)` to `(x2, y2)`, using the marker with `id`. */
const Arrow = ({
  x1,
  y1,
  x2,
  y2,
  color,
  marker,
  width = 3,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  marker: string;
  width?: number;
}) => (
  <line
    x1={x1}
    y1={y1}
    x2={x2}
    y2={y2}
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    markerEnd={`url(#${marker})`}
  />
);

/** Diagonal rollers with handedness set by the corner of the chassis. */
const Mecanum = ({ slant }: { slant: number }) => (
  <g>
    <rect
      x={-8}
      y={-18}
      width={16}
      height={36}
      rx={4}
      fill={EDGE}
      stroke={STEEL}
    />
    {[-12, -4, 4, 12].map((y) => (
      <rect
        key={y}
        transform={`translate(0 ${y}) rotate(${slant * 45})`}
        x={-10}
        y={-2.7}
        width={20}
        height={5.4}
        rx={2.7}
        stroke={EDGE}
        fill={STEEL}
      />
    ))}
  </g>
);

/** Tank, mecanum, and swerve viewed from above. Each panel shows one possible drive command. */
export const DrivetrainComparison = () => {
  const panels = [
    { title: "Tank", sub: "Forward, back, and turn", angle: 0 },
    { title: "Mecanum", sub: "Strafe on angled rollers", angle: 90 },
    { title: "Swerve", sub: "Turn each tread to steer", angle: 45 },
  ].map(({ title, sub, angle }) => ({
    title,
    sub,
    body: (
      <g>
        <defs>
          <Arrowhead
            id={`push-${angle}`}
            color={PUSH}
          />
          <Arrowhead
            id={`move-${angle}`}
            color={SUM}
          />
        </defs>
        <Chassis />
        {[-1, 1].flatMap((side) =>
          (angle === 0 ? [-1, 0, 1] : [-1, 1]).map((row) => {
            const slant = -row * side;
            const x = side * (angle === 45 ? 41 : 46);
            const y = row * (angle === 45 ? 41 : 38);
            const direction = angle === 90 ? (slant === -1 ? 45 : 135) : angle;
            return (
              <g
                key={side + "-" + row}
                transform={`translate(${x} ${y})`}>
                {angle === 90 ? (
                  <Mecanum slant={slant} />
                ) : (
                  <g transform={`rotate(${angle})`}>
                    {angle === 45 && (
                      <circle
                        r={19}
                        stroke={STEEL}
                        strokeWidth={3}
                        fill="var(--color-fd-card)"
                      />
                    )}
                    <Tread />
                  </g>
                )}
                <g transform={angle === 0 ? `translate(${side * 24} 12)` : `rotate(${direction})`}>
                  <Arrow
                    x1={0}
                    y1={angle === 0 ? 0 : -3}
                    x2={0}
                    y2={angle === 0 ? -27 : -39}
                    marker={`push-${angle}`}
                    color={PUSH}
                    width={3.2}
                  />
                </g>
              </g>
            );
          })
        )}
        <g transform={`rotate(${angle})`}>
          <Arrow
            x1={0}
            x2={0}
            y1={angle === 45 ? 8 : 23}
            y2={-27}
            color={SUM}
            marker={`move-${angle}`}
            width={4.5}
          />
        </g>
      </g>
    ),
  }));
  return (
    <Figure caption="The thick stripe marks the front. On the mecanum drive, the forward and backward forces cancel, leaving a sideways push. The swerve wheels point along the diagonal they drive.">
      <Comparison
        panels={panels}
        viewBox="-97 -88 194 176"
      />
      <Key
        items={[
          [PUSH, "Push from each wheel"],
          [SUM, "Robot motion"],
        ]}
      />
    </Figure>
  );
};
