import { useEffect, useRef, useState } from "react";

interface Props {
  yearFilled: number;
  ageYears: number;
  volumeLitres: number;
  angelsSharePct: number;
}

/**
 * Cutaway cross-section of an upright cask. Auto-plays through every year
 * since fill, lowering the whisky-coloured liquid as the angels take their
 * share. The total loss matches `angelsSharePct`; intermediate years are
 * interpolated linearly.
 */
export function LiquidLevelSim({
  yearFilled,
  ageYears,
  volumeLitres,
  angelsSharePct,
}: Props) {
  const [yearOffset, setYearOffset] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  useEffect(() => {
    const SECONDS_PER_YEAR = 0.45;
    const HOLD_AT_END_S = 1.4;
    const totalDuration = ageYears * SECONDS_PER_YEAR + HOLD_AT_END_S;

    const tick = (now: number) => {
      if (!lastTickRef.current) lastTickRef.current = now;
      const elapsed = ((now - lastTickRef.current) / 1000) % totalDuration;
      const next = Math.min(elapsed / SECONDS_PER_YEAR, ageYears);
      setYearOffset(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTickRef.current = 0;
    };
  }, [ageYears]);

  const lossFrac = (angelsSharePct / 100) * (yearOffset / Math.max(ageYears, 1));
  const remainingFrac = 1 - lossFrac;
  const currentLitres = volumeLitres * remainingFrac;
  const currentYear = yearFilled + yearOffset;

  const W = 220;
  const H = 280;
  const interiorTop = 40;
  const interiorBottom = 240;
  const interiorHeight = interiorBottom - interiorTop;
  const liquidTop = interiorTop + interiorHeight * (1 - remainingFrac);

  return (
    <div className="liquid-sim">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="liquid-sim-svg"
        role="img"
        aria-label="Cask liquid level over time"
      >
        <defs>
          <clipPath id="cask-interior">
            <path d="M 50 40 Q 30 140, 50 240 L 170 240 Q 190 140, 170 40 Z" />
          </clipPath>
          <linearGradient id="whisky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#d18a2c" />
            <stop offset="100%" stopColor="#7a3f0c" />
          </linearGradient>
          <linearGradient id="staves" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#3a2515" />
            <stop offset="50%" stopColor="#6a4022" />
            <stop offset="100%" stopColor="#3a2515" />
          </linearGradient>
        </defs>

        {/* cask body (back of cutaway) */}
        <path
          d="M 50 40 Q 30 140, 50 240 L 170 240 Q 190 140, 170 40 Z"
          fill="url(#staves)"
        />
        {/* interior shadow */}
        <path
          d="M 56 46 Q 38 140, 56 234 L 164 234 Q 182 140, 164 46 Z"
          fill="#1a0f06"
          opacity="0.85"
          clipPath="url(#cask-interior)"
        />
        {/* whisky liquid */}
        <rect
          x="0"
          y={liquidTop}
          width={W}
          height={interiorBottom - liquidTop}
          fill="url(#whisky)"
          clipPath="url(#cask-interior)"
        />
        {/* surface highlight */}
        <ellipse
          cx={W / 2}
          cy={liquidTop + 1}
          rx={(W / 2 - 50) + 18 * (remainingFrac)}
          ry="3"
          fill="#f0c982"
          opacity="0.55"
          clipPath="url(#cask-interior)"
        />
        {/* iron hoops */}
        {[60, 120, 220].map((y) => (
          <rect
            key={y}
            x="28"
            y={y}
            width="164"
            height="6"
            fill="#1a1208"
            clipPath="url(#cask-interior)"
          />
        ))}
        {/* outline */}
        <path
          d="M 50 40 Q 30 140, 50 240 L 170 240 Q 190 140, 170 40 Z"
          fill="none"
          stroke="#1a0f06"
          strokeWidth="2"
        />
      </svg>
      <dl className="liquid-sim-stats">
        <div>
          <dt>Year</dt>
          <dd>{Math.floor(currentYear)}</dd>
        </div>
        <div>
          <dt>In cask</dt>
          <dd>{currentLitres.toFixed(0)} L</dd>
        </div>
        <div>
          <dt>Lost to angels</dt>
          <dd>{(volumeLitres - currentLitres).toFixed(0)} L</dd>
        </div>
      </dl>
    </div>
  );
}
