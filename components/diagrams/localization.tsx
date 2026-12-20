import { Figure } from "./figure";

const MUTED = "var(--color-plot-muted)";
const ODOMETRY = "var(--color-plot-3)";
const GYRO = "var(--color-plot-2)";
/** Anything measured from the image, blue as on the Vision pages. */
const VISION = "var(--color-plot-4)";

const POSES = [90, 210, 330, 450, 570];
const ROW = 118;
const R = 22;

/** A factor: a small filled square joined by lines to the poses it connects. */
const Factor = ({ x, y, to, color }: { x: number; y: number; to: number[]; color: string }) => (
  <g>
    {to.map((px) => (
      <line
        key={px}
        x1={x}
        y1={y}
        x2={px}
        y2={ROW}
        stroke={color}
        strokeWidth={2}
      />
    ))}
    <rect
      x={x - 10}
      y={y - 10}
      width={20}
      height={20}
      rx={3}
      fill="var(--color-fd-card)"
      stroke={color}
      strokeWidth={1.2}
    />
    <rect
      rx={1.5}
      x={x - 7}
      y={y - 7}
      width={14}
      height={14}
      fill={color}
    />
  </g>
);

/** A small factor graph for localization: robot poses joined by odometry, with gyro and tag-corner factors. */
export const FactorGraphDiagram = () => (
  <Figure
    caption={
      <>
        Read the five poses from left to right. Each circle is a pose the solver estimates. Each square is a factor.
        Green squares link consecutive poses. Each group of four blue squares comes from one tag observation.
      </>
    }>
    <svg
      viewBox="0 0 640 235"
      role="img"
      aria-label="Factor graph: five robot poses in a row, joined by odometry factors, with a prior on the first pose, gyro factors above, and tag-corner factors below two of the poses"
      className="mx-auto h-auto w-full max-w-2xl">
      <g
        textAnchor="middle"
        fontSize={14}
        fontWeight={550}
        className="fill-fd-foreground">
        <text
          x={330}
          y={18}>
          Gyro readings
        </text>
        <text
          x={150}
          y={93}>
          Odometry
        </text>
        <text
          x={26}
          y={93}>
          Prior
        </text>
        <text
          x={210}
          y={224}>
          4 tag corners
        </text>
        <text
          x={450}
          y={224}>
          4 tag corners
        </text>
      </g>
      <path
        d="M90 46H570"
        stroke={GYRO}
        strokeWidth={33}
        strokeOpacity={0.075}
        strokeLinecap="round"
      />
      {[210, 450].map((x) => (
        <rect
          key={x}
          x={x - 56}
          y={171}
          width={112}
          height={34}
          rx={6}
          fill={VISION}
          fillOpacity={0.1}
        />
      ))}
      {/* Odometry between each pair of poses. */}
      {POSES.slice(1).map((x, i) => (
        <Factor
          key={x}
          x={(x + POSES[i]) / 2}
          y={ROW}
          to={[POSES[i], x]}
          color={ODOMETRY}
        />
      ))}
      <Factor
        x={24}
        y={ROW}
        to={[POSES[0]]}
        color={MUTED}
      />
      {POSES.map((x) => (
        <Factor
          key={x}
          x={x}
          y={46}
          to={[x]}
          color={GYRO}
        />
      ))}
      {/* Tag corners seen from the second and fourth poses. */}
      {[POSES[1], POSES[3]].flatMap((x) =>
        [-36, -12, 12, 36].map((dx) => (
          <Factor
            key={`${x}${dx}`}
            x={x + dx}
            y={188}
            to={[x]}
            color={VISION}
          />
        ))
      )}
      {POSES.map((x, i) => (
        <g key={x}>
          <circle
            cx={x}
            cy={ROW}
            r={R + 5}
            stroke="var(--color-fd-foreground)"
            strokeOpacity=".12"
            strokeWidth={5}
            fill="var(--color-fd-card)"
          />
          <circle
            cx={x}
            cy={ROW}
            r={R}
            className="fill-fd-card"
            stroke="var(--color-fd-foreground)"
            strokeWidth={2}
          />
          <text
            x={x}
            y={ROW}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-fd-foreground text-[15px] italic">
            x
            <tspan
              dy={4}
              className="text-[11px] not-italic">
              {i}
            </tspan>
          </text>
        </g>
      ))}
    </svg>
  </Figure>
);
