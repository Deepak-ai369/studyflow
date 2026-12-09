export type SkillLevel = 'New to this' | 'Know the basics' | 'Comfortable';

export type TopicId =
  | 'python-loops'
  | 'recursion'
  | 'machine-learning-basics'
  | 'how-http-works';

export type FlowchartNodeKind = 'start' | 'process' | 'decision' | 'end';

export interface FlowchartNode {
  id: string;
  stepNumber?: number;
  label: string;
  sublabel?: string;
  kind: FlowchartNodeKind;
  /** Center X in SVG coordinate space (0..560) */
  x: number;
  /** Center Y in SVG coordinate space */
  y: number;
}

export interface FlowchartEdge {
  from: string;
  to: string;
  label?: string;
  /** Optional curve direction for loop-back or branch arrows */
  curve?: 'straight' | 'loop-left' | 'loop-right' | 'branch-right' | 'branch-right-up';
  laneOffset?: number;
}

export interface FlowchartDiagram {
  title: string;
  width: number;
  height: number;
  nodes: FlowchartNode[];
  edges: FlowchartEdge[];
}

export interface CheckQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StageContent {
  stageNumber: number;
  title: string;
  shortLabel: string;
  diagram: FlowchartDiagram;
  explanationByLevel: Record<SkillLevel, string>;
  codeExample?: string;
  checkQuestion: CheckQuestion;
}

export interface TopicData {
  id: TopicId;
  title: string;
  skillLabel: string;
  summary: string;
  stages: StageContent[];
}

export interface PlanStageChip {
  stageNumber: number;
  title: string;
  shortLabel: string;
}

export type ChatMessage =
  | {
      id: string;
      role: 'student';
      text: string;
      level?: SkillLevel;
      days?: number;
    }
  | {
      id: string;
      role: 'tutor-plan';
      topicId: string;
      topicTitle: string;
      intro: string;
      stages: PlanStageChip[];
    }
  | {
      id: string;
      role: 'tutor-stage';
      topicId: string;
      stageNumber: number;
      stageTitle: string;
      diagram?: FlowchartDiagram;
      explanation: string;
      codeExample?: string;
      checkQuestion: CheckQuestion;
      selectedOptionIndex?: number;
      isCorrect?: boolean;
      /** Options the student picked and got wrong on this stage, oldest first. */
      wrongPicks?: number[];
      /** Model-written note shown when the student picks a wrong option. */
      feedback?: string;
      /** Simpler re-teaching of this same stage, after "I did not understand". */
      simplerExplanation?: string;
      simplerExample?: string;
      /** How many times the student asked for it again. */
      reteachCount?: number;
      simplerLoading?: boolean;
      generated?: boolean;
    }
  | {
      id: string;
      role: 'tutor-demo-only';
      requestedTopic: string;
      message: string;
      suggestedTopics: { id: TopicId; title: string }[];
    }
  | {
      id: string;
      role: 'tutor-complete';
      topicTitle: string;
      correctCount: number;
      totalCount: number;
      message: string;
    };

export interface Conversation {
  id: string;
  title: string;
  topicId: string | null;
  /** Title shown for model-generated topics that are not in MOCK_TOPICS. */
  topicTitle?: string;
  generated?: boolean;
  level: SkillLevel;
  days?: number;
  /** Language the student wrote the topic in: 'hi' for Hindi or Hinglish, 'en' otherwise. */
  language?: 'en' | 'hi';
  currentStageNumber: number;
  totalStages: number;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface SkillMastery {
  topicId: TopicId;
  skillLabel: string;
  correctCount: number;
  attemptedCount: number;
  masteryPercent: number;
}
