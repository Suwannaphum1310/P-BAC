import { useId } from 'react';
import { CloudMoon, CloudSun, MoonStar, Sun, Sunrise } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TimePeriod = 'morning' | 'noon' | 'afternoon' | 'evening' | 'midnight';

export interface TimeOfDayInfo {
  period: TimePeriod;
  statusLabel: 'เช้า' | 'กลางวัน' | 'บ่าย' | 'เย็น' | 'เที่ยงคืน';
  greeting: string;
  timeRange: string;
}

/**
 * Determine current Thai time-of-day period across all 24 hours.
 */
export function getTimeOfDayInfo(date: Date): TimeOfDayInfo {
  const hour = date.getHours();

  if (hour >= 5 && hour < 11) {
    return {
      period: 'morning',
      statusLabel: 'เช้า',
      greeting: 'สวัสดีตอนเช้า',
      timeRange: '05:00 - 10:59',
    };
  }
  if (hour >= 11 && hour < 13) {
    return {
      period: 'noon',
      statusLabel: 'กลางวัน',
      greeting: 'สวัสดีตอนกลางวัน',
      timeRange: '11:00 - 12:59',
    };
  }
  if (hour >= 13 && hour < 17) {
    return {
      period: 'afternoon',
      statusLabel: 'บ่าย',
      greeting: 'สวัสดีตอนบ่าย',
      timeRange: '13:00 - 16:59',
    };
  }
  if (hour >= 17 && hour < 20) {
    return {
      period: 'evening',
      statusLabel: 'เย็น',
      greeting: 'สวัสดีตอนเย็น',
      timeRange: '17:00 - 19:59',
    };
  }
  return {
    period: 'midnight',
    statusLabel: 'เที่ยงคืน',
    greeting: 'สวัสดีตอนดึก',
    timeRange: '20:00 - 04:59',
  };
}

export function TimeOfDayBadgeIcon({
  period,
  size = 15,
  className,
}: {
  period: TimePeriod;
  size?: number;
  className?: string;
}) {
  switch (period) {
    case 'morning':
      return <Sunrise size={size} className={cn('text-amber-500 dark:text-amber-300', className)} />;
    case 'noon':
      return <Sun size={size} className={cn('text-amber-500 dark:text-yellow-300 animate-celestial-spin', className)} />;
    case 'afternoon':
      return <CloudSun size={size} className={cn('text-orange-500 dark:text-orange-300', className)} />;
    case 'evening':
      return <CloudMoon size={size} className={cn('text-purple-500 dark:text-purple-300', className)} />;
    case 'midnight':
      return <MoonStar size={size} className={cn('text-indigo-500 dark:text-indigo-300', className)} />;
  }
}

/**
 * Animated soft atmospheric sky orbs & drifting clouds rendered inside the hero banner background.
 */
