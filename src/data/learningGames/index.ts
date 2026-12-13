import type {
  ClassLevel,
  GameActivity,
  GameCategoryId,
} from "@/types/learningGames";
import { MATH_ADVENTURE_ACTIVITIES } from "./mathAdventure";
import { WORD_EXPLORER_ACTIVITIES } from "./wordExplorer";
import { KANNADA_AKSHARA_ACTIVITIES } from "./kannadaAkshara";
import { SCIENCE_EXPLORER_ACTIVITIES } from "./scienceExplorer";
import { QUICK_QUIZ_ACTIVITIES } from "./quickQuiz";

export const ALL_GAME_ACTIVITIES: GameActivity[] = [
  ...MATH_ADVENTURE_ACTIVITIES,
  ...WORD_EXPLORER_ACTIVITIES,
  ...KANNADA_AKSHARA_ACTIVITIES,
  ...SCIENCE_EXPLORER_ACTIVITIES,
  ...QUICK_QUIZ_ACTIVITIES,
];

const CATEGORY_MAP: Record<GameCategoryId, GameActivity[]> = {
  "math-adventure": MATH_ADVENTURE_ACTIVITIES,
  "word-explorer": WORD_EXPLORER_ACTIVITIES,
  "kannada-akshara": KANNADA_AKSHARA_ACTIVITIES,
  "science-explorer": SCIENCE_EXPLORER_ACTIVITIES,
  "quick-quiz": QUICK_QUIZ_ACTIVITIES,
};

export function getActivitiesForCategoryAndClass(
  category: GameCategoryId,
  classLevel: ClassLevel
): GameActivity[] {
  const list = CATEGORY_MAP[category] ?? [];
  return list.filter((activity) => activity.classLevel === classLevel);
}

export function getContentBundleVersion(): string {
  return "pragathi-games-content-v1";
}
