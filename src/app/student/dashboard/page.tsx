"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { verifyUserAccess } from "@/lib/auth";
import LanguageSelector from "@/components/LanguageSelector";
import LearningGamesSection from "@/components/games/LearningGamesSection";
import {
  createTranslator,
  getDateLocale,
  normalizeLanguage,
  saveUserPreferredLanguage,
  type SupportedLanguage,
} from "@/lib/language";

const OFFLINE_CACHE_NAME = "pragathi-learning-materials-v1";
const OFFLINE_IDS_STORAGE_KEY = "pragathi-downloaded-materials";
const OFFLINE_DETAILS_STORAGE_KEY = "pragathi-offline-material-details";

type DashboardLanguage = SupportedLanguage;

type MenuSectionId =
  | "Overview"
  | "My Classes"
  | "My Subjects"
  | "Learning Materials"
  | "Learning Games"
  | "Tests & Assignments"
  | "Academic Progress"
  | "Daily Records"
  | "Offline Downloads"
  | "Achievements"
  | "Settings";

const MENU_ITEMS: {
  id: MenuSectionId;
  icon: string;
  en: string;
  kn: string;
}[] = [
  { id: "Overview", icon: "⌂", en: "Overview", kn: "ಅವಲೋಕನ" },
  { id: "My Classes", icon: "▣", en: "My Classes", kn: "ನನ್ನ ತರಗತಿಗಳು" },
  { id: "My Subjects", icon: "▤", en: "My Subjects", kn: "ನನ್ನ ವಿಷಯಗಳು" },
  {
    id: "Learning Materials",
    icon: "📚",
    en: "Learning Materials",
    kn: "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು",
  },
  {
    id: "Learning Games",
    icon: "🎮",
    en: "Learning Games",
    kn: "ಕಲಿಕಾ ಆಟಗಳು",
  },
  {
    id: "Tests & Assignments",
    icon: "✎",
    en: "Tests & Assignments",
    kn: "ಪರೀಕ್ಷೆಗಳು ಮತ್ತು ಕಾರ್ಯಗಳು",
  },
  {
    id: "Academic Progress",
    icon: "📊",
    en: "Academic Progress",
    kn: "ಶೈಕ್ಷಣಿಕ ಪ್ರಗತಿ",
  },
  { id: "Daily Records", icon: "📅", en: "Daily Records", kn: "ದೈನಂದಿನ ದಾಖಲೆಗಳು" },
  {
    id: "Offline Downloads",
    icon: "⬇",
    en: "Offline Downloads",
    kn: "ಆಫ್‌ಲೈನ್ ಡೌನ್‌ಲೋಡ್‌ಗಳು",
  },
  { id: "Achievements", icon: "🏆", en: "Achievements", kn: "ಸಾಧನೆಗಳು" },
  { id: "Settings", icon: "⚙", en: "Settings", kn: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು" },
];

type StudentClass = {
  id: string;
  class_name: string;
  section: string | null;
};

type StudentSubject = {
  id: string;
  subject_name: string;
  class_level: number | null;
  className: string;
};

type MaterialFileFormat = "PDF" | "MP4" | "WebM" | "Video";

type StudentLearningMaterial = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  fileFormat: MaterialFileFormat;
  isVideo: boolean;
  subjectId: string | null;
  subject: string;
  classId: string | null;
  className: string;
  language: string;
  filePath: string;
};

type StudentAssignment = {
  id: string;
  title: string;
  description: string | null;
  subjectId: string | null;
  subject: string;
  classId: string | null;
  className: string;
  dueDate: string;
  maxMarks: number;
};

type StudentSubmission = {
  id: string;
  assignment_id: string;
  submission_text: string | null;
  marks_obtained: number | null;
  feedback: string | null;
  status: "Submitted" | "Reviewed";
  submitted_at: string | null;
  reviewed_at: string | null;
};

type DailyActivityItem = {
  id: string;
  title: string;
  subject: string;
  rawDate: string;
  time: string;
  status: string;
  attendanceStatus: string | null;
};

type TeacherRemarkItem = {
  id: string;
  teacher: string;
  message: string;
  date: string;
};

type DailyRecordsState = {
  attendance: {
    present: number;
    absent: number;
    late: number;
    percentage: number;
  };
  activities: DailyActivityItem[];
  remarks: TeacherRemarkItem[];
};

type VideoPlayerState = {
  material: StudentLearningMaterial;
  src: string;
  isOfflineObjectUrl: boolean;
  signedUrl: string | null;
  loading: boolean;
  error: string;
};

function extractClassLevel(className: string): number | null {
  const match = className.match(/\d+/);
  return match ? Number(match[0]) : null;
}

function resolveMaterialFormat(
  filePath: string,
  materialType: string
): { fileFormat: MaterialFileFormat; isVideo: boolean } {
  const lowerPath = (filePath || "").toLowerCase();
  const lowerType = (materialType || "").toLowerCase();

  if (lowerPath.endsWith(".mp4")) {
    return { fileFormat: "MP4", isVideo: true };
  }
  if (lowerPath.endsWith(".webm")) {
    return { fileFormat: "WebM", isVideo: true };
  }
  if (lowerPath.endsWith(".pdf") || lowerType === "pdf") {
    return { fileFormat: "PDF", isVideo: false };
  }
  if (lowerType === "video") {
    return { fileFormat: "Video", isVideo: true };
  }
  return { fileFormat: "PDF", isVideo: false };
}

function normalizeCachedMaterial(
  raw: Partial<StudentLearningMaterial>
): StudentLearningMaterial | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.title !== "string") {
    return null;
  }
  const type = typeof raw.type === "string" ? raw.type : "PDF";
  const filePath = typeof raw.filePath === "string" ? raw.filePath : "";
  const formatInfo = resolveMaterialFormat(filePath, type);

  return {
    id: raw.id,
    title: raw.title,
    description: typeof raw.description === "string" ? raw.description : null,
    type,
    fileFormat: raw.fileFormat || formatInfo.fileFormat,
    isVideo:
      typeof raw.isVideo === "boolean" ? raw.isVideo : formatInfo.isVideo,
    subjectId: typeof raw.subjectId === "string" ? raw.subjectId : null,
    subject: typeof raw.subject === "string" ? raw.subject : "General",
    classId: typeof raw.classId === "string" ? raw.classId : null,
    className: typeof raw.className === "string" ? raw.className : "",
    language: typeof raw.language === "string" ? raw.language : "English",
    filePath,
  };
}

function computeGrade(percentage: number): string {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 50) return "D";
  return "E";
}

