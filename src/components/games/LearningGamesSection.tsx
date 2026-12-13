"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createTranslator, getDateLocale, type SupportedLanguage } from "@/lib/language";
import {
  GAME_CATEGORIES,
  getCategoryMeta,
  getClassLabel,
  pickText,
} from "@/data/learningGames/catalog";
import {
  computeAccuracyPercentage,
  evaluateGameProgress,
} from "@/lib/learningGamesEngine";
import {
  cachePublicGameContent,
  clearInProgressSession,
  isPublicGameContentCached,
  loadMergedGameAttempts,
  readInProgressSession,
  readLocalAttempts,
  saveAttemptLocally,
  syncPendingGameAttempts,
} from "@/lib/learningGamesStorage";
import type {
  ClassLevel,
  GameAttemptRecord,
  GameCategoryId,
  InProgressGameSession,
} from "@/types/learningGames";
import GamePlayer from "./GamePlayer";

type EnrolledClassInfo = {
  id: string;
  class_name: string;
  section: string | null;
};

type LearningGamesSectionProps = {
  studentId: string;
  studentName: string;
  schoolId: string | null;
  studentClasses: EnrolledClassInfo[];
  classesLoading: boolean;
  language: SupportedLanguage;
};

function parseClassLevelFromName(className: string): ClassLevel | null {
  const match = className.match(/\d+/);
  if (!match) return null;
  const num = Number(match[0]);
  if (num >= 1 && num <= 5) return num as ClassLevel;
  return null;
}

