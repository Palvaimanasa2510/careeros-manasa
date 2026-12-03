import type { SkillItem } from '../types/careeros';

export function ReadinessRingChart({
  score,
  label = 'Readiness',
  size = 132,
}: {
  score: number;
  label?: string;
  size?: number;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="careeros-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="55%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#A78BFA" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#careeros-ring-grad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-bold text-white tabular-nums">
          {clamped}%
        </span>
        <span className="text-[11px] font-medium text-slate-400">{label}</span>
      </div>
    </div>
  );
}

export function SkillRadarChart({ skills }: { skills: SkillItem[] }) {
  const topSkills = skills.slice(0, 6);
  if (topSkills.length < 3) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-slate-400">
        Add at least 3 skills to visualize your competency radar.
      </div>
    );
  }

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 76;
  const levels = [1, 2, 3, 4, 5];
  const angleStep = (Math.PI * 2) / topSkills.length;

  const getPoint = (index: number, level: number) => {
    const angle = index * angleStep - Math.PI / 2;
    const r = (level / 5) * maxR;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const dataPoints = topSkills
    .map((s, i) => {
      const pt = getPoint(i, Math.max(1, Math.min(5, s.level)));
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[240px] h-auto overflow-visible"
        aria-label="Skill competency radar"
      >
        <defs>
          <linearGradient id="radar-fill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(59, 130, 246, 0.35)" />
            <stop offset="100%" stopColor="rgba(167, 139, 250, 0.25)" />
          </linearGradient>
        </defs>

        {levels.map((lvl) => {
          const ringPts = topSkills
            .map((_, i) => {
              const p = getPoint(i, lvl);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={lvl}
              points={ringPts}
              fill="none"
              stroke="rgba(148, 163, 184, 0.14)"
              strokeWidth={1}
            />
          );
        })}

        {topSkills.map((skill, i) => {
          const outer = getPoint(i, 5);
          const labelPt = getPoint(i, 6.2);
          const anchor =
            labelPt.x < cx - 10
              ? 'end'
              : labelPt.x > cx + 10
                ? 'start'
                : 'middle';
          return (
            <g key={skill.name}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth={1}
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor={anchor}
                dominantBaseline="middle"
                className="fill-slate-300 text-[10px] font-medium"
              >
                {skill.name.length > 14
                  ? `${skill.name.slice(0, 12)}…`
                  : skill.name}
              </text>
            </g>
          );
        })}

        <polygon
          points={dataPoints}
          fill="url(#radar-fill)"
          stroke="#38BDF8"
          strokeWidth={1.75}
        />

        {topSkills.map((skill, i) => {
          const pt = getPoint(i, Math.max(1, Math.min(5, skill.level)));
          return (
            <circle
              key={skill.name}
              cx={pt.x}
              cy={pt.y}
              r={3}
              fill="#60A5FA"
              stroke="#060B18"
              strokeWidth={1.5}
            />
          );
        })}
      </svg>
    </div>
  );
}

export function WeeklyMomentumChart({
  streakDays,
  completedMilestones,
}: {
  streakDays: number;
  completedMilestones: number;
}) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const baseHeights = [45, 70, 55, 85, 65, 92, Math.min(100, 40 + streakDays * 4 + completedMilestones * 8)];

  return (
    <div className="flex items-end justify-between gap-2 h-28 pt-3">
      {days.map((day, idx) => {
        const h = Math.max(18, Math.min(100, baseHeights[idx]));
        const isToday = idx === days.length - 1;
        return (
          <div key={day} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
            <div className="w-full max-w-[24px] flex-1 flex items-end">
              <div
                style={{ height: `${h}%` }}
                className={`w-full rounded-t-md transition-all duration-300 ${
                  isToday
                    ? 'bg-gradient-to-t from-blue-600 via-cyan-400 to-indigo-400'
                    : 'bg-slate-700/60 hover:bg-blue-500/50'
                }`}
                title={`${day}: ${Math.round((h / 100) * 3.5 * 10) / 10} hrs focused`}
              />
            </div>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {day}
            </span>
          </div>
        );
      })}
    </div>
  );
}