export default function StudentDashboard() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);

  const [active, setActive] = useState<MenuSectionId>("Overview");
  const [language, setLanguage] = useState<DashboardLanguage>("English");
  const [languageSaving, setLanguageSaving] = useState(false);
  const [languageStatus, setLanguageStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Real student & school profile
  const [studentId, setStudentId] = useState("");
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [studentName, setStudentName] = useState("Student");
  const [studentEmail, setStudentEmail] = useState("");
  const [schoolName, setSchoolName] = useState("");

  // Classes & Subjects
  const [studentClasses, setStudentClasses] = useState<StudentClass[]>([]);
  const [studentSubjects, setStudentSubjects] = useState<StudentSubject[]>([]);
  const [classesLoading, setClassesLoading] = useState(true);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [academicError, setAcademicError] = useState("");

  // Daily Records & Attendance
  const [dailyRecords, setDailyRecords] = useState<DailyRecordsState>({
    attendance: { present: 0, absent: 0, late: 0, percentage: 0 },
    activities: [],
    remarks: [],
  });
  const [dailyRecordsLoading, setDailyRecordsLoading] = useState(true);
  const [dailyRecordsError, setDailyRecordsError] = useState("");

  // Learning Materials & Videos
  const [studentMaterials, setStudentMaterials] = useState<
    StudentLearningMaterial[]
  >([]);
  const [offlineSavedMaterials, setOfflineSavedMaterials] = useState<
    StudentLearningMaterial[]
  >([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [materialsError, setMaterialsError] = useState("");
  const [materialTypeFilter, setMaterialTypeFilter] = useState<
    "All" | "Video" | "PDF"
  >("All");
  const [materialSubjectFilter, setMaterialSubjectFilter] =
    useState<string>("All");
  const [openingMaterialId, setOpeningMaterialId] = useState<string | null>(
    null
  );
  const [materialActionStatus, setMaterialActionStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [videoPlayer, setVideoPlayer] = useState<VideoPlayerState | null>(null);

  // Offline Cache state
  const [downloadedMaterialIds, setDownloadedMaterialIds] = useState<string[]>(
    []
  );
  const [downloadedMaterialsLoaded, setDownloadedMaterialsLoaded] =
    useState(false);
  const [downloadingMaterialId, setDownloadingMaterialId] = useState<
    string | null
  >(null);
  const [removingMaterialId, setRemovingMaterialId] = useState<string | null>(
    null
  );
  const [offlineStatusMessage, setOfflineStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Assignments & Submissions
  const [studentAssignments, setStudentAssignments] = useState<
    StudentAssignment[]
  >([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [assignmentsError, setAssignmentsError] = useState("");
  const [assignmentFilter, setAssignmentFilter] = useState<
    "All" | "Pending" | "Submitted" | "Reviewed"
  >("All");
  const [studentSubmissions, setStudentSubmissions] = useState<
    Record<string, StudentSubmission>
  >({});
  const [selectedAssignment, setSelectedAssignment] =
    useState<StudentAssignment | null>(null);
  const [submissionText, setSubmissionText] = useState("");
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [submissionSuccess, setSubmissionSuccess] = useState("");

  const t = createTranslator(language);

  const dateLocale = getDateLocale(language);

  const formatShortDate = (value: string | null | undefined) => {
    if (!value) return t("Date unavailable", "ದಿನಾಂಕ ಲಭ್ಯವಿಲ್ಲ");
    const parsed = value.includes("T")
      ? new Date(value)
      : new Date(`${value}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString(dateLocale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatClassLabel = (
    className: string,
    section: string | null | undefined
  ) =>
    section
      ? `${className} - ${t("Section", "ವಿಭಾಗ")} ${section}`
      : className;

  const translateAssignmentStatus = (status: string | undefined) => {
    if (status === "Reviewed") return t("Reviewed", "ಪರಿಶೀಲಿಸಲಾಗಿದೆ");
    if (status === "Submitted") return t("Submitted", "ಸಲ್ಲಿಸಲಾಗಿದೆ");
    return t("Not submitted", "ಸಲ್ಲಿಸಲಾಗಿಲ್ಲ");
  };

  const translateAttendanceStatus = (status: string | null | undefined) => {
    if (status === "Present") return t("Present", "ಹಾಜರು");
    if (status === "Absent") return t("Absent", "ಗೈರು");
    if (status === "Late") return t("Late", "ತಡವಾಗಿ");
    return t("Completed", "ಪೂರ್ಣಗೊಂಡಿದೆ");
  };

  const translateMaterialFormat = (format: MaterialFileFormat) => {
    if (format === "MP4") return t("MP4 Video", "MP4 ವೀಡಿಯೊ");
    if (format === "WebM") return t("WebM Video", "WebM ವೀಡಿಯೊ");
    if (format === "Video") return t("Video Lesson", "ವೀಡಿಯೊ ಪಾಠ");
    return t("PDF Notes", "PDF ಟಿಪ್ಪಣಿಗಳು");
  };

  const getMenuLabel = (sectionId: MenuSectionId) => {
    const found = MENU_ITEMS.find((item) => item.id === sectionId);
    if (!found) return sectionId;
    return language === "Kannada" ? found.kn : found.en;
  };

  // Update preferred language locally and persist to profiles.preferred_language
  const handleLanguageChange = async (nextLang: DashboardLanguage) => {
    const previousLang = language;
    setLanguage(nextLang);
    setLanguageStatus(null);
    setLanguageSaving(true);

    const result = await saveUserPreferredLanguage(nextLang);

    if (result.ok) {
      setLanguage(result.language);
      setLanguageStatus({
        type: "success",
        text:
          result.language === "Kannada"
            ? "ಭಾಷೆಯ ಆದ್ಯತೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಉಳಿಸಲಾಗಿದೆ."
            : "Language preference saved as English.",
      });
    } else {
      setLanguage(previousLang);
      setLanguageStatus({
        type: "error",
        text: result.error,
      });
    }

    setLanguageSaving(false);
  };

  // Close video modal and clean up any cached object URL
  const closeVideoPlayer = () => {
    setVideoPlayer((current) => {
      if (current?.isOfflineObjectUrl && current.src) {
        URL.revokeObjectURL(current.src);
      }
      return null;
    });
  };

  // Open online material (Video via signed-URL modal player, PDF via signed-URL tab)
  const openOnlineMaterial = async (material: StudentLearningMaterial) => {
    setMaterialActionStatus(null);

    if (!material.filePath) {
      setMaterialActionStatus({
        type: "error",
        text: t(
          "This material does not have a stored file path.",
          "ಈ ಸಾಮಗ್ರಿಗೆ ಫೈಲ್ ಮಾರ್ಗ ಲಭ್ಯವಿಲ್ಲ."
        ),
      });
      return;
    }

    if (material.isVideo) {
      setVideoPlayer({
        material,
        src: "",
        isOfflineObjectUrl: false,
        signedUrl: null,
        loading: true,
        error: "",
      });

      try {
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          // If offline, automatically try cached video if available
          if ("caches" in window) {
            const cache = await caches.open(OFFLINE_CACHE_NAME);
            const cachedResponse = await cache.match(
              `/pragathi-offline/${material.id}`
            );
            if (cachedResponse) {
              const blob = await cachedResponse.blob();
              const objectUrl = URL.createObjectURL(blob);
              setVideoPlayer({
                material,
                src: objectUrl,
                isOfflineObjectUrl: true,
                signedUrl: null,
                loading: false,
                error: "",
              });
              return;
            }
          }
          throw new Error(
            t(
              "You are offline and this video has not been downloaded for offline playback.",
              "ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ ಮತ್ತು ಈ ವೀಡಿಯೊ ಆಫ್‌ಲೈನ್ ಪ್ಲೇಬ್ಯಾಕ್‌ಗಾಗಿ ಡೌನ್‌ಲೋಡ್ ಆಗಿಲ್ಲ."
            )
          );
        }

        const { data, error } = await supabase.storage
          .from("learning-materials")
          .createSignedUrl(material.filePath, 3600);

        if (error || !data?.signedUrl) {
          throw error || new Error("Signed URL was not returned.");
        }

        setVideoPlayer({
          material,
          src: data.signedUrl,
          isOfflineObjectUrl: false,
          signedUrl: data.signedUrl,
          loading: false,
          error: "",
        });
      } catch (error) {
        console.error("VIDEO PLAY ERROR:", error);
        setVideoPlayer((current) =>
          current
            ? {
                ...current,
                loading: false,
                error:
                  error instanceof Error
                    ? error.message
                    : t(
                        "Unable to load this video.",
                        "ಈ ವೀಡಿಯೊವನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
                      ),
              }
            : null
        );
      }
      return;
    }

    // PDF opening via signed URL
    setOpeningMaterialId(material.id);
    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error(
          t(
            "You are offline. Open the Offline Downloads section to view downloaded files.",
            "ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಫೈಲ್‌ಗಳನ್ನು ವೀಕ್ಷಿಸಲು ಆಫ್‌ಲೈನ್ ಡೌನ್‌ಲೋಡ್‌ಗಳು ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ."
          )
        );
      }

      const { data, error } = await supabase.storage
        .from("learning-materials")
        .createSignedUrl(material.filePath, 3600);

      if (error || !data?.signedUrl) {
        throw error || new Error("Signed URL was not returned.");
      }

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("MATERIAL OPEN ERROR:", error);
      setMaterialActionStatus({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : t(
                "Unable to open this learning material.",
                "ಈ ಕಲಿಕಾ ಸಾಮಗ್ರಿಯನ್ನು ತೆರೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
              ),
      });
    } finally {
      setOpeningMaterialId(null);
    }
  };

  // Sync verified offline cache entries with localStorage
  const persistOfflineState = (
    ids: string[],
    details: StudentLearningMaterial[]
  ) => {
    const uniqueIds = Array.from(new Set(ids));
    const uniqueMap = new Map<string, StudentLearningMaterial>();
    details.forEach((item) => {
      if (uniqueIds.includes(item.id) && !uniqueMap.has(item.id)) {
        uniqueMap.set(item.id, item);
      }
    });
    const cleanedDetails = Array.from(uniqueMap.values());

    setDownloadedMaterialIds(uniqueIds);
    setOfflineSavedMaterials(cleanedDetails);
    localStorage.setItem(OFFLINE_IDS_STORAGE_KEY, JSON.stringify(uniqueIds));
    localStorage.setItem(
      OFFLINE_DETAILS_STORAGE_KEY,
      JSON.stringify(cleanedDetails)
    );
  };

  // Download a learning material into browser Cache Storage
  async function downloadOfflineMaterial(material: StudentLearningMaterial) {
    if (downloadingMaterialId) return;

    setMaterialActionStatus(null);
    setOfflineStatusMessage(null);

    if (typeof window === "undefined" || !("caches" in window)) {
      const msg = t(
        "Offline browser caching is not supported in this browser.",
        "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಆಫ್‌ಲೈನ್ ಕ್ಯಾಶಿಂಗ್ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ."
      );
      setMaterialActionStatus({ type: "error", text: msg });
      setOfflineStatusMessage({ type: "error", text: msg });
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const msg = t(
        "You are currently offline. Connect to the internet to download this material.",
        "ನೀವು ಪ್ರಸ್ತುತ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ಈ ಸಾಮಗ್ರಿಯನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಲು ಇಂಟರ್ನೆಟ್‌ಗೆ ಸಂಪರ್ಕಿಸಿ."
      );
      setMaterialActionStatus({ type: "error", text: msg });
      setOfflineStatusMessage({ type: "error", text: msg });
      return;
    }

    setDownloadingMaterialId(material.id);

    try {
      const cache = await caches.open(OFFLINE_CACHE_NAME);
      const cacheKey = `/pragathi-offline/${material.id}`;

      const { data, error } = await supabase.storage
        .from("learning-materials")
        .createSignedUrl(material.filePath, 3600);

      if (error || !data?.signedUrl) {
        throw error || new Error("Unable to generate download link.");
      }

      const fileResponse = await fetch(data.signedUrl);
      if (!fileResponse.ok) {
        throw new Error(
          t(
            "Unable to download this material from storage.",
            "ಸ್ಟೋರೇಜ್‌ನಿಂದ ಈ ಸಾಮಗ್ರಿಯನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
          )
        );
      }

      await cache.put(cacheKey, fileResponse.clone());

      // Verify cache entry actually exists before marking as downloaded
      const verified = await cache.match(cacheKey);
      if (!verified) {
        throw new Error(
          t(
            "The downloaded file could not be verified in browser cache.",
            "ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಫೈಲ್ ಅನ್ನು ಬ್ರೌಸರ್ ಕ್ಯಾಶ್‌ನಲ್ಲಿ ದೃಢೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
          )
        );
      }

      const nextIds = Array.from(
        new Set([...downloadedMaterialIds, material.id])
      );
      const nextDetails = [
        ...offlineSavedMaterials.filter((item) => item.id !== material.id),
        material,
      ];
      persistOfflineState(nextIds, nextDetails);

      const successText = t(
        `"${material.title}" is now saved for offline use.`,
        `"${material.title}" ಆಫ್‌ಲೈನ್ ಬಳಕೆಗಾಗಿ ಉಳಿಸಲಾಗಿದೆ.`
      );
      setMaterialActionStatus({ type: "success", text: successText });
      setOfflineStatusMessage({ type: "success", text: successText });
    } catch (error) {
      console.error("OFFLINE DOWNLOAD ERROR:", error);
      const errorText =
        error instanceof Error
          ? error.message
          : t(
              "Unable to download this material.",
              "ಈ ಸಾಮಗ್ರಿಯನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
            );
      setMaterialActionStatus({ type: "error", text: errorText });
      setOfflineStatusMessage({ type: "error", text: errorText });
    } finally {
      setDownloadingMaterialId(null);
    }
  }

  // Open or play a cached material without internet
  async function openOfflineMaterial(material: StudentLearningMaterial) {
    setOfflineStatusMessage(null);
    setMaterialActionStatus(null);

    try {
      if (typeof window === "undefined" || !("caches" in window)) {
        throw new Error(
          t(
            "Offline storage is unavailable in this browser.",
            "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಆಫ್‌ಲೈನ್ ಸ್ಟೋರೇಜ್ ಲಭ್ಯವಿಲ್ಲ."
          )
        );
      }

      const cache = await caches.open(OFFLINE_CACHE_NAME);
      const cacheKey = `/pragathi-offline/${material.id}`;
      const response = await cache.match(cacheKey);

      if (!response) {
        // Prune stale metadata so we never falsely claim the file is downloaded
        const nextIds = downloadedMaterialIds.filter(
          (id) => id !== material.id
        );
        const nextDetails = offlineSavedMaterials.filter(
          (item) => item.id !== material.id
        );
        persistOfflineState(nextIds, nextDetails);

        const missingText = t(
          `"${material.title}" is no longer cached offline. Reconnect to the internet and download it again.`,
          `"${material.title}" ಆಫ್‌ಲೈನ್ ಕ್ಯಾಶ್‌ನಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ. ಇಂಟರ್ನೆಟ್‌ಗೆ ಸಂಪರ್ಕಿಸಿ ಮತ್ತೆ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.`
        );
        setOfflineStatusMessage({ type: "error", text: missingText });
        setMaterialActionStatus({ type: "error", text: missingText });
        return;
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      if (material.isVideo) {
        setVideoPlayer({
          material,
          src: objectUrl,
          isOfflineObjectUrl: true,
          signedUrl: null,
          loading: false,
          error: "",
        });
        return;
      }

      window.open(objectUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 60000);
    } catch (error) {
      console.error("OFFLINE MATERIAL OPEN ERROR:", error);
      const errorText =
        error instanceof Error
          ? error.message
          : t(
              "Unable to open this offline material.",
              "ಈ ಆಫ್‌ಲೈನ್ ಸಾಮಗ್ರಿಯನ್ನು ತೆರೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
            );
      setOfflineStatusMessage({ type: "error", text: errorText });
      setMaterialActionStatus({ type: "error", text: errorText });
    }
  }

  // Safely remove a material from Cache Storage and localStorage
  async function removeOfflineMaterial(material: StudentLearningMaterial) {
    setRemovingMaterialId(material.id);
    setOfflineStatusMessage(null);
    setMaterialActionStatus(null);

    try {
      if (typeof window !== "undefined" && "caches" in window) {
        const cache = await caches.open(OFFLINE_CACHE_NAME);
        await cache.delete(`/pragathi-offline/${material.id}`);
      }

      const nextIds = downloadedMaterialIds.filter((id) => id !== material.id);
      const nextDetails = offlineSavedMaterials.filter(
        (item) => item.id !== material.id
      );
      persistOfflineState(nextIds, nextDetails);

      const removedText = t(
        `Removed "${material.title}" from offline downloads.`,
        `ಆಫ್‌ಲೈನ್ ಡೌನ್‌ಲೋಡ್‌ಗಳಿಂದ "${material.title}" ಅನ್ನು ತೆಗೆದುಹಾಕಲಾಗಿದೆ.`
      );
      setOfflineStatusMessage({ type: "success", text: removedText });
    } catch (error) {
      console.error("REMOVE OFFLINE MATERIAL ERROR:", error);
      setOfflineStatusMessage({
        type: "error",
        text: t(
          "Unable to remove this offline download.",
          "ಈ ಆಫ್‌ಲೈನ್ ಡೌನ್‌ಲೋಡ್ ಅನ್ನು ತೆಗೆದುಹಾಕಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
        ),
      });
    } finally {
      setRemovingMaterialId(null);
    }
  }

  // 1. Verify authenticated Student session and load profile + preferred language
  useEffect(() => {
    let activeMount = true;

    async function verifyStudentAccess() {
      const access = await verifyUserAccess("Student");

      if (!activeMount) return;

      if (access.status === "unauthenticated") {
        router.replace("/login");
        return;
      }

      if (access.status === "denied") {
        router.replace(`/login?reason=${encodeURIComponent(access.message)}`);
        return;
      }

      if (access.status === "wrong_role") {
        router.replace(access.redirectTo);
        return;
      }

      const { user, profile } = access;
      setStudentId(user.id);
      setSchoolId(profile.school_id ?? null);
      setStudentName(profile.full_name || "Student");
      setStudentEmail(profile.email || user.email || "");
      setLanguage(normalizeLanguage(profile.preferred_language));

      if (profile.school_id) {
        const { data: schoolData } = await supabase
          .from("schools")
          .select("school_name")
          .eq("id", profile.school_id)
          .maybeSingle();

        if (activeMount && schoolData?.school_name) {
          setSchoolName(schoolData.school_name);
        }
      }

      if (activeMount) {
        setAuthReady(true);
      }
    }

    verifyStudentAccess();

    return () => {
      activeMount = false;
    };
  }, [router]);

  // 2. Load enrolled classes and class-level scoped deduplicated subjects
  useEffect(() => {
    if (!authReady) return;

    async function loadStudentClassesAndSubjects() {
      try {
        setClassesLoading(true);
        setSubjectsLoading(true);
        setAcademicError("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          throw new Error(
            t(
              "Please sign in to view your classes and subjects.",
              "ನಿಮ್ಮ ತರಗತಿಗಳು ಮತ್ತು ವಿಷಯಗಳನ್ನು ವೀಕ್ಷಿಸಲು ದಯವಿಟ್ಟು ಸೈನ್ ಇನ್ ಮಾಡಿ."
            )
          );
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("school_id, role")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;
        if (!profile?.school_id) {
          throw new Error(
            t(
              "Your school information was not found.",
              "ನಿಮ್ಮ ಶಾಲೆಯ ಮಾಹಿತಿ ಕಂಡುಬಂದಿಲ್ಲ."
            )
          );
        }

        if (profile.role?.trim().toLowerCase() !== "student") {
          throw new Error(
            t(
              "This page is only available to student accounts.",
              "ಈ ಪುಟವು ವಿದ್ಯಾರ್ಥಿ ಖಾತೆಗಳಿಗೆ ಮಾತ್ರ ಲಭ್ಯವಿದೆ."
            )
          );
        }

        const { data: enrollments, error: enrollmentError } = await supabase
          .from("class_students")
          .select("class_id")
          .eq("student_id", user.id)
          .eq("school_id", profile.school_id);

        if (enrollmentError) throw enrollmentError;

        const classIds = [
          ...new Set((enrollments || []).map((item) => item.class_id)),
        ];

        let loadedClasses: StudentClass[] = [];

        if (classIds.length > 0) {
          const { data: classData, error: classError } = await supabase
            .from("classes")
            .select("id, class_name, section")
            .eq("school_id", profile.school_id)
            .in("id", classIds);

          if (classError) throw classError;
          loadedClasses = classData || [];
        }

        setStudentClasses(loadedClasses);

        if (loadedClasses.length === 0) {
          setStudentSubjects([]);
          return;
        }

        // Map enrolled class levels (e.g., "Class 3" -> 3) so subjects are scoped to the student's class(es)
        const levelToClasses = new Map<number, string[]>();
        loadedClasses.forEach((cls) => {
          const level = extractClassLevel(cls.class_name);
          if (level !== null) {
            const label = cls.section
              ? `${cls.class_name} (${cls.section})`
              : cls.class_name;
            const existing = levelToClasses.get(level) || [];
            if (!existing.includes(label)) {
              levelToClasses.set(level, [...existing, label]);
            }
          }
        });

        const enrolledClassLevels = Array.from(levelToClasses.keys());

        let subjectsQuery = supabase
          .from("subjects")
          .select("id, subject_name, class_level")
          .eq("school_id", profile.school_id)
          .order("subject_name", { ascending: true });

        if (enrolledClassLevels.length > 0) {
          subjectsQuery = subjectsQuery.in("class_level", enrolledClassLevels);
        }

        const { data: subjectData, error: subjectError } = await subjectsQuery;
        if (subjectError) throw subjectError;

        // Deduplicate strictly by unique subject database ID
        const deduplicatedSubjects = new Map<string, StudentSubject>();
        (subjectData || []).forEach((subject) => {
          if (!subject?.id || deduplicatedSubjects.has(subject.id)) return;

          const level =
            typeof subject.class_level === "number"
              ? subject.class_level
              : null;
          const matchingClasses =
            level !== null ? levelToClasses.get(level) || [] : [];

          const fallbackClassLabel =
            matchingClasses.length > 0
              ? matchingClasses.join(", ")
              : level !== null
                ? `Class ${level}`
                : loadedClasses.map((c) => c.class_name).join(", ");

          deduplicatedSubjects.set(subject.id, {
            id: subject.id,
            subject_name: subject.subject_name,
            class_level: level,
            className: fallbackClassLabel,
          });
        });

        setStudentSubjects(Array.from(deduplicatedSubjects.values()));
      } catch (error) {
        console.error("STUDENT CLASSES AND SUBJECTS ERROR:", error);
        setAcademicError(
          error instanceof Error
            ? error.message
            : t(
                "Unable to load your classes and subjects.",
                "ನಿಮ್ಮ ತರಗತಿಗಳು ಮತ್ತು ವಿಷಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
              )
        );
      } finally {
        setClassesLoading(false);
        setSubjectsLoading(false);
      }
    }

    loadStudentClassesAndSubjects();
  }, [authReady]);

  // 3. Load daily learning activities and attendance (Present / Absent / Late)
  useEffect(() => {
    if (!authReady) return;

    async function loadStudentDailyRecords() {
      try {
        setDailyRecordsLoading(true);
        setDailyRecordsError("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          throw new Error(
            t(
              "Please sign in to view your daily records.",
              "ನಿಮ್ಮ ದೈನಂದಿನ ದಾಖಲೆಗಳನ್ನು ವೀಕ್ಷಿಸಲು ದಯವಿಟ್ಟು ಸೈನ್ ಇನ್ ಮಾಡಿ."
            )
          );
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("school_id, role")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;
        if (!profile?.school_id) {
          throw new Error(
            t(
              "Student school information was not found.",
              "ವಿದ್ಯಾರ್ಥಿಯ ಶಾಲಾ ಮಾಹಿತಿ ಕಂಡುಬಂದಿಲ್ಲ."
            )
          );
        }

        const [dailyResult, attendanceResult] = await Promise.all([
          supabase
            .from("daily_records")
            .select("id, student_id, record_date, activity, remarks")
            .eq("school_id", profile.school_id)
            .eq("student_id", user.id)
            .order("record_date", { ascending: false }),

          supabase
            .from("attendance")
            .select("student_id, attendance_date, status")
            .eq("school_id", profile.school_id)
            .eq("student_id", user.id)
            .order("attendance_date", { ascending: false }),
        ]);

        if (dailyResult.error) throw dailyResult.error;
        if (attendanceResult.error) throw attendanceResult.error;

        const attendanceRows = attendanceResult.data || [];
        const present = attendanceRows.filter(
          (row) => row.status === "Present"
        ).length;
        const absent = attendanceRows.filter(
          (row) => row.status === "Absent"
        ).length;
        const late = attendanceRows.filter(
          (row) => row.status === "Late"
        ).length;

        const attendedCount = present + late;
        const percentage =
          attendanceRows.length > 0
            ? Math.round((attendedCount / attendanceRows.length) * 100)
            : 0;

        const attendanceByDate = new Map<string, string>();
        attendanceRows.forEach((row) => {
          if (row.attendance_date) {
            attendanceByDate.set(row.attendance_date, row.status);
          }
        });

        const activityRows = dailyResult.data || [];

        setDailyRecords({
          attendance: {
            present,
            absent,
            late,
            percentage,
          },
          activities: activityRows.map((row) => ({
            id: row.id,
            title: row.activity,
            subject: "Learning Activity",
            rawDate: row.record_date,
            time: row.record_date,
            status: "Completed",
            attendanceStatus: attendanceByDate.get(row.record_date) || null,
          })),
          remarks: activityRows
            .filter((row) => Boolean(row.remarks?.trim()))
            .map((row) => ({
              id: row.id,
              teacher: "Class Teacher",
              message: row.remarks as string,
              date: row.record_date,
            })),
        });
      } catch (error) {
        console.error("STUDENT DAILY RECORDS FETCH ERROR:", error);
        setDailyRecordsError(
          error instanceof Error
            ? error.message
            : t(
                "Unable to load daily records.",
                "ದೈನಂದಿನ ದಾಖಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
              )
        );
      } finally {
        setDailyRecordsLoading(false);
      }
    }

    loadStudentDailyRecords();
  }, [authReady]);

  // 4. Load learning materials for enrolled classes
  useEffect(() => {
    if (!authReady) return;

    async function loadStudentMaterials() {
      try {
        setMaterialsLoading(true);
        setMaterialsError("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          throw new Error(
            t(
              "Please sign in to view learning materials.",
              "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳನ್ನು ವೀಕ್ಷಿಸಲು ದಯವಿಟ್ಟು ಸೈನ್ ಇನ್ ಮಾಡಿ."
            )
          );
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("school_id, role")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;
        if (!profile?.school_id) {
          throw new Error(
            t(
              "Student school information was not found.",
              "ವಿದ್ಯಾರ್ಥಿಯ ಶಾಲಾ ಮಾಹಿತಿ ಕಂಡುಬಂದಿಲ್ಲ."
            )
          );
        }

        const { data: enrollments, error: enrollmentError } = await supabase
          .from("class_students")
          .select("class_id")
          .eq("student_id", user.id)
          .eq("school_id", profile.school_id);

        if (enrollmentError) throw enrollmentError;

        const classIds = [
          ...new Set((enrollments || []).map((item) => item.class_id)),
        ];

        if (classIds.length === 0) {
          setStudentMaterials([]);
          return;
        }

        const [materialsResult, classesResult] = await Promise.all([
          supabase
            .from("learning_materials")
            .select(
              "id, title, description, material_type, file_path, language, subject_id, class_id"
            )
            .eq("school_id", profile.school_id)
            .in("class_id", classIds)
            .order("created_at", { ascending: false }),
          supabase
            .from("classes")
            .select("id, class_name, section")
            .eq("school_id", profile.school_id)
            .in("id", classIds),
        ]);

        if (materialsResult.error) throw materialsResult.error;
        if (classesResult.error) throw classesResult.error;

        const classMap = new Map<string, string>(
          (classesResult.data || []).map((cls) => [
            cls.id,
            cls.section ? `${cls.class_name} (${cls.section})` : cls.class_name,
          ])
        );

        const materials = materialsResult.data || [];
        const subjectIds = [
          ...new Set(
            materials
              .map((item) => item.subject_id)
              .filter((id): id is string => Boolean(id))
          ),
        ];

        let subjectMap: Record<string, string> = {};
        if (subjectIds.length > 0) {
          const { data: subjectData, error: subjectError } = await supabase
            .from("subjects")
            .select("id, subject_name")
            .eq("school_id", profile.school_id)
            .in("id", subjectIds);

          if (subjectError) throw subjectError;

          subjectMap = Object.fromEntries(
            (subjectData || []).map((subject) => [
              subject.id,
              subject.subject_name,
            ])
          );
        }

        setStudentMaterials(
          materials.map((item) => {
            const formatInfo = resolveMaterialFormat(
              item.file_path,
              item.material_type
            );
            return {
              id: item.id,
              title: item.title,
              description: item.description,
              type: item.material_type,
              fileFormat: formatInfo.fileFormat,
              isVideo: formatInfo.isVideo,
              subjectId: item.subject_id || null,
              subject: item.subject_id
                ? subjectMap[item.subject_id] || "Subject"
                : "General",
              classId: item.class_id || null,
              className: item.class_id
                ? classMap.get(item.class_id) || ""
                : "",
              language: item.language || "English",
              filePath: item.file_path,
            };
          })
        );
      } catch (error) {
        console.error("STUDENT MATERIALS FETCH ERROR:", error);
        setMaterialsError(
          error instanceof Error
            ? error.message
            : t(
                "Unable to load learning materials.",
                "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
              )
        );
      } finally {
        setMaterialsLoading(false);
      }
    }

    loadStudentMaterials();
  }, [authReady]);

  // 5. Verify cached offline materials against Cache Storage
  useEffect(() => {
    const loadDownloadedMaterials = async () => {
      try {
        const saved = localStorage.getItem(OFFLINE_IDS_STORAGE_KEY);
        const savedDetails = localStorage.getItem(OFFLINE_DETAILS_STORAGE_KEY);

        const parsedIds: unknown = saved ? JSON.parse(saved) : [];
        const parsedDetails: unknown = savedDetails
          ? JSON.parse(savedDetails)
          : [];

        const rawIds = Array.isArray(parsedIds)
          ? Array.from(
              new Set(
                parsedIds.filter((id): id is string => typeof id === "string")
              )
            )
          : [];

        const details: StudentLearningMaterial[] = Array.isArray(parsedDetails)
          ? parsedDetails
              .map((item) =>
                normalizeCachedMaterial(
                  item as Partial<StudentLearningMaterial>
                )
              )
              .filter(
                (item): item is StudentLearningMaterial => item !== null
              )
          : [];

        if (!("caches" in window)) {
          setDownloadedMaterialIds([]);
          setOfflineSavedMaterials([]);
          return;
        }

        const cache = await caches.open(OFFLINE_CACHE_NAME);
        const verifiedIds: string[] = [];

        for (const id of rawIds) {
          const response = await cache.match(`/pragathi-offline/${id}`);
          if (response) {
            verifiedIds.push(id);
          }
        }

        const dedupedDetailsMap = new Map<string, StudentLearningMaterial>();
        details.forEach((material) => {
          if (
            verifiedIds.includes(material.id) &&
            !dedupedDetailsMap.has(material.id)
          ) {
            dedupedDetailsMap.set(material.id, material);
          }
        });

        const verifiedMaterials = Array.from(dedupedDetailsMap.values());
        setDownloadedMaterialIds(verifiedIds);
        setOfflineSavedMaterials(verifiedMaterials);

        localStorage.setItem(
          OFFLINE_IDS_STORAGE_KEY,
          JSON.stringify(verifiedIds)
        );
        localStorage.setItem(
          OFFLINE_DETAILS_STORAGE_KEY,
          JSON.stringify(verifiedMaterials)
        );
      } catch (error) {
        console.error("SAVED DOWNLOAD STATUS ERROR:", error);
        setDownloadedMaterialIds([]);
        setOfflineSavedMaterials([]);
      } finally {
        setDownloadedMaterialsLoaded(true);
      }
    };

    loadDownloadedMaterials();
  }, []);

  // Keep localStorage IDs synced cleanly
  useEffect(() => {
    if (!downloadedMaterialsLoaded) return;
    localStorage.setItem(
      OFFLINE_IDS_STORAGE_KEY,
      JSON.stringify(Array.from(new Set(downloadedMaterialIds)))
    );
  }, [downloadedMaterialIds, downloadedMaterialsLoaded]);

  // Enrich cached details with latest metadata (e.g. className) when online materials load
  useEffect(() => {
    if (!downloadedMaterialsLoaded || studentMaterials.length === 0) return;

    const materialMap = new Map(studentMaterials.map((m) => [m.id, m]));
    setOfflineSavedMaterials((current) => {
      let changed = false;
      const updated = current.map((item) => {
        const fresh = materialMap.get(item.id);
        if (fresh && (fresh.className !== item.className || fresh.subject !== item.subject)) {
          changed = true;
          return fresh;
        }
        return item;
      });
      if (changed) {
        localStorage.setItem(
          OFFLINE_DETAILS_STORAGE_KEY,
          JSON.stringify(updated)
        );
      }
      return changed ? updated : current;
    });
  }, [studentMaterials, downloadedMaterialsLoaded]);

  // 6. Fetch assignments and student submissions
  useEffect(() => {
    if (!authReady) return;

    const fetchAssignments = async () => {
      try {
        setAssignmentsLoading(true);
        setAssignmentsError("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          throw new Error(
            t(
              "Please sign in to view your assignments.",
              "ನಿಮ್ಮ ಕಾರ್ಯಗಳನ್ನು ವೀಕ್ಷಿಸಲು ದಯವಿಟ್ಟು ಸೈನ್ ಇನ್ ಮಾಡಿ."
            )
          );
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, school_id, role")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;
        if (!profile) {
          throw new Error(
            t("Student profile was not found.", "ವಿದ್ಯಾರ್ಥಿ ಪ್ರೊಫೈಲ್ ಕಂಡುಬಂದಿಲ್ಲ.")
          );
        }

        if (profile.role?.trim().toLowerCase() !== "student") {
          throw new Error(`Invalid student role: ${profile.role}`);
        }

        if (!profile.school_id) {
          throw new Error(
            t("Student school ID is missing.", "ವಿದ್ಯಾರ್ಥಿಯ ಶಾಲಾ ID ಲಭ್ಯವಿಲ್ಲ.")
          );
        }

        const { data: enrollments, error: enrollmentError } = await supabase
          .from("class_students")
          .select("class_id")
          .eq("student_id", user.id)
          .eq("school_id", profile.school_id);

        if (enrollmentError) throw enrollmentError;

        const classIds = [
          ...new Set((enrollments || []).map((item) => item.class_id)),
        ];

        if (classIds.length === 0) {
          setStudentAssignments([]);
          setStudentSubmissions({});
          return;
        }

        const [assignmentResult, classesResult] = await Promise.all([
          supabase
            .from("assignments")
            .select(
              "id, title, description, due_date, max_marks, class_id, subject_id"
            )
            .eq("school_id", profile.school_id)
            .in("class_id", classIds)
            .order("due_date", { ascending: true }),
          supabase
            .from("classes")
            .select("id, class_name, section")
            .eq("school_id", profile.school_id)
            .in("id", classIds),
        ]);

        if (assignmentResult.error) throw assignmentResult.error;
        if (classesResult.error) throw classesResult.error;

        const classMap = new Map<string, string>(
          (classesResult.data || []).map((cls) => [
            cls.id,
            cls.section ? `${cls.class_name} (${cls.section})` : cls.class_name,
          ])
        );

        const assignments = assignmentResult.data || [];
        const subjectIds = [
          ...new Set(
            assignments
              .map((assignment) => assignment.subject_id)
              .filter((id): id is string => Boolean(id))
          ),
        ];

        let subjectMap: Record<string, string> = {};
        if (subjectIds.length > 0) {
          const { data: subjectData, error: subjectError } = await supabase
            .from("subjects")
            .select("id, subject_name")
            .eq("school_id", profile.school_id)
            .in("id", subjectIds);

          if (subjectError) throw subjectError;

          subjectMap = Object.fromEntries(
            (subjectData || []).map((subject) => [
              subject.id,
              subject.subject_name,
            ])
          );
        }

        const mappedAssignments: StudentAssignment[] = assignments.map(
          (assignment) => ({
            id: assignment.id,
            title: assignment.title,
            description: assignment.description,
            subjectId: assignment.subject_id || null,
            subject: assignment.subject_id
              ? subjectMap[assignment.subject_id] || "Subject"
              : "General",
            classId: assignment.class_id || null,
            className: assignment.class_id
              ? classMap.get(assignment.class_id) || ""
              : "",
            dueDate: assignment.due_date,
            maxMarks: Number(assignment.max_marks) || 0,
          })
        );

        setStudentAssignments(mappedAssignments);

        if (mappedAssignments.length > 0) {
          const assignmentIds = mappedAssignments.map((item) => item.id);
          const { data: submissions, error: submissionsError } = await supabase
            .from("assignment_submissions")
            .select(
              "id, assignment_id, submission_text, marks_obtained, feedback, status, submitted_at, reviewed_at"
            )
            .eq("student_id", user.id)
            .in("assignment_id", assignmentIds);

          if (submissionsError) throw submissionsError;

          const submissionMap: Record<string, StudentSubmission> = {};
          (submissions || []).forEach((submission) => {
            submissionMap[submission.assignment_id] = submission;
          });
          setStudentSubmissions(submissionMap);
        } else {
          setStudentSubmissions({});
        }
      } catch (error) {
        console.error("STUDENT ASSIGNMENT FETCH ERROR:", error);
        setAssignmentsError(
          error instanceof Error
            ? error.message
            : t(
                "Unable to load assignments.",
                "ಕಾರ್ಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
              )
        );
      } finally {
        setAssignmentsLoading(false);
      }
    };

    fetchAssignments();
  }, [authReady]);

  // Submit a text answer to Supabase
  const submitAssignment = async () => {
    if (!selectedAssignment) return;

    const answer = submissionText.trim();
    if (!answer) {
      setSubmissionError(
        t(
          "Please write your answer before submitting.",
          "ಸಲ್ಲಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಬರೆಯಿರಿ."
        )
      );
      return;
    }

    if (studentSubmissions[selectedAssignment.id]) {
      setSubmissionError(
        t(
          "You have already submitted this assignment.",
          "ನೀವು ಈಗಾಗಲೇ ಈ ಕಾರ್ಯವನ್ನು ಸಲ್ಲಿಸಿದ್ದೀರಿ."
        )
      );
      return;
    }

    try {
      setSubmissionLoading(true);
      setSubmissionError("");
      setSubmissionSuccess("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) {
        throw new Error(
          t(
            "Please sign in again before submitting.",
            "ಸಲ್ಲಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ಮತ್ತೆ ಸೈನ್ ಇನ್ ಮಾಡಿ."
          )
        );
      }

      const { data: submission, error: insertError } = await supabase
        .from("assignment_submissions")
        .insert({
          assignment_id: selectedAssignment.id,
          student_id: user.id,
          submission_text: answer,
          status: "Submitted",
          submitted_at: new Date().toISOString(),
        })
        .select(
          "id, assignment_id, submission_text, marks_obtained, feedback, status, submitted_at, reviewed_at"
        )
        .single();

      if (insertError) throw insertError;

      setStudentSubmissions((previous) => ({
        ...previous,
        [selectedAssignment.id]: submission as StudentSubmission,
      }));

      setSubmissionText("");
      setSubmissionSuccess(
        t(
          "Your assignment has been submitted successfully!",
          "ನಿಮ್ಮ ಕಾರ್ಯವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆ!"
        )
      );
    } catch (error) {
      console.error("STUDENT SUBMISSION ERROR:", error);

      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "23505"
      ) {
        setSubmissionError(
          t(
            "You have already submitted this assignment.",
            "ನೀವು ಈಗಾಗಲೇ ಈ ಕಾರ್ಯವನ್ನು ಸಲ್ಲಿಸಿದ್ದೀರಿ."
          )
        );
      } else {
        setSubmissionError(
          error instanceof Error
            ? error.message
            : t(
                "Unable to submit your assignment.",
                "ನಿಮ್ಮ ಕಾರ್ಯವನ್ನು ಸಲ್ಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
              )
        );
      }
    } finally {
      setSubmissionLoading(false);
    }
  };

  const openAssignment = (assignment: StudentAssignment) => {
    setSelectedAssignment(assignment);
    setSubmissionText(
      studentSubmissions[assignment.id]?.submission_text || ""
    );
    setSubmissionError("");
    setSubmissionSuccess("");
  };

  const closeAssignment = () => {
    setSelectedAssignment(null);
    setSubmissionText("");
    setSubmissionError("");
    setSubmissionSuccess("");
  };

  // Derived online materials & filters
  const filteredMaterials = useMemo(() => {
    const source =
      studentMaterials.length > 0 ? studentMaterials : offlineSavedMaterials;
    return source.filter((material) => {
      if (materialTypeFilter === "Video" && !material.isVideo) return false;
      if (materialTypeFilter === "PDF" && material.isVideo) return false;
      if (
        materialSubjectFilter !== "All" &&
        material.subject !== materialSubjectFilter
      ) {
        return false;
      }
      return true;
    });
  }, [
    studentMaterials,
    offlineSavedMaterials,
    materialTypeFilter,
    materialSubjectFilter,
  ]);

  // Verified offline-only materials (never show uncached files as downloaded)
  const verifiedOfflineMaterials = useMemo(() => {
    const onlineMap = new Map(studentMaterials.map((m) => [m.id, m]));
    const savedMap = new Map(offlineSavedMaterials.map((m) => [m.id, m]));

    return Array.from(new Set(downloadedMaterialIds))
      .map((id) => onlineMap.get(id) || savedMap.get(id))
      .filter((item): item is StudentLearningMaterial => Boolean(item));
  }, [downloadedMaterialIds, studentMaterials, offlineSavedMaterials]);

  // Filtered assignments
  const filteredAssignments = useMemo(() => {
    return studentAssignments.filter((assignment) => {
      const sub = studentSubmissions[assignment.id];
      if (assignmentFilter === "Pending") return !sub;
      if (assignmentFilter === "Submitted") return sub?.status === "Submitted";
      if (assignmentFilter === "Reviewed") return sub?.status === "Reviewed";
      return true;
    });
  }, [studentAssignments, studentSubmissions, assignmentFilter]);

  // Real academic progress derived solely from Supabase assignments, submissions, subjects & materials
  const academicProgress = useMemo(() => {
    const submittedCount = studentAssignments.filter((a) =>
      Boolean(studentSubmissions[a.id])
    ).length;

    const reviewedItems = studentAssignments
      .map((assignment) => {
        const sub = studentSubmissions[assignment.id];
        if (
          !sub ||
          sub.status !== "Reviewed" ||
          typeof sub.marks_obtained !== "number" ||
          assignment.maxMarks <= 0
        ) {
          return null;
        }
        const pct = Math.round(
          (sub.marks_obtained / assignment.maxMarks) * 100
        );
        return {
          assignment,
          submission: sub,
          percentage: pct,
        };
      })
      .filter(
        (
          item
        ): item is {
          assignment: StudentAssignment;
          submission: StudentSubmission;
          percentage: number;
        } => item !== null
      );

    const totalObtained = reviewedItems.reduce(
      (sum, item) => sum + (item.submission.marks_obtained || 0),
      0
    );
    const totalMax = reviewedItems.reduce(
      (sum, item) => sum + item.assignment.maxMarks,
      0
    );

    const overallMarks =
      totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : null;
    const overallGrade =
      overallMarks !== null ? computeGrade(overallMarks) : "—";

    const subjectProgressList = studentSubjects.map((subject) => {
      const subjectAssignments = studentAssignments.filter((a) =>
        a.subjectId
          ? a.subjectId === subject.id
          : a.subject === subject.subject_name
      );
      const subjectSubmitted = subjectAssignments.filter((a) =>
        Boolean(studentSubmissions[a.id])
      ).length;
      const subjectReviewed = reviewedItems.filter((item) =>
        item.assignment.subjectId
          ? item.assignment.subjectId === subject.id
          : item.assignment.subject === subject.subject_name
      );

      const subjObtained = subjectReviewed.reduce(
        (sum, item) => sum + (item.submission.marks_obtained || 0),
        0
      );
      const subjMax = subjectReviewed.reduce(
        (sum, item) => sum + item.assignment.maxMarks,
        0
      );

      const averageMarks =
        subjMax > 0 ? Math.round((subjObtained / subjMax) * 100) : null;

      const subjectMaterials = studentMaterials.filter((m) =>
        m.subjectId ? m.subjectId === subject.id : m.subject === subject.subject_name
      );
      const cachedCount = subjectMaterials.filter((m) =>
        downloadedMaterialIds.includes(m.id)
      ).length;

      const completionProgress =
        subjectAssignments.length > 0
          ? Math.round((subjectSubmitted / subjectAssignments.length) * 100)
          : subjectMaterials.length > 0
            ? Math.round((cachedCount / subjectMaterials.length) * 100)
            : 0;

      return {
        subject,
        totalAssignments: subjectAssignments.length,
        submittedAssignments: subjectSubmitted,
        reviewedCount: subjectReviewed.length,
        averageMarks,
        grade: averageMarks !== null ? computeGrade(averageMarks) : "—",
        completionProgress,
        materialsCount: subjectMaterials.length,
      };
    });

    const focusAreas = subjectProgressList.filter(
      (item) =>
        (item.averageMarks !== null && item.averageMarks < 70) ||
        item.submittedAssignments < item.totalAssignments
    );

    return {
      submittedCount,
      reviewedItems,
      overallMarks,
      overallGrade,
      subjectProgressList,
      focusAreas,
    };
  }, [
    studentAssignments,
    studentSubmissions,
    studentSubjects,
    studentMaterials,
    downloadedMaterialIds,
  ]);

  // Real achievements computed from actual student activity in Supabase & Cache
  const achievements = useMemo(() => {
    const submittedCount = Object.keys(studentSubmissions).length;
    const highScoreCount = academicProgress.reviewedItems.filter(
      (item) => item.percentage >= 80
    ).length;
    const activityCount = dailyRecords.activities.length;
    const offlineCount = verifiedOfflineMaterials.length;

    const points =
      studentClasses.length * 20 +
      submittedCount * 25 +
      highScoreCount * 20 +
      activityCount * 10 +
      offlineCount * 10;

    const levelEn =
      points >= 300
        ? "Star Scholar"
        : points >= 150
          ? "Learning Explorer"
          : points >= 50
            ? "Active Learner"
            : "Beginner";

    const levelKn =
      points >= 300
        ? "ನಕ್ಷತ್ರ ವಿದ್ಯಾರ್ಥಿ"
        : points >= 150
          ? "ಕಲಿಕಾ ಅನ್ವೇಷಕ"
          : points >= 50
            ? "ಸಕ್ರಿಯ ಕಲಿಯುವವರು"
            : "ಆರಂಭಿಕ";

    const badges = [
      {
        id: "class-joined",
        icon: "🏫",
        enTitle: "Class Member",
        knTitle: "ತರಗತಿ ಸದಸ್ಯ",
        enDesc: "Enrolled in an active school class",
        knDesc: "ಶಾಲೆಯ ಸಕ್ರಿಯ ತರಗತಿಗೆ ಸೇರ್ಪಡೆಯಾಗಿದ್ದಾರೆ",
        earned: studentClasses.length > 0,
      },
      {
        id: "assignment-starter",
        icon: "📝",
        enTitle: "Assignment Starter",
        knTitle: "ಕಾರ್ಯ ಪ್ರಾರಂಭಿಕ",
        enDesc: "Submitted at least 1 assignment",
        knDesc: "ಕನಿಷ್ಠ 1 ಕಾರ್ಯವನ್ನು ಸಲ್ಲಿಸಲಾಗಿದೆ",
        earned: submittedCount >= 1,
      },
      {
        id: "high-achiever",
        icon: "⭐",
        enTitle: "High Achiever",
        knTitle: "ಉತ್ತಮ ಸಾಧಕ",
        enDesc: "Scored 80% or higher on a reviewed assignment",
        knDesc: "ಪರಿಶೀಲಿಸಿದ ಕಾರ್ಯದಲ್ಲಿ 80% ಅಥವಾ ಹೆಚ್ಚಿನ ಅಂಕ",
        earned: highScoreCount >= 1,
      },
      {
        id: "daily-learner",
        icon: "⚡",
        enTitle: "Active Learner",
        knTitle: "ಸಕ್ರಿಯ ಕಲಿಯುವವರು",
        enDesc: "Completed 5 recorded daily learning activities",
        knDesc: "5 ದೈನಂದಿನ ಕಲಿಕಾ ಚಟುವಟಿಕೆಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಲಾಗಿದೆ",
        earned: activityCount >= 5,
      },
      {
        id: "attendance-star",
        icon: "🌟",
        enTitle: "Regular Attendance",
        knTitle: "ನಿಯಮಿತ ಹಾಜರಾತಿ",
        enDesc: "Maintained 80%+ attendance across 5+ days",
        knDesc: "5+ ದಿನಗಳಲ್ಲಿ 80%+ ಹಾಜರಾತಿ ಕಾಯ್ದುಕೊಳ್ಳಲಾಗಿದೆ",
        earned:
          dailyRecords.attendance.present + dailyRecords.attendance.late >= 5 &&
          dailyRecords.attendance.percentage >= 80,
      },
      {
        id: "offline-explorer",
        icon: "📥",
        enTitle: "Offline Ready",
        knTitle: "ಆಫ್‌ಲೈನ್ ಸಿದ್ಧ",
        enDesc: "Saved at least 1 learning material offline",
        knDesc: "ಕನಿಷ್ಠ 1 ಕಲಿಕಾ ಸಾಮಗ್ರಿಯನ್ನು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ",
        earned: offlineCount >= 1,
      },
    ];

    return {
      points,
      levelEn,
      levelKn,
      badges,
      earnedCount: badges.filter((b) => b.earned).length,
    };
  }, [
    studentClasses.length,
    studentSubmissions,
    academicProgress.reviewedItems,
    dailyRecords.activities.length,
    dailyRecords.attendance,
    verifiedOfflineMaterials.length,
  ]);

  const subjectLookupMap = useMemo(() => {
    const map = new Map<string, (typeof academicProgress.subjectProgressList)[number]>();
    academicProgress.subjectProgressList.forEach((entry) => {
      map.set(entry.subject.id, entry);
    });
    return map;
  }, [academicProgress.subjectProgressList]);

  const materialSubjectNames = useMemo(() => {
    const source =
      studentMaterials.length > 0 ? studentMaterials : offlineSavedMaterials;
    return Array.from(new Set(source.map((m) => m.subject))).sort();
  }, [studentMaterials, offlineSavedMaterials]);

  if (!authReady) {
    return (
      <main className="student-dashboard">
        <section className="student-main">
          <h2>{t("Loading Student Dashboard...", "ವಿದ್ಯಾರ್ಥಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...")}</h2>
        </section>
      </main>
    );
  }

  return (
    <main className="student-dashboard">
      <aside className="student-sidebar">
        <a href="/" className="student-brand">
          <span className="student-logo">P</span>
          <span>
            PRAGATHI
            <small>LEARN · EXPLORE · GROW</small>
          </span>
        </a>

        <p className="student-menu-label">
          {t("LEARNING MENU", "ಕಲಿಕಾ ಮೆನು")}
        </p>

        <nav className="student-menu" aria-label={t("Learning Menu", "ಕಲಿಕಾ ಮೆನು")}>
          {MENU_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={
                active === item.id
                  ? "student-menu-item selected"
                  : "student-menu-item"
              }
              onClick={() => setActive(item.id)}
            >
              <span>{item.icon}</span>
              {language === "Kannada" ? item.kn : item.en}
            </button>
          ))}
        </nav>

        <div className="student-sidebar-bottom">
          <div className="student-help-icon">💡</div>
          <strong>{t("Keep Learning!", "ಕಲಿಕೆಯನ್ನು ಮುಂದುವರಿಸಿ!")}</strong>
          <p>
            {t(
              "Every small step takes you closer to your dreams.",
              "ಪ್ರತಿ ಸಣ್ಣ ಹೆಜ್ಜೆಯೂ ನಿಮ್ಮನ್ನು ನಿಮ್ಮ ಕನಸುಗಳಿಗೆ ಹತ್ತಿರ ತರುತ್ತದೆ."
            )}
          </p>
        </div>

        <a
          href="/login"
          className="student-logout"
          onClick={async (e) => {
            e.preventDefault();
            await supabase.auth.signOut();
            router.replace("/login");
          }}
        >
          ↪ {t("Sign Out", "ಸೈನ್ ಔಟ್")}
        </a>
      </aside>

      <section className="student-main">
        <header className="student-topbar">
          <div>
            <span className="student-breadcrumb">
              {t("STUDENT PORTAL", "ವಿದ್ಯಾರ್ಥಿ ಪೋರ್ಟಲ್")} /{" "}
              {getMenuLabel(active).toUpperCase()}
            </span>
            <h2>{getMenuLabel(active)}</h2>
          </div>

          <div className="student-top-actions">
            <LanguageSelector
              value={language}
              disabled={languageSaving}
              onChange={handleLanguageChange}
              ariaLabel={t("Select language", "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
            />
            <div className="student-avatar" title={studentName}>
              {studentName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {active === "Overview" ? (
          <>
            <section className="student-welcome">
              <div>
                <span>✦ {t("YOUR LEARNING JOURNEY", "ನಿಮ್ಮ ಕಲಿಕಾ ಪಯಣ")}</span>
                <h1>
                  {t(`Hello, ${studentName}! 👋`, `ನಮಸ್ಕಾರ, ${studentName}! 👋`)}
                </h1>
                <p>
                  {t(
                    "Welcome back! Ready to discover something wonderful today?",
                    "ಮರಳಿ ಸ್ವಾಗತ! ಇಂದು ಹೊಸದನ್ನು ಕಲಿಯಲು ಸಿದ್ಧರಿದ್ದೀರಾ?"
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setActive("My Subjects")}
                >
                  {t("Continue Learning →", "ಕಲಿಕೆ ಮುಂದುವರಿಸಿ →")}
                </button>
              </div>
              <div className="student-welcome-art">🎓</div>
            </section>

            <section className="student-stats">
              <article>
                <span>📚</span>
                <strong>{classesLoading ? "…" : studentClasses.length}</strong>
                <small>{t("My Classes", "ನನ್ನ ತರಗತಿಗಳು")}</small>
              </article>
              <article>
                <span>📖</span>
                <strong>{subjectsLoading ? "…" : studentSubjects.length}</strong>
                <small>{t("My Subjects", "ನನ್ನ ವಿಷಯಗಳು")}</small>
              </article>
              <article>
                <span>🎥</span>
                <strong>
                  {materialsLoading ? "…" : studentMaterials.length}
                </strong>
                <small>{t("Learning Materials", "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು")}</small>
              </article>
              <article>
                <span>📝</span>
                <strong>
                  {assignmentsLoading ? "…" : studentAssignments.length}
                </strong>
                <small>{t("Assignments", "ಕಾರ್ಯಗಳು")}</small>
              </article>
            </section>

            <section className="student-section">
              <div className="student-section-heading">
                <div>
                  <span>{t("YOUR LEARNING", "ನಿಮ್ಮ ಕಲಿಕೆ")}</span>
                  <h2>{t("My Subjects", "ನನ್ನ ವಿಷಯಗಳು")}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActive("My Subjects")}
                >
                  {t("View all →", "ಎಲ್ಲವನ್ನೂ ನೋಡಿ →")}
                </button>
              </div>

              {subjectsLoading ? (
                <div className="student-placeholder">
                  {t("Loading subjects...", "ವಿಷಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...")}
                </div>
              ) : studentSubjects.length === 0 ? (
                <div className="student-placeholder">
                  <h3>{t("No subjects available yet", "ಇನ್ನೂ ಯಾವುದೇ ವಿಷಯಗಳು ಲಭ್ಯವಿಲ್ಲ")}</h3>
                  <p>
                    {studentClasses.length === 0
                      ? t(
                          "Ask your School Admin to assign you to a class.",
                          "ನಿಮ್ಮನ್ನು ತರಗತಿಗೆ ಸೇರಿಸಲು ಶಾಲಾ ನಿರ್ವಾಹಕರನ್ನು ಕೇಳಿ."
                        )
                      : t(
                          "Your school has not added subjects for your enrolled class yet.",
                          "ನಿಮ್ಮ ತರಗತಿಗೆ ಶಾಲೆಯು ಇನ್ನೂ ವಿಷಯಗಳನ್ನು ಸೇರಿಸಿಲ್ಲ."
                        )}
                  </p>
                </div>
              ) : (
                <div className="student-subject-grid">
                  {studentSubjects.slice(0, 4).map((subject) => {
                    const stats = subjectLookupMap.get(subject.id);
                    return (
                      <article className="student-subject-card" key={subject.id}>
                        <div className="student-subject-icon">📘</div>
                        <span className="student-class-pill">
                          {subject.className}
                        </span>
                        <h3>{subject.subject_name}</h3>
                        <p>
                          {stats?.materialsCount ?? 0}{" "}
                          {t("learning materials", "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು")}
                        </p>
                        <div className="student-progress-info">
                          <span>{t("Progress", "ಪ್ರಗತಿ")}</span>
                          <strong>{stats?.completionProgress ?? 0}%</strong>
                        </div>
                        <div className="student-progress">
                          <div
                            style={{
                              width: `${stats?.completionProgress ?? 0}%`,
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMaterialSubjectFilter(subject.subject_name);
                            setMaterialTypeFilter("All");
                            setActive("Learning Materials");
                          }}
                        >
                          {t("Explore Materials →", "ಸಾಮಗ್ರಿಗಳನ್ನು ನೋಡಿ →")}
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="student-section">
              <div className="student-section-heading">
                <div>
                  <span>{t("RECENT ACTIVITY", "ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ")}</span>
                  <h2>
                    {t("Continue Where You Left", "ನೀವು ನಿಲ್ಲಿಸಿದಲ್ಲಿಂದ ಮುಂದುವರಿಸಿ")}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActive("Daily Records")}
                >
                  {t("View all →", "ಎಲ್ಲವನ್ನೂ ನೋಡಿ →")}
                </button>
              </div>

              <div className="student-activity-list">
                {dailyRecords.activities.slice(0, 4).map((activity) => (
                  <article className="student-activity" key={activity.id}>
                    <span className="student-activity-icon">📚</span>
                    <div>
                      <strong>{activity.title}</strong>
                      <small>
                        {t("Learning Activity", "ಕಲಿಕಾ ಚಟುವಟಿಕೆ")}
                      </small>
                    </div>
                    <time>{formatShortDate(activity.rawDate)}</time>
                    <span>{translateAttendanceStatus(activity.status)}</span>
                  </article>
                ))}
                {dailyRecords.activities.length === 0 && (
                  <div className="student-placeholder">
                    <p>
                      {t(
                        "No recent learning activity has been recorded yet.",
                        "ಇತ್ತೀಚಿನ ಕಲಿಕಾ ಚಟುವಟಿಕೆಗಳು ಇನ್ನೂ ದಾಖಲಾಗಿಲ್ಲ."
                      )}
                    </p>
                  </div>
                )}
              </div>
            </section>
          </>
        ) : active === "My Classes" ? (
          <section className="student-section">
            <div className="student-section-heading">
              <div>
                <span>{t("YOUR ENROLMENT", "ನಿಮ್ಮ ದಾಖಲಾತಿ")}</span>
                <h2>{t("My Classes", "ನನ್ನ ತರಗತಿಗಳು")}</h2>
                <p>
                  {t(
                    "Classes assigned to your student account.",
                    "ನಿಮ್ಮ ವಿದ್ಯಾರ್ಥಿ ಖಾತೆಗೆ ನಿಯೋಜಿಸಲಾದ ತರಗತಿಗಳು."
                  )}
                </p>
              </div>
            </div>

            {classesLoading ? (
              <div className="student-placeholder">
                {t("Loading your classes...", "ನಿಮ್ಮ ತರಗತಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...")}
              </div>
            ) : academicError ? (
              <div className="student-status-banner error">{academicError}</div>
            ) : studentClasses.length === 0 ? (
              <div className="student-placeholder">
                <h3>
                  {t("No class enrolment found", "ಯಾವುದೇ ತರಗತಿ ದಾಖಲಾತಿ ಕಂಡುಬಂದಿಲ್ಲ")}
                </h3>
                <p>
                  {t(
                    "Ask your School Admin to add your account to a class.",
                    "ನಿಮ್ಮ ಖಾತೆಯನ್ನು ತರಗತಿಗೆ ಸೇರಿಸಲು ಶಾಲಾ ನಿರ್ವಾಹಕರನ್ನು ಕೇಳಿ."
                  )}
                </p>
              </div>
            ) : (
              <div className="student-subject-grid">
                {studentClasses.map((item) => {
                  const level = extractClassLevel(item.class_name);
                  const classSubjectCount = studentSubjects.filter(
                    (subj) => level !== null && subj.class_level === level
                  ).length;
                  const classMaterialCount = studentMaterials.filter(
                    (m) => m.classId === item.id
                  ).length;
                  const classAssignmentCount = studentAssignments.filter(
                    (a) => a.classId === item.id
                  ).length;

                  return (
                    <article className="student-subject-card" key={item.id}>
                      <div className="student-subject-icon">🏫</div>
                      <h3>{item.class_name}</h3>
                      <p>
                        {t("Section", "ವಿಭಾಗ")}:{" "}
                        {item.section || t("Not assigned", "ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ")}
                      </p>
                      <p>
                        {classSubjectCount} {t("subjects", "ವಿಷಯಗಳು")} ·{" "}
                        {classMaterialCount} {t("materials", "ಸಾಮಗ್ರಿಗಳು")} ·{" "}
                        {classAssignmentCount} {t("assignments", "ಕಾರ್ಯಗಳು")}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActive("My Subjects")}
                      >
                        {t("View Subjects →", "ವಿಷಯಗಳನ್ನು ನೋಡಿ →")}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : active === "My Subjects" ? (
          <section className="student-section">
            <div className="student-section-heading">
              <div>
                <span>{t("YOUR CURRICULUM", "ನಿಮ್ಮ ಪಠ್ಯಕ್ರಮ")}</span>
                <h2>{t("My Subjects", "ನನ್ನ ವಿಷಯಗಳು")}</h2>
                <p>
                  {t(
                    "Subjects mapped to your enrolled class level.",
                    "ನಿಮ್ಮ ದಾಖಲಾದ ತರಗತಿ ಹಂತಕ್ಕೆ ಅನುಗುಣವಾದ ವಿಷಯಗಳು."
                  )}
                </p>
              </div>
            </div>

            {subjectsLoading ? (
              <div className="student-placeholder">
                {t("Loading subjects...", "ವಿಷಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...")}
              </div>
            ) : academicError ? (
              <div className="student-status-banner error">{academicError}</div>
            ) : studentClasses.length === 0 ? (
              <div className="student-placeholder">
                <h3>
                  {t("No class assigned yet", "ಇನ್ನೂ ಯಾವುದೇ ತರಗತಿ ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ")}
                </h3>
                <p>
                  {t(
                    "Subjects will appear once your School Admin assigns you to a class.",
                    "ನಿಮ್ಮ ಶಾಲಾ ನಿರ್ವಾಹಕರು ತರಗತಿಯನ್ನು ನಿಯೋಜಿಸಿದ ನಂತರ ವಿಷಯಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ."
                  )}
                </p>
              </div>
            ) : studentSubjects.length === 0 ? (
              <div className="student-placeholder">
                <h3>{t("No subjects available", "ಯಾವುದೇ ವಿಷಯಗಳು ಲಭ್ಯವಿಲ್ಲ")}</h3>
                <p>
                  {t(
                    "No subjects have been configured for your enrolled class yet.",
                    "ನಿಮ್ಮ ದಾಖಲಾದ ತರಗತಿಗೆ ಇನ್ನೂ ಯಾವುದೇ ವಿಷಯಗಳನ್ನು ಸೇರಿಸಲಾಗಿಲ್ಲ."
                  )}
                </p>
              </div>
            ) : (
              <div className="student-subject-grid">
                {studentSubjects.map((subject) => {
                  const stats = subjectLookupMap.get(subject.id);
                  const materialCount = stats?.materialsCount ?? 0;
                  const assignmentCount = stats?.totalAssignments ?? 0;
                  const progressPct = stats?.completionProgress ?? 0;

                  return (
                    <article className="student-subject-card" key={subject.id}>
                      <div className="student-subject-icon">📘</div>
                      <span className="student-class-pill">
                        {subject.className}
                      </span>
                      <h3>{subject.subject_name}</h3>
                      <p>
                        {materialCount}{" "}
                        {t("learning materials", "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು")}
                      </p>
                      <p>
                        {assignmentCount} {t("assignments", "ಕಾರ್ಯಗಳು")}
                      </p>

                      <div className="student-progress-info">
                        <span>{t("Progress", "ಪ್ರಗತಿ")}</span>
                        <strong>{progressPct}%</strong>
                      </div>
                      <div className="student-progress">
                        <div style={{ width: `${progressPct}%` }} />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setMaterialSubjectFilter(subject.subject_name);
                          setMaterialTypeFilter("All");
                          setActive("Learning Materials");
                        }}
                      >
                        {t("Explore Materials →", "ಸಾಮಗ್ರಿಗಳನ್ನು ನೋಡಿ →")}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : active === "Learning Materials" ? (
          <section className="student-section">
            <div className="student-section-heading">
              <div>
                <span>{t("YOUR STUDY RESOURCES", "ನಿಮ್ಮ ಅಧ್ಯಯನ ಸಂಪನ್ಮೂಲಗಳು")}</span>
                <h2>{t("Learning Materials & Videos", "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು ಮತ್ತು ವೀಡಿಯೊಗಳು")}</h2>
                <p>
                  {t(
                    "Watch video lessons (MP4 / WebM) and read PDF study notes shared by your teachers.",
                    "ನಿಮ್ಮ ಶಿಕ್ಷಕರು ಹಂಚಿಕೊಂಡ ವೀಡಿಯೊ ಪಾಠಗಳು (MP4 / WebM) ಮತ್ತು PDF ಟಿಪ್ಪಣಿಗಳನ್ನು ನೋಡಿ."
                  )}
                </p>
              </div>
            </div>

            <div className="student-filter-tabs">
              <button
                type="button"
                className={`student-filter-btn ${
                  materialTypeFilter === "All" ? "active" : ""
                }`}
                onClick={() => setMaterialTypeFilter("All")}
              >
                {t("All Materials", "ಎಲ್ಲಾ ಸಾಮಗ್ರಿಗಳು")}
              </button>
              <button
                type="button"
                className={`student-filter-btn ${
                  materialTypeFilter === "Video" ? "active" : ""
                }`}
                onClick={() => setMaterialTypeFilter("Video")}
              >
                🎥 {t("Learning Videos", "ಕಲಿಕಾ ವೀಡಿಯೊಗಳು")}
              </button>
              <button
                type="button"
                className={`student-filter-btn ${
                  materialTypeFilter === "PDF" ? "active" : ""
                }`}
                onClick={() => setMaterialTypeFilter("PDF")}
              >
                📄 {t("PDF Notes", "PDF ಟಿಪ್ಪಣಿಗಳು")}
              </button>

              {materialSubjectNames.length > 0 && (
                <select
                  aria-label={t("Filter by subject", "ವಿಷಯದ ಪ್ರಕಾರ ಫಿಲ್ಟರ್ ಮಾಡಿ")}
                  value={materialSubjectFilter}
                  onChange={(e) => setMaterialSubjectFilter(e.target.value)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "999px",
                    border: "1px solid #d5e2da",
                    background: "#ffffff",
                    color: "#263d34",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  <option value="All">
                    {t("All Subjects", "ಎಲ್ಲಾ ವಿಷಯಗಳು")}
                  </option>
                  {materialSubjectNames.map((subjName) => (
                    <option key={subjName} value={subjName}>
                      {subjName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {materialActionStatus && (
              <div
                className={`student-status-banner ${materialActionStatus.type}`}
                role={materialActionStatus.type === "error" ? "alert" : "status"}
              >
                {materialActionStatus.text}
              </div>
            )}

            {materialsError && (
              <div className="student-status-banner error" role="alert">
                {materialsError}
              </div>
            )}

            {materialsLoading && filteredMaterials.length === 0 ? (
              <div className="student-placeholder">
                {t(
                  "Loading learning materials...",
                  "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ..."
                )}
              </div>
            ) : filteredMaterials.length === 0 ? (
              <div className="student-placeholder">
                <h3>
                  {t(
                    "No learning materials found",
                    "ಯಾವುದೇ ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ"
                  )}
                </h3>
                <p>
                  {materialsError
                    ? t(
                        "Connect to the internet to load your learning materials, or open Offline Downloads for cached items.",
                        "ನಿಮ್ಮ ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಇಂಟರ್ನೆಟ್‌ಗೆ ಸಂಪರ್ಕಿಸಿ ಅಥವಾ ಉಳಿಸಿದ ಫೈಲ್‌ಗಳಿಗಾಗಿ ಆಫ್‌ಲೈನ್ ಡೌನ್‌ಲೋಡ್‌ಗಳನ್ನು ತೆರೆಯಿರಿ."
                      )
                    : t(
                        "No materials match the current filter or your teachers have not uploaded materials for your classes yet.",
                        "ಪ್ರಸ್ತುತ ಫಿಲ್ಟರ್‌ಗೆ ಯಾವುದೇ ಸಾಮಗ್ರಿಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ ಅಥವಾ ನಿಮ್ಮ ಶಿಕ್ಷಕರು ಇನ್ನೂ ಸಾಮಗ್ರಿಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿಲ್ಲ."
                      )}
                </p>
              </div>
            ) : (
              <div className="student-materials-grid">
                {filteredMaterials.map((material) => {
                  const isDownloaded = downloadedMaterialIds.includes(
                    material.id
                  );
                  const isDownloading = downloadingMaterialId === material.id;
                  const isOpening = openingMaterialId === material.id;

                  return (
                    <article
                      className="student-material-card"
                      key={material.id}
                    >
                      <div
                        className={`student-video-thumb ${
                          material.isVideo ? "" : "pdf"
                        }`}
                      >
                        <div className="student-video-play-icon">
                          {material.isVideo ? "▶" : "📄"}
                        </div>
                        <span className="student-format-badge">
                          {material.fileFormat}
                        </span>
                      </div>

                      <div className="student-material-info">
                        <span>
                          {translateMaterialFormat(material.fileFormat)}
                        </span>
                        <h3>{material.title}</h3>
                        {material.description && <p>{material.description}</p>}

                        <div className="student-material-meta">
                          <span>📘 {material.subject}</span>
                          {material.className && (
                            <span>🏫 {material.className}</span>
                          )}
                          <span>🌐 {material.language}</span>
                          <span>
                            {isDownloaded
                              ? `✓ ${t("Saved offline", "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ")}`
                              : t("Online", "ಆನ್‌ಲೈನ್")}
                          </span>
                        </div>
                      </div>

                      <div className="student-card-actions">
                        <button
                          type="button"
                          className="student-btn-primary"
                          disabled={isOpening}
                          onClick={() => openOnlineMaterial(material)}
                        >
                          {isOpening
                            ? t("Opening...", "ತೆರೆಯಲಾಗುತ್ತಿದೆ...")
                            : material.isVideo
                              ? `▶ ${t("Play Video", "ವೀಡಿಯೊ ಪ್ಲೇ ಮಾಡಿ")}`
                              : `📄 ${t("Open PDF", "PDF ತೆರೆಯಿರಿ")}`}
                        </button>

                        <button
                          type="button"
                          className="student-btn-secondary"
                          disabled={isDownloading}
                          onClick={() => downloadOfflineMaterial(material)}
                        >
                          {isDownloading
                            ? t("Saving offline...", "ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
                            : isDownloaded
                              ? `↻ ${t("Refresh Offline Copy", "ಆಫ್‌ಲೈನ್ ಪ್ರತಿಯನ್ನು ನವೀಕರಿಸಿ")}`
                              : `⬇ ${t("Save for Offline", "ಆಫ್‌ಲೈನ್‌ಗಾಗಿ ಉಳಿಸಿ")}`}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : active === "Tests & Assignments" ? (
          <section className="tests-page">
            <div className="tests-heading">
              <span>{t("YOUR CLASSWORK", "ನಿಮ್ಮ ತರಗತಿ ಕೆಲಸ")}</span>
              <h2>{t("Tests & Assignments", "ಪರೀಕ್ಷೆಗಳು ಮತ್ತು ಕಾರ್ಯಗಳು")}</h2>
              <p>
                {t(
                  "Assignments shared by your teachers. Submit your answer and check teacher feedback.",
                  "ನಿಮ್ಮ ಶಿಕ್ಷಕರು ಹಂಚಿಕೊಂಡ ಕಾರ್ಯಗಳು. ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಸಲ್ಲಿಸಿ ಮತ್ತು ಶಿಕ್ಷಕರ ಪ್ರತಿಕ್ರಿಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ."
                )}
              </p>
            </div>

            <div className="tests-summary">
              <article>
                <strong>{studentAssignments.length}</strong>
                <span>{t("Total Assignments", "ಒಟ್ಟು ಕಾರ್ಯಗಳು")}</span>
              </article>
              <article>
                <strong>
                  {
                    studentAssignments.filter(
                      (a) => !studentSubmissions[a.id]
                    ).length
                  }
                </strong>
                <span>{t("Pending Submission", "ಸಲ್ಲಿಸಲು ಬಾಕಿ")}</span>
              </article>
              <article>
                <strong>
                  {
                    studentAssignments.filter(
                      (a) => studentSubmissions[a.id]?.status === "Reviewed"
                    ).length
                  }
                </strong>
                <span>{t("Reviewed", "ಪರಿಶೀಲಿಸಲಾಗಿದೆ")}</span>
              </article>
            </div>

            <div className="student-filter-tabs">
              {(["All", "Pending", "Submitted", "Reviewed"] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`student-filter-btn ${
                      assignmentFilter === tab ? "active" : ""
                    }`}
                    onClick={() => setAssignmentFilter(tab)}
                  >
                    {tab === "All"
                      ? t("All", "ಎಲ್ಲಾ")
                      : tab === "Pending"
                        ? t("Pending", "ಬಾಕಿ")
                        : tab === "Submitted"
                          ? t("Submitted", "ಸಲ್ಲಿಸಲಾಗಿದೆ")
                          : t("Reviewed", "ಪರಿಶೀಲಿಸಲಾಗಿದೆ")}
                  </button>
                )
              )}
            </div>

            {assignmentsLoading ? (
              <div className="student-placeholder">
                {t("Loading assignments...", "ಕಾರ್ಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...")}
              </div>
            ) : assignmentsError ? (
              <div className="student-status-banner error" role="alert">
                {assignmentsError}
              </div>
            ) : filteredAssignments.length === 0 ? (
              <div className="student-placeholder">
                <h3>
                  {t("No assignments available", "ಯಾವುದೇ ಕಾರ್ಯಗಳು ಲಭ್ಯವಿಲ್ಲ")}
                </h3>
                <p>
                  {t(
                    "No assignments match this filter, or your teachers have not assigned work yet.",
                    "ಈ ಫಿಲ್ಟರ್‌ಗೆ ಯಾವುದೇ ಕಾರ್ಯಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ ಅಥವಾ ನಿಮ್ಮ ಶಿಕ್ಷಕರು ಇನ್ನೂ ಯಾವುದೇ ಕಾರ್ಯ ನೀಡಿಲ್ಲ."
                  )}
                </p>
              </div>
            ) : (
              <div className="offline-grid">
                {filteredAssignments.map((assignment) => {
                  const submission = studentSubmissions[assignment.id];
                  return (
                    <article className="offline-card" key={assignment.id}>
                      <div className="offline-card-icon">📝</div>
                      <span className="offline-type">{assignment.subject}</span>
                      <h3>{assignment.title}</h3>
                      <p>
                        {assignment.description ||
                          t(
                            "No additional instructions.",
                            "ಹೆಚ್ಚುವರಿ ಸೂಚನೆಗಳಿಲ್ಲ."
                          )}
                      </p>

                      <div className="offline-details">
                        {assignment.className && (
                          <span>🏫 {assignment.className}</span>
                        )}
                        <span>
                          {t("Due", "ಕೊನೆಯ ದಿನಾಂಕ")}:{" "}
                          {formatShortDate(assignment.dueDate)}
                        </span>
                        <span>
                          {t("Max marks", "ಗರಿಷ್ಠ ಅಂಕಗಳು")}: {assignment.maxMarks}
                        </span>
                      </div>

                      <p style={{ marginBottom: "10px" }}>
                        {t("Status", "ಸ್ಥಿತಿ")}:{" "}
                        <strong>
                          {translateAssignmentStatus(submission?.status)}
                        </strong>
                      </p>

                      {submission?.status === "Reviewed" && (
                        <p style={{ marginBottom: "12px", color: "#26765b" }}>
                          <strong>
                            {t("Marks", "ಅಂಕಗಳು")}:{" "}
                            {submission.marks_obtained ??
                              t("Not provided", "ನೀಡಲಾಗಿಲ್ಲ")}{" "}
                            / {assignment.maxMarks}
                          </strong>
                        </p>
                      )}

                      <button
                        className="offline-download-btn"
                        type="button"
                        onClick={() => openAssignment(assignment)}
                      >
                        {submission
                          ? t(
                              "View Submission & Feedback",
                              "ಸಲ್ಲಿಕೆ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ ನೋಡಿ"
                            )
                          : t("Open Assignment", "ಕಾರ್ಯವನ್ನು ತೆರೆಯಿರಿ")}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : active === "Academic Progress" ? (
          <section className="academic-progress">
            <div className="academic-summary">
              <div>
                <span>{t("OVERALL PERFORMANCE", "ಒಟ್ಟಾರೆ ಸಾಧನೆ")}</span>
                <h1>
                  {academicProgress.overallMarks !== null
                    ? `${academicProgress.overallMarks}%`
                    : "—"}
                </h1>
                <p>
                  {academicProgress.overallMarks !== null
                    ? t(
                        "Calculated from your reviewed assignment scores.",
                        "ನಿಮ್ಮ ಪರಿಶೀಲಿಸಿದ ಕಾರ್ಯಗಳ ಅಂಕಗಳಿಂದ ಲೆಕ್ಕಹಾಕಲಾಗಿದೆ."
                      )
                    : t(
                        "No reviewed assignments with marks yet. Complete your assignments to see your score.",
                        "ಇನ್ನೂ ಅಂಕಗಳೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿದ ಕಾರ್ಯಗಳಿಲ್ಲ. ನಿಮ್ಮ ಅಂಕಗಳನ್ನು ನೋಡಲು ಕಾರ್ಯಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ."
                      )}
                </p>
              </div>
              <div className="academic-grade">
                <span>{t("YOUR GRADE", "ನಿಮ್ಮ ಶ್ರೇಣಿ")}</span>
                <strong>{academicProgress.overallGrade}</strong>
              </div>
            </div>

            <div className="academic-stats">
              <article>
                <span>📝</span>
                <strong>
                  {academicProgress.submittedCount}/{studentAssignments.length}
                </strong>
                <small>
                  {t("Assignments Submitted", "ಸಲ್ಲಿಸಿದ ಕಾರ್ಯಗಳು")}
                </small>
              </article>
              <article>
                <span>🏆</span>
                <strong>
                  {academicProgress.overallMarks !== null
                    ? `${academicProgress.overallMarks}%`
                    : "—"}
                </strong>
                <small>{t("Overall Marks", "ಒಟ್ಟಾರೆ ಅಂಕಗಳು")}</small>
              </article>
              <article>
                <span>📊</span>
                <strong>{studentSubjects.length}</strong>
                <small>{t("Subjects Tracked", "ವಿಷಯಗಳು")}</small>
              </article>
            </div>

            <div className="academic-section">
              <span>
                {t("SUBJECT-WISE PERFORMANCE", "ವಿಷಯವಾರು ಸಾಧನೆ")}
              </span>
              <h2>{t("My Academic Progress", "ನನ್ನ ಶೈಕ್ಷಣಿಕ ಪ್ರಗತಿ")}</h2>

              {academicProgress.subjectProgressList.length === 0 ? (
                <div className="student-placeholder">
                  <p>
                    {t(
                      "No enrolled subjects found yet.",
                      "ಇನ್ನೂ ಯಾವುದೇ ದಾಖಲಾದ ವಿಷಯಗಳು ಕಂಡುಬಂದಿಲ್ಲ."
                    )}
                  </p>
                </div>
              ) : (
                <div className="academic-subject-grid">
                  {academicProgress.subjectProgressList.map((entry) => (
                    <article
                      className="academic-subject-card"
                      key={entry.subject.id}
                    >
                      <div className="academic-subject-heading">
                        <span>📘</span>
                        <strong>{entry.subject.subject_name}</strong>
                        <b>{entry.grade}</b>
                      </div>
                      <h3>
                        {entry.averageMarks !== null
                          ? `${entry.averageMarks}%`
                          : "—"}
                      </h3>
                      <small>
                        {entry.reviewedCount > 0
                          ? t(
                              `Based on ${entry.reviewedCount} reviewed assignment(s)`,
                              `${entry.reviewedCount} ಪರಿಶೀಲಿಸಿದ ಕಾರ್ಯಗಳ ಆಧಾರದ ಮೇಲೆ`
                            )
                          : t(
                              "No reviewed marks yet",
                              "ಇನ್ನೂ ಪರಿಶೀಲಿಸಿದ ಅಂಕಗಳಿಲ್ಲ"
                            )}
                      </small>

                      <div className="student-progress-info">
                        <span>
                          {t("Assignment Completion", "ಕಾರ್ಯ ಪೂರ್ಣಗೊಳಿಸುವಿಕೆ")} (
                          {entry.submittedAssignments}/{entry.totalAssignments})
                        </span>
                        <strong>{entry.completionProgress}%</strong>
                      </div>
                      <div className="student-progress">
                        <div style={{ width: `${entry.completionProgress}%` }} />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="academic-section">
              <span>{t("ASSESSMENT HISTORY", "ಮೌಲ್ಯಮಾಪನ ಇತಿಹಾಸ")}</span>
              <h2>
                {t("Reviewed Assignment Results", "ಪರಿಶೀಲಿಸಿದ ಕಾರ್ಯಗಳ ಫಲಿತಾಂಶಗಳು")}
              </h2>

              {academicProgress.reviewedItems.length === 0 ? (
                <div className="student-placeholder">
                  <p>
                    {t(
                      "No reviewed assignments or test scores have been recorded yet.",
                      "ಇನ್ನೂ ಯಾವುದೇ ಪರಿಶೀಲಿಸಿದ ಕಾರ್ಯಗಳು ಅಥವಾ ಪರೀಕ್ಷಾ ಅಂಕಗಳು ದಾಖಲಾಗಿಲ್ಲ."
                    )}
                  </p>
                </div>
              ) : (
                <div className="academic-results">
                  {academicProgress.reviewedItems.map((item) => (
                    <article key={item.assignment.id}>
                      <div>
                        <strong>{item.assignment.title}</strong>
                        <small>
                          {item.assignment.subject} ·{" "}
                          {formatShortDate(
                            item.submission.reviewed_at ||
                              item.assignment.dueDate
                          )}
                        </small>
                      </div>
                      <b>
                        {item.submission.marks_obtained} /{" "}
                        {item.assignment.maxMarks} ({item.percentage}%)
                      </b>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="academic-improve">
              <span>💡</span>
              <div>
                <h3>{t("Focus Areas", "ಗಮನಹರಿಸಬೇಕಾದ ವಿಷಯಗಳು")}</h3>
                {academicProgress.focusAreas.length > 0 ? (
                  <>
                    <p>
                      {t(
                        "Review materials or complete pending assignments in these subjects:",
                        "ಈ ವಿಷಯಗಳಲ್ಲಿ ಸಾಮಗ್ರಿಗಳನ್ನು ಪುನರಾವರ್ತಿಸಿ ಅಥವಾ ಬಾಕಿ ಕಾರ್ಯಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ:"
                      )}
                    </p>
                    <ul>
                      {academicProgress.focusAreas.map((item) => (
                        <li key={item.subject.id}>
                          {item.subject.subject_name} (
                          {item.submittedAssignments}/{item.totalAssignments}{" "}
                          {t("submitted", "ಸಲ್ಲಿಸಲಾಗಿದೆ")}
                          {item.averageMarks !== null
                            ? ` · ${item.averageMarks}%`
                            : ""}
                          )
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p>
                    {t(
                      "Great job! You have no pending assignments or low scores right now.",
                      "ಶಹಬ್ಬಾಸ್! ಪ್ರಸ್ತುತ ನಿಮಗೆ ಯಾವುದೇ ಬಾಕಿ ಕಾರ್ಯಗಳು ಅಥವಾ ಕಡಿಮೆ ಅಂಕಗಳಿಲ್ಲ."
                    )}
                  </p>
                )}
              </div>
            </div>
          </section>
        ) : active === "Daily Records" ? (
          <section className="daily-records">
            <div className="daily-heading">
              <span>{t("YOUR SCHOOL ACTIVITY", "ನಿಮ್ಮ ಶಾಲಾ ಚಟುವಟಿಕೆ")}</span>
              <h2>{t("Daily Records", "ದೈನಂದಿನ ದಾಖಲೆಗಳು")}</h2>
              <p>
                {t(
                  "Attendance, learning activities and teacher remarks recorded for you.",
                  "ನಿಮಗಾಗಿ ದಾಖಲಿಸಲಾದ ಹಾಜರಾತಿ, ಕಲಿಕಾ ಚಟುವಟಿಕೆಗಳು ಮತ್ತು ಶಿಕ್ಷಕರ ಟಿಪ್ಪಣಿಗಳು."
                )}
              </p>
            </div>

            {dailyRecordsLoading ? (
              <div className="student-placeholder">
                {t(
                  "Loading daily records...",
                  "ದೈನಂದಿನ ದಾಖಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ..."
                )}
              </div>
            ) : dailyRecordsError ? (
              <div className="student-status-banner error" role="alert">
                {dailyRecordsError}
              </div>
            ) : (
              <>
                <div className="daily-attendance">
                  <div>
                    <span>{t("ATTENDANCE SUMMARY", "ಹಾಜರಾತಿ ಸಾರಾಂಶ")}</span>
                    <h2>{dailyRecords.attendance.percentage}%</h2>
                    <p>
                      {t(
                        "Overall recorded school attendance",
                        "ಒಟ್ಟಾರೆ ದಾಖಲಾದ ಶಾಲಾ ಹಾಜರಾತಿ"
                      )}
                    </p>
                  </div>

                  <div className="attendance-counts">
                    <article>
                      <strong>{dailyRecords.attendance.present}</strong>
                      <span>{t("Present", "ಹಾಜರು")}</span>
                    </article>
                    <article>
                      <strong>{dailyRecords.attendance.late}</strong>
                      <span>{t("Late", "ತಡವಾಗಿ")}</span>
                    </article>
                    <article>
                      <strong>{dailyRecords.attendance.absent}</strong>
                      <span>{t("Absent", "ಗೈರು")}</span>
                    </article>
                  </div>
                </div>

                <div className="daily-section">
                  <h2>{t("Learning Activities", "ಕಲಿಕಾ ಚಟುವಟಿಕೆಗಳು")}</h2>
                  {dailyRecords.activities.length === 0 ? (
                    <div className="student-placeholder">
                      <p>
                        {t(
                          "No learning activities have been recorded yet.",
                          "ಇನ್ನೂ ಯಾವುದೇ ಕಲಿಕಾ ಚಟುವಟಿಕೆಗಳು ದಾಖಲಾಗಿಲ್ಲ."
                        )}
                      </p>
                    </div>
                  ) : (
                    dailyRecords.activities.map((activity) => (
                      <article className="daily-activity" key={activity.id}>
                        <div className="daily-activity-icon">📚</div>
                        <div className="daily-activity-info">
                          <strong>{activity.title}</strong>
                          <p>
                            {formatShortDate(activity.rawDate)}
                            {activity.attendanceStatus
                              ? ` · ${t("Attendance", "ಹಾಜರಾತಿ")}: ${translateAttendanceStatus(
                                  activity.attendanceStatus
                                )}`
                              : ""}
                          </p>
                        </div>
                        <span className="daily-status completed">
                          {translateAttendanceStatus(activity.status)}
                        </span>
                      </article>
                    ))
                  )}
                </div>

                <div className="daily-section">
                  <h2>{t("Teacher Remarks", "ಶಿಕ್ಷಕರ ಟಿಪ್ಪಣಿಗಳು")}</h2>
                  {dailyRecords.remarks.length === 0 ? (
                    <div className="student-placeholder">
                      <p>
                        {t(
                          "No teacher remarks have been added yet.",
                          "ಇನ್ನೂ ಯಾವುದೇ ಶಿಕ್ಷಕರ ಟಿಪ್ಪಣಿಗಳನ್ನು ಸೇರಿಸಲಾಗಿಲ್ಲ."
                        )}
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: "12px" }}>
                      {dailyRecords.remarks.map((remark) => (
                        <article className="daily-remark" key={remark.id}>
                          <strong>{t("Class Teacher", "ತರಗತಿ ಶಿಕ್ಷಕರು")}</strong>
                          <p>{remark.message}</p>
                          <small>{formatShortDate(remark.date)}</small>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        ) : active === "Offline Downloads" ? (
          <section className="offline-page">
            <div className="offline-heading">
              <span>
                {t("LEARN ANYTIME · ANYWHERE", "ಯಾವುದೇ ಸಮಯದಲ್ಲಿ · ಎಲ್ಲಿಯಾದರೂ ಕಲಿಯಿರಿ")}
              </span>
              <h2>{t("Offline Downloads", "ಆಫ್‌ಲೈನ್ ಡೌನ್‌ಲೋಡ್‌ಗಳು")}</h2>
              <p>
                {t(
                  "Open your cached videos and PDF notes even without an internet connection.",
                  "ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕವಿಲ್ಲದಿದ್ದರೂ ಕ್ಯಾಶ್ ಮಾಡಿದ ವೀಡಿಯೊಗಳು ಮತ್ತು PDF ಟಿಪ್ಪಣಿಗಳನ್ನು ತೆರೆಯಿರಿ."
                )}
              </p>
            </div>

            <div className="offline-banner">
              <div>
                <span>📥</span>
                <h2>{t("Downloaded Library", "ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಲೈಬ್ರರಿ")}</h2>
                <p>
                  {t(
                    "Only files verified in your browser's local cache appear here.",
                    "ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನ ಸ್ಥಳೀಯ ಕ್ಯಾಶ್‌ನಲ್ಲಿ ದೃಢೀಕರಿಸಿದ ಫೈಲ್‌ಗಳು ಮಾತ್ರ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ."
                  )}
                </p>
              </div>
              <strong>
                {verifiedOfflineMaterials.length}{" "}
                {t("Saved Offline", "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ")}
              </strong>
            </div>

            {offlineStatusMessage && (
              <div
                className={`student-status-banner ${offlineStatusMessage.type}`}
                role={offlineStatusMessage.type === "error" ? "alert" : "status"}
              >
                {offlineStatusMessage.text}
              </div>
            )}

            {!downloadedMaterialsLoaded ? (
              <div className="student-placeholder">
                {t(
                  "Checking offline cache...",
                  "ಆಫ್‌ಲೈನ್ ಕ್ಯಾಶ್ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ..."
                )}
              </div>
            ) : verifiedOfflineMaterials.length === 0 ? (
              <div className="student-placeholder">
                <h3>
                  {t(
                    "No offline materials saved yet",
                    "ಇನ್ನೂ ಯಾವುದೇ ಆಫ್‌ಲೈನ್ ಸಾಮಗ್ರಿಗಳನ್ನು ಉಳಿಸಲಾಗಿಲ್ಲ"
                  )}
                </h3>
                <p>
                  {t(
                    "Go to Learning Materials and select \"Save for Offline\" on any PDF or video to access it without internet.",
                    "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ ಪ್ರವೇಶಿಸಲು ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳಿಗೆ ಹೋಗಿ ಯಾವುದೇ PDF ಅಥವಾ ವೀಡಿಯೊ ಮೇಲೆ \"ಆಫ್‌ಲೈನ್‌ಗಾಗಿ ಉಳಿಸಿ\" ಒತ್ತಿರಿ."
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setActive("Learning Materials")}
                >
                  {t("Browse Learning Materials →", "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳನ್ನು ನೋಡಿ →")}
                </button>
              </div>
            ) : (
              <div className="student-materials-grid">
                {verifiedOfflineMaterials.map((material) => {
                  const isRemoving = removingMaterialId === material.id;
                  return (
                    <article
                      className="student-material-card"
                      key={material.id}
                    >
                      <div
                        className={`student-video-thumb ${
                          material.isVideo ? "" : "pdf"
                        }`}
                      >
                        <div className="student-video-play-icon">
                          {material.isVideo ? "▶" : "📄"}
                        </div>
                        <span className="student-format-badge">
                          {material.fileFormat}
                        </span>
                      </div>

                      <div className="student-material-info">
                        <span>
                          {translateMaterialFormat(material.fileFormat)}
                        </span>
                        <h3>{material.title}</h3>
                        {material.description && <p>{material.description}</p>}

                        <div className="student-material-meta">
                          <span>📘 {material.subject}</span>
                          {material.className && (
                            <span>🏫 {material.className}</span>
                          )}
                          <span>
                            ✓ {t("Available offline", "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಲಭ್ಯವಿದೆ")}
                          </span>
                        </div>
                      </div>

                      <div className="student-card-actions">
                        <button
                          type="button"
                          className="student-btn-primary"
                          onClick={() => openOfflineMaterial(material)}
                        >
                          {material.isVideo
                            ? `▶ ${t("Play Offline", "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಪ್ಲೇ ಮಾಡಿ")}`
                            : `📄 ${t("Open Offline", "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ")}`}
                        </button>

                        <button
                          type="button"
                          className="student-btn-danger"
                          disabled={isRemoving}
                          onClick={() => removeOfflineMaterial(material)}
                        >
                          {isRemoving
                            ? t("Removing...", "ತೆಗೆದುಹಾಕಲಾಗುತ್ತಿದೆ...")
                            : `🗑 ${t("Remove Download", "ಡೌನ್‌ಲೋಡ್ ತೆಗೆದುಹಾಕಿ")}`}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="offline-sync">
              <span>🔄</span>
              <div>
                <h3>{t("Offline Storage Info", "ಆಫ್‌ಲೈನ್ ಸ್ಟೋರೇಜ್ ಮಾಹಿತಿ")}</h3>
                <p>
                  {t(
                    "Downloaded materials are stored locally in your browser Cache API so you can open or play them without internet. Removing a download frees browser space without deleting anything from your school.",
                    "ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಸಾಮಗ್ರಿಗಳನ್ನು ನಿಮ್ಮ ಬ್ರೌಸರ್ ಕ್ಯಾಶ್‌ನಲ್ಲಿ ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗುತ್ತದೆ. ಡೌನ್‌ಲೋಡ್ ತೆಗೆದುಹಾಕುವುದರಿಂದ ಬ್ರೌಸರ್ ಸ್ಥಳ ಮುಕ್ತವಾಗುತ್ತದೆ ಮತ್ತು ಶಾಲೆಯ ಡೇಟಾ ಅಳಿಸಲ್ಪಡುವುದಿಲ್ಲ."
                  )}
                </p>
              </div>
            </div>
          </section>
        ) : active === "Achievements" ? (
          <section className="achievements-page">
            <div className="achievements-heading">
              <span>
                {t(
                  "CELEBRATE YOUR LEARNING JOURNEY",
                  "ನಿಮ್ಮ ಕಲಿಕಾ ಪಯಣವನ್ನು ಸಂಭ್ರಮಿಸಿ"
                )}
              </span>
              <h2>{t("My Achievements 🏆", "ನನ್ನ ಸಾಧನೆಗಳು 🏆")}</h2>
              <p>
                {t(
                  "Milestones earned automatically from your real classes, assignments, daily activities, and offline study.",
                  "ನಿಮ್ಮ ತರಗತಿಗಳು, ಕಾರ್ಯಗಳು, ದೈನಂದಿನ ಚಟುವಟಿಕೆಗಳು ಮತ್ತು ಆಫ್‌ಲೈನ್ ಅಧ್ಯಯನದಿಂದ ಗಳಿಸಿದ ಮೈಲಿಗಲ್ಲುಗಳು."
                )}
              </p>
            </div>

            <div className="achievements-banner">
              <div>
                <span>⭐ {t("TOTAL POINTS", "ಒಟ್ಟು ಅಂಕಗಳು")}</span>
                <h1>{achievements.points}</h1>
                <p>
                  {t(
                    `${achievements.earnedCount} of ${achievements.badges.length} badges unlocked`,
                    `${achievements.badges.length} ಬ್ಯಾಡ್ಜ್‌ಗಳಲ್ಲಿ ${achievements.earnedCount} ಅನ್‌ಲಾಕ್ ಆಗಿವೆ`
                  )}
                </p>
              </div>

              <div className="achievements-level">
                <span>{t("YOUR LEVEL", "ನಿಮ್ಮ ಹಂತ")}</span>
                <strong>
                  {language === "Kannada"
                    ? achievements.levelKn
                    : achievements.levelEn}
                </strong>
              </div>
            </div>

            <div className="achievements-section">
              <h2>{t("🎖️ Badges & Milestones", "🎖️ ಬ್ಯಾಡ್ಜ್‌ಗಳು ಮತ್ತು ಮೈಲಿಗಲ್ಲುಗಳು")}</h2>
              <p>
                {t(
                  "Complete assignments, attend regularly, and save lessons offline to unlock badges.",
                  "ಬ್ಯಾಡ್ಜ್‌ಗಳನ್ನು ಪಡೆಯಲು ಕಾರ್ಯಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ, ನಿಯಮಿತವಾಗಿ ಹಾಜರಾಗಿ ಮತ್ತು ಪಾಠಗಳನ್ನು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿಸಿ."
                )}
              </p>

              <div className="achievements-grid">
                {achievements.badges.map((badge) => (
                  <article
                    className={`achievement-card ${
                      badge.earned ? "earned" : "locked"
                    }`}
                    key={badge.id}
                  >
                    <div className="achievement-icon">{badge.icon}</div>
                    <h3>
                      {language === "Kannada" ? badge.knTitle : badge.enTitle}
                    </h3>
                    <p>
                      {language === "Kannada" ? badge.knDesc : badge.enDesc}
                    </p>
                    <span className="achievement-status">
                      {badge.earned
                        ? `✓ ${t("Earned", "ಗಳಿಸಲಾಗಿದೆ")}`
                        : `🔒 ${t("Locked", "ಲಾಕ್ ಆಗಿದೆ")}`}
                    </span>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : active === "Learning Games" ? (
          <LearningGamesSection
            studentId={studentId}
            studentName={studentName}
            schoolId={schoolId}
            studentClasses={studentClasses}
            classesLoading={classesLoading}
            language={language}
          />
        ) : active === "Settings" ? (
          <section className="settings-page">
            <div className="settings-heading">
              <span>
                {t("PERSONALISE YOUR EXPERIENCE", "ನಿಮ್ಮ ಅನುಭವವನ್ನು ವೈಯಕ್ತೀಕರಿಸಿ")}
              </span>
              <h2>{t("My Settings ⚙️", "ನನ್ನ ಸೆಟ್ಟಿಂಗ್‌ಗಳು ⚙️")}</h2>
              <p>
                {t(
                  "View your student profile and manage your preferred learning language.",
                  "ನಿಮ್ಮ ವಿದ್ಯಾರ್ಥಿ ಪ್ರೊಫೈಲ್ ನೋಡಿ ಮತ್ತು ನಿಮ್ಮ ಆದ್ಯತೆಯ ಕಲಿಕಾ ಭಾಷೆಯನ್ನು ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="settings-card">
              <div className="settings-profile">
                <div className="settings-avatar">
                  {studentName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3>{studentName}</h3>
                  <p>{studentEmail || t("Student Account", "ವಿದ್ಯಾರ್ಥಿ ಖಾತೆ")}</p>
                </div>
              </div>

              <h3 className="settings-subtitle">
                {t("Student Information", "ವಿದ್ಯಾರ್ಥಿ ಮಾಹಿತಿ")}
              </h3>

              <div className="settings-info-grid">
                <div>
                  <span>{t("School", "ಶಾಲೆ")}</span>
                  <strong>
                    {schoolName || t("Linked School", "ಸಂಪರ್ಕಿತ ಶಾಲೆ")}
                  </strong>
                </div>
                <div>
                  <span>{t("Class & Section", "ತರಗತಿ ಮತ್ತು ವಿಭಾಗ")}</span>
                  <strong>
                    {studentClasses.length > 0
                      ? studentClasses
                          .map((cls) =>
                            formatClassLabel(cls.class_name, cls.section)
                          )
                          .join(", ")
                      : t("Not assigned", "ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ")}
                  </strong>
                </div>
                <div>
                  <span>{t("Email", "ಇಮೇಲ್")}</span>
                  <strong>{studentEmail || "—"}</strong>
                </div>
                <div>
                  <span>{t("Account ID", "ಖಾತೆ ID")}</span>
                  <strong>{studentId ? `${studentId.slice(0, 8)}…` : "—"}</strong>
                </div>
              </div>
            </div>

            <div className="settings-card">
              <h3 className="settings-subtitle">
                🌐 {t("Language Preferences", "ಭಾಷೆಯ ಆದ್ಯತೆಗಳು")}
              </h3>
              <p className="settings-description">
                {t(
                  "Choose your preferred language for the Student Dashboard. Your selection is saved to your profile.",
                  "ವಿದ್ಯಾರ್ಥಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ನಿಮ್ಮ ಆದ್ಯತೆಯ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ. ನಿಮ್ಮ ಆಯ್ಕೆಯನ್ನು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತದೆ."
                )}
              </p>

              <div className="settings-language-options">
                <button
                  type="button"
                  disabled={languageSaving}
                  className={language === "English" ? "selected" : ""}
                  onClick={() => handleLanguageChange("English")}
                >
                  English
                  {language === "English" && <span>✓</span>}
                </button>

                <button
                  type="button"
                  disabled={languageSaving}
                  className={language === "Kannada" ? "selected" : ""}
                  onClick={() => handleLanguageChange("Kannada")}
                >
                  ಕನ್ನಡ (Kannada)
                  {language === "Kannada" && <span>✓</span>}
                </button>
              </div>

              {languageStatus && (
                <div
                  className={`student-status-banner ${languageStatus.type}`}
                  role={languageStatus.type === "error" ? "alert" : "status"}
                  style={{ marginTop: "14px", marginBottom: 0 }}
                >
                  {languageStatus.text}
                </div>
              )}
            </div>

            <div className="settings-card">
              <h3 className="settings-subtitle">
                🔔 {t("Notifications", "ಅಧಿಸೂಚನೆಗಳು")}
              </h3>
              <div className="settings-note">
                {t(
                  "Stay updated about assignments, learning materials, and daily records from your teachers.",
                  "ನಿಮ್ಮ ಶಿಕ್ಷಕರಿಂದ ಬರುವ ಕಾರ್ಯಗಳು, ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು ಮತ್ತು ದೈನಂದಿನ ದಾಖಲೆಗಳ ಬಗ್ಗೆ ಮಾಹಿತಿ ಪಡೆಯಿರಿ."
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="student-placeholder">
            <span>✨</span>
            <h2>{getMenuLabel(active)}</h2>
            <p>
              {t(
                "This section is ready.",
                "ಈ ವಿಭಾಗವು ಸಿದ್ಧವಾಗಿದೆ."
              )}
            </p>
            <button type="button" onClick={() => setActive("Overview")}>
              ← {t("Back to Overview", "ಅವಲೋಕನಕ್ಕೆ ಹಿಂತಿರುಗಿ")}
            </button>
          </section>
        )}

        <footer className="student-footer">
          © 2026 PRAGATHI · LEARN · EXPLORE · GROW
        </footer>
      </section>

      {/* In-app Video Player Modal (MP4 / WebM via Signed URL or Cached Offline Blob) */}
      {videoPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={videoPlayer.material.title}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 35, 28, 0.78)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            zIndex: 1000,
            overflowY: "auto",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              color: "#263d34",
              width: "100%",
              maxWidth: "760px",
              maxHeight: "92vh",
              overflowY: "auto",
              borderRadius: "18px",
              padding: "24px",
              boxShadow: "0 20px 60px rgba(0,0,0,0.28)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "12px",
                marginBottom: "14px",
              }}
            >
              <div>
                <span
                  style={{
                    display: "inline-block",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    background: "#eaf4ee",
                    color: "#26765b",
                    fontSize: "11px",
                    fontWeight: 700,
                    marginBottom: "6px",
                  }}
                >
                  {translateMaterialFormat(videoPlayer.material.fileFormat)}
                </span>
                <h2 style={{ margin: 0, color: "#173b30", fontSize: "20px" }}>
                  {videoPlayer.material.title}
                </h2>
                <p
                  style={{
                    margin: "4px 0 0",
                    color: "#77857d",
                    fontSize: "13px",
                  }}
                >
                  {videoPlayer.material.subject}
                  {videoPlayer.material.className
                    ? ` · ${videoPlayer.material.className}`
                    : ""}
                  {videoPlayer.isOfflineObjectUrl
                    ? ` · ${t("Playing from offline cache", "ಆಫ್‌ಲೈನ್ ಕ್ಯಾಶ್‌ನಿಂದ ಪ್ಲೇ ಆಗುತ್ತಿದೆ")}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={closeVideoPlayer}
                style={{
                  padding: "8px 14px",
                  border: "1px solid #d5e2da",
                  borderRadius: "8px",
                  background: "#fbfaf5",
                  color: "#173b30",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✕ {t("Close", "ಮುಚ್ಚಿ")}
              </button>
            </div>

            {videoPlayer.loading ? (
              <div
                style={{
                  padding: "48px 20px",
                  textAlign: "center",
                  background: "#fbfaf5",
                  borderRadius: "12px",
                  color: "#263d34",
                }}
              >
                {t(
                  "Loading secure video stream...",
                  "ಸುರಕ್ಷಿತ ವೀಡಿಯೊ ಲೋಡ್ ಆಗುತ್ತಿದೆ..."
                )}
              </div>
            ) : videoPlayer.error ? (
              <div
                role="alert"
                style={{
                  padding: "16px",
                  borderRadius: "12px",
                  background: "#fdf2f2",
                  border: "1px solid #f4cccc",
                  color: "#9e2a2b",
                  fontWeight: 600,
                }}
              >
                {videoPlayer.error}
              </div>
            ) : (
              <>
                <video
                  key={videoPlayer.src}
                  src={videoPlayer.src}
                  controls
                  playsInline
                  preload="metadata"
                  onError={() =>
                    setVideoPlayer((current) =>
                      current
                        ? {
                            ...current,
                            error: t(
                              "Your browser could not play this video file. Ensure it is a valid MP4 or WebM video.",
                              "ನಿಮ್ಮ ಬ್ರೌಸರ್ ಈ ವೀಡಿಯೊವನ್ನು ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಇದು ಮಾನ್ಯವಾದ MP4 ಅಥವಾ WebM ವೀಡಿಯೊ ಆಗಿದೆಯೇ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ."
                            ),
                          }
                        : null
                    )
                  }
                  style={{
                    width: "100%",
                    maxHeight: "60vh",
                    borderRadius: "12px",
                    background: "#000000",
                  }}
                />
                {videoPlayer.signedUrl && (
                  <div style={{ marginTop: "12px", textAlign: "right" }}>
                    <a
                      href={videoPlayer.signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        color: "#26765b",
                        fontSize: "13px",
                        fontWeight: 700,
                      }}
                    >
                      {t("Open in new tab ↗", "ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ ↗")}
                    </a>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Assignment submission dialog */}
      {selectedAssignment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedAssignment.title}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 35, 28, 0.72)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            zIndex: 1000,
            overflowY: "auto",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              color: "#263d34",
              width: "100%",
              maxWidth: "600px",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "16px",
              padding: "28px",
              boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                marginBottom: "18px",
              }}
            >
              <h2 style={{ margin: 0, color: "#173b30" }}>
                {t("Assignment Details", "ಕಾರ್ಯದ ವಿವರಗಳು")}
              </h2>
              <button
                type="button"
                onClick={closeAssignment}
                style={{
                  padding: "8px 14px",
                  border: "1px solid #d5e2da",
                  borderRadius: "8px",
                  background: "#fbfaf5",
                  color: "#173b30",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✕ {t("Close", "ಮುಚ್ಚಿ")}
              </button>
            </div>

            <h3 style={{ color: "#173b30" }}>{selectedAssignment.title}</h3>

            <p>
              <strong>{t("Subject", "ವಿಷಯ")}:</strong>{" "}
              {selectedAssignment.subject}
            </p>

            {selectedAssignment.className && (
              <p>
                <strong>{t("Class", "ತರಗತಿ")}:</strong>{" "}
                {selectedAssignment.className}
              </p>
            )}

            <p>
              <strong>{t("Due date", "ಕೊನೆಯ ದಿನಾಂಕ")}:</strong>{" "}
              {formatShortDate(selectedAssignment.dueDate)}
            </p>

            <p>
              <strong>{t("Maximum marks", "ಗರಿಷ್ಠ ಅಂಕಗಳು")}:</strong>{" "}
              {selectedAssignment.maxMarks}
            </p>

            {selectedAssignment.description && (
              <div style={{ margin: "18px 0" }}>
                <strong>{t("Instructions", "ಸೂಚನೆಗಳು")}</strong>
                <p>{selectedAssignment.description}</p>
              </div>
            )}

            <div style={{ marginTop: "22px" }}>
              <label
                htmlFor="assignment-answer"
                style={{
                  display: "block",
                  fontWeight: 600,
                  marginBottom: "8px",
                }}
              >
                {t("Your Answer", "ನಿಮ್ಮ ಉತ್ತರ")}
              </label>

              {studentSubmissions[selectedAssignment.id] ? (
                <>
                  <div
                    style={{
                      padding: "14px",
                      background: "#fbfaf5",
                      border: "1px solid #e1ebe4",
                      borderRadius: "10px",
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.6,
                    }}
                  >
                    {studentSubmissions[selectedAssignment.id]
                      .submission_text ||
                      t(
                        "No text answer was saved.",
                        "ಯಾವುದೇ ಪಠ್ಯ ಉತ್ತರವನ್ನು ಉಳಿಸಲಾಗಿಲ್ಲ."
                      )}
                  </div>

                  <p style={{ marginTop: "14px" }}>
                    <strong>{t("Status", "ಸ್ಥಿತಿ")}: </strong>
                    {translateAssignmentStatus(
                      studentSubmissions[selectedAssignment.id].status
                    )}
                  </p>

                  {studentSubmissions[selectedAssignment.id].submitted_at && (
                    <p>
                      <strong>{t("Submitted on", "ಸಲ್ಲಿಸಿದ ದಿನಾಂಕ")}: </strong>
                      {new Date(
                        studentSubmissions[selectedAssignment.id].submitted_at!
                      ).toLocaleString(dateLocale)}
                    </p>
                  )}

                  {studentSubmissions[selectedAssignment.id].status ===
                    "Reviewed" && (
                    <div
                      style={{
                        marginTop: "16px",
                        padding: "16px",
                        background: "#edf7f1",
                        border: "1px solid #c6e5d3",
                        borderRadius: "10px",
                      }}
                    >
                      <h3 style={{ color: "#173b30", marginTop: 0 }}>
                        {t("Teacher's Review", "ಶಿಕ್ಷಕರ ಪರಿಶೀಲನೆ")}
                      </h3>

                      <p>
                        <strong>{t("Marks", "ಅಂಕಗಳು")}: </strong>
                        {studentSubmissions[selectedAssignment.id]
                          .marks_obtained ?? t("Not provided", "ನೀಡಲಾಗಿಲ್ಲ")}{" "}
                        / {selectedAssignment.maxMarks}
                      </p>

                      <p style={{ marginBottom: 0 }}>
                        <strong>{t("Feedback", "ಪ್ರತಿಕ್ರಿಯೆ")}: </strong>
                        {studentSubmissions[selectedAssignment.id].feedback ||
                          t(
                            "No feedback provided yet.",
                            "ಇನ್ನೂ ಯಾವುದೇ ಪ್ರತಿಕ್ರಿಯೆ ನೀಡಿಲ್ಲ."
                          )}
                      </p>
                    </div>
                  )}

                  {studentSubmissions[selectedAssignment.id].status ===
                    "Submitted" && (
                    <p style={{ marginTop: "14px", color: "#77857d" }}>
                      {t(
                        "Your answer has been submitted. You cannot edit it now. Your teacher will review it.",
                        "ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಸಲ್ಲಿಸಲಾಗಿದೆ. ಈಗ ನೀವು ಅದನ್ನು ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ನಿಮ್ಮ ಶಿಕ್ಷಕರು ಅದನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ."
                      )}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <textarea
                    id="assignment-answer"
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder={t(
                      "Write your assignment answer here...",
                      "ನಿಮ್ಮ ಕಾರ್ಯದ ಉತ್ತರವನ್ನು ಇಲ್ಲಿ ಬರೆಯಿರಿ..."
                    )}
                    rows={7}
                    disabled={submissionLoading}
                    style={{
                      width: "100%",
                      padding: "14px",
                      border: "1px solid #d5e2da",
                      borderRadius: "10px",
                      resize: "vertical",
                      font: "inherit",
                      boxSizing: "border-box",
                    }}
                  />

                  <p
                    style={{
                      fontSize: "13px",
                      color: "#77857d",
                      marginTop: "6px",
                    }}
                  >
                    {t(
                      "Check your answer before submitting. You can submit only once.",
                      "ಸಲ್ಲಿಸುವ ಮೊದಲು ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಪರಿಶೀಲಿಸಿ. ನೀವು ಒಮ್ಮೆ ಮಾತ್ರ ಸಲ್ಲಿಸಬಹುದು."
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={submitAssignment}
                    disabled={submissionLoading || !submissionText.trim()}
                    style={{
                      marginTop: "12px",
                      padding: "12px 22px",
                      border: "none",
                      borderRadius: "8px",
                      background: "#26765b",
                      color: "#ffffff",
                      fontWeight: 700,
                      cursor: submissionLoading ? "not-allowed" : "pointer",
                      opacity: submissionLoading ? 0.6 : 1,
                    }}
                  >
                    {submissionLoading
                      ? t("Submitting...", "ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ...")
                      : t("Submit Assignment", "ಕಾರ್ಯವನ್ನು ಸಲ್ಲಿಸಿ")}
                  </button>
                </>
              )}

              {submissionError && (
                <p role="alert" style={{ color: "#9e2a2b", marginTop: "12px" }}>
                  {submissionError}
                </p>
              )}

              {submissionSuccess && (
                <p role="status" style={{ color: "#26765b", marginTop: "12px" }}>
                  {submissionSuccess}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={closeAssignment}
              style={{
                marginTop: "20px",
                padding: "10px 18px",
                border: "1px solid #d5e2da",
                borderRadius: "8px",
                background: "#fbfaf5",
                color: "#173b30",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {t("Close", "ಮುಚ್ಚಿ")}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
