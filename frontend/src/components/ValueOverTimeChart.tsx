interface Props {
  yearFilled: number;
  ageYears: number;
  currentValue: number;
}

/**
 * Synthesised value-over-time series. Assumes ~7% CAGR with a touch of noise
 * keyed off the year, so the line is consistent for the same cask.
 */
function generateSeries(yearFilled: number, ageYears: number, currentValue: number) {
  const initial = currentValue / Math.pow(1.07, ageYears);
  const points: { year: number; value: number }[] = [];
  for (let i = 0; i <= ageYears; i++) {
    const year = yearFilled + i;
    const compounded = initial * Math.pow(1.07, i);
    const wiggle = 1 + (Math.sin(year * 1.3 + ageYears) * 0.05);
    points.push({ year, value: Math.round(compounded * wiggle) });
  }
  if (points.length > 0) points[points.length - 1].value = currentValue;
  return points;
}

export function ValueOverTimeChart({ yearFilled, ageYears, currentValue }: Props) {
  const series = generateSeries(yearFilled, ageYears, currentValue);
  const W = 540;
  const H = 240;
  const padX = 56;
  const padY = 28;
  const minV = Math.min(...series.map((p) => p.value));
  const maxV = Math.max(...series.map((p) => p.value));
  const xAt = (i: number) =>
    padX + ((W - 2 * padX) * i) / Math.max(series.length - 1, 1);
  const yAt = (v: number) =>
    H - padY - ((H - 2 * padY) * (v - minV)) / Math.max(maxV - minV, 1);

  const path = series
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yAt(p.value).toFixed(1)}`)
    .join(" ");
  const fillPath = `${path} L ${xAt(series.length - 1).toFixed(1)} ${H - padY} L ${xAt(0).toFixed(1)} ${H - padY} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="value-chart" role="img" aria-label="Value over time">
      <defs>
        <linearGradient id="vgrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#7c1310" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7c1310" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* baseline */}
      <line
        x1={padX}
        x2={W - padX}
        y1={H - padY}
        y2={H - padY}
        stroke="#301f00"
        strokeWidth="1"
      />
      <path d={fillPath} fill="url(#vgrad)" />
      <path d={path} fill="none" stroke="#7c1310" strokeWidth="2.4" strokeLinejoin="round" />
      {/* current value dot */}
      <circle
        cx={xAt(series.length - 1)}
        cy={yAt(series[series.length - 1].value)}
        r="4"
        fill="#7c1310"
      />
      {series.length > 1 && (
        <>
          <text x={xAt(0)} y={H - 8} fill="#301f00" fontSize="13" fontWeight="500">
            {series[0].year}
          </text>
          <text
            x={xAt(series.length - 1)}
            y={H - 8}
            fill="#301f00"
            fontSize="13"
            textAnchor="end"
            fontWeight="500"
          >
            {series[series.length - 1].year}
          </text>
          <text x={6} y={padY + 4} fill="#301f00" fontSize="13" fontWeight="500">
            £{maxV >= 1000 ? `${(maxV / 1000).toFixed(0)}k` : maxV}
          </text>
          <text x={6} y={H - padY + 4} fill="#301f00" fontSize="13" fontWeight="500">
            £{minV >= 1000 ? `${(minV / 1000).toFixed(0)}k` : minV}
          </text>
        </>
      )}
    </svg>
  );
}
