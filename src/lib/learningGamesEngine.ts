import { GAME_BADGES } from "@/data/learningGames/catalog";
import type {
  ClassLevel,
  EvaluatedGameBadge,
  GameAttemptRecord,
  GameCategoryId,
  GameProgressSummary,
} from "@/types/learningGames";

export const POINTS_FIRST_TRY = 10;
export const POINTS_WITH_RETRY = 5;
export const COMPLETION_BONUS_POINTS = 20;
export const IMPROVEMENT_BONUS_POINTS = 15;

const ALL_CATEGORIES: GameCategoryId[] = [
  "math-adventure",
  "word-explorer",
  "kannada-akshara",
  "science-explorer",
  "quick-quiz",
];

const SYNC_PRIORITY: Record<GameAttemptRecord["syncStatus"], number> = {
  synced: 3,
  pending: 2,
  failed: 1,
};

export function computeAccuracyPercentage(
  score: number,
  maxScore: number
): number {
  if (maxScore <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((score / maxScore) * 100)));
}

export function calculateAttemptReward(params: {
  firstTryCount: number;
  retriedCount: number;
  totalQuestions: number;
  category: GameCategoryId;
  classLevel: ClassLevel;
  previousAttempts: GameAttemptRecord[];
}): {
  score: number;
  maxScore: number;
  improvementBonus: number;
  pointsEarned: number;
} {
  const {
    firstTryCount,
    retriedCount,
    totalQuestions,
    category,
    classLevel,
    previousAttempts,
  } = params;

  const score =
    firstTryCount * POINTS_FIRST_TRY + retriedCount * POINTS_WITH_RETRY;
  const maxScore = Math.max(1, totalQuestions) * POINTS_FIRST_TRY;
  const newPct = computeAccuracyPercentage(score, maxScore);

  const matchingPrevious = deduplicateAttempts(previousAttempts).filter(
    (item) => item.category === category && item.classLevel === classLevel
  );

  let improvementBonus = 0;
  if (matchingPrevious.length > 0) {
    const prevBestPct = Math.max(
      ...matchingPrevious.map((item) =>
        computeAccuracyPercentage(item.score, item.maxScore)
      )
    );
    if (newPct > prevBestPct) {
      improvementBonus = IMPROVEMENT_BONUS_POINTS;
    }
  }

  const pointsEarned = score + COMPLETION_BONUS_POINTS + improvementBonus;

  return {
    score,
    maxScore,
    improvementBonus,
    pointsEarned,
  };
}

/**
 * Deduplicates attempts strictly by unique attemptId so duplicate submissions
 * or offline sync retries can never award points twice.
 */