export function TimeOfDayBannerBackdrop({
  date,
  variant = 'adaptive',
}: {
  date: Date;
  variant?: 'adaptive' | 'banner';
}) {
  const { period } = getTimeOfDayInfo(date);

  const atmosphereMap: Record<TimePeriod, { primary: string; secondary: string }> = {
    morning: {
      primary:
        variant === 'adaptive'
          ? 'bg-amber-300/35 dark:bg-amber-400/20'
          : 'bg-amber-300/25 dark:bg-amber-300/20',
      secondary:
        variant === 'adaptive'
          ? 'bg-amber-300/30 dark:bg-amber-400/15'
          : 'bg-amber-200/20 dark:bg-orange-400/15',
    },
    noon: {
      primary:
        variant === 'adaptive'
          ? 'bg-sky-300/35 dark:bg-sky-400/20'
          : 'bg-sky-300/25 dark:bg-cyan-300/20',
      secondary:
        variant === 'adaptive'
          ? 'bg-amber-200/35 dark:bg-amber-300/15'
          : 'bg-amber-200/20 dark:bg-amber-300/15',
    },
    afternoon: {
      primary:
        variant === 'adaptive'
          ? 'bg-orange-300/35 dark:bg-orange-400/20'
          : 'bg-orange-300/25 dark:bg-amber-400/20',
      secondary:
        variant === 'adaptive'
          ? 'bg-sky-200/35 dark:bg-sky-400/15'
          : 'bg-amber-100/20 dark:bg-orange-300/15',
    },
    evening: {
      primary:
        variant === 'adaptive'
          ? 'bg-amber-300/35 dark:bg-purple-500/25'
          : 'bg-amber-300/25 dark:bg-purple-400/25',
      secondary:
        variant === 'adaptive'
          ? 'bg-purple-300/30 dark:bg-amber-500/20'
          : 'bg-purple-300/20 dark:bg-amber-400/20',
    },
    midnight: {
      primary:
        variant === 'adaptive'
          ? 'bg-indigo-300/30 dark:bg-indigo-500/25'
          : 'bg-indigo-300/20 dark:bg-indigo-400/25',
      secondary:
        variant === 'adaptive'
          ? 'bg-violet-300/25 dark:bg-violet-500/20'
          : 'bg-violet-300/20 dark:bg-purple-500/20',
    },
  };

  const aura = atmosphereMap[period];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Right-hand sky orbs */}
      <div
        className={cn(
          'absolute -top-12 right-6 w-64 h-64 rounded-full blur-3xl transition-colors duration-1000',
          aura.primary
        )}
      />
      <div
        className={cn(
          'absolute -bottom-16 right-32 w-56 h-56 rounded-full blur-3xl transition-colors duration-1000',
          aura.secondary
        )}
      />

      {/* Ambient twinkling stars during midnight/evening */}
      {(period === 'midnight' || period === 'evening') && (
        <>
          <span className="absolute top-5 right-44 w-1.5 h-1.5 rounded-full bg-indigo-400/50 dark:bg-white/60 animate-star-twinkle" />
          <span
            className="absolute top-12 right-64 w-1 h-1 rounded-full bg-violet-400/50 dark:bg-indigo-200/70 animate-star-twinkle"
            style={{ animationDelay: '0.8s' }}
          />
          <span
            className="absolute bottom-7 right-20 w-1.5 h-1.5 rounded-full bg-indigo-400/40 dark:bg-amber-200/60 animate-star-twinkle"
            style={{ animationDelay: '1.4s' }}
          />
        </>
      )}
    </div>
  );
}

/**
 * Custom 3D-shaded soft SVG celestial + cloud artwork inspired by soft glass weather widgets.
 * Each of the 5 periods (เช้า / กลางวัน / บ่าย / เย็น / เที่ยงคืน) has distinct, unmistakable imagery.
 */
