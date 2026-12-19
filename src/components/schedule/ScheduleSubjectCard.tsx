import { MapPin, User, Edit2, Clock } from 'lucide-react';
import { ScheduleEntry } from '@/services/scheduleService';

interface ScheduleSubjectCardProps {
  entry: ScheduleEntry;
  onClick?: () => void;
  editable?: boolean;
  dayColorAccent?: string;
  showYearBadge?: boolean;
}

export function ScheduleSubjectCard({
  entry,
  onClick,
  editable = false,
  showYearBadge = false,
}: ScheduleSubjectCardProps) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      className="group relative min-h-[96px] w-full flex flex-col justify-between rounded-2xl p-3 bg-white/70 dark:bg-white/[0.05] hover:bg-white/95 dark:hover:bg-white/[0.10] border border-slate-200/80 dark:border-white/10 backdrop-blur-xl shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden text-center "
    >
      {/* Centered Large Subject Title — Generous horizontal space, relaxed line height, no cramped text */}
      <div className="flex-1 flex items-center justify-center py-1 px-1">
        <h4 className="text-sm md:text-[15px] font-bold text-slate-900 dark:text-white leading-relaxed text-center break-words group-hover:text-primary transition-colors tracking-normal">
          {entry.subject_name || 'ไม่มีชื่อวิชา'}
        </h4>
      </div>

      {/* Badges Flow Row — Clean frosted glass pills in normal layout (no absolute overlaps) */}
      {(showYearBadge || entry.period_span > 1 || entry.room_name || entry.teacher_name) && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-slate-200/50 dark:border-white/[0.06] mt-auto">
          {showYearBadge && entry.year && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/10 dark:bg-primary/20 text-primary dark:text-amber-300 border border-primary/20 dark:border-amber-500/30 text-[11px] font-bold shrink-0">
              ปี {entry.year}
            </span>
          )}
          {/* Period Span Pill (only if > 1) */}
          {entry.period_span > 1 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/90 dark:bg-white/[0.08] text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-white/10 text-[11px] font-medium font-mono shrink-0">
              <Clock size={10} className="text-slate-400 dark:text-slate-400 shrink-0" />
              <span>{entry.period_span} คาบ</span>
            </span>
          )}

          {/* Room Pill */}
          {entry.room_name && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/90 dark:bg-white/[0.08] text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-white/10 text-[11px] font-medium shrink-0">
              <MapPin size={10} className="text-slate-400 dark:text-slate-400 shrink-0" />
              <span className="truncate max-w-[140px]">{entry.room_name}</span>
            </span>
          )}

          {/* Teacher Pill */}
          {entry.teacher_name && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/70 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-white/5 text-[11px] font-medium shrink-0">
              <User size={10} className="text-slate-400 dark:text-slate-400 shrink-0" />
              <span className="truncate max-w-[150px]">{entry.teacher_name}</span>
            </span>
          )}
        </div>
      )}

      {/* Subtle hover edit affordance for editable tables */}
      {editable && (
        <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-slate-100/90 dark:bg-white/10 text-slate-600 dark:text-white/80 border border-slate-200/80 dark:border-white/10 text-[10px]">
            <Edit2 size={10} />
          </span>
        </div>
      )}
    </div>
  );
}
