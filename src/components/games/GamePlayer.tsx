"use client";

import { useEffect, useState } from "react";
import { createTranslator, type SupportedLanguage } from "@/lib/language";
import { getActivitiesForCategoryAndClass } from "@/data/learningGames";
import {
  getCategoryMeta,
  getClassLabel,
  pickText,
} from "@/data/learningGames/catalog";
import {
  calculateAttemptReward,
  COMPLETION_BONUS_POINTS,
  computeAccuracyPercentage,
  POINTS_FIRST_TRY,
  POINTS_WITH_RETRY,
} from "@/lib/learningGamesEngine";
import {
  clearInProgressSession,
  generateUniqueAttemptId,
  saveInProgressSession,
} from "@/lib/learningGamesStorage";
import type {
  ClassLevel,
  GameAttemptRecord,
  GameCategoryId,
  InProgressGameSession,
} from "@/types/learningGames";
import {
  ActivityRenderer,
  createInitialAnswerState,
  evaluateActivityAnswer,
  isAnswerReady,
  type ActivityAnswerState,
} from "./InteractiveActivities";

type GamePlayerProps = {
  studentId: string;
  schoolId: string | null;
  classId: string | null;
  className: string;
  classLevel: ClassLevel;
  category: GameCategoryId;
  language: SupportedLanguage;
  previousAttempts: GameAttemptRecord[];
  resumeSession: InProgressGameSession | null;
  onAttemptCompleted: (attempt: GameAttemptRecord) => Promise<GameAttemptRecord[]>;
  onSessionChanged: (session: InProgressGameSession | null) => void;
  onExit: () => void;
};

type PlayPhase = "intro" | "playing" | "result";