function WeatherStyleArtwork({ period }: { period: TimePeriod }) {
  const uid = useId().replace(/:/g, '');
  const sunGrad = `sun-${uid}`;
  const moonGrad = `moon-${uid}`;
  const cloudGrad = `cloud-${uid}`;
  const duskCloudGrad = `dusk-${uid}`;
  const nightCloudGrad = `night-${uid}`;

  return (
    <svg
      viewBox="0 0 64 56"
      className="w-14 h-12 shrink-0 drop-shadow-[0_4px_10px_rgba(15,23,42,0.22)] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={sunGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={moonGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="55%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#EAB308" />
        </linearGradient>
        <linearGradient id={cloudGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={duskCloudGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="55%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id={nightCloudGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="55%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>

      {/* 1. เช้า (Morning 05:00-10:59): Warm golden sunrise emerging above horizon + light mist cloud */}
      {period === 'morning' && (
        <g>
          {/* Sunrise horizon glow */}
          <line
            x1="8"
            y1="34"
            x2="46"
            y2="34"
            stroke="#FDE047"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.7"
          />
          <g className="animate-celestial-bob" style={{ transformOrigin: '27px 26px' }}>
            {/* Morning rays */}
            {[-50, 0, 50].map((angle) => (
              <line
                key={angle}
                x1="27"
                y1="7"
                x2="27"
                y2="12"
                stroke="#FDE047"
                strokeWidth="2.8"
                strokeLinecap="round"
                transform={`rotate(${angle} 27 27)`}
              />
            ))}
            <path d="M15 33a12 12 0 0 1 24 0Z" fill={`url(#${sunGrad})`} />
            <circle cx="27" cy="27" r="14.5" fill="#FDE047" opacity="0.16" />
          </g>
          <g className="animate-cloud-gentle">
            <path
              d="M22 44h23a7.5 7.5 0 0 0 1-14.9 9.5 9.5 0 0 0-18.3-2.3A7.5 7.5 0 0 0 22 44Z"
              fill={`url(#${cloudGrad})`}
            />
          </g>
        </g>
      )}

      {/* 2. กลางวัน (Noon 11:00-12:59): Bright radiant spinning midday sun (no clouds) */}
      {period === 'noon' && (
        <g className="animate-celestial-bob">
          <g className="animate-celestial-spin" style={{ transformOrigin: '31px 28px' }}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <line
                key={angle}
                x1="31"
                y1="6"
                x2="31"
                y2="11.5"
                stroke="#FACC15"
                strokeWidth="3.2"
                strokeLinecap="round"
                transform={`rotate(${angle} 31 28)`}
              />
            ))}
          </g>
          <circle cx="31" cy="28" r="13.5" fill={`url(#${sunGrad})`} />
          <circle cx="31" cy="28" r="17.5" fill="#FDE047" opacity="0.22" />
        </g>
      )}

      {/* 3. บ่าย (Afternoon 13:00-16:59): Warm afternoon sun peeking behind fluffy white sky cloud */}
      {period === 'afternoon' && (
        <g>
          <g className="animate-celestial-spin" style={{ transformOrigin: '22px 19px' }}>
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <line
                key={angle}
                x1="22"
                y1="5"
                x2="22"
                y2="8.5"
                stroke="#FBBF24"
                strokeWidth="2.6"
                strokeLinecap="round"
                transform={`rotate(${angle} 22 19)`}
              />
            ))}
          </g>
          <circle cx="22" cy="19" r="9.5" fill={`url(#${sunGrad})`} />
          <g className="animate-cloud-gentle">
            <path
              d="M17 43h28a9.5 9.5 0 0 0 1.3-18.9A12 12 0 0 0 23 21a9.8 9.8 0 0 0-6 22Z"
              fill={`url(#${cloudGrad})`}
            />
          </g>
        </g>
      )}

      {/* 4. เย็น (Evening 17:00-19:59): Glowing golden crescent moon peeking cleanly over purple twilight cloud */}
      {period === 'evening' && (
        <g>
          {/* Evening star twinkling */}
          <path
            d="M46 10l1.1 2.4 2.4 1.1-2.4 1.1-1.1 2.4-1.1-2.4-2.4-1.1 2.4-1.1z"
            fill="#FDE047"
            className="animate-star-twinkle"
          />
          {/* Clear crescent moon positioned high above twilight cloud */}
          <g className="animate-celestial-bob" style={{ transformOrigin: '27px 19px' }}>
            <circle cx="27" cy="19" r="12.5" fill="#FDE047" opacity="0.16" />
            <path
              d="M30 8.5a9.8 9.8 0 1 0 9.4 12.6A8 8 0 0 1 30 8.5Z"
              fill={`url(#${moonGrad})`}
            />
          </g>
          {/* Soft purple-lavender twilight cloud */}
          <g className="animate-cloud-gentle">
            <path
              d="M17 45h28a8.6 8.6 0 0 0 1.2-17.1A11 11 0 0 0 23.4 25a8.6 8.6 0 0 0-6.4 20Z"
              fill={`url(#${duskCloudGrad})`}
            />
          </g>
        </g>
      )}

      {/* 5. เที่ยงคืน (Midnight 20:00-04:59): Clear bright golden crescent moon + stars + dark indigo night cloud */}
      {period === 'midnight' && (
        <g>
          {/* Twinkling stars */}
          <path
            d="M47 10l1.2 2.6 2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2 2.6-1.2z"
            fill="#FDE047"
            className="animate-star-twinkle"
          />
          <circle
            cx="14"
            cy="11"
            r="1.6"
            fill="#FEF08A"
            className="animate-star-twinkle"
            style={{ animationDelay: '1.1s' }}
          />
          <circle
            cx="49"
            cy="24"
            r="1.2"
            fill="#E0E7FF"
            className="animate-star-twinkle"
            style={{ animationDelay: '0.5s' }}
          />
          {/* Prominently visible glowing crescent moon above cloud */}
          <g className="animate-celestial-bob" style={{ transformOrigin: '28px 18px' }}>
            <circle cx="29" cy="18" r="13" fill="#FDE047" opacity="0.16" />
            <path
              d="M31 7.5a10.5 10.5 0 1 0 10.2 13.6A8.6 8.6 0 0 1 31 7.5Z"
              fill={`url(#${moonGrad})`}
            />
          </g>
          {/* Soft slate-indigo night cloud tucked below */}
          <g className="animate-cloud-gentle">
            <path
              d="M17 45h27a8.5 8.5 0 0 0 1.1-16.9A10.8 10.8 0 0 0 23.4 25.5a8.5 8.5 0 0 0-6.4 19.5Z"
              fill={`url(#${nightCloudGrad})`}
            />
          </g>
        </g>
      )}
    </svg>
  );
}

