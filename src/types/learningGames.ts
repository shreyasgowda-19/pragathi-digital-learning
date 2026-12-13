import type { SupportedLanguage } from "@/lib/language";

export type ClassLevel = 1 | 2 | 3 | 4 | 5;

export type GameCategoryId =
  | "math-adventure"
  | "word-explorer"
  | "kannada-akshara"
  | "science-explorer"
  | "quick-quiz";

export type GameSubject =
  | "Mathematics"
  | "English"
  | "Kannada"
  | "Science";

export type BilingualText = {
  en: string;
  kn: string;
};

export type DifficultyLevel = "easy" | "medium" | "challenge";

export type GameInteractionType =
  | "quiz-card"
  | "number-order"
  | "pair-match"
  | "missing-letter"
  | "visual-select";

export type ArtworkKind =
  | "counting-stars"
  | "counting-apples"
  | "shapes-basic"
  | "fraction-half"
  | "fraction-quarter"
  | "fraction-three-quarters"
  | "triangle-angles"
  | "rectangle-area"
  | "clock-three"
  | "animal-forest"
  | "animal-pond"
  | "plant-parts"
  | "water-cycle"
  | "weather-rain"
  | "weather-sun"
  | "human-senses"
  | "living-tree"
  | "nonliving-rock"
  | "word-cat"
  | "word-sun"
  | "word-tree"
  | "word-book"
  | "word-house"
  | "kannada-elephant"
  | "kannada-lotus"
  | "kannada-mango"
  | "kannada-sun"
  | "kannada-water";

export type BaseGameActivity = {
  id: string;
  category: GameCategoryId;
  classLevel: ClassLevel;
  subject: GameSubject;
  difficulty: DifficultyLevel;
  topicTag: string;
  prompt: BilingualText;
  hint: BilingualText;
  explanation: BilingualText;
  artwork?: ArtworkKind;
  artworkCount?: number;
};

export type QuizOption = {
  id: string;
  label: BilingualText;
  emoji?: string;
};

export type QuizCardActivity = BaseGameActivity & {
  interactionType: "quiz-card";
  format: "mcq" | "true-false" | "picture";
  options: QuizOption[];
  correctOptionId: string;
};

export type OrderItem = {
  id: string;
  label: BilingualText;
};

export type NumberOrderActivity = BaseGameActivity & {
  interactionType: "number-order";
  items: OrderItem[];
  correctOrderIds: string[];
};

export type MatchPairItem = {
  id: string;
  left: BilingualText;
  leftEmoji?: string;
  right: BilingualText;
  rightEmoji?: string;
};

export type PairMatchActivity = BaseGameActivity & {
  interactionType: "pair-match";
  pairs: MatchPairItem[];
};

export type MissingLetterActivity = BaseGameActivity & {
  interactionType: "missing-letter";
  mode: "missing-letter" | "word-builder" | "sentence-builder";
  /** Tokens where `null` represents a blank slot to fill */
  templateSlots: (string | null)[];
  /** Full expected answer array matching templateSlots length */
  expectedSlots: string[];
  /** Available tiles (includes distractors + required tiles) */
  tilePool: string[];
  meaningHint?: BilingualText;
};

export type VisualChoiceItem = {
  id: string;
  label: BilingualText;
  visualType:
    | "circle"
    | "square"
    | "triangle"
    | "rectangle"
    | "star"
    | "pentagon"
    | "hexagon"
    | "fraction-1-2"
    | "fraction-1-3"
    | "fraction-1-4"
    | "fraction-3-4"
    | "living"
    | "nonliving"
    | "root"
    | "leaf"
    | "flower"
    | "stem"
    | "evaporation"
    | "condensation"
    | "precipitation"
    | "collection";
};

export type VisualSelectActivity = BaseGameActivity & {
  interactionType: "visual-select";
  choices: VisualChoiceItem[];
  correctChoiceId: string;
};

export type GameActivity =
  | QuizCardActivity
  | NumberOrderActivity
  | PairMatchActivity
  | MissingLetterActivity
  | VisualSelectActivity;

export type GameCategoryMeta = {
  id: GameCategoryId;
  icon: string;
  accentBg: string;
  accentColor: string;
  subject: GameSubject;
  title: BilingualText;
  description: BilingualText;
  instructions: BilingualText;
};

export type AttemptSyncStatus = "pending" | "synced" | "failed";

export type GameAttemptRecord = {
  attemptId: string;
  studentId: string;
  schoolId: string | null;
  classId: string | null;
  className: string;
  classLevel: ClassLevel;
  category: GameCategoryId;
  subject: GameSubject;
  language: SupportedLanguage;
  score: number;
  maxScore: number;
  pointsEarned: number;
  improvementBonus: number;
  correctCount: number;
  totalQuestions: number;
  completionStatus: "completed";
  attemptedAt: string;
  syncStatus: AttemptSyncStatus;
  syncError?: string;
  syncedAt?: string;
  details: {
    firstTryCount: number;
    retriedCount: number;
    topicsPracticed: string[];
    topicsNeedingPractice: string[];
    usedTimer: boolean;
  };
};

export type InProgressGameSession = {
  studentId: string;
  category: GameCategoryId;
  classLevel: ClassLevel;
  currentIndex: number;
  firstTryCount: number;
  retriedCount: number;
  pointsAccumulated: number;
  completedActivityIds: string[];
  topicsNeedingPractice: string[];
  usedTimer: boolean;
  startedAt: string;
  updatedAt: string;
};

export type GameBadgeDefinition = {
  id:
    | "math-explorer"
    | "word-master"
    | "kannada-star"
    | "science-explorer"
    | "quiz-champion"
    | "learning-champion";
  icon: string;
  title: BilingualText;
  description: BilingualText;
};

export type EvaluatedGameBadge = GameBadgeDefinition & {
  earned: boolean;
  progressText: BilingualText;
};

export type GameProgressSummary = {
  totalPoints: number;
  completedGames: number;
  averageAccuracy: number;
  categoriesCompletedCount: number;
  bestScoreByCategory: Record<GameCategoryId, number | null>;
  completedCountByCategory: Record<GameCategoryId, number>;
  recentAttempts: GameAttemptRecord[];
  badges: EvaluatedGameBadge[];
  earnedBadgesCount: number;
  syncCounts: {
    pending: number;
    synced: number;
    failed: number;
  };
};