export default function GamePlayer({
  studentId,
  schoolId,
  classId,
  className,
  classLevel,
  category,
  language,
  previousAttempts,
  resumeSession,
  onAttemptCompleted,
  onSessionChanged,
  onExit,
}: GamePlayerProps) {
  const t = createTranslator(language);
  const meta = getCategoryMeta(category);
  const activities = getActivitiesForCategoryAndClass(category, classLevel);

  const isResumingMatching =
    Boolean(resumeSession) &&
    resumeSession?.category === category &&
    resumeSession?.classLevel === classLevel &&
    resumeSession.currentIndex < activities.length;

  const [phase, setPhase] = useState<PlayPhase>(
    isResumingMatching ? "playing" : "intro"
  );
  const [useOptionalTimer, setUseOptionalTimer] = useState<boolean>(
    isResumingMatching ? Boolean(resumeSession?.usedTimer) : false
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(60);

  const [currentIndex, setCurrentIndex] = useState<number>(
    isResumingMatching ? resumeSession?.currentIndex ?? 0 : 0
  );
  const [answerState, setAnswerState] = useState<ActivityAnswerState>(() => {
    const startIdx = isResumingMatching ? resumeSession?.currentIndex ?? 0 : 0;
    const initialActivity = activities[startIdx] || activities[0];
    return initialActivity
      ? createInitialAnswerState(initialActivity)
      : {
          selectedOptionId: null,
          orderedIds: [],
          matchedPairs: {},
          slotValues: [],
          selectedVisualId: null,
        };
  });

  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">(
    "idle"
  );
  const [hasRetriedCurrent, setHasRetriedCurrent] = useState(false);

  const [firstTryCount, setFirstTryCount] = useState<number>(
    isResumingMatching ? resumeSession?.firstTryCount ?? 0 : 0
  );
  const [retriedCount, setRetriedCount] = useState<number>(
    isResumingMatching ? resumeSession?.retriedCount ?? 0 : 0
  );
  const [pointsAccumulated, setPointsAccumulated] = useState<number>(
    isResumingMatching ? resumeSession?.pointsAccumulated ?? 0 : 0
  );
  const [completedActivityIds, setCompletedActivityIds] = useState<string[]>(
    isResumingMatching ? resumeSession?.completedActivityIds ?? [] : []
  );
  const [topicsNeedingPractice, setTopicsNeedingPractice] = useState<string[]>(
    isResumingMatching ? resumeSession?.topicsNeedingPractice ?? [] : []
  );
  const [startedAt, setStartedAt] = useState<string>(
    isResumingMatching
      ? resumeSession?.startedAt ?? new Date().toISOString()
      : new Date().toISOString()
  );

  const [finalAttempt, setFinalAttempt] = useState<GameAttemptRecord | null>(
    null
  );
  const [savingAttempt, setSavingAttempt] = useState(false);

  const currentActivity = activities[currentIndex];

  // Optional non-punitive timer (off by default)
  useEffect(() => {
    if (phase !== "playing" || !useOptionalTimer || feedback === "correct") {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, useOptionalTimer, feedback]);

  const persistProgressSnapshot = (nextState: {
    currentIndex: number;
    firstTryCount: number;
    retriedCount: number;
    pointsAccumulated: number;
    completedActivityIds: string[];
    topicsNeedingPractice: string[];
  }) => {
    const session: InProgressGameSession = {
      studentId,
      category,
      classLevel,
      currentIndex: nextState.currentIndex,
      firstTryCount: nextState.firstTryCount,
      retriedCount: nextState.retriedCount,
      pointsAccumulated: nextState.pointsAccumulated,
      completedActivityIds: nextState.completedActivityIds,
      topicsNeedingPractice: nextState.topicsNeedingPractice,
      usedTimer: useOptionalTimer,
      startedAt,
      updatedAt: new Date().toISOString(),
    };
    saveInProgressSession(session);
    onSessionChanged(session);
  };

  const resetForQuestion = (index: number) => {
    const act = activities[index];
    if (!act) return;
    setCurrentIndex(index);
    setAnswerState(createInitialAnswerState(act));
    setShowHint(false);
    setFeedback("idle");
    setHasRetriedCurrent(false);
    setSecondsLeft(60);
  };

  const handleStartGame = () => {
    const now = new Date().toISOString();
    setStartedAt(now);
    setFirstTryCount(0);
    setRetriedCount(0);
    setPointsAccumulated(0);
    setCompletedActivityIds([]);
    setTopicsNeedingPractice([]);
    setFinalAttempt(null);
    resetForQuestion(0);
    setPhase("playing");
    persistProgressSnapshot({
      currentIndex: 0,
      firstTryCount: 0,
      retriedCount: 0,
      pointsAccumulated: 0,
      completedActivityIds: [],
      topicsNeedingPractice: [],
    });
  };

  const handleCheckAnswer = () => {
    if (!currentActivity || feedback === "correct") return;

    const isCorrect = evaluateActivityAnswer(currentActivity, answerState);

    if (isCorrect) {
      const earned = hasRetriedCurrent ? POINTS_WITH_RETRY : POINTS_FIRST_TRY;
      const nextFirstTry = hasRetriedCurrent ? firstTryCount : firstTryCount + 1;
      const nextRetried = hasRetriedCurrent ? retriedCount + 1 : retriedCount;
      const nextPoints = pointsAccumulated + earned;
      const nextCompletedIds = Array.from(
        new Set([...completedActivityIds, currentActivity.id])
      );

      setFirstTryCount(nextFirstTry);
      setRetriedCount(nextRetried);
      setPointsAccumulated(nextPoints);
      setCompletedActivityIds(nextCompletedIds);
      setFeedback("correct");

      persistProgressSnapshot({
        currentIndex,
        firstTryCount: nextFirstTry,
        retriedCount: nextRetried,
        pointsAccumulated: nextPoints,
        completedActivityIds: nextCompletedIds,
        topicsNeedingPractice,
      });
    } else {
      setHasRetriedCurrent(true);
      setFeedback("incorrect");
      if (!topicsNeedingPractice.includes(currentActivity.topicTag)) {
        const nextTopics = [...topicsNeedingPractice, currentActivity.topicTag];
        setTopicsNeedingPractice(nextTopics);
      }
    }
  };

  const handleRetry = () => {
    setFeedback("idle");
    setShowHint(true);
  };

  const handleNextQuestion = async () => {
    const nextIdx = currentIndex + 1;
    if (nextIdx < activities.length) {
      resetForQuestion(nextIdx);
      persistProgressSnapshot({
        currentIndex: nextIdx,
        firstTryCount,
        retriedCount,
        pointsAccumulated,
        completedActivityIds,
        topicsNeedingPractice,
      });
      return;
    }

    // Complete the game session cleanly
    setSavingAttempt(true);
    clearInProgressSession(studentId);
    onSessionChanged(null);

    const reward = calculateAttemptReward({
      firstTryCount,
      retriedCount,
      totalQuestions: activities.length,
      category,
      classLevel,
      previousAttempts,
    });

    const topicsPracticed = Array.from(
      new Set(activities.map((a) => a.topicTag))
    );

    const attempt: GameAttemptRecord = {
      attemptId: generateUniqueAttemptId(),
      studentId,
      schoolId,
      classId,
      className,
      classLevel,
      category,
      subject: meta.subject,
      language,
      score: reward.score,
      maxScore: reward.maxScore,
      pointsEarned: reward.pointsEarned,
      improvementBonus: reward.improvementBonus,
      correctCount: firstTryCount + retriedCount,
      totalQuestions: activities.length,
      completionStatus: "completed",
      attemptedAt: new Date().toISOString(),
      syncStatus: "pending",
      details: {
        firstTryCount,
        retriedCount,
        topicsPracticed,
        topicsNeedingPractice,
        usedTimer: useOptionalTimer,
      },
    };

    setFinalAttempt(attempt);
    setPhase("result");

    try {
      const updatedList = await onAttemptCompleted(attempt);
      const syncedVersion = updatedList.find(
        (item) => item.attemptId === attempt.attemptId
      );
      if (syncedVersion) {
        setFinalAttempt(syncedVersion);
      }
    } finally {
      setSavingAttempt(false);
    }
  };

  if (activities.length === 0) {
    return (
      <div className="games-player-card">
        <h3>{t("No activities available yet", "ಇನ್ನೂ ಯಾವುದೇ ಚಟುವಟಿಕೆಗಳು ಲಭ್ಯವಿಲ್ಲ")}</h3>
        <button type="button" className="games-btn-secondary" onClick={onExit}>
          ← {t("Return to Games", "ಆಟಗಳಿಗೆ ಹಿಂತಿರುಗಿ")}
        </button>
      </div>
    );
  }

  if (phase === "intro") {
    return (
      <div className="games-player-card games-intro-card">
        <div className="games-player-top">
          <button
            type="button"
            className="games-back-link"
            onClick={onExit}
          >
            ← {t("Return to Games", "ಆಟಗಳಿಗೆ ಹಿಂತಿರುಗಿ")}
          </button>
          <span className="games-class-badge">
            {getClassLabel(classLevel, language)}
          </span>
        </div>

        <div className="games-intro-hero">
          <div
            className="games-intro-icon"
            style={{ background: meta.accentBg, color: meta.accentColor }}
          >
            {meta.icon}
          </div>
          <h2>{pickText(meta.title, language)}</h2>
          <p>{pickText(meta.description, language)}</p>
        </div>

        <div className="games-instructions-box">
          <h3>📋 {t("How to Play", "ಆಡುವ ವಿಧಾನ")}</h3>
          <p>{pickText(meta.instructions, language)}</p>
          <ul>
            <li>
              {t(
                `${activities.length} interactive activities designed for ${getClassLabel(classLevel, language)}.`,
                `${getClassLabel(classLevel, language)} ಗಾಗಿ ${activities.length} ಸಂವಾದಾತ್ಮಕ ಚಟುವಟಿಕೆಗಳು.`
              )}
            </li>
            <li>
              {t(
                `Earn +${POINTS_FIRST_TRY} points on first try, +${POINTS_WITH_RETRY} points after retrying, plus +${COMPLETION_BONUS_POINTS} completion bonus!`,
                `ಮೊದಲ ಪ್ರಯತ್ನಕ್ಕೆ +${POINTS_FIRST_TRY} ಅಂಕಗಳು, ಮರುಪ್ರಯತ್ನಕ್ಕೆ +${POINTS_WITH_RETRY} ಅಂಕಗಳು ಮತ್ತು ಪೂರ್ಣಗೊಳಿಸಿದ ಬೋನಸ್ +${COMPLETION_BONUS_POINTS} ಅಂಕಗಳು!`
              )}
            </li>
            <li>
              {t(
                "No penalties for mistakes — use hints anytime and retry freely.",
                "ತಪ್ಪುಗಳಿಗೆ ಯಾವುದೇ ದಂಡವಿಲ್ಲ — ಯಾವಾಗ ಬೇಕಾದರೂ ಸುಳಿವು ಬಳಸಿ ಮತ್ತು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
              )}
            </li>
          </ul>
        </div>

        <div className="games-timer-toggle">
          <label>
            <input
              type="checkbox"
              checked={useOptionalTimer}
              onChange={(e) => setUseOptionalTimer(e.target.checked)}
            />
            <span>
              ⏱️{" "}
              {t(
                "Optional Challenge Timer (play calmly without it if unchecked)",
                "ಐಚ್ಛಿಕ ಚಾಲೆಂಜ್ ಟೈಮರ್ (ಟೈಮರ್ ಇಲ್ಲದೆ ನಿಧಾನವಾಗಿ ಆಡಲು ಇದನ್ನು ಆಫ್ ಮಾಡಿ)"
              )}
            </span>
          </label>
        </div>

        <div className="games-intro-actions">
          <button
            type="button"
            className="games-btn-primary"
            onClick={handleStartGame}
          >
            ▶ {t("Start Game", "ಆಟ ಪ್ರಾರಂಭಿಸಿ")}
          </button>
          <button
            type="button"
            className="games-btn-secondary"
            onClick={onExit}
          >
            {t("Return to Games", "ಆಟಗಳಿಗೆ ಹಿಂತಿರುಗಿ")}
          </button>
        </div>
      </div>
    );
  }

  if (phase === "result" && finalAttempt) {
    const accuracy = computeAccuracyPercentage(
      finalAttempt.score,
      finalAttempt.maxScore
    );
    const syncLabel =
      finalAttempt.syncStatus === "synced"
        ? t("Synced", "ಸಿಂಕ್ ಆಗಿದೆ")
        : finalAttempt.syncStatus === "failed"
          ? t("Sync Failed", "ಸಿಂಕ್ ವಿಫಲವಾಗಿದೆ")
          : t("Pending Sync", "ಸಿಂಕ್ ಬಾಕಿ ಇದೆ");

    return (
      <div className="games-player-card games-result-card">
        <div className="games-result-header">
          <div className="games-result-trophy">🏆</div>
          <span>{t("ACTIVITY COMPLETED!", "ಚಟುವಟಿಕೆ ಪೂರ್ಣಗೊಂಡಿದೆ!")}</span>
          <h2>{pickText(meta.title, language)}</h2>
          <p>
            {t(
              `Wonderful effort! You completed all ${finalAttempt.totalQuestions} activities for ${getClassLabel(classLevel, language)}.`,
              `ಅದ್ಭುತ ಪ್ರಯತ್ನ! ನೀವು ${getClassLabel(classLevel, language)} ರ ಎಲ್ಲಾ ${finalAttempt.totalQuestions} ಚಟುವಟಿಕೆಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿದ್ದೀರಿ.`
            )}
          </p>
        </div>

        <div className="games-result-stats">
          <article>
            <strong>+{finalAttempt.pointsEarned}</strong>
            <span>{t("Points Earned", "ಗಳಿಸಿದ ಅಂಕಗಳು")}</span>
          </article>
          <article>
            <strong>{accuracy}%</strong>
            <span>{t("Accuracy", "ನಿಖರತೆ")}</span>
          </article>
          <article>
            <strong>
              {finalAttempt.correctCount}/{finalAttempt.totalQuestions}
            </strong>
            <span>{t("Completed", "ಪೂರ್ಣಗೊಂಡಿದೆ")}</span>
          </article>
        </div>

        <div className="games-result-breakdown">
          <div>
            <span>{t("Solved on first try", "ಮೊದಲ ಪ್ರಯತ್ನದಲ್ಲಿ ಸರಿ")}</span>
            <strong>
              {finalAttempt.details.firstTryCount} × {POINTS_FIRST_TRY} ={" "}
              {finalAttempt.details.firstTryCount * POINTS_FIRST_TRY}
            </strong>
          </div>
          <div>
            <span>{t("Solved with retry", "ಮರುಪ್ರಯತ್ನದೊಂದಿಗೆ ಸರಿ")}</span>
            <strong>
              {finalAttempt.details.retriedCount} × {POINTS_WITH_RETRY} ={" "}
              {finalAttempt.details.retriedCount * POINTS_WITH_RETRY}
            </strong>
          </div>
          <div>
            <span>{t("Completion bonus", "ಪೂರ್ಣಗೊಳಿಸಿದ ಬೋನಸ್")}</span>
            <strong>+{COMPLETION_BONUS_POINTS}</strong>
          </div>
          {finalAttempt.improvementBonus > 0 && (
            <div className="highlight">
              <span>{t("Personal best improvement bonus!", "ಹೊಸ ಶ್ರೇಷ್ಠ ಅಂಕ ಬೋನಸ್!")}</span>
              <strong>+{finalAttempt.improvementBonus}</strong>
            </div>
          )}
        </div>

        <div className={`games-sync-pill ${finalAttempt.syncStatus}`}>
          <span>
            {savingAttempt
              ? t("Saving progress...", "ಪ್ರಗತಿಯನ್ನು ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
              : `${t("Save Status", "ಉಳಿಸುವ ಸ್ಥಿತಿ")}: ${syncLabel}`}
          </span>
          {finalAttempt.syncError && (
            <small>{finalAttempt.syncError}</small>
          )}
        </div>

        <div className="games-intro-actions">
          <button
            type="button"
            className="games-btn-primary"
            onClick={handleStartGame}
          >
            ↻ {t("Play Again", "ಮತ್ತೆ ಆಡಿ")}
          </button>
          <button
            type="button"
            className="games-btn-secondary"
            onClick={onExit}
          >
            ← {t("Return to Games", "ಆಟಗಳಿಗೆ ಹಿಂತಿರುಗಿ")}
          </button>
        </div>
      </div>
    );
  }

  if (!currentActivity) return null;

  const progressPercent = Math.round(
    ((currentIndex + (feedback === "correct" ? 1 : 0)) / activities.length) * 100
  );
  const readyToCheck = isAnswerReady(currentActivity, answerState);

  return (
    <div className="games-player-card">
      <div className="games-player-top">
        <button
          type="button"
          className="games-back-link"
          onClick={onExit}
        >
          ← {t("Return to Games", "ಆಟಗಳಿಗೆ ಹಿಂತಿರುಗಿ")}
        </button>

        <div className="games-player-badges">
          <span className="games-class-badge">
            {getClassLabel(classLevel, language)}
          </span>
          <span className="games-points-pill">
            ⭐ {pointsAccumulated} {t("pts", "ಅಂಕ")}
          </span>
          {useOptionalTimer && (
            <span className="games-timer-pill">
              ⏱️ {secondsLeft}s
            </span>
          )}
        </div>
      </div>

      <div className="games-progress-block">
        <div className="games-progress-meta">
          <strong>{pickText(meta.title, language)}</strong>
          <span>
            {t(
              `Question ${currentIndex + 1} of ${activities.length}`,
              `ಪ್ರಶ್ನೆ ${currentIndex + 1} / ${activities.length}`
            )}
          </span>
        </div>
        <div className="games-progress-track">
          <div style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="games-question-box">
        <span className="games-topic-pill">
          {currentActivity.subject} · {currentActivity.difficulty.toUpperCase()}
        </span>
        <h3>{pickText(currentActivity.prompt, language)}</h3>

        <ActivityRenderer
          activity={currentActivity}
          answerState={answerState}
          onChange={setAnswerState}
          language={language}
          disabled={feedback === "correct"}
        />
      </div>

      {showHint && (
        <div className="games-hint-box" role="note">
          <strong>💡 {t("Helpful Hint", "ಸಹಾಯಕ ಸುಳಿವು")}:</strong>{" "}
          {pickText(currentActivity.hint, language)}
        </div>
      )}

      {feedback === "correct" && (
        <div className="games-feedback-box correct" role="status">
          <strong>
            🎉{" "}
            {hasRetriedCurrent
              ? t(
                  `Great effort! You solved it (+${POINTS_WITH_RETRY} pts).`,
                  `ಉತ್ತಮ ಪ್ರಯತ್ನ! ನೀವು ಸರಿ ಉತ್ತರಿಸಿದ್ದೀರಿ (+${POINTS_WITH_RETRY} ಅಂಕಗಳು).`
                )
              : t(
                  `Awesome! Correct on the first try (+${POINTS_FIRST_TRY} pts).`,
                  `ಅದ್ಭುತ! ಮೊದಲ ಪ್ರಯತ್ನದಲ್ಲೇ ಸರಿ (+${POINTS_FIRST_TRY} ಅಂಕಗಳು).`
                )}
          </strong>
          <p>{pickText(currentActivity.explanation, language)}</p>
        </div>
      )}

      {feedback === "incorrect" && (
        <div className="games-feedback-box incorrect" role="status">
          <strong>
            🌟{" "}
            {t(
              "Nice try! Take another look — you can use the hint and try again.",
              "ಉತ್ತಮ ಪ್ರಯತ್ನ! ಸುಳಿವನ್ನು ನೋಡಿ ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ."
            )}
          </strong>
        </div>
      )}

      <div className="games-action-bar">
        {feedback !== "correct" && (
          <button
            type="button"
            className="games-btn-hint"
            onClick={() => setShowHint((prev) => !prev)}
          >
            💡{" "}
            {showHint
              ? t("Hide Hint", "ಸುಳಿವು ಮರೆಮಾಡಿ")
              : t("Show Hint", "ಸುಳಿವು ನೋಡಿ")}
          </button>
        )}

        <div className="games-action-right">
          {feedback === "idle" && (
            <button
              type="button"
              className="games-btn-primary"
              disabled={!readyToCheck}
              onClick={handleCheckAnswer}
            >
              ✓ {t("Check Answer", "ಉತ್ತರ ಪರಿಶೀಲಿಸಿ")}
            </button>
          )}

          {feedback === "incorrect" && (
            <button
              type="button"
              className="games-btn-primary"
              onClick={handleRetry}
            >
              ↻ {t("Try Again", "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ")}
            </button>
          )}

          {feedback === "correct" && (
            <button
              type="button"
              className="games-btn-primary"
              onClick={handleNextQuestion}
            >
              {currentIndex + 1 < activities.length
                ? `${t("Next Question", "ಮುಂದಿನ ಪ್ರಶ್ನೆ")} →`
                : `${t("Finish & See Results", "ಮುಗಿಸಿ ಮತ್ತು ಫಲಿತಾಂಶ ನೋಡಿ")} 🏆`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