export default function LearningGamesSection({
  studentId,
  studentName,
  schoolId,
  studentClasses,
  classesLoading,
  language,
}: LearningGamesSectionProps) {
  const t = createTranslator(language);
  const dateLocale = getDateLocale(language);

  const enrolledClassOptions = useMemo(() => {
    return studentClasses
      .map((cls) => {
        const level = parseClassLevelFromName(cls.class_name);
        if (!level) return null;
        return {
          classId: cls.id,
          className: cls.section
            ? `${cls.class_name} - ${t("Section", "ವಿಭಾಗ")} ${cls.section}`
            : cls.class_name,
          classLevel: level,
        };
      })
      .filter(
        (
          item
        ): item is {
          classId: string;
          className: string;
          classLevel: ClassLevel;
        } => item !== null
      );
  }, [studentClasses, language]);

  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const activeClass = useMemo(() => {
    if (enrolledClassOptions.length === 0) return null;
    return (
      enrolledClassOptions.find((c) => c.classId === selectedClassId) ||
      enrolledClassOptions[0]
    );
  }, [enrolledClassOptions, selectedClassId]);

  const [attempts, setAttempts] = useState<GameAttemptRecord[]>([]);
  const [resumeSession, setResumeSession] =
    useState<InProgressGameSession | null>(null);
  const [activeCategory, setActiveCategory] = useState<GameCategoryId | null>(
    null
  );

  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [offlineBundleReady, setOfflineBundleReady] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);

  const runSync = useCallback(
    async (silentIfNoPending = true) => {
      if (!studentId) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!silentIfNoPending) {
          setSyncNotice({
            type: "info",
            text: t(
              "You are currently offline. Your completed games are safely saved on this device and will sync when internet returns.",
              "ನೀವು ಪ್ರಸ್ತುತ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ನಿಮ್ಮ ಪೂರ್ಣಗೊಂಡ ಆಟಗಳನ್ನು ಈ ಸಾಧನದಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲಾಗಿದೆ ಮತ್ತು ಇಂಟರ್ನೆಟ್ ಬಂದಾಗ ಸಿಂಕ್ ಆಗುತ್ತವೆ."
            ),
          });
        }
        return;
      }

      setSyncing(true);
      try {
        const result = await syncPendingGameAttempts(studentId);
        setAttempts(result.attempts);

        if (result.syncedNow > 0 && result.failedNow === 0) {
          setSyncNotice({
            type: "success",
            text: t(
              `Synced ${result.syncedNow} game attempt(s) to your school record.`,
              `${result.syncedNow} ಆಟದ ಪ್ರಯತ್ನಗಳನ್ನು ನಿಮ್ಮ ಶಾಲಾ ದಾಖಲೆಗೆ ಯಶಸ್ವಿಯಾಗಿ ಸಿಂಕ್ ಮಾಡಲಾಗಿದೆ.`
            ),
          });
        } else if (result.failedNow > 0) {
          setSyncNotice({
            type: "error",
            text:
              result.lastError ||
              t(
                "Some attempts could not sync yet. They remain safely saved locally.",
                "ಕೆಲವು ಪ್ರಯತ್ನಗಳನ್ನು ಇನ್ನೂ ಸಿಂಕ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಅವು ಸ್ಥಳೀಯವಾಗಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿದಿವೆ."
              ),
          });
        } else if (!silentIfNoPending) {
          setSyncNotice({
            type: "success",
            text: t(
              "All completed game attempts are already synced.",
              "ಎಲ್ಲಾ ಪೂರ್ಣಗೊಂಡ ಆಟದ ಪ್ರಯತ್ನಗಳು ಈಗಾಗಲೇ ಸಿಂಕ್ ಆಗಿವೆ."
            ),
          });
        }
      } finally {
        setSyncing(false);
      }
    },
    [studentId, language]
  );

  // Initialize local attempts, resume session, offline content cache, and online/offline listeners
  useEffect(() => {
    if (!studentId) return;

    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    setAttempts(readLocalAttempts(studentId));
    setResumeSession(readInProgressSession(studentId));

    isPublicGameContentCached().then((alreadyCached) => {
      if (alreadyCached) {
        setOfflineBundleReady(true);
      }
      cachePublicGameContent().then((ok) => {
        if (ok) setOfflineBundleReady(true);
      });
    });

    loadMergedGameAttempts(studentId).then(({ attempts: merged }) => {
      setAttempts(merged);
      const hasPending = merged.some(
        (item) => item.syncStatus === "pending" || item.syncStatus === "failed"
      );
      if (hasPending && typeof navigator !== "undefined" && navigator.onLine) {
        runSync(true);
      }
    });

    const handleOnline = () => {
      setIsOnline(true);
      runSync(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [studentId, runSync]);

  const progress = useMemo(() => evaluateGameProgress(attempts), [attempts]);

  const handleAttemptCompleted = async (
    newAttempt: GameAttemptRecord
  ): Promise<GameAttemptRecord[]> => {
    const locallySaved = saveAttemptLocally(newAttempt);
    setAttempts(locallySaved);

    if (typeof navigator !== "undefined" && navigator.onLine) {
      const syncResult = await syncPendingGameAttempts(studentId);
      setAttempts(syncResult.attempts);
      return syncResult.attempts;
    }

    return locallySaved;
  };

  // Recommended category for Continue Playing when no session is paused
  const recommendedCategory = useMemo(() => {
    const unplayed = GAME_CATEGORIES.find(
      (cat) => progress.completedCountByCategory[cat.id] === 0
    );
    return unplayed || GAME_CATEGORIES[0];
  }, [progress.completedCountByCategory]);

  const formatTimestamp = (iso: string) => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleString(dateLocale, {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getSyncBadgeLabel = (status: GameAttemptRecord["syncStatus"]) => {
    if (status === "synced") return t("Synced", "ಸಿಂಕ್ ಆಗಿದೆ");
    if (status === "failed") return t("Sync Failed", "ಸಿಂಕ್ ವಿಫಲವಾಗಿದೆ");
    return t("Pending Sync", "ಸಿಂಕ್ ಬಾಕಿ ಇದೆ");
  };

  // If a game is currently open, render the interactive GamePlayer
  if (activeCategory && activeClass) {
    return (
      <section className="games-section">
        <GamePlayer
          studentId={studentId}
          schoolId={schoolId}
          classId={activeClass.classId}
          className={activeClass.className}
          classLevel={activeClass.classLevel}
          category={activeCategory}
          language={language}
          previousAttempts={attempts}
          resumeSession={resumeSession}
          onAttemptCompleted={handleAttemptCompleted}
          onSessionChanged={setResumeSession}
          onExit={() => setActiveCategory(null)}
        />
      </section>
    );
  }

  return (
    <section className="games-section">
      {/* Welcome Banner */}
      <div className="games-welcome-banner">
        <div>
          <span className="games-eyebrow">
            🎮 {t("PRAGATHI LEARNING GAMES", "ಪ್ರಗತಿ ಕಲಿಕಾ ಆಟಗಳು")}
          </span>
          <h1>
            {t(
              `Let's Play & Learn, ${studentName}!`,
              `ಬನ್ನಿ ಆಡೋಣ ಮತ್ತು ಕಲಿಯೋಣ, ${studentName}!`
            )}
          </h1>
          <p>
            {activeClass
              ? t(
                  `Fun puzzles and quizzes tailored for ${activeClass.className}. Play online or offline anytime!`,
                  `${activeClass.className} ಗಾಗಿ ವಿಶೇಷವಾಗಿ ರೂಪಿಸಿದ ಒಗಟುಗಳು ಮತ್ತು ರಸಪ್ರಶ್ನೆಗಳು. ಆನ್‌ಲೈನ್ ಅಥವಾ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಆಡಿ!`
                )
              : t(
                  "Interactive educational games for Classes 1–5 in English and Kannada.",
                  "1ರಿಂದ 5ನೇ ತರಗತಿಯವರೆಗೆ ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡದಲ್ಲಿ ಸಂವಾದಾತ್ಮಕ ಕಲಿಕಾ ಆಟಗಳು."
                )}
          </p>

          <div className="games-banner-pills">
            <span className="games-pill-light">
              🏫{" "}
              {classesLoading
                ? t("Checking class...", "ತರಗತಿ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...")
                : activeClass
                  ? activeClass.className
                  : t("No Class 1–5 assigned", "ತರಗತಿ 1–5 ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ")}
            </span>
            <span className="games-pill-light">
              {isOnline
                ? `🟢 ${t("Online", "ಆನ್‌ಲೈನ್")}`
                : `🟠 ${t("Offline Mode", "ಆಫ್‌ಲೈನ್ ಮೋಡ್")}`}
            </span>
            {offlineBundleReady && (
              <span className="games-pill-light">
                ✓ {t("Games Ready Offline", "ಆಟಗಳು ಆಫ್‌ಲೈನ್‌ಗೆ ಸಿದ್ಧ")}
              </span>
            )}
          </div>
        </div>

        <div className="games-welcome-art" aria-hidden="true">
          🧩
        </div>
      </div>

      {/* Multi-class selector (only if enrolled in >1 Class 1–5) */}
      {enrolledClassOptions.length > 1 && (
        <div className="games-class-switcher">
          <label htmlFor="games-class-select">
            {t("Your Enrolled Class:", "ನಿಮ್ಮ ದಾಖಲಾದ ತರಗತಿ:")}
          </label>
          <select
            id="games-class-select"
            value={activeClass?.classId || ""}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            {enrolledClassOptions.map((cls) => (
              <option key={cls.classId} value={cls.classId}>
                {cls.className}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Guard if student is not assigned to any Class 1-5 */}
      {!classesLoading && !activeClass && (
        <div className="student-placeholder" style={{ marginBottom: "24px" }}>
          <span>🏫</span>
          <h3>
            {t(
              "Class assignment needed for Learning Games",
              "ಕಲಿಕಾ ಆಟಗಳಿಗೆ ತರಗತಿ ನಿಯೋಜನೆ ಅಗತ್ಯವಿದೆ"
            )}
          </h3>
          <p>
            {t(
              "Ask your School Admin to assign your student account to Class 1–5 so you receive activities matched to your class level.",
              "ನಿಮ್ಮ ತರಗತಿ ಮಟ್ಟಕ್ಕೆ ಅನುಗುಣವಾದ ಚಟುವಟಿಕೆಗಳನ್ನು ಪಡೆಯಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಶಾಲಾ ನಿರ್ವಾಹಕರನ್ನು 1–5ನೇ ತರಗತಿಗೆ ಸೇರಿಸಲು ಕೇಳಿ."
            )}
          </p>
        </div>
      )}

      {/* Offline Sync Status Banner */}
      {(progress.syncCounts.pending > 0 ||
        progress.syncCounts.failed > 0 ||
        syncNotice) && (
        <div
          className={`games-sync-bar ${
            progress.syncCounts.failed > 0
              ? "warning"
              : progress.syncCounts.pending > 0
                ? "pending"
                : "ok"
          }`}
        >
          <div>
            <strong>
              {progress.syncCounts.pending > 0
                ? t(
                    `${progress.syncCounts.pending} completed game(s) waiting to sync`,
                    `${progress.syncCounts.pending} ಪೂರ್ಣಗೊಂಡ ಆಟಗಳು ಸಿಂಕ್ ಆಗಲು ಕಾಯುತ್ತಿವೆ`
                  )
                : progress.syncCounts.failed > 0
                  ? t(
                      `${progress.syncCounts.failed} game attempt(s) marked Sync Failed (saved safely on device)`,
                      `${progress.syncCounts.failed} ಆಟದ ಪ್ರಯತ್ನಗಳು ಸಿಂಕ್ ವಿಫಲವಾಗಿವೆ (ಸಾಧನದಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲಾಗಿದೆ)`
                    )
                  : t("Sync Status", "ಸಿಂಕ್ ಸ್ಥಿತಿ")}
            </strong>
            {syncNotice && <p>{syncNotice.text}</p>}
          </div>

          {(progress.syncCounts.pending > 0 ||
            progress.syncCounts.failed > 0) && (
            <button
              type="button"
              className="games-btn-secondary"
              disabled={syncing || !isOnline}
              onClick={() => runSync(false)}
            >
              {syncing
                ? t("Syncing...", "ಸಿಂಕ್ ಆಗುತ್ತಿದೆ...")
                : `↻ ${t("Sync Now", "ಈಗ ಸಿಂಕ್ ಮಾಡಿ")}`}
            </button>
          )}
        </div>
      )}

      {/* Summary Stats */}
      <div className="games-stats-grid">
        <article>
          <span>⭐</span>
          <strong>{progress.totalPoints}</strong>
          <small>{t("Total Points", "ಒಟ್ಟು ಅಂಕಗಳು")}</small>
        </article>
        <article>
          <span>✅</span>
          <strong>{progress.completedGames}</strong>
          <small>{t("Completed Games", "ಪೂರ್ಣಗೊಂಡ ಆಟಗಳು")}</small>
        </article>
        <article>
          <span>📈</span>
          <strong>
            {Math.round((progress.categoriesCompletedCount / 5) * 100)}%
          </strong>
          <small>
            {t(
              `Learning Progress (${progress.categoriesCompletedCount}/5)`,
              `ಕಲಿಕಾ ಪ್ರಗತಿ (${progress.categoriesCompletedCount}/5)`
            )}
          </small>
        </article>
        <article>
          <span>🏅</span>
          <strong>
            {progress.earnedBadgesCount}/{progress.badges.length}
          </strong>
          <small>{t("Achievement Badges", "ಸಾಧನೆ ಬ್ಯಾಡ್ಜ್‌ಗಳು")}</small>
        </article>
      </div>

      {/* Continue Playing Section */}
      {activeClass && (
        <div className="games-continue-card">
          <div className="games-continue-info">
            <span className="games-section-tag">
              ▶ {t("CONTINUE PLAYING", "ಆಟವನ್ನು ಮುಂದುವರಿಸಿ")}
            </span>
            {resumeSession &&
            resumeSession.classLevel === activeClass.classLevel ? (
              <>
                <h3>
                  {pickText(
                    getCategoryMeta(resumeSession.category).title,
                    language
                  )}{" "}
                  · {getClassLabel(activeClass.classLevel, language)}
                </h3>
                <p>
                  {t(
                    `You are on Question ${resumeSession.currentIndex + 1}. Jump right back in!`,
                    `ನೀವು ಪ್ರಶ್ನೆ ${resumeSession.currentIndex + 1} ರಲ್ಲಿದ್ದೀರಿ. ಅಲ್ಲಿಂದಲೇ ಮುಂದುವರಿಸಿ!`
                  )}
                </p>
              </>
            ) : (
              <>
                <h3>
                  {pickText(recommendedCategory.title, language)} ·{" "}
                  {getClassLabel(activeClass.classLevel, language)}
                </h3>
                <p>{pickText(recommendedCategory.description, language)}</p>
              </>
            )}
          </div>

          <div className="games-continue-actions">
            {resumeSession &&
            resumeSession.classLevel === activeClass.classLevel ? (
              <>
                <button
                  type="button"
                  className="games-btn-primary"
                  onClick={() => setActiveCategory(resumeSession.category)}
                >
                  ▶ {t("Resume Game", "ಆಟ ಮುಂದುವರಿಸಿ")}
                </button>
                <button
                  type="button"
                  className="games-btn-secondary"
                  onClick={() => {
                    clearInProgressSession(studentId);
                    setResumeSession(null);
                  }}
                >
                  {t("Start Fresh", "ಹೊಸದಾಗಿ ಪ್ರಾರಂಭಿಸಿ")}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="games-btn-primary"
                onClick={() => setActiveCategory(recommendedCategory.id)}
              >
                ▶ {t("Play Recommended Game", "ಶಿಫಾರಸು ಮಾಡಿದ ಆಟ ಆಡಿ")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Five Game Categories */}
      <div className="games-block">
        <div className="games-block-header">
          <div>
            <span className="games-section-tag">
              {t("CHOOSE A GAME", "ಆಟವನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
            </span>
            <h2>{t("Game Categories", "ಕಲಿಕಾ ಆಟಗಳ ವಿಭಾಗಗಳು")}</h2>
          </div>
          <span className="games-progress-summary-pill">
            {t(
              `${progress.categoriesCompletedCount} of 5 categories explored`,
              `5 ರಲ್ಲಿ ${progress.categoriesCompletedCount} ವಿಭಾಗಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಲಾಗಿದೆ`
            )}
          </span>
        </div>

        <div className="games-category-grid">
          {GAME_CATEGORIES.map((category) => {
            const bestScore = progress.bestScoreByCategory[category.id];
            const playCount = progress.completedCountByCategory[category.id];

            return (
              <article className="games-category-card" key={category.id}>
                <div className="games-category-top">
                  <div
                    className="games-category-icon"
                    style={{
                      background: category.accentBg,
                      color: category.accentColor,
                    }}
                  >
                    {category.icon}
                  </div>
                  <span className="games-subject-chip">{category.subject}</span>
                </div>

                <h3>{pickText(category.title, language)}</h3>
                <p>{pickText(category.description, language)}</p>

                <div className="games-category-metrics">
                  <span>
                    {t("Played", "ಆಡಿದವು")}: <strong>{playCount}</strong>
                  </span>
                  <span>
                    {t("Best", "ಶ್ರೇಷ್ಠ")}:{" "}
                    <strong>
                      {bestScore !== null ? `${bestScore}%` : "—"}
                    </strong>
                  </span>
                </div>

                <button
                  type="button"
                  className="games-btn-primary"
                  disabled={!activeClass}
                  onClick={() => setActiveCategory(category.id)}
                >
                  ▶ {t("Play Now", "ಈಗ ಆಡಿ")}
                </button>
              </article>
            );
          })}
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="games-block">
        <div className="games-block-header">
          <div>
            <span className="games-section-tag">
              {t("REWARDS & MILESTONES", "ಬಹುಮಾನಗಳು ಮತ್ತು ಮೈಲಿಗಲ್ಲುಗಳು")}
            </span>
            <h2>{t("Achievement Badges", "ಸಾಧನೆ ಬ್ಯಾಡ್ಜ್‌ಗಳು")}</h2>
          </div>
          <span className="games-progress-summary-pill">
            {t(
              `${progress.earnedBadgesCount} / ${progress.badges.length} unlocked`,
              `${progress.badges.length} ರಲ್ಲಿ ${progress.earnedBadgesCount} ಗಳಿಸಲಾಗಿದೆ`
            )}
          </span>
        </div>

        <div className="games-badges-grid">
          {progress.badges.map((badge) => (
            <article
              key={badge.id}
              className={`games-badge-card ${badge.earned ? "earned" : "locked"}`}
            >
              <div className="games-badge-icon">{badge.icon}</div>
              <h3>{pickText(badge.title, language)}</h3>
              <p>{pickText(badge.description, language)}</p>
              <small>{pickText(badge.progressText, language)}</small>
              <span className="games-badge-status">
                {badge.earned
                  ? `✓ ${t("Earned", "ಗಳಿಸಲಾಗಿದೆ")}`
                  : `🔒 ${t("Locked", "ಲಾಕ್ ಆಗಿದೆ")}`}
              </span>
            </article>
          ))}
        </div>
      </div>

      {/* Recently Played Games */}
      <div className="games-block">
        <div className="games-block-header">
          <div>
            <span className="games-section-tag">
              {t("YOUR HISTORY", "ನಿಮ್ಮ ಇತಿಹಾಸ")}
            </span>
            <h2>{t("Recently Played Games", "ಇತ್ತೀಚೆಗೆ ಆಡಿದ ಆಟಗಳು")}</h2>
          </div>
        </div>

        {progress.recentAttempts.length === 0 ? (
          <div className="student-placeholder">
            <span>🎯</span>
            <h3>{t("No games played yet", "ಇನ್ನೂ ಯಾವುದೇ ಆಟಗಳನ್ನು ಆಡಿಲ್ಲ")}</h3>
            <p>
              {t(
                "Pick any category above to earn your first Learning Games points and badge!",
                "ನಿಮ್ಮ ಮೊದಲ ಕಲಿಕಾ ಆಟಗಳ ಅಂಕಗಳು ಮತ್ತು ಬ್ಯಾಡ್ಜ್ ಗಳಿಸಲು ಮೇಲಿನ ಯಾವುದೇ ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ!"
              )}
            </p>
          </div>
        ) : (
          <div className="games-recent-list">
            {progress.recentAttempts.map((attempt) => {
              const cat = getCategoryMeta(attempt.category);
              const pct = computeAccuracyPercentage(
                attempt.score,
                attempt.maxScore
              );
              return (
                <article className="games-recent-item" key={attempt.attemptId}>
                  <div
                    className="games-recent-icon"
                    style={{ background: cat.accentBg, color: cat.accentColor }}
                  >
                    {cat.icon}
                  </div>
                  <div className="games-recent-main">
                    <strong>
                      {pickText(cat.title, language)} ·{" "}
                      {getClassLabel(attempt.classLevel, language)}
                    </strong>
                    <small>
                      {attempt.correctCount}/{attempt.totalQuestions}{" "}
                      {t("solved", "ಪೂರ್ಣ")} ({pct}%) · +
                      {attempt.pointsEarned} {t("pts", "ಅಂಕ")} ·{" "}
                      {formatTimestamp(attempt.attemptedAt)}
                    </small>
                  </div>
                  <span className={`games-sync-chip ${attempt.syncStatus}`}>
                    {getSyncBadgeLabel(attempt.syncStatus)}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
