import { supabase } from "@/lib/supabase";
import {
  ALL_GAME_ACTIVITIES,
  getContentBundleVersion,
} from "@/data/learningGames";
import { deduplicateAttempts } from "@/lib/learningGamesEngine";
import { normalizeLanguage } from "@/lib/language";
import type {
  ClassLevel,
  GameAttemptRecord,
  GameCategoryId,
  GameSubject,
  InProgressGameSession,
} from "@/types/learningGames";

const PUBLIC_GAMES_CACHE_NAME = "pragathi-learning-games-v1";
const PUBLIC_GAMES_CACHE_KEY = "/pragathi-games-content/v1.json";

function getAttemptsStorageKey(studentId: string): string {
  return `pragathi-game-attempts-v1:${studentId}`;
}

function getSessionStorageKey(studentId: string): string {
  return `pragathi-game-session-v1:${studentId}`;
}

export function generateUniqueAttemptId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  // RFC 4122 v4 fallback
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = (Math.random() * 16) | 0;
    const value = char === "x" ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

/**
 * Caches ONLY non-private static game content (questions & catalog version)
 * in the Browser Cache API so offline gameplay works without storing private
 * student records in shared public caches.
 */
export async function cachePublicGameContent(): Promise<boolean> {
  if (typeof window === "undefined" || !("caches" in window)) {
    return false;
  }

  try {
    const cache = await caches.open(PUBLIC_GAMES_CACHE_NAME);
    const payload = JSON.stringify({
      version: getContentBundleVersion(),
      cachedAt: new Date().toISOString(),
      activityCount: ALL_GAME_ACTIVITIES.length,
      activities: ALL_GAME_ACTIVITIES,
    });
    const response = new Response(payload, {
      headers: { "Content-Type": "application/json" },
    });
    await cache.put(PUBLIC_GAMES_CACHE_KEY, response);
    const verified = await cache.match(PUBLIC_GAMES_CACHE_KEY);
    return Boolean(verified);
  } catch {
    return false;
  }
}

export async function isPublicGameContentCached(): Promise<boolean> {
  if (typeof window === "undefined" || !("caches" in window)) {
    return false;
  }
  try {
    const cache = await caches.open(PUBLIC_GAMES_CACHE_NAME);
    const match = await cache.match(PUBLIC_GAMES_CACHE_KEY);
    return Boolean(match);
  } catch {
    return false;
  }
}

