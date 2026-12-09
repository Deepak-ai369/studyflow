import React from 'react';
import { Award, CalendarDays, Flame, MessageSquare, PanelLeftClose, Plus, Trash2 } from 'lucide-react';
import { Conversation } from '../types/tutor';
import { MOCK_TOPICS } from '../data/mockTutor';
import { TopicProgress, completedStageNumbers, currentStageOf } from '../utils/progress';

interface SidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  progress: TopicProgress[];
  streak: number;
  todayView: boolean;
  onOpenToday: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onCloseMobile,
  onToggleCollapse,
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  progress,
  streak,
  todayView,
  onOpenToday,
}) => {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Conversations and skill progress"
        className={`fixed md:static inset-y-0 left-0 z-40 flex flex-col bg-[#121217] border-r border-[#26262e] transition-all duration-200 ease-out shrink-0 ${
          isOpen
            ? 'w-72 translate-x-0'
            : 'w-72 -translate-x-full md:w-0 md:translate-x-0 md:overflow-hidden md:border-r-0'
        }`}
      >
        {/* Top bar: New chat + collapse toggle */}
        <div className="flex items-center gap-2 p-3 border-b border-[#26262e]">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              // Only the mobile drawer closes on its own; desktop keeps the sidebar.
              if (window.innerWidth < 768) onCloseMobile();
            }}
            className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#1a1a22] hover:bg-[#22222c] border border-[#26262e] text-sm font-medium text-[#e8eaf2] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
          >
            <Plus className="w-4 h-4 text-[#8b96ff] shrink-0" />
            <span>New chat</span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="p-2.5 rounded-xl text-[#8a8fa3] hover:text-[#e8eaf2] hover:bg-[#1a1a22] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff]"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Today: daily plan, streak, timer */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => {
              onOpenToday();
              if (window.innerWidth < 768) onCloseMobile();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff] ${
              todayView
                ? 'bg-[#1c1c25] border-[#2e2e3a] text-[#e8eaf2]'
                : 'bg-transparent border-transparent text-[#c8ccd9] hover:bg-[#181820]'
            }`}
          >
            <CalendarDays className="w-4 h-4 text-[#8b96ff] shrink-0" />
            <span className="flex-1 text-left">Today</span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#e08a3c]/15 border border-[#e08a3c]/40 text-[11px] font-semibold text-[#e08a3c] tabular-nums">
              <Flame className="w-3 h-3" />
              {streak}
            </span>
          </button>
        </div>

        {/* Past learning conversations */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          <p className="px-2 pb-1.5 text-xs font-medium text-[#8a8fa3]">
            Past learning chats
          </p>

          {conversations.length === 0 ? (
            <p className="px-2 py-3 text-xs text-[#8a8fa3]">
              No saved chats yet. Start a topic to begin.
            </p>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center gap-1 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[#1c1c25] border border-[#2e2e3a]'
                      : 'border border-transparent hover:bg-[#181820]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectConversation(conv.id);
                      if (window.innerWidth < 768) onCloseMobile();
                    }}
                    className="flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d7cff] rounded-xl"
                  >
                    <MessageSquare
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#8b96ff]' : 'text-[#8a8fa3]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#e8eaf2] truncate">
                        {conv.title}
                      </div>
                      <div className="text-[11px] text-[#8a8fa3] truncate tabular-nums">
                        {conv.topicId
                          ? completedStageNumbers(conv).size >= conv.totalStages
                            ? `All ${conv.totalStages} stages done · ${conv.level}`
                            : `Stage ${currentStageOf(conv)} of ${conv.totalStages} · ${conv.level}`
                          : 'Demo preview'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteConversation(conv.id);
                    }}
                    aria-label={`Delete ${conv.title}`}
                    title="Delete chat"
                    className="p-2 mr-1 rounded-lg text-[#8a8fa3] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#e05555] hover:bg-[#24242f] transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom section: Your progress */}
        <div className="border-t border-[#26262e] p-3.5 bg-[#0e0e13]">
          <div className="flex items-center gap-2 mb-2.5">
            <Award className="w-4 h-4 text-[#9a6df0] shrink-0" />
            <h2 className="text-xs font-semibold text-[#e8eaf2]">Your progress</h2>
          </div>

          {progress.length === 0 ? (
            <p className="text-xs text-[#8a8fa3] leading-relaxed">
              Start a topic and answer the "Check yourself" questions to see your progress here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {progress.map((p) => (
                <div key={p.topicId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-[#e8eaf2] font-medium truncate">
                      {MOCK_TOPICS[p.topicId].skillLabel}
                    </span>
                    <span className="text-[#8a8fa3] tabular-nums shrink-0">
                      {p.completed}/{p.total} ({p.percent}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#1f1f28] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${p.percent}%`,
                        background:
                          p.percent >= 100
                            ? 'linear-gradient(90deg, #6d7cff 0%, #3fae6a 100%)'
                            : 'linear-gradient(90deg, #6d7cff 0%, #9a6df0 100%)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