interface TimeOfDayPillProps {
  date: Date;
  variant?: 'adaptive' | 'banner';
  className?: string;
}

/**
 * Sheer weather-style background status pill showing ONLY เช้า / กลางวัน / บ่าย / เย็น / เที่ยงคืน
 * with distinct protruding continuously animated celestial art per period, supporting Light & Dark modes.
 */
export default function TimeOfDayPill({
  date,
  variant = 'adaptive',
  className,
}: TimeOfDayPillProps) {
  const info = getTimeOfDayInfo(date);

  const adaptiveTintMap: Record<TimePeriod, string> = {
    morning:
      'from-amber-400/15 via-orange-300/10 to-transparent border-amber-300/60 dark:from-amber-400/15 dark:via-orange-400/10 dark:to-white/[0.02] dark:border-amber-300/25',
    noon:
      'from-sky-400/15 via-amber-300/10 to-transparent border-sky-300/60 dark:from-sky-400/15 dark:via-yellow-400/10 dark:to-white/[0.02] dark:border-sky-300/25',
    afternoon:
      'from-orange-400/15 via-amber-300/10 to-transparent border-orange-300/60 dark:from-orange-400/15 dark:via-amber-400/10 dark:to-white/[0.02] dark:border-orange-300/25',
    evening:
      'from-amber-400/15 via-purple-400/10 to-transparent border-purple-300/60 dark:from-amber-500/20 dark:via-purple-500/15 dark:to-white/[0.02] dark:border-purple-300/30',
    midnight:
      'from-indigo-400/15 via-slate-400/10 to-transparent border-indigo-300/60 dark:from-indigo-500/20 dark:via-violet-500/15 dark:to-white/[0.02] dark:border-indigo-300/30',
  };

  const bannerTintMap: Record<TimePeriod, string> = {
    morning: 'bg-amber-400/15 dark:bg-amber-950/30 border-amber-200/35 dark:border-amber-300/25',
    noon: 'bg-sky-400/15 dark:bg-sky-950/30 border-sky-200/35 dark:border-sky-300/25',
    afternoon: 'bg-orange-400/15 dark:bg-orange-950/30 border-orange-200/35 dark:border-orange-300/25',
    evening: 'bg-purple-500/20 dark:bg-purple-950/40 border-purple-200/35 dark:border-purple-300/30',
    midnight: 'bg-indigo-500/25 dark:bg-indigo-950/45 border-indigo-200/35 dark:border-indigo-300/30',
  };

  const pillContainerStyle =
    variant === 'adaptive'
      ? cn(
          'bg-gradient-to-r text-slate-800 shadow-sm shadow-slate-200/40 dark:text-white/95 dark:shadow-none',
          adaptiveTintMap[info.period]
        )
      : cn('text-white shadow-sm', bannerTintMap[info.period]);

  return (
    <div
      title={`สถานะช่วงเวลา: ${info.statusLabel} (${info.timeRange})`}
      className={cn(
        'relative inline-flex items-center pl-12 pr-5 py-2 min-h-[42px] rounded-2xl border backdrop-blur-md select-none transition-all duration-700',
        pillContainerStyle,
        className
      )}
    >
      {/* Protruding soft 3D SVG cloud/sun/moon graphic on left corner (weather card style) */}
      <div className="pointer-events-none absolute -left-3 -top-2.5">
        <WeatherStyleArtwork period={info.period} />
      </div>

      {/* Concise single period status label: เช้า / กลางวัน / บ่าย / เย็น / เที่ยงคืน */}
      <span className="text-sm sm:text-base font-bold tracking-wide leading-none">
        {info.statusLabel}
      </span>
    </div>
  );
}
