import React, { useState } from 'react';
import { ArrowUp, Calendar, Compass } from 'lucide-react';
import { AVAILABLE_TOPICS_LIST } from '../data/mockTutor';
import { SkillLevel } from '../types/tutor';

const LEVELS: SkillLevel[] = ['New to this', 'Know the basics', 'Comfortable'];

interface ChatInputAreaProps {
  isNewChat: boolean;
  aiOn?: boolean;
  onSubmitTopic: (topic: string, level: SkillLevel, days?: number) => void;
}

export const ChatInputArea: React.FC<ChatInputAreaProps> = ({
  isNewChat,
  aiOn = false,
  onSubmitTopic,
}) => {
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<SkillLevel>('New to this');
  const [daysInput, setDaysInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = topic.trim();
    if (!trimmed) return;
    const parsedDays = parseInt(daysInput, 10);
    const validDays =
      !Number.isNaN(parsedDays) && parsedDays > 0 ? Math.min(parsedDays, 60) : undefined;
    onSubmitTopic(trimmed, level, validDays);
    setTopic('');
    setDaysInput('');
  };

  const handleQuickTopic = (title: string) => {
    const parsedDays = parseInt(daysInput, 10);
    const validDays =
      !Number.isNaN(parsedDays) && parsedDays > 0 ? Math.min(parsedDays, 60) : undefined;
    onSubmitTopic(title, level, validDays);
  };

  if (isNewChat) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8">
        <div className="w-full max-w-2xl space-y-6">
          {/* Welcome headline */}
          <div className="text-center space-y-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#e8eaf2] text-balance">
              What do you want to learn today?
            </h1>
            <p className="text-sm text-[#8a8fa3] max-w-lg mx-auto leading-relaxed">
              Class 9–12 coding and AI tutor. Get a step-by-step plan, visual flowcharts,
              and a quick check after every stage.
            </p>
          </div>

          {/* Topic composer card */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-[#121217] border border-[#26262e] p-4 sm:p-5 space-y-4"
          >
            <div>
              <label htmlFor="topic-input" className="sr-only">
                Topic you want to learn
              </label>
              <input
                id="topic-input"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Type a topic (e.g., Python loops, Recursion, Machine learning basics)..."
                className="w-full bg-[#0a0a0d] border border-[#26262e] focus:border-[#6d7cff] rounded-xl px-4 py-3 text-sm sm:text-[15px] text-[#e8eaf2] placeholder-[#8a8fa3] focus:outline-none transition-colors"
                autoFocus
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Level picker */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#8a8fa3]">
                  Your level
                </span>
                <div
                  className="inline-flex flex-wrap gap-1.5"
                  role="radiogroup"
                  aria-label="Your current skill level"
                >
                  {LEVELS.map((lv) => {
                    const active = level === lv;
                    return (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => setLevel(lv)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff] ${
                          active
                            ? 'bg-[#6d7cff]/20 border-[#6d7cff] text-[#e8eaf2]'
                            : 'bg-[#0a0a0d] border-[#26262e] text-[#8a8fa3] hover:text-[#e8eaf2]'
                        }`}
                      >
                        {lv}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional days + Submit */}
              <div className="flex items-end gap-2.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="days-input"
                    className="flex items-center gap-1 text-xs font-medium text-[#8a8fa3]"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Days (optional)</span>
                  </label>
                  <input
                    id="days-input"
                    type="number"
                    min={1}
                    max={60}
                    value={daysInput}
                    onChange={(e) => setDaysInput(e.target.value)}
                    placeholder="e.g. 5"
                    className="w-24 bg-[#0a0a0d] border border-[#26262e] focus:border-[#6d7cff] rounded-xl px-3 py-1.5 text-xs sm:text-sm text-[#e8eaf2] placeholder-[#8a8fa3] tabular-nums focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!topic.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl sf-accent-gradient text-xs sm:text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
                >
                  <span>Start</span>
                  <ArrowUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>

          {/* Quick-try 4 built-in topics */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs text-[#8a8fa3] px-1">
              <Compass className="w-3.5 h-3.5 text-[#8b96ff]" />
              <span>Try one of the 4 full demo lessons:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AVAILABLE_TOPICS_LIST.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleQuickTopic(item.title)}
                  className="text-left rounded-xl bg-[#121217] hover:bg-[#181822] border border-[#26262e] hover:border-[#6d7cff]/50 p-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
                >
                  <div className="text-sm font-semibold text-[#e8eaf2]">
                    {item.title}
                  </div>
                  <div className="mt-1 text-xs text-[#8a8fa3] line-clamp-2 leading-relaxed">
                    {item.summary}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-[#8a8fa3]">
            {aiOn
              ? 'Lessons are written by an AI tutor. Check anything important before you rely on it.'
              : 'Do not type personal details. Demo front end with canned lessons; the AI tutor is off.'}
          </p>
        </div>
      </div>
    );
  }

  // Bottom composer when inside an active conversation
  return (
    <div className="border-t border-[#26262e] bg-[#0a0a0d] px-4 sm:px-6 pt-3 pb-4">
      <div className="max-w-3xl mx-auto space-y-2">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl bg-[#121217] border border-[#26262e] p-2"
        >
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Start another topic (e.g., Recursion, How HTTP works)..."
            aria-label="Start another topic"
            className="flex-1 bg-transparent px-3 py-2 text-sm text-[#e8eaf2] placeholder-[#8a8fa3] focus:outline-none"
          />

          <div className="flex items-center justify-between sm:justify-end gap-2 px-1 sm:px-0">
            <select
              aria-label="Skill level"
              value={level}
              onChange={(e) => setLevel(e.target.value as SkillLevel)}
              className="bg-[#0a0a0d] border border-[#26262e] rounded-xl px-2.5 py-1.5 text-xs text-[#e8eaf2] focus:outline-none focus:border-[#6d7cff]"
            >
              {LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={1}
              max={60}
              value={daysInput}
              onChange={(e) => setDaysInput(e.target.value)}
              placeholder="Days"
              aria-label="Number of days (optional)"
              className="w-16 bg-[#0a0a0d] border border-[#26262e] rounded-xl px-2.5 py-1.5 text-xs text-[#e8eaf2] placeholder-[#8a8fa3] tabular-nums focus:outline-none focus:border-[#6d7cff]"
            />

            <button
              type="submit"
              disabled={!topic.trim()}
              aria-label="Start new topic"
              className="p-2 rounded-xl sf-accent-gradient text-white disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </form>

        <p className="text-center text-xs text-[#8a8fa3]">
          {aiOn
              ? 'Lessons are written by an AI tutor. Check anything important before you rely on it.'
              : 'Do not type personal details. Demo front end with canned lessons; the AI tutor is off.'}
        </p>
      </div>
    </div>
  );
};
