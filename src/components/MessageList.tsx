import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Lock,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ChatMessage, TopicId } from '../types/tutor';
import { FlowchartSvg } from './FlowchartSvg';

interface MessageListProps {
  messages: ChatMessage[];
  totalStages: number;
  onSelectPlanStage: (stageNumber: number) => void;
  onAnswerQuestion: (messageId: string, optionIndex: number) => void;
  onRetryQuestion: (messageId: string) => void;
  onExplainAgain: (messageId: string) => void;
  onNextStage: (currentStageNumber: number) => void;
  onPickSuggestedTopic: (topicId: TopicId, title: string) => void;
  onStartNewChat: () => void;
  busy?: boolean;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  totalStages,
  onSelectPlanStage,
  onAnswerQuestion,
  onRetryQuestion,
  onExplainAgain,
  onNextStage,
  onPickSuggestedTopic,
  onStartNewChat,
  busy = false,
}) => {
  // Track which stages have already been taught and which ones are answered right
  const taughtStageNumbers = new Set<number>();
  const correctStageNumbers = new Set<number>();
  const answeredStageNumbers = new Set<number>();
  let latestStageNumber = 0;

  messages.forEach((m) => {
    if (m.role === 'tutor-stage') {
      taughtStageNumbers.add(m.stageNumber);
      if (m.stageNumber > latestStageNumber) {
        latestStageNumber = m.stageNumber;
      }
      if (typeof m.selectedOptionIndex === 'number' || (m.wrongPicks?.length ?? 0) > 0) {
        answeredStageNumbers.add(m.stageNumber);
      }
      if (m.isCorrect) {
        correctStageNumbers.add(m.stageNumber);
      }
    }
  });

  const hasCompletionMessage = messages.some((m) => m.role === 'tutor-complete');

  return (
    <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6">
      {messages.map((msg) => {
        if (msg.role === 'student') {
          return (
            <div key={msg.id} className="flex justify-end">
              <div className="max-w-[85%] sm:max-w-md rounded-2xl bg-[#181822] border border-[#26262e] px-4 py-3">
                <p className="text-[15px] text-[#e8eaf2] font-medium leading-relaxed">
                  {msg.text}
                </p>
                {(msg.level || msg.days) && (
                  <p className="mt-1 text-xs text-[#8a8fa3] tabular-nums">
                    {msg.level}
                    {msg.days ? ` · ${msg.days} ${msg.days === 1 ? 'day' : 'days'} goal` : ''}
                  </p>
                )}
              </div>
            </div>
          );
        }

        if (msg.role === 'tutor-plan') {
          return (
            <div key={msg.id} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl sf-accent-gradient flex items-center justify-center shrink-0 mt-0.5">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0 rounded-2xl bg-[#121217] border border-[#26262e] p-4 sm:p-5 space-y-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-[#e8eaf2]">
                    Your learning plan · {msg.topicTitle}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#c8ccd9] leading-relaxed">
                    {msg.intro}
                  </p>
                </div>

                {/* Clickable stage chips */}
                <div className="flex flex-wrap gap-2" role="group" aria-label="Learning stages">
                  {msg.stages.map((chip) => {
                    const isOpened = taughtStageNumbers.has(chip.stageNumber);
                    const isSolved = correctStageNumbers.has(chip.stageNumber);
                    const isCurrent = chip.stageNumber === latestStageNumber;
                    // Stage N opens only after the check question of stage N-1 is answered.
                    const isLocked =
                      chip.stageNumber > 1 && !answeredStageNumbers.has(chip.stageNumber - 1);

                    return (
                      <button
                        key={chip.stageNumber}
                        type="button"
                        disabled={isLocked}
                        aria-disabled={isLocked}
                        title={
                          isLocked
                            ? `Answer the check question in stage ${chip.stageNumber - 1} first`
                            : undefined
                        }
                        onClick={() => onSelectPlanStage(chip.stageNumber)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff] ${
                          isLocked
                            ? 'bg-[#0d0d12] border-[#26262e] text-[#5a5f70] cursor-not-allowed'
                            : isSolved
                              ? 'bg-[#3fae6a]/12 border-[#3fae6a]/50 text-[#7fe0a3] hover:bg-[#3fae6a]/20 cursor-pointer'
                              : isCurrent
                                ? 'bg-[#6d7cff]/15 border-[#6d7cff]/60 text-[#e8eaf2] hover:bg-[#6d7cff]/25 cursor-pointer'
                                : isOpened
                                  ? 'bg-[#1a1a24] border-[#343442] text-[#e8eaf2] hover:border-[#6d7cff]/50 cursor-pointer'
                                  : 'bg-[#0d0d12] border-[#26262e] text-[#8a8fa3] hover:text-[#e8eaf2] hover:border-[#3c3c4a] cursor-pointer'
                        }`}
                      >
                        {isLocked ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          isSolved && <CheckCircle2 className="w-3.5 h-3.5 text-[#3fae6a]" />
                        )}
                        <span>{chip.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        }

        if (msg.role === 'tutor-stage') {
          const answered = typeof msg.selectedOptionIndex === 'number';
          const isLastStage = msg.stageNumber >= totalStages;
          const nextStageAlreadyShown = taughtStageNumbers.has(msg.stageNumber + 1);
          const showNextButton =
            answered &&
            Boolean(msg.isCorrect) &&
            ((!isLastStage && !nextStageAlreadyShown) ||
              (isLastStage && !hasCompletionMessage));

          return (
            <div
              key={msg.id}
              id={`stage-card-${msg.stageNumber}`}
              className="flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-xl sf-accent-gradient flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-xs font-bold text-white tabular-nums">
                  {msg.stageNumber}
                </span>
              </div>

              <div className="flex-1 min-w-0 rounded-2xl bg-[#121217] border border-[#26262e] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <h3 className="text-base font-semibold text-[#e8eaf2]">
                    Stage {msg.stageNumber}: {msg.stageTitle}
                  </h3>
                  <span className="text-xs text-[#8a8fa3] tabular-nums">
                    Step {msg.stageNumber} of {totalStages}
                  </span>
                </div>

                {/* (a) Inline SVG flowchart */}
                {msg.diagram && <FlowchartSvg diagram={msg.diagram} />}

                {/* (b) Short explanation in simple English */}
                <div className="space-y-3">
                  <p className="text-[15px] text-[#e8eaf2] leading-relaxed">
                    {msg.explanation}
                  </p>

                  {msg.codeExample && (
                    <pre className="rounded-xl bg-[#0a0a0d] border border-[#26262e] px-3.5 py-3 text-xs sm:text-[13px] font-mono text-[#cfd5f5] overflow-x-auto leading-relaxed">
                      <code>{msg.codeExample}</code>
                    </pre>
                  )}

                  {/* Not clear? Explain the same stage again, right here. */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onExplainAgain(msg.id)}
                      disabled={msg.simplerLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#343442] bg-[#181822] text-xs font-medium text-[#c8ccd9] hover:border-[#6d7cff]/60 hover:text-[#e8eaf2] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      {msg.simplerLoading ? 'Explaining again…' : 'I did not understand'}
                    </button>
                  </div>

                  {msg.simplerExplanation && (
                    <div className="rounded-xl border border-[#6d7cff]/40 bg-[#6d7cff]/10 px-3.5 py-3 space-y-2">
                      <p className="text-xs font-semibold text-[#a9b1ff]">
                        Same stage, explained again
                      </p>
                      <p className="text-sm text-[#e4e7f4] leading-relaxed whitespace-pre-line">
                        {msg.simplerExplanation}
                      </p>
                      {msg.simplerExample && (
                        <p className="text-sm text-[#c8ccd9] leading-relaxed whitespace-pre-line">
                          {msg.simplerExample}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* (c) Check yourself multiple-choice question */}
                <div className="pt-2 border-t border-[#26262e] space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-[#9a6df0] mb-1">
                      Check yourself
                    </p>
                    <p className="text-sm font-medium text-[#e8eaf2] leading-snug">
                      {msg.checkQuestion.prompt}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {msg.checkQuestion.options.map((option, idx) => {
                      const isSelected = msg.selectedOptionIndex === idx;
                      const isRightOption = idx === msg.checkQuestion.correctIndex;
                      const letter = String.fromCharCode(65 + idx);

                      let optionClasses =
                        'bg-[#0a0a0d] border-[#26262e] text-[#e8eaf2] hover:border-[#6d7cff]/70 hover:bg-[#171720]';

                      if (answered) {
                        if (isRightOption) {
                          optionClasses =
                            'bg-[#3fae6a]/15 border-[#3fae6a] text-[#e8eaf2]';
                        } else if (isSelected && !isRightOption) {
                          optionClasses =
                            'bg-[#e05555]/15 border-[#e05555] text-[#e8eaf2]';
                        } else {
                          optionClasses =
                            'bg-[#0a0a0d] border-[#26262e]/60 text-[#8a8fa3] opacity-75';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered}
                          onClick={() => onAnswerQuestion(msg.id, idx)}
                          className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff] ${
                            answered ? 'cursor-default' : 'cursor-pointer'
                          } ${optionClasses}`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-[#181822] border border-[#26262e] flex items-center justify-center text-xs font-semibold text-[#8a8fa3] shrink-0">
                              {letter}
                            </span>
                            <span className="leading-snug">{option}</span>
                          </span>

                          {answered && isRightOption && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3fae6a] shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                              Right answer
                            </span>
                          )}
                          {answered && isSelected && !isRightOption && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#e05555] shrink-0">
                              <XCircle className="w-4 h-4" />
                              Your pick
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Feedback banner + Next stage gate */}
                  {answered && (
                    <div
                      className={`rounded-xl border px-3.5 py-3 text-sm space-y-1 ${
                        msg.isCorrect
                          ? 'bg-[#3fae6a]/10 border-[#3fae6a]/40'
                          : 'bg-[#e05555]/10 border-[#e05555]/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold">
                        {msg.isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-[#3fae6a] shrink-0" />
                            <span className="text-[#3fae6a]">Correct!</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-[#e05555] shrink-0" />
                            <span className="text-[#e05555]">
                              Not quite — the right answer is{' '}
                              {String.fromCharCode(65 + msg.checkQuestion.correctIndex)}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-[#d4d8e8] leading-relaxed">
                        {!msg.isCorrect &&
                          typeof msg.selectedOptionIndex === 'number' &&
                          `Your pick (${String.fromCharCode(65 + msg.selectedOptionIndex)}) is not right. `}
                        {msg.isCorrect
                          ? msg.checkQuestion.explanation
                          : (msg.feedback ?? msg.checkQuestion.explanation)}
                      </p>
                      {!msg.isCorrect && (
                        <div className="pt-1.5">
                          <button
                            type="button"
                            onClick={() => onRetryQuestion(msg.id)}
                            className="px-3.5 py-2 rounded-xl border border-[#e05555]/60 text-xs font-semibold text-[#e8eaf2] hover:bg-[#e05555]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
                          >
                            Try again
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {showNextButton && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onNextStage(msg.stageNumber)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl sf-accent-gradient text-sm font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
                      >
                        <span>
                          {isLastStage
                            ? 'Finish topic'
                            : `Next stage: Stage ${msg.stageNumber + 1}`}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        }

        if (msg.role === 'tutor-demo-only') {
          return (
            <div key={msg.id} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#1c1c26] border border-[#26262e] flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-[#8b96ff]" />
              </div>
              <div className="flex-1 min-w-0 rounded-2xl bg-[#121217] border border-[#26262e] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#e8eaf2]">
                    Demo only
                  </h3>
                  <span className="text-xs text-[#8a8fa3]">· Built-in sample topics</span>
                </div>
                <p className="text-sm text-[#c8ccd9] leading-relaxed">{msg.message}</p>
                <div className="flex flex-wrap gap-2">
                  {msg.suggestedTopics.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => onPickSuggestedTopic(topic.id, topic.title)}
                      className="px-3.5 py-2 rounded-xl bg-[#181822] hover:bg-[#222230] border border-[#26262e] hover:border-[#6d7cff]/60 text-xs font-medium text-[#e8eaf2] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
                    >
                      Try {topic.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        }

        if (msg.role === 'tutor-complete') {
          return (
            <div key={msg.id} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#3fae6a]/20 border border-[#3fae6a]/50 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="w-4 h-4 text-[#3fae6a]" />
              </div>
              <div className="flex-1 min-w-0 rounded-2xl bg-[#121217] border border-[#3fae6a]/40 p-4 sm:p-5 space-y-3">
                <h3 className="text-base font-semibold text-[#e8eaf2]">
                  Topic complete: {msg.topicTitle}
                </h3>
                <p className="text-sm text-[#d4d8e8] leading-relaxed tabular-nums">
                  {msg.message}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={onStartNewChat}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl sf-accent-gradient text-xs font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
                  >
                    <span>Start a new topic</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        }

        return null;
      })}

      {busy && (
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl sf-accent-gradient flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4 text-white animate-pulse" />
          </div>
          <div className="flex-1 min-w-0 rounded-2xl bg-[#121217] border border-[#26262e] p-4">
            <p className="text-sm text-[#c8ccd9]">Writing the next step…</p>
          </div>
        </div>
      )}
    </div>
  );
};
