import React from 'react';
import { CheckCircle2, Flame, Pause, Play, RotateCcw, Target, Timer } from 'lucide-react';
import {
  FOCUS_MINUTES,
  PlanItem,
  WeekDay,
  formatClock,
  formatMinutes,
} from '../utils/daily';

interface TodayViewProps {
  dateLabel: string;
  streak: number;
  week: WeekDay[];
  todayStages: number;
  todaySeconds: number;
  goal: number;
  plan: PlanItem[];
  focusLeft: number;
  focusRunning: boolean;
  onStartFocus: () => void;
  onPauseFocus: () => void;
  onResetFocus: () => void;
  onStartPlanItem: (item: PlanItem) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  dateLabel,
  streak,
  week,
  todayStages,
  todaySeconds,
  goal,
  plan,
  focusLeft,
  focusRunning,
  onStartFocus,
  onPauseFocus,
  onResetFocus,
  onStartPlanItem,
}) => {
  const done = Math.min(todayStages, goal);
  const percent = goal > 0 ? Math.round((done / goal) * 100) : 0;
  const focusTotal = FOCUS_MINUTES * 60;
  const focusPercent = Math.min(100, Math.round(((focusTotal - focusLeft) / focusTotal) * 100));

  return (
    <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-6 space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-lg font-semibold text-[#e8eaf2]">Today</h1>
        <span className="text-xs text-[#8a8fa3]">{dateLabel}</span>
      </div>

      {/* Streak */}
      <section className="rounded-2xl bg-[#121217] border border-[#26262e] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#e08a3c]/15 border border-[#e08a3c]/40 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-[#e08a3c]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-[#e8eaf2] tabular-nums leading-none">
                {streak} {streak === 1 ? 'day' : 'days'}
              </p>
              <p className="text-xs text-[#8a8fa3] mt-1">
                {streak === 0
                  ? 'Finish one stage today to start a streak.'
                  : 'Streak — do one stage or 1 minute of focus today to keep it.'}
              </p>
            </div>
          </div>

          <div className="flex items-end gap-1.5">
            {week.map((d) => (
              <div key={d.key} className="flex flex-col items-center gap-1">
                <div
                  title={d.key}
                  className={`w-7 h-7 rounded-full border flex items-center justify-center ${
                    d.active
                      ? 'bg-[#e08a3c]/20 border-[#e08a3c]/60'
                      : 'bg-[#0a0a0d] border-[#26262e]'
                  } ${d.isToday ? 'ring-2 ring-[#6d7cff]/60' : ''}`}
                >
                  {d.active ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#e08a3c]" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2e2e3a]" />
                  )}
                </div>
                <span className="text-[10px] text-[#8a8fa3]">{d.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Daily plan */}
      <section className="rounded-2xl bg-[#121217] border border-[#26262e] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#8b96ff] shrink-0" />
            <h2 className="text-sm font-semibold text-[#e8eaf2]">Today&apos;s plan</h2>
          </div>
          <span className="text-xs text-[#8a8fa3] tabular-nums">
            {done} of {goal} stages done
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#1f1f28] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${percent}%`,
              background: 'linear-gradient(90deg, #6d7cff 0%, #9a6df0 100%)',
            }}
          />
        </div>

        {plan.length === 0 ? (
          <p className="text-xs text-[#8a8fa3] leading-relaxed">
            Every built-in topic is finished. Nothing left to plan.
          </p>
        ) : (
          <ul className="space-y-2">
            {plan.map((item) => (
              <li
                key={`${item.topicId}-${item.stageNumber}`}
                className="flex items-center gap-3 rounded-xl border border-[#26262e] bg-[#0a0a0d] px-3 py-2.5"
              >
                <span className="w-7 h-7 rounded-lg bg-[#181822] border border-[#26262e] flex items-center justify-center text-xs font-semibold text-[#8a8fa3] tabular-nums shrink-0">
                  {item.stageNumber}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#e8eaf2] truncate">
                    {item.stageTitle}
                  </p>
                  <p className="text-[11px] text-[#8a8fa3] truncate">
                    {item.topicTitle} · stage {item.stageNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartPlanItem(item)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#e8eaf2] border border-[#6d7cff]/60 bg-[#6d7cff]/15 hover:bg-[#6d7cff]/25 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff] shrink-0"
                >
                  Start
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Focus timer */}
      <section className="rounded-2xl bg-[#121217] border border-[#26262e] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-[#9a6df0] shrink-0" />
            <h2 className="text-sm font-semibold text-[#e8eaf2]">Focus timer</h2>
          </div>
          <span className="text-xs text-[#8a8fa3] tabular-nums">
            Studied today: {formatMinutes(todaySeconds)}
          </span>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <p
            className={`text-4xl font-bold tabular-nums tracking-tight ${
              focusRunning ? 'text-[#e8eaf2]' : 'text-[#c8ccd9]'
            }`}
          >
            {formatClock(focusLeft)}
          </p>

          <div className="flex items-center gap-2">
            {focusRunning ? (
              <button
                type="button"
                onClick={onPauseFocus}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1a1a22] border border-[#26262e] text-sm font-semibold text-[#e8eaf2] hover:bg-[#22222c] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
              >
                <Pause className="w-4 h-4" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartFocus}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl sf-accent-gradient text-sm font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
              >
                <Play className="w-4 h-4" />
                {focusLeft === focusTotal ? 'Start 25 min' : 'Resume'}
              </button>
            )}

            <button
              type="button"
              onClick={onResetFocus}
              title="Reset timer"
              aria-label="Reset timer"
              className="p-2 rounded-xl text-[#8a8fa3] hover:text-[#e8eaf2] hover:bg-[#1a1a22] border border-transparent hover:border-[#26262e] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#1f1f28] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${focusPercent}%`,
              background: 'linear-gradient(90deg, #6d7cff 0%, #3fae6a 100%)',
            }}
          />
        </div>
        <p className="text-[11px] text-[#8a8fa3]">
          Time counts toward today while the timer runs, even if you switch chats.
        </p>
      </section>
    </div>
  );
};