export function deduplicateAttempts(
  attempts: GameAttemptRecord[]
): GameAttemptRecord[] {
  const map = new Map<string, GameAttemptRecord>();

  for (const attempt of attempts) {
    if (!attempt?.attemptId) continue;
    const existing = map.get(attempt.attemptId);
    if (!existing) {
      map.set(attempt.attemptId, attempt);
      continue;
    }

    if (SYNC_PRIORITY[attempt.syncStatus] > SYNC_PRIORITY[existing.syncStatus]) {
      map.set(attempt.attemptId, attempt);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime()
  );
}

export function evaluateGameProgress(
  rawAttempts: GameAttemptRecord[]
): GameProgressSummary {
  const attempts = deduplicateAttempts(rawAttempts);

  const totalPoints = attempts.reduce(
    (sum, item) => sum + Math.max(0, item.pointsEarned),
    0
  );
  const completedGames = attempts.length;

  const bestScoreByCategory: Record<GameCategoryId, number | null> = {
    "math-adventure": null,
    "word-explorer": null,
    "kannada-akshara": null,
    "science-explorer": null,
    "quick-quiz": null,
  };

  const completedCountByCategory: Record<GameCategoryId, number> = {
    "math-adventure": 0,
    "word-explorer": 0,
    "kannada-akshara": 0,
    "science-explorer": 0,
    "quick-quiz": 0,
  };

  let accuracySum = 0;
  for (const attempt of attempts) {
    const pct = computeAccuracyPercentage(attempt.score, attempt.maxScore);
    accuracySum += pct;
    completedCountByCategory[attempt.category] =
      (completedCountByCategory[attempt.category] || 0) + 1;

    const currentBest = bestScoreByCategory[attempt.category];
    if (currentBest === null || pct > currentBest) {
      bestScoreByCategory[attempt.category] = pct;
    }
  }

  const averageAccuracy =
    completedGames > 0 ? Math.round(accuracySum / completedGames) : 0;

  const categoriesCompletedCount = ALL_CATEGORIES.filter(
    (cat) => completedCountByCategory[cat] > 0
  ).length;

  const quizBest = bestScoreByCategory["quick-quiz"] ?? 0;

  const badges: EvaluatedGameBadge[] = GAME_BADGES.map((badge) => {
    if (badge.id === "math-explorer") {
      const count = completedCountByCategory["math-adventure"];
      return {
        ...badge,
        earned: count >= 1,
        progressText: {
          en: count >= 1 ? "Completed" : "0 / 1 completed",
          kn: count >= 1 ? "ಪೂರ್ಣಗೊಂಡಿದೆ" : "0 / 1 ಪೂರ್ಣಗೊಂಡಿದೆ",
        },
      };
    }

    if (badge.id === "word-master") {
      const count = completedCountByCategory["word-explorer"];
      return {
        ...badge,
        earned: count >= 1,
        progressText: {
          en: count >= 1 ? "Completed" : "0 / 1 completed",
          kn: count >= 1 ? "ಪೂರ್ಣಗೊಂಡಿದೆ" : "0 / 1 ಪೂರ್ಣಗೊಂಡಿದೆ",
        },
      };
    }

    if (badge.id === "kannada-star") {
      const count = completedCountByCategory["kannada-akshara"];
      return {
        ...badge,
        earned: count >= 1,
        progressText: {
          en: count >= 1 ? "Completed" : "0 / 1 completed",
          kn: count >= 1 ? "ಪೂರ್ಣಗೊಂಡಿದೆ" : "0 / 1 ಪೂರ್ಣಗೊಂಡಿದೆ",
        },
      };
    }

    if (badge.id === "science-explorer") {
      const count = completedCountByCategory["science-explorer"];
      return {
        ...badge,
        earned: count >= 1,
        progressText: {
          en: count >= 1 ? "Completed" : "0 / 1 completed",
          kn: count >= 1 ? "ಪೂರ್ಣಗೊಂಡಿದೆ" : "0 / 1 ಪೂರ್ಣಗೊಂಡಿದೆ",
        },
      };
    }

    if (badge.id === "quiz-champion") {
      const earned = quizBest >= 80;
      return {
        ...badge,
        earned,
        progressText: {
          en: earned ? `Best: ${quizBest}%` : `Best: ${quizBest}% / 80%`,
          kn: earned ? `ಶ್ರೇಷ್ಠ: ${quizBest}%` : `ಶ್ರೇಷ್ಠ: ${quizBest}% / 80%`,
        },
      };
    }

    // learning-champion
    const earned = categoriesCompletedCount >= 5 || totalPoints >= 200;
    return {
      ...badge,
      earned,
      progressText: {
        en: `${categoriesCompletedCount}/5 games · ${totalPoints}/200 pts`,
        kn: `${categoriesCompletedCount}/5 ಆಟಗಳು · ${totalPoints}/200 ಅಂಕ`,
      },
    };
  });

  const syncCounts = attempts.reduce(
    (acc, item) => {
      acc[item.syncStatus] += 1;
      return acc;
    },
    { pending: 0, synced: 0, failed: 0 }
  );

  return {
    totalPoints,
    completedGames,
    averageAccuracy,
    categoriesCompletedCount,
    bestScoreByCategory,
    completedCountByCategory,
    recentAttempts: attempts.slice(0, 8),
    badges,
    earnedBadgesCount: badges.filter((b) => b.earned).length,
    syncCounts,
  };
}