export function readLocalAttempts(studentId: string): GameAttemptRecord[] {
  if (typeof window === "undefined" || !studentId) return [];
  try {
    const raw = window.localStorage.getItem(getAttemptsStorageKey(studentId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const valid = parsed.filter(
      (item): item is GameAttemptRecord =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as GameAttemptRecord).attemptId === "string" &&
        (item as GameAttemptRecord).studentId === studentId
    );
    return deduplicateAttempts(valid);
  } catch {
    return [];
  }
}

export function writeLocalAttempts(
  studentId: string,
  attempts: GameAttemptRecord[]
): GameAttemptRecord[] {
  const deduped = deduplicateAttempts(
    attempts.filter((item) => item.studentId === studentId)
  );
  if (typeof window !== "undefined" && studentId) {
    try {
      window.localStorage.setItem(
        getAttemptsStorageKey(studentId),
        JSON.stringify(deduped)
      );
    } catch {
      // Ignore storage quota errors safely
    }
  }
  return deduped;
}

export function saveAttemptLocally(
  attempt: GameAttemptRecord
): GameAttemptRecord[] {
  const existing = readLocalAttempts(attempt.studentId);
  return writeLocalAttempts(attempt.studentId, [attempt, ...existing]);
}

export function readInProgressSession(
  studentId: string
): InProgressGameSession | null {
  if (typeof window === "undefined" || !studentId) return null;
  try {
    const raw = window.localStorage.getItem(getSessionStorageKey(studentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as InProgressGameSession;
    if (!parsed || parsed.studentId !== studentId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveInProgressSession(session: InProgressGameSession): void {
  if (typeof window === "undefined" || !session.studentId) return;
  try {
    window.localStorage.setItem(
      getSessionStorageKey(session.studentId),
      JSON.stringify(session)
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearInProgressSession(studentId: string): void {
  if (typeof window === "undefined" || !studentId) return;
  try {
    window.localStorage.removeItem(getSessionStorageKey(studentId));
  } catch {
    // Ignore
  }
}

export type SyncResult = {
  attempts: GameAttemptRecord[];
  syncedNow: number;
  failedNow: number;
  offline: boolean;
  lastError?: string;
};

/**
 * Synchronizes pending/failed local game attempts to Supabase.
 * Never claims synchronization succeeded unless Supabase confirms the insert
 * (or reports 23505 unique conflict for the exact attempt_id).
 */
export async function syncPendingGameAttempts(
  studentId: string
): Promise<SyncResult> {
  const localAttempts = readLocalAttempts(studentId);
  const needsSync = localAttempts.filter(
    (item) => item.syncStatus === "pending" || item.syncStatus === "failed"
  );

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      attempts: localAttempts,
      syncedNow: 0,
      failedNow: 0,
      offline: true,
    };
  }

  if (needsSync.length === 0) {
    return {
      attempts: localAttempts,
      syncedNow: 0,
      failedNow: 0,
      offline: false,
    };
  }

  // Verify authenticated user & real school_id from Supabase profile
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || user.id !== studentId) {
    const errorText =
      "Sign in again to synchronize offline game attempts.";
    const updated = localAttempts.map((item) =>
      item.syncStatus === "pending" || item.syncStatus === "failed"
        ? { ...item, syncStatus: "failed" as const, syncError: errorText }
        : item
    );
    return {
      attempts: writeLocalAttempts(studentId, updated),
      syncedNow: 0,
      failedNow: needsSync.length,
      offline: false,
      lastError: errorText,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, school_id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile?.school_id) {
    const errorText =
      profileError?.message || "Student school profile could not be verified.";
    const updated = localAttempts.map((item) =>
      item.syncStatus === "pending" || item.syncStatus === "failed"
        ? { ...item, syncStatus: "failed" as const, syncError: errorText }
        : item
    );
    return {
      attempts: writeLocalAttempts(studentId, updated),
      syncedNow: 0,
      failedNow: needsSync.length,
      offline: false,
      lastError: errorText,
    };
  }

  let syncedNow = 0;
  let failedNow = 0;
  let lastError: string | undefined;

  const updatedMap = new Map(
    localAttempts.map((item) => [item.attemptId, { ...item }])
  );

  for (const attempt of needsSync) {
    const payload = {
      attempt_id: attempt.attemptId,
      student_id: user.id,
      school_id: profile.school_id,
      class_id: attempt.classId || null,
      game_id: attempt.category,
      category: attempt.category,
      subject: attempt.subject,
      class_level: attempt.classLevel,
      language: attempt.language,
      score: attempt.score,
      max_score: attempt.maxScore,
      points_earned: attempt.pointsEarned,
      correct_count: attempt.correctCount,
      total_questions: attempt.totalQuestions,
      completion_status: attempt.completionStatus,
      details: {
        ...attempt.details,
        improvementBonus: attempt.improvementBonus,
      },
      attempted_at: attempt.attemptedAt,
    };

    const { data, error } = await supabase
      .from("game_attempts")
      .insert(payload)
      .select("attempt_id, synced_at")
      .maybeSingle();

    if (!error && data?.attempt_id) {
      syncedNow += 1;
      updatedMap.set(attempt.attemptId, {
        ...attempt,
        schoolId: profile.school_id,
        syncStatus: "synced",
        syncError: undefined,
        syncedAt: data.synced_at || new Date().toISOString(),
      });
    } else if (error?.code === "23505") {
      // Already stored in Supabase with this unique attempt_id (duplicate prevented)
      syncedNow += 1;
      updatedMap.set(attempt.attemptId, {
        ...attempt,
        schoolId: profile.school_id,
        syncStatus: "synced",
        syncError: undefined,
        syncedAt: attempt.syncedAt || new Date().toISOString(),
      });
    } else {
      failedNow += 1;
      lastError =
        error?.message ||
        "Database sync unavailable until the Learning Games migration is applied.";
      updatedMap.set(attempt.attemptId, {
        ...attempt,
        syncStatus: "failed",
        syncError: lastError,
      });
    }
  }

  const saved = writeLocalAttempts(studentId, Array.from(updatedMap.values()));

  return {
    attempts: saved,
    syncedNow,
    failedNow,
    offline: false,
    lastError,
  };
}

type RemoteGameAttemptRow = {
  attempt_id: string;
  student_id: string;
  school_id: string;
  class_id: string | null;
  category: GameCategoryId;
  subject: GameSubject;
  class_level: number;
  language: string;
  score: number;
  max_score: number;
  points_earned: number;
  correct_count: number;
  total_questions: number;
  attempted_at: string;
  synced_at: string | null;
  details: Record<string, unknown> | null;
};

/**
 * Loads synced attempts from Supabase and merges them cleanly with local
 * pending/failed attempts without duplicating attemptIds.
 */
export async function loadMergedGameAttempts(
  studentId: string
): Promise<{ attempts: GameAttemptRecord[]; remoteError?: string }> {
  const localAttempts = readLocalAttempts(studentId);

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { attempts: localAttempts };
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || user.id !== studentId) {
      return { attempts: localAttempts };
    }

    const { data, error } = await supabase
      .from("game_attempts")
      .select(
        "attempt_id, student_id, school_id, class_id, category, subject, class_level, language, score, max_score, points_earned, correct_count, total_questions, attempted_at, synced_at, details"
      )
      .eq("student_id", user.id)
      .order("attempted_at", { ascending: false })
      .limit(100);

    if (error) {
      return {
        attempts: localAttempts,
        remoteError: error.message,
      };
    }

    const remoteMapped: GameAttemptRecord[] = (
      (data || []) as RemoteGameAttemptRow[]
    ).map((row) => {
      const detailsObj = row.details || {};
      return {
        attemptId: row.attempt_id,
        studentId: row.student_id,
        schoolId: row.school_id,
        classId: row.class_id,
        className: `Class ${row.class_level}`,
        classLevel: Math.min(5, Math.max(1, Number(row.class_level) || 1)) as ClassLevel,
        category: row.category,
        subject: row.subject,
        language: normalizeLanguage(row.language),
        score: Number(row.score) || 0,
        maxScore: Number(row.max_score) || 50,
        pointsEarned: Number(row.points_earned) || 0,
        improvementBonus: Number(detailsObj.improvementBonus) || 0,
        correctCount: Number(row.correct_count) || 0,
        totalQuestions: Number(row.total_questions) || 5,
        completionStatus: "completed",
        attemptedAt: row.attempted_at,
        syncStatus: "synced",
        syncedAt: row.synced_at || row.attempted_at,
        details: {
          firstTryCount: Number(detailsObj.firstTryCount) || 0,
          retriedCount: Number(detailsObj.retriedCount) || 0,
          topicsPracticed: Array.isArray(detailsObj.topicsPracticed)
            ? (detailsObj.topicsPracticed as string[])
            : [],
          topicsNeedingPractice: Array.isArray(detailsObj.topicsNeedingPractice)
            ? (detailsObj.topicsNeedingPractice as string[])
            : [],
          usedTimer: Boolean(detailsObj.usedTimer),
        },
      };
    });

    const merged = writeLocalAttempts(studentId, [
      ...remoteMapped,
      ...localAttempts,
    ]);
    return { attempts: merged };
  } catch (err) {
    return {
      attempts: localAttempts,
      remoteError: err instanceof Error ? err.message : "Unable to load remote history.",
    };
  }
}
