"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { verifyUserAccess } from "@/lib/auth";
import LanguageSelector from "@/components/LanguageSelector";
import {
  createTranslator,
  getDateLocale,
  normalizeLanguage,
  saveUserPreferredLanguage,
  type SupportedLanguage,
} from "@/lib/language";

type TeacherMenuId =
  | "Overview"
  | "My Classes"
  | "My Students"
  | "Manage Lessons"
  | "Learning Materials"
  | "Tests & Assignments"
  | "Student Performance"
  | "Daily Records"
  | "Settings";

const TEACHER_MENU_ITEMS: {
  id: TeacherMenuId;
  icon: string;
  en: string;
  kn: string;
}[] = [
  { id: "Overview", icon: "⌂", en: "Overview", kn: "ಅವಲೋಕನ" },
  { id: "My Classes", icon: "▣", en: "My Classes", kn: "ನನ್ನ ತರಗತಿಗಳು" },
  { id: "My Students", icon: "👨‍🎓", en: "My Students", kn: "ನನ್ನ ವಿದ್ಯಾರ್ಥಿಗಳು" },
  { id: "Manage Lessons", icon: "✎", en: "Manage Lessons", kn: "ಪಾಠಗಳನ್ನು ನಿರ್ವಹಿಸಿ" },
  { id: "Learning Materials", icon: "📚", en: "Learning Materials", kn: "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು" },
  { id: "Tests & Assignments", icon: "📝", en: "Tests & Assignments", kn: "ಪರೀಕ್ಷೆಗಳು ಮತ್ತು ಕಾರ್ಯಗಳು" },
  { id: "Student Performance", icon: "📊", en: "Student Performance", kn: "ವಿದ್ಯಾರ್ಥಿ ಸಾಧನೆ" },
  { id: "Daily Records", icon: "📅", en: "Daily Records", kn: "ದೈನಂದಿನ ದಾಖಲೆಗಳು" },
  { id: "Settings", icon: "⚙", en: "Settings", kn: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು" },
];

type TeacherClass = {
  id: string;
  name: string;
  section: string;
  color: string;
};

type TeacherStudent = {
  id: string;
  studentId: string;
  name: string;
  email: string;
  classId: string;
  className: string;
  section: string;
};

type TeacherSubject = {
  id: string;
  subject_name: string;
};

type TeacherLesson = {
  id: string;
  title: string;
  subject: string;
  className: string;
  classId: string;
  subjectId: string;
  language: string;
  description: string;
};

type TeacherMaterial = {
  id: string;
  title: string;
  type: string;
  subject: string;
  className: string;
  classId: string;
  subjectId: string;
  language: string;
  filePath: string;
  description: string;
};

type TeacherAssignment = {
  id: string;
  title: string;
  description: string;
  className: string;
  classId: string;
  subject: string;
  subjectId: string;
  dueDate: string;
  maxMarks: number;
};
type TeacherSubmission = {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  submissionText: string;
  status: string;
  submittedAt: string;
  marksObtained: number | null;
  feedback: string | null;
  reviewedAt: string | null;
  assignmentTitle: string;
  maxMarks: number;
};
type DailyRecordRow = {
  id: string;
  student_id: string;
  recorded_by: string;
  record_date: string;
  activity: string;
  remarks: string | null;
};
type AttendanceRow = {
  id: string;
  student_id: string;
  class_id: string;
  attendance_date: string;
  status: string;
  remarks: string | null;
};
type StudentPerformanceRecord = {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  assessment: string;
  marks: number;
  maxMarks: number;
  percentage: number;
  date: string;
  source: "Assignment" | "Quiz";
};

export default function TeacherDashboard() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [active, setActive] = useState<TeacherMenuId>("Overview");

  const [teacherClasses, setTeacherClasses] = useState<TeacherClass[]>([]);
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState("");

  const [teacherStudents, setTeacherStudents] = useState<TeacherStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState("");

  const [teacherName, setTeacherName] = useState("Teacher Name");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherLanguage, setTeacherLanguage] =
    useState<SupportedLanguage>("English");
  const [teacherLanguageSaving, setTeacherLanguageSaving] = useState(false);
  const [teacherLanguageStatus, setTeacherLanguageStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [teacherNotifications, setTeacherNotifications] = useState(true);

  const t = createTranslator(teacherLanguage);
  const dateLocale = getDateLocale(teacherLanguage);

  const getMenuLabel = (menuId: TeacherMenuId) => {
    const found = TEACHER_MENU_ITEMS.find((item) => item.id === menuId);
    if (!found) return menuId;
    return teacherLanguage === "Kannada" ? found.kn : found.en;
  };

  const handleLanguageChange = async (nextLang: SupportedLanguage) => {
    const prevLang = teacherLanguage;
    setTeacherLanguage(nextLang);
    setTeacherLanguageStatus(null);
    setTeacherLanguageSaving(true);

    const result = await saveUserPreferredLanguage(nextLang);
    if (result.ok) {
      setTeacherLanguage(result.language);
      setTeacherLanguageStatus({
        type: "success",
        text:
          result.language === "Kannada"
            ? "ಭಾಷೆಯ ಆದ್ಯತೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಉಳಿಸಲಾಗಿದೆ."
            : "Preferred language saved as English.",
      });
    } else {
      setTeacherLanguage(prevLang);
      setTeacherLanguageStatus({
        type: "error",
        text: result.error,
      });
    }
    setTeacherLanguageSaving(false);
  };

  const [schoolId, setSchoolId] = useState("");
  const [teacherId, setTeacherId] = useState("");

  const [studentSearch, setStudentSearch] = useState("");
  const [studentClassFilter, setStudentClassFilter] = useState("All Classes");

  // Lessons
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonSubjectId, setLessonSubjectId] = useState("");
  const [lessonClass, setLessonClass] = useState("");
  const [lessonLanguage, setLessonLanguage] = useState("English");
  const [lessonDescription, setLessonDescription] = useState("");

  const [lessonSubjects, setLessonSubjects] = useState<TeacherSubject[]>([]);
  const [lessons, setLessons] = useState<TeacherLesson[]>([]);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const [lessonSubjectsLoading, setLessonSubjectsLoading] = useState(false);
  const [lessonSaving, setLessonSaving] = useState(false);
  const [lessonDeletingId, setLessonDeletingId] = useState<string | null>(null);
  const [lessonError, setLessonError] = useState("");
  const [lessonSuccess, setLessonSuccess] = useState("");
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);

  // Learning materials
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialType, setMaterialType] = useState("PDF");
  const [materialSubjectId, setMaterialSubjectId] = useState("");
  const [materialClass, setMaterialClass] = useState("");
  const [materialLanguage, setMaterialLanguage] = useState("English");
  const [materialDescription, setMaterialDescription] = useState("");
  const [materialFile, setMaterialFile] = useState<File | null>(null);

  const [materialSubjects, setMaterialSubjects] = useState<TeacherSubject[]>([]);
  const [materials, setMaterials] = useState<TeacherMaterial[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialUploading, setMaterialUploading] = useState(false);
  const [materialError, setMaterialError] = useState("");
  const [materialSuccess, setMaterialSuccess] = useState("");
  const [materialDeletingId, setMaterialDeletingId] = useState<string | null>(
    null
  );

  // Assignments
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [assignmentClass, setAssignmentClass] = useState("");
  const [assignmentSubject, setAssignmentSubject] = useState("");
  const [assignmentDueDate, setAssignmentDueDate] = useState("");
  const [assignmentMarks, setAssignmentMarks] = useState("20");

  const [assignmentSubjects, setAssignmentSubjects] = useState<TeacherSubject[]>(
    []
  );
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [assignmentSaving, setAssignmentSaving] = useState(false);
  const [assignmentError, setAssignmentError] = useState("");
  const [assignmentSuccess, setAssignmentSuccess] = useState("");
  // Assignment submissions and review
const [teacherSubmissions, setTeacherSubmissions] = useState<
  TeacherSubmission[]
>([]);
const [submissionsLoading, setSubmissionsLoading] = useState(false);
const [submissionsError, setSubmissionsError] = useState("");

const [reviewingSubmission, setReviewingSubmission] =
  useState<TeacherSubmission | null>(null);

const [reviewMarks, setReviewMarks] = useState("");
const [reviewFeedback, setReviewFeedback] = useState("");
const [reviewSaving, setReviewSaving] = useState(false);
const [reviewSuccess, setReviewSuccess] = useState("");

  // Student performance
  const [performanceStudent, setPerformanceStudent] = useState("");
  const [performanceSubject, setPerformanceSubject] = useState("English");
  const [performanceAssessment, setPerformanceAssessment] = useState("Test");
  const [performanceMarks, setPerformanceMarks] = useState("");
  const [performanceMaxMarks, setPerformanceMaxMarks] = useState("20");

  const [performanceRecords, setPerformanceRecords] = useState<
    {
      id: number;
      student: string;
      subject: string;
      assessment: string;
      marks: number;
      maxMarks: number;
    }[]
  >([]);
  

  // Daily records
  const [recordStudent, setRecordStudent] = useState("");
  const [recordDate, setRecordDate] = useState("");
  const [recordAttendance, setRecordAttendance] = useState("Present");
  const [recordActivity, setRecordActivity] = useState("");
  const [recordRemarks, setRecordRemarks] = useState("");

  const [dailyRecords, setDailyRecords] = useState<
    {
      id: number;
      studentId: string;
      student: string;
      date: string;
      attendance: string;
      activity: string;
      remarks: string;
    }[]
  >([]);
  
  const [dailyRecordsLoading, setDailyRecordsLoading] = useState(false);
const [dailyRecordSaving, setDailyRecordSaving] = useState(false);
const [dailyRecordError, setDailyRecordError] = useState("");
const [dailyRecordSuccess, setDailyRecordSuccess] = useState("");

  // Load teacher profile, classes and students
  useEffect(() => {
    async function loadTeacherDashboard() {
      setClassesLoading(true);
      setStudentsLoading(true);
      setClassesError("");
      setStudentsError("");

      try {
        const access = await verifyUserAccess("Teacher");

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

        setAuthReady(true);

        const { user, profile } = access;

        setTeacherName(profile.full_name || "Teacher Name");
        setTeacherEmail(profile.email || user.email || "");
        setTeacherLanguage(normalizeLanguage(profile.preferred_language));

        if (!profile.school_id) {
          throw new Error("Your teacher profile is not linked to a school.");
        }

        setSchoolId(profile.school_id);
        setTeacherId(user.id);

        const { data: classes, error: classError } = await supabase
          .from("classes")
          .select("id, class_name, section")
          .eq("class_teacher_id", user.id)
          .eq("school_id", profile.school_id)
          .order("class_name", { ascending: true });

        if (classError) throw classError;

        const formattedClasses: TeacherClass[] = (classes || []).map(
          (item, index) => ({
            id: item.id,
            name: item.class_name,
            section: item.section || "A",
            color: ["blue", "green", "purple", "orange"][index % 4],
          })
        );

        setTeacherClasses(formattedClasses);

        if (formattedClasses.length > 0) {
          setLessonClass(formattedClasses[0].id);
          setMaterialClass(formattedClasses[0].id);
          setAssignmentClass(formattedClasses[0].id);
        }

        if (formattedClasses.length === 0) {
          setTeacherStudents([]);
          setStudentsError(
            "No classes are assigned to your account yet. Ask your School Admin to assign a class."
          );
          return;
        }

        const classIds = formattedClasses.map((item) => item.id);

        const { data: classStudentRows, error: studentAssignmentError } =
          await supabase
            .from("class_students")
            .select("student_id, class_id")
            .eq("school_id", profile.school_id)
            .in("class_id", classIds);

        if (studentAssignmentError) throw studentAssignmentError;

        const studentIds = [
          ...new Set((classStudentRows || []).map((item) => item.student_id)),
        ];

        if (studentIds.length === 0) {
          setTeacherStudents([]);
        } else {
          const { data: studentProfiles, error: studentError } =
            await supabase
              .from("profiles")
              .select("id, full_name, email, role")
              .in("id", studentIds)
              .eq("role", "Student");

          if (studentError) throw studentError;

          const studentMap = new Map(
            (studentProfiles || []).map((student) => [student.id, student])
          );

          const classMap = new Map(
            formattedClasses.map((item) => [item.id, item])
          );

          const liveStudents: TeacherStudent[] = (classStudentRows || [])
            .map((assignment) => {
              const student = studentMap.get(assignment.student_id);
              const assignedClass = classMap.get(assignment.class_id);

              if (!student || !assignedClass) return null;

             return {
  id: `${student.id}-${assignedClass.id}`,
  studentId: student.id,
  name: student.full_name || "Unnamed Student",
  email: student.email || "Email unavailable",
  classId: assignedClass.id,
  className: assignedClass.name,
  section: assignedClass.section,
};
            })
            .filter(
              (student): student is TeacherStudent => student !== null
            );

          setTeacherStudents(liveStudents);

          if (liveStudents.length > 0) {
            setPerformanceStudent(liveStudents[0].studentId);
            setRecordStudent(liveStudents[0].studentId);
          }
        }
      } catch (error: any) {
        console.error("Teacher dashboard loading error:", error);

        const message =
          error?.message || "Unable to load teacher dashboard data.";

        setClassesError(message);
        setStudentsError(message);
        setTeacherClasses([]);
        setTeacherStudents([]);
      } finally {
        setClassesLoading(false);
        setStudentsLoading(false);
      }
    }

    loadTeacherDashboard();
  }, []);

  // Load lesson subjects
  useEffect(() => {
    async function loadLessonSubjects() {
      if (!schoolId || !lessonClass) {
        setLessonSubjects([]);
        setLessonSubjectId("");
        return;
      }

      const selectedClass = teacherClasses.find(
        (item) => item.id === lessonClass
      );

      const classNumber = selectedClass?.name.match(/\d+/);

      if (!classNumber) return;

      setLessonSubjectsLoading(true);
      setLessonError("");

      try {
        const { data, error } = await supabase
          .from("subjects")
          .select("id, subject_name")
          .eq("school_id", schoolId)
          .eq("class_level", Number(classNumber[0]))
          .order("subject_name");

        if (error) throw error;

        setLessonSubjects(data || []);

        setLessonSubjectId((current) => {
          if (data?.some((subject) => subject.id === current)) return current;
          return data?.[0]?.id || "";
        });
      } catch (error: any) {
        console.error("Subject loading error:", error);
        setLessonSubjects([]);
        setLessonSubjectId("");
        setLessonError(error?.message || "Unable to load subjects.");
      } finally {
        setLessonSubjectsLoading(false);
      }
    }

    loadLessonSubjects();
  }, [schoolId, lessonClass, teacherClasses]);

  // Load saved lessons
  useEffect(() => {
    async function loadLessons() {
      if (!schoolId || !teacherId || teacherClasses.length === 0) {
        setLessons([]);
        return;
      }

      setLessonsLoading(true);
      setLessonError("");

      try {
        const classIds = teacherClasses.map((item) => item.id);

        const { data, error } = await supabase
          .from("lessons")
          .select(
            "id, school_id, class_id, subject_id, title, description, language, created_by"
          )
          .eq("school_id", schoolId)
          .eq("created_by", teacherId)
          .in("class_id", classIds)
          .order("created_at", { ascending: false });

        if (error) throw error;

        const subjectIds = [
          ...new Set(
            (data || [])
              .map((lesson) => lesson.subject_id)
              .filter((id): id is string => Boolean(id))
          ),
        ];

        let subjectMap = new Map<string, string>();

        if (subjectIds.length > 0) {
          const { data: subjects, error: subjectError } = await supabase
            .from("subjects")
            .select("id, subject_name")
            .in("id", subjectIds);

          if (subjectError) throw subjectError;

          subjectMap = new Map(
            (subjects || []).map((subject) => [
              subject.id,
              subject.subject_name,
            ])
          );
        }

        const classMap = new Map(
          teacherClasses.map((item) => [item.id, item])
        );

        const formattedLessons: TeacherLesson[] = (data || [])
          .map((lesson) => {
            const assignedClass = lesson.class_id
              ? classMap.get(lesson.class_id)
              : undefined;

            if (!assignedClass) return null;

            return {
              id: lesson.id,
              title: lesson.title,
              subjectId: lesson.subject_id || "",
              subject: lesson.subject_id
                ? subjectMap.get(lesson.subject_id) || "Unknown Subject"
                : "No Subject",
              classId: lesson.class_id,
              className: assignedClass.name,
              language: lesson.language,
              description: lesson.description || "",
            };
          })
          .filter((lesson): lesson is TeacherLesson => lesson !== null);

        setLessons(formattedLessons);
      } catch (error: any) {
        console.error("Lesson loading error:", error);
        setLessonError(error?.message || "Unable to load saved lessons.");
      } finally {
        setLessonsLoading(false);
      }
    }

    loadLessons();
  }, [schoolId, teacherId, teacherClasses]);

  // Load material subjects
  useEffect(() => {
    async function loadMaterialSubjects() {
      if (!schoolId || !materialClass) {
        setMaterialSubjects([]);
        setMaterialSubjectId("");
        return;
      }

      const selectedClass = teacherClasses.find(
        (item) => item.id === materialClass
      );

      const classNumber = selectedClass?.name.match(/\d+/);

      if (!classNumber) {
        setMaterialSubjects([]);
        setMaterialSubjectId("");
        return;
      }

      try {
        const { data, error } = await supabase
          .from("subjects")
          .select("id, subject_name")
          .eq("school_id", schoolId)
          .eq("class_level", Number(classNumber[0]))
          .order("subject_name");

        if (error) throw error;

        setMaterialSubjects(data || []);

        setMaterialSubjectId((current) => {
          if (data?.some((subject) => subject.id === current)) return current;
          return data?.[0]?.id || "";
        });
      } catch (error: any) {
        console.error("Material subject loading error:", error);
        setMaterialError(
          error?.message || "Unable to load material subjects."
        );
      }
    }

    loadMaterialSubjects();
  }, [schoolId, materialClass, teacherClasses]);

  // Load saved learning materials
  useEffect(() => {
    async function loadMaterials() {
      if (!schoolId || teacherClasses.length === 0) {
        setMaterials([]);
        return;
      }

      setMaterialsLoading(true);
      setMaterialError("");

      try {
        const classIds = teacherClasses.map((item) => item.id);

        const { data, error } = await supabase
          .from("learning_materials")
          .select(
            "id, school_id, class_id, subject_id, title, description, material_type, file_path, language, uploaded_by"
          )
          .eq("school_id", schoolId)
          .in("class_id", classIds)
          .order("created_at", { ascending: false });

        if (error) throw error;

        const subjectIds = [
          ...new Set(
            (data || [])
              .map((item) => item.subject_id)
              .filter((id): id is string => Boolean(id))
          ),
        ];

        let subjectMap = new Map<string, string>();

        if (subjectIds.length > 0) {
          const { data: subjects, error: subjectError } = await supabase
            .from("subjects")
            .select("id, subject_name")
            .in("id", subjectIds);

          if (subjectError) throw subjectError;

          subjectMap = new Map(
            (subjects || []).map((item) => [item.id, item.subject_name])
          );
        }

        const classMap = new Map(
          teacherClasses.map((item) => [item.id, item])
        );

        const formattedMaterials: TeacherMaterial[] = (data || [])
          .map((item) => {
            const assignedClass = item.class_id
              ? classMap.get(item.class_id)
              : undefined;

            if (!assignedClass) return null;

            return {
              id: item.id,
              title: item.title,
              type: item.material_type,
              subjectId: item.subject_id || "",
              subject: item.subject_id
                ? subjectMap.get(item.subject_id) || "Unknown Subject"
                : "No Subject",
              classId: item.class_id || "",
              className: assignedClass.name,
              language: item.language,
              filePath: item.file_path,
              description: item.description || "",
            };
          })
          .filter((item): item is TeacherMaterial => item !== null);

        setMaterials(formattedMaterials);
      } catch (error: any) {
        console.error("Learning materials loading error:", error);
        setMaterialError(
          error?.message || "Unable to load learning materials."
        );
      } finally {
        setMaterialsLoading(false);
      }
    }

    loadMaterials();
  }, [schoolId, teacherClasses]);

  // Load assignment subjects
  useEffect(() => {
    async function loadAssignmentSubjects() {
      if (!schoolId || !assignmentClass) {
        setAssignmentSubjects([]);
        setAssignmentSubject("");
        return;
      }

      const selectedClass = teacherClasses.find(
        (item) => item.id === assignmentClass
      );

      const classNumber = selectedClass?.name.match(/\d+/);

      if (!classNumber) {
        setAssignmentSubjects([]);
        setAssignmentSubject("");
        return;
      }

      try {
        const { data, error } = await supabase
          .from("subjects")
          .select("id, subject_name")
          .eq("school_id", schoolId)
          .eq("class_level", Number(classNumber[0]))
          .order("subject_name");

        if (error) throw error;

        setAssignmentSubjects(data || []);

        setAssignmentSubject((current) => {
          if (data?.some((subject) => subject.id === current)) {
            return current;
          }

          return data?.[0]?.id || "";
        });
      } catch (error: any) {
        console.error("Assignment subject loading error:", error);
        setAssignmentError(
          error?.message || "Unable to load assignment subjects."
        );
      }
    }

    loadAssignmentSubjects();
  }, [schoolId, assignmentClass, teacherClasses]);

  // Load saved assignments from Supabase
  useEffect(() => {
    async function loadAssignments() {
      if (!schoolId || !teacherId || teacherClasses.length === 0) {
        setAssignments([]);
        setAssignmentsLoading(false);
        return;
      }

      setAssignmentsLoading(true);
      setAssignmentError("");

      try {
        const classIds = teacherClasses.map((item) => item.id);

        const { data, error } = await supabase
          .from("assignments")
          .select(
            "id, school_id, class_id, subject_id, title, description, due_date, max_marks, created_by, created_at"
          )
          .eq("school_id", schoolId)
          .eq("created_by", teacherId)
          .in("class_id", classIds)
          .order("created_at", { ascending: false });

        if (error) {
          console.error("SUPABASE ASSIGNMENT QUERY ERROR", {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          });

          throw error;
        }

        const subjectIds = [
          ...new Set(
            (data || [])
              .map((item) => item.subject_id)
              .filter((id): id is string => Boolean(id))
          ),
        ];

        let subjectMap = new Map<string, string>();

        if (subjectIds.length > 0) {
          const { data: subjects, error: subjectError } = await supabase
            .from("subjects")
            .select("id, subject_name")
            .in("id", subjectIds);

          if (subjectError) throw subjectError;

          subjectMap = new Map(
            (subjects || []).map((item) => [item.id, item.subject_name])
          );
        }

        const classMap = new Map(
          teacherClasses.map((item) => [item.id, item])
        );

        const formattedAssignments: TeacherAssignment[] = (data || [])
          .map((item) => {
            const assignedClass = item.class_id
              ? classMap.get(item.class_id)
              : undefined;

            if (!assignedClass) return null;

            return {
              id: item.id,
              title: item.title,
              description: item.description || "",
              className: `${assignedClass.name} - Section ${assignedClass.section}`,
              classId: item.class_id,
              subject: item.subject_id
                ? subjectMap.get(item.subject_id) || "Unknown Subject"
                : "No Subject",
              subjectId: item.subject_id || "",
              dueDate: item.due_date,
              maxMarks: Number(item.max_marks),
            };
          })
          .filter((item): item is TeacherAssignment => item !== null);

        setAssignments(formattedAssignments);
        setAssignmentError("");
      } catch (error: any) {
        const message =
          error?.message ||
          error?.details ||
          error?.hint ||
          "Unknown Supabase error.";

        const code = error?.code || "No error code";
        const details = error?.details || "No additional details";
        const hint = error?.hint || "No additional hint";

        const readableError =
          `Assignment loading failed: ${message}\n` +
          `Code: ${code}\n` +
          `Details: ${details}\n` +
          `Hint: ${hint}`;

        console.error(readableError);

        setAssignments([]);
        setAssignmentError(readableError);
      } finally {
        setAssignmentsLoading(false);
      }
    }

    loadAssignments();
  }, [schoolId, teacherId, teacherClasses]);

  // Set today's date
  useEffect(() => {
    setRecordDate(new Date().toISOString().split("T")[0]);
  }, []);

  // Filter students
  const filteredStudents = teacherStudents.filter((student) => {
    const search = studentSearch.toLowerCase();

    return (
      (student.name.toLowerCase().includes(search) ||
        student.email.toLowerCase().includes(search)) &&
      (studentClassFilter === "All Classes" ||
        student.classId === studentClassFilter)
    );
  });

  // Load student submissions for the teacher's assigned classes
  useEffect(() => {
    async function loadTeacherSubmissions() {
      if (assignments.length === 0 || teacherStudents.length === 0) {
        setTeacherSubmissions([]);
        return;
      }

      setSubmissionsLoading(true);
      setSubmissionsError("");

      try {
        const assignmentIds = assignments.map((item) => item.id);

        const { data, error } = await supabase
          .from("assignment_submissions")
          .select(
            "id, assignment_id, student_id, submission_text, status, submitted_at, marks_obtained, feedback, reviewed_at"
          )
          .in("assignment_id", assignmentIds)
          .order("submitted_at", { ascending: false });

        if (error) throw error;

        const assignmentMap = new Map(
          assignments.map((item) => [item.id, item])
        );

        const formattedSubmissions: TeacherSubmission[] = (data || [])
          .map((row) => {
            const assignment = assignmentMap.get(row.assignment_id);

            const student = teacherStudents.find((item) =>
              item.id.startsWith(`${row.student_id}-`)
            );

            if (!assignment || !student) return null;

            return {
              id: row.id,
              assignmentId: row.assignment_id,
              studentId: row.student_id,
              studentName: student.name,
              submissionText: row.submission_text || "",
              status: row.status,
              submittedAt: row.submitted_at || "",
              marksObtained: row.marks_obtained,
              feedback: row.feedback,
              reviewedAt: row.reviewed_at,
              assignmentTitle: assignment.title,
              maxMarks: assignment.maxMarks,
            };
          })
          .filter(
            (item): item is TeacherSubmission => item !== null
          );

        setTeacherSubmissions(formattedSubmissions);
      } catch (error: any) {
        console.error("Teacher submissions loading error:", error);

        setSubmissionsError(
          error?.message || "Unable to load student submissions."
        );
      } finally {
        setSubmissionsLoading(false);
      }
    }

    loadTeacherSubmissions();
  }, [assignments, teacherStudents]);


  function resolveMaterialFileType(file: File): {
    contentType: "application/pdf" | "video/mp4" | "video/webm";
    kind: "PDF" | "Video";
  } | null {
    const mime = (file.type || "").toLowerCase().trim();
    const fileName = file.name.toLowerCase().trim();

    if (mime === "application/pdf") {
      return { contentType: "application/pdf", kind: "PDF" };
    }
    if (mime === "video/mp4") {
      return { contentType: "video/mp4", kind: "Video" };
    }
    if (mime === "video/webm") {
      return { contentType: "video/webm", kind: "Video" };
    }

    // Fallback to file extension when MIME type is unavailable or generic.
    if (!mime || mime === "application/octet-stream" || mime === "application/x-pdf") {
      if (fileName.endsWith(".pdf")) {
        return { contentType: "application/pdf", kind: "PDF" };
      }
      if (fileName.endsWith(".mp4")) {
        return { contentType: "video/mp4", kind: "Video" };
      }
      if (fileName.endsWith(".webm")) {
        return { contentType: "video/webm", kind: "Video" };
      }
    }

    return null;
  }

  // Upload learning material
  async function uploadLearningMaterial(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setMaterialError("");
    setMaterialSuccess("");

    if (teacherClasses.length === 0) {
      setMaterialError(
        t(
          "No classes are assigned to your account yet.",
          "ನಿಮ್ಮ ಖಾತೆಗೆ ಇನ್ನೂ ಯಾವುದೇ ತರಗತಿಗಳನ್ನು ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ."
        )
      );
      return;
    }

    if (!materialTitle.trim()) {
      setMaterialError(
        t("Please enter a material title.", "ದಯವಿಟ್ಟು ಸಾಮಗ್ರಿಯ ಶೀರ್ಷಿಕೆಯನ್ನು ನಮೂದಿಸಿ.")
      );
      return;
    }

    if (!materialClass) {
      setMaterialError(
        t("Please select a class.", "ದಯವಿಟ್ಟು ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.")
      );
      return;
    }

    if (materialSubjects.length > 0 && !materialSubjectId) {
      setMaterialError(
        t("Please select a subject.", "ದಯವಿಟ್ಟು ವಿಷಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.")
      );
      return;
    }

    if (!materialFile) {
      setMaterialError(
        t(
          "Please select a PDF, MP4, or WebM file to upload.",
          "ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ದಯವಿಟ್ಟು PDF, MP4, ಅಥವಾ WebM ಫೈಲ್ ಅನ್ನು ಆಯ್ಕೆಮಾಡಿ."
        )
      );
      return;
    }

    if (!schoolId || !teacherId) {
      setMaterialError(
        t(
          "Teacher profile information is missing.",
          "ಶಿಕ್ಷಕರ ಪ್ರೊಫೈಲ್ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ."
        )
      );
      return;
    }

    const file = materialFile;
    const resolvedFile = resolveMaterialFileType(file);

    if (!resolvedFile) {
      setMaterialError(
        t(
          "Only PDF, MP4, and WebM files are supported.",
          "PDF, MP4, ಮತ್ತು WebM ಫೈಲ್‌ಗಳು ಮಾತ್ರ ಬೆಂಬಲಿತವಾಗಿವೆ."
        )
      );
      return;
    }

    if (file.size === 0) {
      setMaterialError(
        t("The selected file is empty.", "ಆಯ್ಕೆಮಾಡಿದ ಫೈಲ್ ಖಾಲಿಯಾಗಿದೆ.")
      );
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setMaterialError(
        t(
          "File size must not exceed 50 MB.",
          "ಫೈಲ್ ಗಾತ್ರವು 50 MB ಗಿಂತ ಹೆಚ್ಚಿರಬಾರದು."
        )
      );
      return;
    }

    const selectedClass = teacherClasses.find(
      (item) => item.id === materialClass
    );

    if (!selectedClass) {
      setMaterialError(
        t("Please select a valid class.", "ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.")
      );
      return;
    }

    const selectedSubject = materialSubjectId
      ? materialSubjects.find((item) => item.id === materialSubjectId)
      : undefined;

    if (materialSubjectId && !selectedSubject) {
      setMaterialError(
        t("Please select a valid subject.", "ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ವಿಷಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.")
      );
      return;
    }

    setMaterialUploading(true);

    let uploadedFilePath = "";

    try {
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

      const filePath =
        `${schoolId}/${materialClass}/${teacherId}/` +
        `${Date.now()}-${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("learning-materials")
        .upload(filePath, file, {
          cacheControl: "3600",
          contentType: resolvedFile.contentType,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      uploadedFilePath = filePath;

      const { data: savedMaterial, error: insertError } = await supabase
        .from("learning_materials")
        .insert([
          {
            school_id: schoolId,
            class_id: materialClass,
            subject_id: selectedSubject ? selectedSubject.id : null,
            title: materialTitle.trim(),
            description: materialDescription.trim() || null,
            material_type: resolvedFile.kind,
            file_path: filePath,
            language: materialLanguage,
            uploaded_by: teacherId,
          },
        ])
        .select()
        .single();

      if (insertError) throw insertError;

      setMaterials((current) => [
        {
          id: savedMaterial.id,
          title: savedMaterial.title,
          type: savedMaterial.material_type,
          subject: selectedSubject ? selectedSubject.subject_name : "No Subject",
          subjectId: selectedSubject ? selectedSubject.id : "",
          className: selectedClass.name,
          classId: materialClass,
          language: savedMaterial.language,
          filePath: savedMaterial.file_path,
          description: savedMaterial.description || "",
        },
        ...current,
      ]);

      setMaterialTitle("");
      setMaterialDescription("");
      setMaterialFile(null);

      const fileInput = document.getElementById(
        "learning-material-file"
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";

      setMaterialSuccess(
        t(
          "Learning material uploaded successfully!",
          "ಕಲಿಕಾ ಸಾಮಗ್ರಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಲಾಗಿದೆ!"
        )
      );
    } catch (error: any) {
      console.error("Material upload error:", error);

      if (uploadedFilePath) {
        const { error: cleanupError } = await supabase.storage
          .from("learning-materials")
          .remove([uploadedFilePath]);

        if (cleanupError) {
          console.error("Uploaded file cleanup error:", cleanupError);
        }
      }

      setMaterialError(error?.message || "Unable to upload material.");
    } finally {
      setMaterialUploading(false);
    }
  }

  // Open a private learning material
  async function openLearningMaterial(material: TeacherMaterial) {
    setMaterialError("");

    try {
      const { data, error } = await supabase.storage
        .from("learning-materials")
        .createSignedUrl(material.filePath, 3600);

      if (error) throw error;

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (error: any) {
      console.error("Material access error:", error);
      setMaterialError(error?.message || "Unable to open this material.");
    }
  }

  // Delete a learning material
  async function deleteLearningMaterial(material: TeacherMaterial) {
    const confirmed = window.confirm(
      t(
        "Are you sure you want to delete this learning material?",
        "ಈ ಕಲಿಕಾ ಸಾಮಗ್ರಿಯನ್ನು ಅಳಿಸಲು ನೀವು ಖಚಿತವಾಗಿದ್ದೀರಾ?"
      )
    );

    if (!confirmed) return;

    setMaterialError("");
    setMaterialSuccess("");
    setMaterialDeletingId(material.id);

    try {
      const { error: deleteError } = await supabase
        .from("learning_materials")
        .delete()
        .eq("id", material.id)
        .eq("school_id", schoolId)
        .eq("uploaded_by", teacherId);

      if (deleteError) throw deleteError;

      setMaterials((current) =>
        current.filter((item) => item.id !== material.id)
      );

      const { error: storageError } = await supabase.storage
        .from("learning-materials")
        .remove([material.filePath]);

      if (storageError) {
        console.error("Storage file cleanup error:", storageError);
        setMaterialSuccess(
          t(
            "Material record deleted. The stored file could not be removed.",
            "ಸಾಮಗ್ರಿ ದಾಖಲೆಯನ್ನು ಅಳಿಸಲಾಗಿದೆ. ಸಂಗ್ರಹಿಸಿದ ಫೈಲ್ ಅನ್ನು ತೆಗೆದುಹಾಕಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
          )
        );
      } else {
        setMaterialSuccess(
          t(
            "Learning material deleted successfully.",
            "ಕಲಿಕಾ ಸಾಮಗ್ರಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಅಳಿಸಲಾಗಿದೆ."
          )
        );
      }
    } catch (error: any) {
      console.error("Material deletion error:", error);
      setMaterialError(error?.message || "Unable to delete material.");
    } finally {
      setMaterialDeletingId(null);
    }
  }

  // Create assignment in Supabase with detailed validation
  
async function createAssignment(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();

  setAssignmentError("");
  setAssignmentSuccess("");

  const maximumMarks = Number(assignmentMarks);

  if (
    !assignmentTitle.trim() ||
    !assignmentClass ||
    !assignmentSubject ||
    !assignmentDueDate ||
    !Number.isFinite(maximumMarks) ||
    maximumMarks <= 0
  ) {
    setAssignmentError(
      t(
        "Please complete all required fields.",
        "ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಅಗತ್ಯ ಕ್ಷೇತ್ರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ."
      )
    );
    return;
  }

  setAssignmentSaving(true);

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
      throw new Error("Your session has expired. Please log in again.");
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, school_id, role, is_active")
      .eq("id", user.id)
      .single();

    if (profileError) throw profileError;

    if (String(profile.role || "").trim().toLowerCase() !== "teacher") {
      throw new Error("Only teacher accounts can create assignments.");
    }

    if (profile.is_active === false) {
      throw new Error("Your teacher account is inactive.");
    }

    if (!profile.school_id) {
      throw new Error("Your teacher profile is not linked to a school.");
    }

    const { data: selectedClassData, error: classError } = await supabase
      .from("classes")
      .select("id, school_id, class_name, section, class_teacher_id")
      .eq("id", assignmentClass)
      .eq("school_id", profile.school_id)
      .eq("class_teacher_id", user.id)
      .single();

    if (classError) {
      throw new Error(`Class verification failed: ${classError.message}`);
    }

    if (!selectedClassData) {
      throw new Error(
        "The selected class is not assigned to your teacher account."
      );
    }

    const { data: selectedSubjectData, error: subjectError } =
      await supabase
        .from("subjects")
        .select("id, school_id, subject_name, class_level")
        .eq("id", assignmentSubject)
        .eq("school_id", profile.school_id)
        .single();

    if (subjectError) {
      throw new Error(
        `Subject verification failed: ${subjectError.message}`
      );
    }

    if (!selectedSubjectData) {
      throw new Error("The selected subject does not belong to your school.");
    }

    const classNumber = selectedClassData.class_name.match(/\d+/);

    if (
      classNumber &&
      Number(classNumber[0]) !== Number(selectedSubjectData.class_level)
    ) {
      throw new Error(
        "The selected subject does not match the selected class level."
      );
    }

    const assignmentPayload = {
      school_id: profile.school_id,
      class_id: selectedClassData.id,
      subject_id: selectedSubjectData.id,
      title: assignmentTitle.trim(),
      description: assignmentDescription.trim() || null,
      due_date: new Date(
        `${assignmentDueDate}T23:59:00`
      ).toISOString(),
      max_marks: maximumMarks,
      created_by: user.id,
    };

    if (user.id !== teacherId) {
      throw new Error(
        t(
          "The authenticated user does not match the teacher profile loaded on this page. Refresh and log in again.",
          "ದೃಢೀಕರಿಸಿದ ಬಳಕೆದಾರರು ಈ ಪುಟದಲ್ಲಿ ಲೋಡ್ ಮಾಡಲಾದ ಶಿಕ್ಷಕರ ಪ್ರೊಫೈಲ್‌ಗೆ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ. ಪುಟವನ್ನು ರಿಫ್ರೆಶ್ ಮಾಡಿ ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ."
        )
      );
    }

    const { data: savedAssignment, error: insertError } = await supabase
      .from("assignments")
      .insert([assignmentPayload])
      .select()
      .single();

    if (insertError) {
      const errorMessage = [
        `Message: ${insertError.message}`,
        `Code: ${insertError.code}`,
        `Details: ${insertError.details}`,
        `Hint: ${insertError.hint}`,
      ].join("\n");

      console.error("SUPABASE INSERT ERROR:", errorMessage);
      setAssignmentError(errorMessage);
      return;
    }

    if (!savedAssignment) {
      throw new Error("Assignment was not returned after saving.");
    }

    setAssignments((current) => [
      {
        id: savedAssignment.id,
        title: savedAssignment.title,
        description: savedAssignment.description || "",
        className: `${selectedClassData.class_name} - Section ${
          selectedClassData.section || "A"
        }`,
        classId: selectedClassData.id,
        subject: selectedSubjectData.subject_name,
        subjectId: selectedSubjectData.id,
        dueDate: savedAssignment.due_date,
        maxMarks: Number(savedAssignment.max_marks),
      },
      ...current,
    ]);

    setAssignmentTitle("");
    setAssignmentDescription("");
    setAssignmentDueDate("");
    setAssignmentMarks("20");

    setAssignmentSuccess(
      t(
        "Assignment created and saved successfully!",
        "ಕಾರ್ಯವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ರಚಿಸಲಾಗಿದೆ ಮತ್ತು ಉಳಿಸಲಾಗಿದೆ!"
      )
    );
  } catch (error: any) {
    console.error("ASSIGNMENT CREATION ERROR", {
      message: error?.message,
      code: error?.code,
      details: error?.details,
      hint: error?.hint,
      error,
    });

    const message =
      error?.message ||
      error?.details ||
      "Unable to create assignment. Check the browser console for details.";

    setAssignmentError(
      `${message}${error?.code ? ` (Code: ${error.code})` : ""}`
    );
  } finally {
    setAssignmentSaving(false);
  }
}

useEffect(() => {
  async function loadDailyRecords() {
    if (!schoolId || teacherStudents.length === 0) {
      setDailyRecords([]);
      setDailyRecordsLoading(false);
      return;
    }

    setDailyRecordsLoading(true);
    setDailyRecordError("");

    try {
      const studentIds = [
        ...new Set(teacherStudents.map((student) => student.studentId)),
      ];

      // Fetch daily learning activities
      const { data: records, error: recordsError } = await supabase
        .from("daily_records")
        .select("id, student_id, record_date, activity, remarks")
        .eq("school_id", schoolId)
        .in("student_id", studentIds)
        .order("record_date", { ascending: false });

      if (recordsError) throw recordsError;

      // Fetch attendance
      const { data: attendance, error: attendanceError } = await supabase
        .from("attendance")
        .select("student_id, attendance_date, status")
        .eq("school_id", schoolId)
        .in("student_id", studentIds);

      if (attendanceError) throw attendanceError;

      // Combine activities and attendance for the existing UI
      const formattedRecords = (records || []).map((record, index) => {
        const student = teacherStudents.find(
          (item) => item.studentId === record.student_id
        );

        const attendanceRecord = (attendance || []).find(
          (item) =>
            item.student_id === record.student_id &&
            item.attendance_date === record.record_date
        );

        return {
          id: index + 1,
          studentId: record.student_id,
          student: student?.name || "Unknown Student",
          date: record.record_date,
          attendance: attendanceRecord?.status || "Not recorded",
          activity: record.activity,
          remarks: record.remarks || "",
        };
      });

      setDailyRecords(formattedRecords);
    } catch (error) {
      console.error("DAILY RECORD LOADING ERROR:", error);

      setDailyRecordError(
        error instanceof Error
          ? error.message
          : "Unable to load daily records."
      );
    } finally {
      setDailyRecordsLoading(false);
    }
  }

  loadDailyRecords();
}, [schoolId, teacherStudents]);
async function saveDailyRecord(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  setDailyRecordError("");
  setDailyRecordSuccess("");

  if (!recordStudent || !recordActivity.trim() || !recordDate) {
    setDailyRecordError(
      t(
        "Please complete all required fields.",
        "ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಅಗತ್ಯ ಕ್ಷೇತ್ರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ."
      )
    );
    return;
  }

  const selectedStudent = teacherStudents.find(
    (student) => student.studentId === recordStudent
  );

  if (!selectedStudent) {
    setDailyRecordError(
      t(
        "Please select a valid student.",
        "ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ವಿದ್ಯಾರ್ಥಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ."
      )
    );
    return;
  }

  if (!schoolId || !teacherId) {
    setDailyRecordError(
      t(
        "Teacher or school information is unavailable.",
        "ಶಿಕ್ಷಕರು ಅಥವಾ ಶಾಲೆಯ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ."
      )
    );
    return;
  }

  setDailyRecordSaving(true);

  try {
    // 1. Save or update attendance
    const { error: attendanceError } = await supabase
      .from("attendance")
      .upsert(
        {
          school_id: schoolId,
          student_id: selectedStudent.studentId,
          class_id: selectedStudent.classId,
          attendance_date: recordDate,
          status: recordAttendance,
          remarks: recordRemarks.trim() || null,
          recorded_by: teacherId,
        },
        {
          onConflict: "student_id,attendance_date",
        }
      );

    if (attendanceError) throw attendanceError;

    // 2. Save daily learning activity
    const { error: activityError } = await supabase
      .from("daily_records")
      .insert({
        school_id: schoolId,
        student_id: selectedStudent.studentId,
        recorded_by: teacherId,
        record_date: recordDate,
        activity: recordActivity.trim(),
        remarks: recordRemarks.trim() || null,
      });

    if (activityError) {
      throw new Error(
        "Attendance was saved, but the daily activity could not be saved: " +
          activityError.message
      );
    }

    // 3. Update the existing dashboard display
    setDailyRecords((current) => [
      {
        id: Date.now(),
        studentId: selectedStudent.studentId,
        student: selectedStudent.name,
        date: recordDate,
        attendance: recordAttendance,
        activity: recordActivity.trim(),
        remarks: recordRemarks.trim(),
      },
      ...current,
    ]);

    setRecordActivity("");
    setRecordRemarks("");

    setDailyRecordSuccess(
      t(
        "Daily record and attendance saved successfully!",
        "ದೈನಂದಿನ ದಾಖಲೆ ಮತ್ತು ಹಾಜರಾತಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ!"
      )
    );
  } catch (error) {
    console.error("DAILY RECORD SAVE ERROR:", error);

    setDailyRecordError(
      error instanceof Error ? error.message : "Unable to save daily record."
    );
  } finally {
    setDailyRecordSaving(false);
  }
}

async function saveSubmissionReview() {
  if (!reviewingSubmission) return;

  const marks = Number(reviewMarks);

  if (
    reviewMarks.trim() === "" ||
    !Number.isInteger(marks) ||
    marks < 0 ||
    marks > reviewingSubmission.maxMarks
  ) {
    setSubmissionsError(
      t(
        `Enter whole-number marks between 0 and ${reviewingSubmission.maxMarks}.`,
        `0 ಮತ್ತು ${reviewingSubmission.maxMarks} ನಡುವಿನ ಪೂರ್ಣಾಂಕ ಅಂಕಗಳನ್ನು ನಮೂದಿಸಿ.`
      )
    );
    return;
  }

  setReviewSaving(true);
  setSubmissionsError("");
  setReviewSuccess("");

  try {
    const { data, error } = await supabase
      .from("assignment_submissions")
      .update({
        marks_obtained: marks,
        feedback: reviewFeedback.trim() || null,
        status: "Reviewed",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", reviewingSubmission.id)
      .select("id, marks_obtained, feedback, status, reviewed_at")
      .single();

    if (error) throw error;

    setTeacherSubmissions((current) =>
      current.map((submission) =>
        submission.id === data.id
          ? {
              ...submission,
              marksObtained: data.marks_obtained,
              feedback: data.feedback,
              status: data.status,
              reviewedAt: data.reviewed_at,
            }
          : submission
      )
    );

    setReviewSuccess(
      t(
        "Marks and feedback saved successfully.",
        "ಅಂಕಗಳು ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ."
      )
    );
    setReviewingSubmission(null);
    setReviewMarks("");
    setReviewFeedback("");
  } catch (error: any) {
    console.error("Submission review error:", error);
    setSubmissionsError(
      error?.message || "Unable to save submission review."
    );
  } finally {
    setReviewSaving(false);
  }
}


  if (!authReady) {
    return (
      <main className="teacher-dashboard">
        <section className="teacher-main">
          <h2>
            {t(
              "Loading Teacher Dashboard...",
              "ಶಿಕ್ಷಕರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ..."
            )}
          </h2>
        </section>
      </main>
    );
  }

  return (
    <main className="teacher-dashboard">
      <aside className="teacher-sidebar">
        <div className="teacher-brand">
          <h2>PRAGATHI</h2>
          <span>{t("TEACHER PORTAL", "ಶಿಕ್ಷಕರ ಪೋರ್ಟಲ್")}</span>
        </div>

        <div className="teacher-profile">
          <div className="teacher-avatar">
            {teacherName.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{teacherName}</strong>
            <span>{t("Teacher Account", "ಶಿಕ್ಷಕರ ಖಾತೆ")}</span>
          </div>
        </div>

        <nav className="teacher-menu">
          {TEACHER_MENU_ITEMS.map((item) => (
            <button
              key={item.id}
              className={active === item.id ? "active" : ""}
              onClick={() => setActive(item.id)}
            >
              <span>{item.icon}</span>
              {teacherLanguage === "Kannada" ? item.kn : item.en}
            </button>
          ))}
        </nav>

        <div className="teacher-sidebar-footer">
          <p>{t("LEARN · EXPLORE · GROW", "ಕಲಿಯಿರಿ · ಅನ್ವೇಷಿಸಿ · ಬೆಳೆಯಿರಿ")}</p>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              router.replace("/login");
            }}
          >
            ↪ {t("Sign Out", "ಸೈನ್ ಔಟ್")}
          </button>
        </div>
      </aside>

      <section className="teacher-main">
        <header className="teacher-header">
          <div>
            <span>{t("PRAGATHI / TEACHER", "PRAGATHI / ಶಿಕ್ಷಕರು")}</span>
            <h1>{getMenuLabel(active)}</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <LanguageSelector
              value={teacherLanguage}
              disabled={teacherLanguageSaving}
              onChange={handleLanguageChange}
              variant="light"
              ariaLabel={t("Select language", "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
            />
            <div className="teacher-header-avatar">
              {teacherName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {active === "Overview" ? (
          <section className="teacher-content">
            <div className="teacher-welcome">
              <span>{t("TEACHER DASHBOARD", "ಶಿಕ್ಷಕರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್")}</span>
              <h2>
                {t(`Welcome, ${teacherName}! 👋`, `ಸ್ವಾಗತ, ${teacherName}! 👋`)}
              </h2>
              <p>
                {t(
                  "Manage your classroom and support every student's learning journey.",
                  "ನಿಮ್ಮ ತರಗತಿಯನ್ನು ನಿರ್ವಹಿಸಿ ಮತ್ತು ಪ್ರತಿಯೊಬ್ಬ ವಿದ್ಯಾರ್ಥಿಯ ಕಲಿಕಾ ಪಯಣಕ್ಕೆ ಬೆಂಬಲ ನೀಡಿ."
                )}
              </p>
            </div>

            <div className="teacher-stats">
              <article>
                <span>👨‍🎓</span>
                <strong>{studentsLoading ? "..." : teacherStudents.length}</strong>
                <p>{t("Assigned Students", "ನಿಯೋಜಿತ ವಿದ್ಯಾರ್ಥಿಗಳು")}</p>
              </article>

              <article>
                <span>🏫</span>
                <strong>{classesLoading ? "..." : teacherClasses.length}</strong>
                <p>{t("My Assigned Classes", "ನನ್ನ ನಿಯೋಜಿತ ತರಗತಿಗಳು")}</p>
              </article>

              <article>
                <span>📚</span>
                <strong>{lessons.length}</strong>
                <p>{t("Lessons Created", "ರಚಿಸಿದ ಪಾಠಗಳು")}</p>
              </article>

              <article>
                <span>📝</span>
                <strong>{assignments.length}</strong>
                <p>{t("Assignments Created", "ರಚಿಸಿದ ಕಾರ್ಯಗಳು")}</p>
              </article>
            </div>

            <div className="teacher-overview-card">
              <h2>{t("Quick Actions", "ತ್ವರಿತ ಕ್ರಿಯೆಗಳು")}</h2>
              <div className="teacher-quick-actions">
                <button onClick={() => setActive("Manage Lessons")}>
                  📚 {t("Create Lesson", "ಪಾಠ ರಚಿಸಿ")}
                </button>
                <button onClick={() => setActive("Tests & Assignments")}>
                  📝 {t("Create Assignment", "ಕಾರ್ಯ ರಚಿಸಿ")}
                </button>
                <button onClick={() => setActive("My Students")}>
                  👨‍🎓 {t("View Students", "ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ನೋಡಿ")}
                </button>
                <button onClick={() => setActive("Student Performance")}>
                  📊 {t("View Performance", "ಸಾಧನೆ ನೋಡಿ")}
                </button>
              </div>
            </div>
          </section>
        ) : active === "My Classes" ? (
          <section className="teacher-classes-page">
            <div className="teacher-section-heading">
              <span>{t("CLASSROOM MANAGEMENT", "ತರಗತಿ ನಿರ್ವಹಣೆ")}</span>
              <h2>{t("My Classes", "ನನ್ನ ತರಗತಿಗಳು")}</h2>
              <p>
                {t(
                  "View the classrooms assigned to your teacher account.",
                  "ನಿಮ್ಮ ಶಿಕ್ಷಕರ ಖಾತೆಗೆ ನಿಯೋಜಿಸಲಾದ ತರಗತಿಗಳನ್ನು ವೀಕ್ಷಿಸಿ."
                )}
              </p>
            </div>

            {classesLoading ? (
              <div className="teacher-placeholder">
                <h2>{t("Loading your classes...", "ನಿಮ್ಮ ತರಗತಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...")}</h2>
                <p>
                  {t(
                    "Please wait while we retrieve your assigned classes.",
                    "ನಿಮ್ಮ ನಿಯೋಜಿತ ತರಗತಿಗಳನ್ನು ಪಡೆಯುವವರೆಗೆ ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಿಸಿ."
                  )}
                </p>
              </div>
            ) : classesError && teacherClasses.length === 0 ? (
              <div className="teacher-placeholder">
                <span>🏫</span>
                <h2>{t("No Classes to Display", "ತೋರಿಸಲು ಯಾವುದೇ ತರಗತಿಗಳಿಲ್ಲ")}</h2>
                <p>{classesError}</p>
              </div>
            ) : (
              <>
                <div className="teacher-class-summary">
                  <article>
                    <strong>{teacherClasses.length}</strong>
                    <span>{t("Assigned Classes", "ನಿಯೋಜಿತ ತರಗತಿಗಳು")}</span>
                  </article>
                  <article>
                    <strong>
                      {new Set(teacherStudents.map((s) => s.studentId)).size}
                    </strong>
                    <span>{t("Student Count", "ವಿದ್ಯಾರ್ಥಿಗಳ ಸಂಖ್ಯೆ")}</span>
                  </article>
                  <article>
                    <strong>
                      {new Set(teacherClasses.map((item) => item.name)).size}
                    </strong>
                    <span>{t("Grade Levels", "ತರಗತಿ ಹಂತಗಳು")}</span>
                  </article>
                </div>

                <div className="teacher-class-grid">
                  {teacherClasses.map((classItem) => (
                    <article
                      className={`teacher-class-card ${classItem.color}`}
                      key={classItem.id}
                    >
                      <div className="teacher-class-top">
                        <span>🏫</span>
                        <small>
                          {t("SECTION", "ವಿಭಾಗ")} {classItem.section}
                        </small>
                      </div>

                      <h2>{classItem.name}</h2>
                      <p>{t("Primary School", "ಪ್ರಾಥಮಿಕ ಶಾಲೆ")}</p>

                      <div className="teacher-class-students">
                        <strong>
                          👨‍🎓{" "}
                          {
                            teacherStudents.filter(
                              (student) => student.classId === classItem.id
                            ).length
                          }
                        </strong>
                        <span>{t("Assigned Students", "ನಿಯೋಜಿತ ವಿದ್ಯಾರ್ಥಿಗಳು")}</span>
                      </div>

                      <div className="teacher-class-subjects">
                        <strong>{t("Content", "ಪಠ್ಯ")}</strong>
                        <div>
                          <span>
                            {lessons.filter((l) => l.classId === classItem.id).length}{" "}
                            {t("lessons", "ಪಾಠಗಳು")} ·{" "}
                            {assignments.filter((a) => a.classId === classItem.id).length}{" "}
                            {t("assignments", "ಕಾರ್ಯಗಳು")}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setStudentClassFilter(classItem.id);
                          setActive("My Students");
                        }}
                      >
                        {t("View Students →", "ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ನೋಡಿ →")}
                      </button>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        ) : active === "My Students" ? (
          <section className="teacher-students-page">
            <div className="teacher-section-heading">
              <span>{t("STUDENT MANAGEMENT", "ವಿದ್ಯಾರ್ಥಿ ನಿರ್ವಹಣೆ")}</span>
              <h2>{t("My Students", "ನನ್ನ ವಿದ್ಯಾರ್ಥಿಗಳು")}</h2>
              <p>
                {t(
                  "View students assigned to your classrooms.",
                  "ನಿಮ್ಮ ತರಗತಿಗಳಿಗೆ ನಿಯೋಜಿಸಲಾದ ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ವೀಕ್ಷಿಸಿ."
                )}
              </p>
            </div>

            <div className="teacher-student-summary">
              <article>
                <strong>{studentsLoading ? "..." : teacherStudents.length}</strong>
                <span>{t("Assigned Students", "ನಿಯೋಜಿತ ವಿದ್ಯಾರ್ಥಿಗಳು")}</span>
              </article>
              <article>
                <strong>{teacherClasses.length}</strong>
                <span>{t("Assigned Classes", "ನಿಯೋಜಿತ ತರಗತಿಗಳು")}</span>
              </article>
              <article>
                <strong>{dailyRecords.length}</strong>
                <span>{t("Daily Records", "ದೈನಂದಿನ ದಾಖಲೆಗಳು")}</span>
              </article>
            </div>

            <div className="teacher-student-controls">
              <input
                type="text"
                placeholder={t(
                  "Search student name or email...",
                  "ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು ಅಥವಾ ಇಮೇಲ್ ಹುಡುಕಿ..."
                )}
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />

              <select
                value={studentClassFilter}
                onChange={(e) => setStudentClassFilter(e.target.value)}
              >
                <option value="All Classes">
                  {t("All Classes", "ಎಲ್ಲಾ ತರಗತಿಗಳು")}
                </option>
                {teacherClasses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} - {t("Section", "ವಿಭಾಗ")} {item.section}
                  </option>
                ))}
              </select>
            </div>

            <div className="teacher-student-table-wrapper">
              <table className="teacher-student-table">
                <thead>
                  <tr>
                    <th>{t("Student Name", "ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು")}</th>
                    <th>{t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}</th>
                    <th>{t("Class", "ತರಗತಿ")}</th>
                    <th>{t("Latest Attendance", "ಇತ್ತೀಚಿನ ಹಾಜರಾತಿ")}</th>
                    <th>{t("Submissions", "ಸಲ್ಲಿಕೆಗಳು")}</th>
                  </tr>
                </thead>

                <tbody>
                  {studentsLoading ? (
                    <tr>
                      <td colSpan={5}>
                        {t("Loading students...", "ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...")}
                      </td>
                    </tr>
                  ) : studentsError ? (
                    <tr>
                      <td colSpan={5}>{studentsError}</td>
                    </tr>
                  ) : filteredStudents.length > 0 ? (
                    filteredStudents.map((student) => {
                      const latestRecord = dailyRecords.find(
                        (r) => r.studentId === student.studentId
                      );
                      const studentSubCount = teacherSubmissions.filter(
                        (s) => s.studentId === student.studentId
                      ).length;
                      const attendanceLabel =
                        latestRecord?.attendance === "Present"
                          ? t("Present", "ಹಾಜರು")
                          : latestRecord?.attendance === "Absent"
                            ? t("Absent", "ಗೈರು")
                            : latestRecord?.attendance === "Late"
                              ? t("Late", "ತಡವಾಗಿ")
                              : t("Not recorded", "ದಾಖಲಾಗಿಲ್ಲ");

                      return (
                        <tr key={student.id}>
                          <td>
                            <strong>{student.name}</strong>
                          </td>
                          <td>{student.email}</td>
                          <td>
                            {student.className} - {t("Section", "ವಿಭಾಗ")}{" "}
                            {student.section}
                          </td>
                          <td>
                            <span className="teacher-status">
                              {attendanceLabel}
                            </span>
                          </td>
                          <td>
                            <span className="teacher-progress-status">
                              {studentSubCount > 0
                                ? `${studentSubCount} ${t("submitted", "ಸಲ್ಲಿಸಲಾಗಿದೆ")}`
                                : t("None yet", "ಇನ್ನೂ ಇಲ್ಲ")}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5}>
                        {teacherStudents.length === 0
                          ? t(
                              "No students have been assigned to your classes yet.",
                              "ನಿಮ್ಮ ತರಗತಿಗಳಿಗೆ ಇನ್ನೂ ಯಾವುದೇ ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ."
                            )
                          : t(
                              "No students match your search.",
                              "ನಿಮ್ಮ ಹುಡುಕಾಟಕ್ಕೆ ಯಾವುದೇ ವಿದ್ಯಾರ್ಥಿಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ."
                            )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="teacher-section-heading">
              {t(
                "Student details are retrieved from your school's database.",
                "ವಿದ್ಯಾರ್ಥಿ ವಿವರಗಳನ್ನು ನಿಮ್ಮ ಶಾಲೆಯ ಡೇಟಾಬೇಸ್‌ನಿಂದ ಪಡೆಯಲಾಗಿದೆ."
              )}
            </p>
          </section>
        ) : active === "Manage Lessons" ? (
          <section className="teacher-lessons-page">
            <div className="teacher-section-heading">
              <span>{t("CONTENT MANAGEMENT", "ಪಠ್ಯ ನಿರ್ವಹಣೆ")}</span>
              <h2>{t("Manage Lessons", "ಪಾಠಗಳನ್ನು ನಿರ್ವಹಿಸಿ")}</h2>
              <p>
                {t(
                  "Create and organize lessons for your students.",
                  "ನಿಮ್ಮ ವಿದ್ಯಾರ್ಥಿಗಳಿಗಾಗಿ ಪಾಠಗಳನ್ನು ರಚಿಸಿ ಮತ್ತು ಸಂಘಟಿಸಿ."
                )}
              </p>
            </div>

            <div className="teacher-lesson-form">
              <h3>
                {editingLessonId
                  ? `✏️ ${t("Edit Lesson", "ಪಾಠವನ್ನು ಸಂಪಾದಿಸಿ")}`
                  : `➕ ${t("Create New Lesson", "ಹೊಸ ಪಾಠವನ್ನು ರಚಿಸಿ")}`}
              </h3>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();

                  setLessonError("");
                  setLessonSuccess("");

                  if (
                    !lessonTitle.trim() ||
                    !lessonClass ||
                    !lessonSubjectId
                  ) {
                    setLessonError(
                      t(
                        "Please complete all required fields.",
                        "ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಅಗತ್ಯ ಕ್ಷೇತ್ರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ."
                      )
                    );
                    return;
                  }

                  if (!schoolId || !teacherId) {
                    setLessonError(
                      t(
                        "Teacher profile information is missing.",
                        "ಶಿಕ್ಷಕರ ಪ್ರೊಫೈಲ್ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ."
                      )
                    );
                    return;
                  }

                  setLessonSaving(true);

                  try {
                    const lessonData = {
                      school_id: schoolId,
                      class_id: lessonClass,
                      subject_id: lessonSubjectId,
                      title: lessonTitle.trim(),
                      description: lessonDescription.trim() || null,
                      language: lessonLanguage,
                      created_by: teacherId,
                      is_published: false,
                    };

                    if (editingLessonId) {
                      const { error } = await supabase
                        .from("lessons")
                        .update(lessonData)
                        .eq("id", editingLessonId)
                        .eq("school_id", schoolId)
                        .eq("created_by", teacherId);

                      if (error) throw error;
                      setLessonSuccess(
                        t(
                          "Lesson updated successfully.",
                          "ಪಾಠವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ."
                        )
                      );
                    } else {
                      const { error } = await supabase
                        .from("lessons")
                        .insert([lessonData]);

                      if (error) throw error;
                      setLessonSuccess(
                        t(
                          "Lesson saved successfully.",
                          "ಪಾಠವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ."
                        )
                      );
                    }

                    const { data, error: fetchError } = await supabase
                      .from("lessons")
                      .select(
                        "id, school_id, class_id, subject_id, title, description, language, created_by"
                      )
                      .eq("school_id", schoolId)
                      .eq("created_by", teacherId)
                      .in(
                        "class_id",
                        teacherClasses.map((item) => item.id)
                      )
                      .order("created_at", { ascending: false });

                    if (fetchError) throw fetchError;

                    const subjectIds = [
                      ...new Set(
                        (data || [])
                          .map((item) => item.subject_id)
                          .filter((id): id is string => Boolean(id))
                      ),
                    ];

                    let subjectMap = new Map<string, string>();

                    if (subjectIds.length > 0) {
                      const { data: subjects, error: subjectError } =
                        await supabase
                          .from("subjects")
                          .select("id, subject_name")
                          .in("id", subjectIds);

                      if (subjectError) throw subjectError;

                      subjectMap = new Map(
                        (subjects || []).map((item) => [
                          item.id,
                          item.subject_name,
                        ])
                      );
                    }

                    const classMap = new Map(
                      teacherClasses.map((item) => [item.id, item])
                    );

                    const updatedLessons: TeacherLesson[] = (data || [])
                      .map((item) => {
                        const assignedClass = item.class_id
                          ? classMap.get(item.class_id)
                          : undefined;

                        if (!assignedClass) return null;

                        return {
                          id: item.id,
                          title: item.title,
                          subjectId: item.subject_id || "",
                          subject: item.subject_id
                            ? subjectMap.get(item.subject_id) ||
                              "Unknown Subject"
                            : "No Subject",
                          classId: item.class_id,
                          className: assignedClass.name,
                          language: item.language,
                          description: item.description || "",
                        };
                      })
                      .filter((item): item is TeacherLesson => item !== null);

                    setLessons(updatedLessons);
                    setEditingLessonId(null);
                    setLessonTitle("");
                    setLessonDescription("");
                  } catch (error: any) {
                    console.error("Lesson saving error:", error);
                    setLessonError(
                      error?.message ||
                        t(
                          "Unable to save lesson.",
                          "ಪಾಠವನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
                        )
                    );
                  } finally {
                    setLessonSaving(false);
                  }
                }}
              >
                <label>{t("Lesson Title", "ಪಾಠದ ಶೀರ್ಷಿಕೆ")}</label>
                <input
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder={t(
                    "Enter lesson title",
                    "ಪಾಠದ ಶೀರ್ಷಿಕೆಯನ್ನು ನಮೂದಿಸಿ"
                  )}
                  required
                />

                <div className="teacher-lesson-fields">
                  <div>
                    <label>{t("Select Class", "ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}</label>
                    <select
                      value={lessonClass}
                      onChange={(e) => setLessonClass(e.target.value)}
                      required
                    >
                      <option value="">
                        {t("Select Class", "ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                      </option>
                      {teacherClasses.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} - {t("Section", "ವಿಭಾಗ")} {item.section}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>{t("Subject", "ವಿಷಯ")}</label>
                    <select
                      value={lessonSubjectId}
                      onChange={(e) => setLessonSubjectId(e.target.value)}
                      required
                      disabled={
                        lessonSubjectsLoading || lessonSubjects.length === 0
                      }
                    >
                      <option value="">
                        {lessonSubjectsLoading
                          ? t("Loading subjects...", "ವಿಷಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...")
                          : t("Select Subject", "ವಿಷಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                      </option>
                      {lessonSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.subject_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>{t("Language", "ಭಾಷೆ")}</label>
                    <select
                      value={lessonLanguage}
                      onChange={(e) => setLessonLanguage(e.target.value)}
                    >
                      <option value="English">English</option>
                      <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                    </select>
                  </div>
                </div>

                <label>{t("Lesson Description", "ಪಾಠದ ವಿವರಣೆ")}</label>
                <textarea
                  value={lessonDescription}
                  onChange={(e) => setLessonDescription(e.target.value)}
                  placeholder={t(
                    "Write a short lesson description...",
                    "ಪಾಠದ ಸಂಕ್ಷಿಪ್ತ ವಿವರಣೆಯನ್ನು ಬರೆಯಿರಿ..."
                  )}
                  rows={4}
                />

                {lessonError && (
                  <p style={{ color: "#dc2626" }}>{lessonError}</p>
                )}
                {lessonSuccess && (
                  <p style={{ color: "green" }}>{lessonSuccess}</p>
                )}

                <button
                  type="submit"
                  disabled={
                    lessonSaving ||
                    teacherClasses.length === 0 ||
                    !lessonSubjectId
                  }
                >
                  {lessonSaving
                    ? t("Saving...", "ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
                    : editingLessonId
                      ? t("Update Lesson", "ಪಾಠವನ್ನು ನವೀಕರಿಸಿ")
                      : t("Create Lesson", "ಪಾಠ ರಚಿಸಿ")}
                </button>

                {editingLessonId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLessonId(null);
                      setLessonTitle("");
                      setLessonDescription("");
                      setLessonError("");
                      setLessonSuccess("");
                    }}
                  >
                    {t("Cancel Edit", "ಸಂಪಾದನೆ ರದ್ದುಮಾಡಿ")}
                  </button>
                )}
              </form>
            </div>

            <div className="teacher-created-lessons">
              <h3>
                {t("Created Lessons", "ರಚಿಸಿದ ಪಾಠಗಳು")} ({lessons.length})
              </h3>

              {lessonsLoading ? (
                <p>
                  {t(
                    "Loading saved lessons...",
                    "ಉಳಿಸಿದ ಪಾಠಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ..."
                  )}
                </p>
              ) : lessons.length === 0 ? (
                <p>
                  {t(
                    "No lessons created yet. Create your first lesson above.",
                    "ಇನ್ನೂ ಯಾವುದೇ ಪಾಠಗಳನ್ನು ರಚಿಸಿಲ್ಲ. ಮೇಲೆ ನಿಮ್ಮ ಮೊದಲ ಪಾಠವನ್ನು ರಚಿಸಿ."
                  )}
                </p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {lessons.map((lesson) => (
                    <article key={lesson.id}>
                      <span>📚 {lesson.subject}</span>
                      <h3>{lesson.title}</h3>
                      <p>
                        {lesson.description ||
                          t("No description added.", "ಯಾವುದೇ ವಿವರಣೆ ಸೇರಿಸಿಲ್ಲ.")}
                      </p>
                      <small>
                        {lesson.className} · {lesson.language}
                      </small>

                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          marginTop: "12px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLessonId(lesson.id);
                            setLessonTitle(lesson.title);
                            setLessonClass(lesson.classId);
                            setLessonSubjectId(lesson.subjectId);
                            setLessonLanguage(lesson.language);
                            setLessonDescription(lesson.description);
                            setLessonError("");
                            setLessonSuccess("");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                        >
                          {t("Edit", "ಸಂಪಾದಿಸಿ")}
                        </button>

                        <button
                          type="button"
                          disabled={lessonDeletingId === lesson.id}
                          onClick={async () => {
                            const confirmed = window.confirm(
                              t(
                                "Are you sure you want to delete this lesson?",
                                "ಈ ಪಾಠವನ್ನು ಅಳಿಸಲು ನೀವು ಖಚಿತವಾಗಿದ್ದೀರಾ?"
                              )
                            );

                            if (!confirmed) return;

                            setLessonError("");
                            setLessonSuccess("");
                            setLessonDeletingId(lesson.id);

                            try {
                              const { error } = await supabase
                                .from("lessons")
                                .delete()
                                .eq("id", lesson.id)
                                .eq("school_id", schoolId)
                                .eq("created_by", teacherId);

                              if (error) throw error;

                              setLessons((current) =>
                                current.filter(
                                  (item) => item.id !== lesson.id
                                )
                              );

                              if (editingLessonId === lesson.id) {
                                setEditingLessonId(null);
                                setLessonTitle("");
                                setLessonDescription("");
                              }

                              setLessonSuccess(
                                t(
                                  "Lesson deleted successfully.",
                                  "ಪಾಠವನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಅಳಿಸಲಾಗಿದೆ."
                                )
                              );
                            } catch (error: any) {
                              console.error("Lesson deletion error:", error);
                              setLessonError(
                                error?.message ||
                                  t(
                                    "Unable to delete lesson.",
                                    "ಪಾಠವನ್ನು ಅಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
                                  )
                              );
                            } finally {
                              setLessonDeletingId(null);
                            }
                          }}
                        >
                          {lessonDeletingId === lesson.id
                            ? t("Deleting...", "ಅಳಿಸಲಾಗುತ್ತಿದೆ...")
                            : t("Delete", "ಅಳಿಸಿ")}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : active === "Learning Materials" ? (
          <section className="teacher-materials-page">
            <div className="teacher-section-heading">
              <span>{t("RESOURCE MANAGEMENT", "ಸಂಪನ್ಮೂಲ ನಿರ್ವಹಣೆ")}</span>
              <h2>{t("Learning Materials", "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳು")}</h2>
              <p>
                {t(
                  "Upload and organize PDF notes and video lessons.",
                  "PDF ಟಿಪ್ಪಣಿಗಳು ಮತ್ತು ವೀಡಿಯೊ ಪಾಠಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಮತ್ತು ಸಂಘಟಿಸಿ."
                )}
              </p>
            </div>

            <div className="teacher-lesson-form">
              <h3>➕ {t("Upload Learning Material", "ಕಲಿಕಾ ಸಾಮಗ್ರಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ")}</h3>

              <form onSubmit={uploadLearningMaterial} noValidate>
                <label>{t("Material Title", "ಸಾಮಗ್ರಿಯ ಶೀರ್ಷಿಕೆ")}</label>
                <input
                  type="text"
                  placeholder={t(
                    "Enter material title",
                    "ಸಾಮಗ್ರಿಯ ಶೀರ್ಷಿಕೆಯನ್ನು ನಮೂದಿಸಿ"
                  )}
                  value={materialTitle}
                  onChange={(e) => setMaterialTitle(e.target.value)}
                  required
                />

                <label>{t("Material Description", "ಸಾಮಗ್ರಿಯ ವಿವರಣೆ")}</label>
                <textarea
                  placeholder={t(
                    "Enter a short description",
                    "ಸಂಕ್ಷಿಪ್ತ ವಿವರಣೆಯನ್ನು ನಮೂದಿಸಿ"
                  )}
                  rows={3}
                  value={materialDescription}
                  onChange={(e) => setMaterialDescription(e.target.value)}
                />

                <div className="teacher-lesson-fields">
                  <div>
                    <label>{t("Material Type", "ಸಾಮಗ್ರಿಯ ಪ್ರಕಾರ")}</label>
                    <select
                      value={materialType}
                      onChange={(e) => setMaterialType(e.target.value)}
                    >
                      <option value="PDF">{t("PDF Notes", "PDF ಟಿಪ್ಪಣಿಗಳು")}</option>
                      <option value="Video">{t("Video Lesson", "ವೀಡಿಯೊ ಪಾಠ")}</option>
                    </select>
                  </div>

                  <div>
                    <label>{t("Class", "ತರಗತಿ")}</label>
                    <select
                      value={materialClass}
                      onChange={(e) => setMaterialClass(e.target.value)}
                      required
                    >
                      <option value="">
                        {t("Select Class", "ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                      </option>
                      {teacherClasses.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} - {t("Section", "ವಿಭಾಗ")} {cls.section}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>{t("Subject", "ವಿಷಯ")}</label>
                    <select
                      value={materialSubjectId}
                      onChange={(e) => setMaterialSubjectId(e.target.value)}
                    >
                      <option value="">
                        {materialSubjects.length === 0
                          ? t(
                              "No subjects available (Optional)",
                              "ವಿಷಯಗಳು ಲಭ್ಯವಿಲ್ಲ (ಐಚ್ಛಿಕ)"
                            )
                          : t("Select Subject", "ವಿಷಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                      </option>
                      {materialSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.subject_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>{t("Language", "ಭಾಷೆ")}</label>
                    <select
                      value={materialLanguage}
                      onChange={(e) => setMaterialLanguage(e.target.value)}
                    >
                      <option value="English">English</option>
                      <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                    </select>
                  </div>
                </div>

                <label>
                  {t(
                    "Select PDF or Video File (Maximum 50 MB)",
                    "PDF ಅಥವಾ ವೀಡಿಯೊ ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ (ಗರಿಷ್ಠ 50 MB)"
                  )}
                </label>
                <input
                  id="learning-material-file"
                  type="file"
                  accept=".pdf,.mp4,.webm,application/pdf,video/mp4,video/webm"
                  onChange={(e) => {
                    const selected = e.target.files?.[0] || null;
                    setMaterialFile(selected);
                    setMaterialError("");
                    if (selected) {
                      const detected = resolveMaterialFileType(selected);
                      if (detected) {
                        setMaterialType(detected.kind);
                      }
                    }
                  }}
                />

                {materialFile && (
                  <p>
                    {t("Selected", "ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ")}: {materialFile.name} (
                    {(materialFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                )}

                {materialError && (
                  <p style={{ color: "#dc2626" }}>{materialError}</p>
                )}

                {materialSuccess && (
                  <p style={{ color: "green" }}>{materialSuccess}</p>
                )}

                <button
                  type="submit"
                  disabled={materialUploading}
                >
                  {materialUploading
                    ? t("Uploading...", "ಅಪ್‌ಲೋಡ್ ಆಗುತ್ತಿದೆ...")
                    : t("Upload Material", "ಸಾಮಗ್ರಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ")}
                </button>
              </form>
            </div>

            <div className="teacher-created-lessons">
              <h3>
                {t("Uploaded Materials", "ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ಸಾಮಗ್ರಿಗಳು")} ({materials.length})
              </h3>

              {materialsLoading ? (
                <p>
                  {t(
                    "Loading learning materials...",
                    "ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ..."
                  )}
                </p>
              ) : materials.length === 0 ? (
                <p>
                  {t(
                    "No learning materials uploaded yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ಕಲಿಕಾ ಸಾಮಗ್ರಿಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {materials.map((material) => (
                    <article key={material.id}>
                      <span>
                        {material.type === "PDF" ? "📄" : "🎥"}{" "}
                        {material.type === "PDF"
                          ? t("PDF", "PDF")
                          : t("Video", "ವೀಡಿಯೊ")}
                      </span>

                      <h3>{material.title}</h3>
                      <p>{material.subject}</p>
                      <p>{material.description}</p>

                      <small>
                        {material.className} · {material.language}
                      </small>

                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          marginTop: "12px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => openLearningMaterial(material)}
                        >
                          {t("View Material", "ಸಾಮಗ್ರಿ ನೋಡಿ")}
                        </button>

                        <button
                          type="button"
                          disabled={materialDeletingId === material.id}
                          onClick={() => deleteLearningMaterial(material)}
                        >
                          {materialDeletingId === material.id
                            ? t("Deleting...", "ಅಳಿಸಲಾಗುತ್ತಿದೆ...")
                            : t("Delete", "ಅಳಿಸಿ")}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : active === "Tests & Assignments" ? (
          <section className="teacher-assignments-page">
            <div className="teacher-section-heading">
              <span>{t("ASSESSMENT MANAGEMENT", "ಮೌಲ್ಯಮಾಪನ ನಿರ್ವಹಣೆ")}</span>
              <h2>{t("Tests & Assignments", "ಪರೀಕ್ಷೆಗಳು ಮತ್ತು ಕಾರ್ಯಗಳು")}</h2>
              <p>
                {t(
                  "Create assignments and track upcoming assessments.",
                  "ಕಾರ್ಯಗಳನ್ನು ರಚಿಸಿ ಮತ್ತು ಮುಂಬರುವ ಮೌಲ್ಯಮಾಪನಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ."
                )}
              </p>
            </div>

            <div className="teacher-lesson-form">
              <h3>➕ {t("Create New Assignment", "ಹೊಸ ಕಾರ್ಯವನ್ನು ರಚಿಸಿ")}</h3>

              <form onSubmit={createAssignment}>
                <label>{t("Assignment Title", "ಕಾರ್ಯದ ಶೀರ್ಷಿಕೆ")}</label>
                <input
                  type="text"
                  placeholder={t(
                    "Enter assignment title",
                    "ಕಾರ್ಯದ ಶೀರ್ಷಿಕೆಯನ್ನು ನಮೂದಿಸಿ"
                  )}
                  value={assignmentTitle}
                  onChange={(e) => setAssignmentTitle(e.target.value)}
                  required
                />

                <label>{t("Assignment Description", "ಕಾರ್ಯದ ವಿವರಣೆ")}</label>
                <textarea
                  placeholder={t(
                    "Enter assignment instructions (optional)",
                    "ಕಾರ್ಯದ ಸೂಚನೆಗಳನ್ನು ನಮೂದಿಸಿ (ಐಚ್ಛಿಕ)"
                  )}
                  rows={3}
                  value={assignmentDescription}
                  onChange={(e) =>
                    setAssignmentDescription(e.target.value)
                  }
                />

                <div className="teacher-lesson-fields">
                  <div>
                    <label>{t("Select Class", "ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}</label>
                    <select
                      value={assignmentClass}
                      onChange={(e) => setAssignmentClass(e.target.value)}
                      required
                    >
                      <option value="">
                        {t("Select Class", "ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                      </option>
                      {teacherClasses.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} - {t("Section", "ವಿಭಾಗ")} {cls.section}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>{t("Select Subject", "ವಿಷಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ")}</label>
                    <select
                      value={assignmentSubject}
                      onChange={(e) => setAssignmentSubject(e.target.value)}
                      required
                      disabled={
                        !assignmentClass || assignmentSubjects.length === 0
                      }
                    >
                      <option value="">
                        {assignmentSubjects.length === 0
                          ? t("No subjects available", "ಯಾವುದೇ ವಿಷಯಗಳು ಲಭ್ಯವಿಲ್ಲ")
                          : t("Select Subject", "ವಿಷಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                      </option>
                      {assignmentSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.subject_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>{t("Due Date", "ಕೊನೆಯ ದಿನಾಂಕ")}</label>
                    <input
                      type="date"
                      value={assignmentDueDate}
                      onChange={(e) => setAssignmentDueDate(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label>{t("Maximum Marks", "ಗರಿಷ್ಠ ಅಂಕಗಳು")}</label>
                    <input
                      type="number"
                      min="1"
                      placeholder={t("Maximum marks", "ಗರಿಷ್ಠ ಅಂಕಗಳು")}
                      value={assignmentMarks}
                      onChange={(e) => setAssignmentMarks(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {assignmentError && (
                  <p style={{ color: "#dc2626", whiteSpace: "pre-wrap" }}>
                    {assignmentError}
                  </p>
                )}

                {assignmentSuccess && (
                  <p style={{ color: "green" }}>{assignmentSuccess}</p>
                )}

                <button
                  type="submit"
                  disabled={
                    assignmentSaving ||
                    teacherClasses.length === 0 ||
                    assignmentSubjects.length === 0
                  }
                >
                  {assignmentSaving
                    ? t("Saving...", "ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
                    : t("Create Assignment", "ಕಾರ್ಯ ರಚಿಸಿ")}
                </button>
              </form>
            </div>

            <div className="teacher-created-lessons">
              <h3>
                {t("Created Assignments", "ರಚಿಸಿದ ಕಾರ್ಯಗಳು")} ({assignments.length})
              </h3>

              {assignmentsLoading ? (
                <p>
                  {t(
                    "Loading saved assignments...",
                    "ಉಳಿಸಿದ ಕಾರ್ಯಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ..."
                  )}
                </p>
              ) : assignmentError ? (
                <p style={{ color: "#dc2626", whiteSpace: "pre-wrap" }}>
                  {assignmentError}
                </p>
              ) : assignments.length === 0 ? (
                <p>
                  {t(
                    "No assignments created yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ಕಾರ್ಯಗಳನ್ನು ರಚಿಸಲಾಗಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {assignments.map((assignment) => (
                    <article key={assignment.id}>
                      <span>📝 {assignment.subject}</span>
                      <h3>{assignment.title}</h3>
                      <p>
                        {assignment.description ||
                          t("No description added.", "ಯಾವುದೇ ವಿವರಣೆ ಸೇರಿಸಿಲ್ಲ.")}
                      </p>
                      <p>{assignment.className}</p>
                      <small>
                        {t("Due", "ಕೊನೆಯ ದಿನಾಂಕ")}:{" "}
                        {new Date(assignment.dueDate).toLocaleDateString(
                          dateLocale,
                          { day: "2-digit", month: "short", year: "numeric" }
                        )}{" "}
                        · {t("Maximum Marks", "ಗರಿಷ್ಠ ಅಂಕಗಳು")}:{" "}
                        {assignment.maxMarks}
                      </small>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* STUDENT SUBMISSIONS AND MARKS REVIEW */}
            <div className="teacher-created-lessons">
              <h3>
                {t("Student Submissions", "ವಿದ್ಯಾರ್ಥಿಗಳ ಸಲ್ಲಿಕೆಗಳು")} (
                {teacherSubmissions.length})
              </h3>

              {submissionsLoading ? (
                <p>
                  {t(
                    "Loading student submissions...",
                    "ವಿದ್ಯಾರ್ಥಿ ಸಲ್ಲಿಕೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ..."
                  )}
                </p>
              ) : submissionsError ? (
                <p style={{ color: "#dc2626" }}>{submissionsError}</p>
              ) : teacherSubmissions.length === 0 ? (
                <p>
                  {t(
                    "No student submissions received yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ವಿದ್ಯಾರ್ಥಿ ಸಲ್ಲಿಕೆಗಳು ಬಂದಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {teacherSubmissions.map((submission) => (
                    <article key={submission.id}>
                      <span>
                        📩{" "}
                        {submission.status === "Reviewed"
                          ? t("Reviewed", "ಪರಿಶೀಲಿಸಲಾಗಿದೆ")
                          : t("Submitted", "ಸಲ್ಲಿಸಲಾಗಿದೆ")}
                      </span>

                      <h3>{submission.studentName}</h3>

                      <p>
                        {t("Assignment", "ಕಾರ್ಯ")}: {submission.assignmentTitle}
                      </p>

                      <p>
                        {submission.submissionText ||
                          t(
                            "No written answer provided.",
                            "ಯಾವುದೇ ಲಿಖಿತ ಉತ್ತರವನ್ನು ನೀಡಿಲ್ಲ."
                          )}
                      </p>

                      <small>
                        {t("Submitted", "ಸಲ್ಲಿಸಿದ ದಿನಾಂಕ")}:{" "}
                        {submission.submittedAt
                          ? new Date(
                              submission.submittedAt
                            ).toLocaleString(dateLocale)
                          : t("Date unavailable", "ದಿನಾಂಕ ಲಭ್ಯವಿಲ್ಲ")}
                      </small>

                      {submission.status === "Reviewed" && (
                        <>
                          <p>
                            {t("Marks", "ಅಂಕಗಳು")}: {submission.marksObtained} /{" "}
                            {submission.maxMarks}
                          </p>
                          <p>
                            {t("Feedback", "ಪ್ರತಿಕ್ರಿಯೆ")}:{" "}
                            {submission.feedback ||
                              t("No feedback", "ಪ್ರತಿಕ್ರಿಯೆ ಇಲ್ಲ")}
                          </p>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setReviewingSubmission(submission);
                          setReviewMarks(
                            submission.marksObtained !== null
                              ? String(submission.marksObtained)
                              : ""
                          );
                          setReviewFeedback(submission.feedback || "");
                          setSubmissionsError("");
                          setReviewSuccess("");
                        }}
                      >
                        {submission.status === "Reviewed"
                          ? t("Edit Review", "ಪರಿಶೀಲನೆ ಸಂಪಾದಿಸಿ")
                          : t("Review Submission", "ಸಲ್ಲಿಕೆ ಪರಿಶೀಲಿಸಿ")}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {reviewSuccess && (
              <p style={{ color: "green" }}>{reviewSuccess}</p>
            )}

            {reviewingSubmission && (
              <div className="teacher-lesson-form">
                <h3>{t("Review Student Submission", "ವಿದ್ಯಾರ್ಥಿ ಸಲ್ಲಿಕೆಯನ್ನು ಪರಿಶೀಲಿಸಿ")}</h3>

                <p>
                  {t("Student", "ವಿದ್ಯಾರ್ಥಿ")}: {reviewingSubmission.studentName}
                </p>

                <p>
                  {t("Assignment", "ಕಾರ್ಯ")}: {reviewingSubmission.assignmentTitle}
                </p>

                <p>
                  {t("Maximum Marks", "ಗರಿಷ್ಠ ಅಂಕಗಳು")}: {reviewingSubmission.maxMarks}
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveSubmissionReview();
                  }}
                >
                  <input
                    type="number"
                    min="0"
                    max={reviewingSubmission.maxMarks}
                    step="1"
                    placeholder={t("Enter marks", "ಅಂಕಗಳನ್ನು ನಮೂದಿಸಿ")}
                    value={reviewMarks}
                    onChange={(e) => setReviewMarks(e.target.value)}
                    required
                  />

                  <textarea
                    value={reviewFeedback}
                    onChange={(e) => setReviewFeedback(e.target.value)}
                    placeholder={t(
                      "Enter feedback for the student...",
                      "ವಿದ್ಯಾರ್ಥಿಗೆ ಪ್ರತಿಕ್ರಿಯೆಯನ್ನು ನಮೂದಿಸಿ..."
                    )}
                    rows={4}
                  />

                  <button type="submit" disabled={reviewSaving}>
                    {reviewSaving
                      ? t("Saving...", "ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
                      : t("Save Review", "ಪರಿಶೀಲನೆ ಉಳಿಸಿ")}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReviewingSubmission(null);
                      setReviewMarks("");
                      setReviewFeedback("");
                      setSubmissionsError("");
                    }}
                    disabled={reviewSaving}
                  >
                    {t("Cancel", "ರದ್ದುಮಾಡಿ")}
                  </button>
                </form>
              </div>
            )}
          </section>
        ) : active === "Student Performance" ? (
          <section className="teacher-performance-page">
            <div className="teacher-section-heading">
              <span>{t("ACADEMIC ANALYTICS", "ಶೈಕ್ಷಣಿಕ ವಿಶ್ಲೇಷಣೆ")}</span>
              <h2>{t("Student Performance", "ವಿದ್ಯಾರ್ಥಿ ಸಾಧನೆ")}</h2>
              <p>
                {t(
                  "Record quick classroom marks during this session, or review persistent assignment scores in Tests & Assignments.",
                  "ಈ ಸೆಷನ್‌ನಲ್ಲಿ ತ್ವರಿತ ತರಗತಿ ಅಂಕಗಳನ್ನು ದಾಖಲಿಸಿ, ಅಥವಾ ಪರೀಕ್ಷೆಗಳು ಮತ್ತು ಕಾರ್ಯಗಳಲ್ಲಿ ಉಳಿಸಿದ ಕಾರ್ಯ ಅಂಕಗಳನ್ನು ಪರಿಶೀಲಿಸಿ."
                )}
              </p>
            </div>

            <div className="teacher-lesson-form">
              <h3>➕ {t("Record Student Marks", "ವಿದ್ಯಾರ್ಥಿ ಅಂಕಗಳನ್ನು ದಾಖಲಿಸಿ")}</h3>

              <form
                onSubmit={(e) => {
                  e.preventDefault();

                  const marks = Number(performanceMarks);
                  const maxMarks = Number(performanceMaxMarks);

                  const selectedStudent = teacherStudents.find(
                    (student) => student.studentId === performanceStudent
                  );

                  if (
                    !selectedStudent ||
                    !performanceMarks ||
                    marks < 0 ||
                    maxMarks <= 0 ||
                    marks > maxMarks
                  ) {
                    return;
                  }

                  setPerformanceRecords((current) => [
                    ...current,
                    {
                      id: Date.now(),
                      student: selectedStudent.name,
                      subject: performanceSubject,
                      assessment: performanceAssessment,
                      marks,
                      maxMarks,
                    },
                  ]);

                  setPerformanceMarks("");
                }}
              >
                <div className="teacher-lesson-fields">
                  <select
                    value={performanceStudent}
                    onChange={(e) => setPerformanceStudent(e.target.value)}
                    required
                    disabled={teacherStudents.length === 0}
                  >
                    {teacherStudents.map((student) => (
                      <option key={student.id} value={student.studentId}>
                        {student.name} - {student.className}
                      </option>
                    ))}
                  </select>

                  <select
                    value={performanceSubject}
                    onChange={(e) => setPerformanceSubject(e.target.value)}
                  >
                    <option value="English">{t("English", "ಇಂಗ್ಲಿಷ್")}</option>
                    <option value="Kannada">{t("Kannada", "ಕನ್ನಡ")}</option>
                    <option value="Mathematics">{t("Mathematics", "ಗಣಿತ")}</option>
                    <option value="Science">{t("Science", "ವಿಜ್ಞಾನ")}</option>
                  </select>

                  <select
                    value={performanceAssessment}
                    onChange={(e) =>
                      setPerformanceAssessment(e.target.value)
                    }
                  >
                    <option value="Test">{t("Test", "ಪರೀಕ್ಷೆ")}</option>
                    <option value="Assignment">{t("Assignment", "ಕಾರ್ಯ")}</option>
                    <option value="Quiz">{t("Quiz", "ರಸಪ್ರಶ್ನೆ")}</option>
                  </select>

                  <input
                    type="number"
                    min="0"
                    placeholder={t("Marks obtained", "ಪಡೆದ ಅಂಕಗಳು")}
                    value={performanceMarks}
                    onChange={(e) => setPerformanceMarks(e.target.value)}
                    required
                  />

                  <input
                    type="number"
                    min="1"
                    placeholder={t("Maximum marks", "ಗರಿಷ್ಠ ಅಂಕಗಳು")}
                    value={performanceMaxMarks}
                    onChange={(e) => setPerformanceMaxMarks(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" disabled={teacherStudents.length === 0}>
                  {t("Add Session Entry", "ಸೆಷನ್ ನಮೂದು ಸೇರಿಸಿ")}
                </button>
              </form>

              {teacherStudents.length === 0 && (
                <p>
                  {t(
                    "No assigned students are available.",
                    "ನಿಯೋಜಿತ ವಿದ್ಯಾರ್ಥಿಗಳು ಲಭ್ಯವಿಲ್ಲ."
                  )}
                </p>
              )}
            </div>

            <div className="teacher-created-lessons">
              <h3>
                {t("Session Performance Entries", "ಸೆಷನ್ ಸಾಧನೆ ನಮೂದುಗಳು")} (
                {performanceRecords.length})
              </h3>

              {performanceRecords.length === 0 ? (
                <p>
                  {t(
                    "No session performance entries added yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ಸೆಷನ್ ಸಾಧನೆ ನಮೂದುಗಳನ್ನು ಸೇರಿಸಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {performanceRecords.map((record) => (
                    <article key={record.id}>
                      <span>📊 {record.subject}</span>
                      <h3>{record.student}</h3>
                      <p>{record.assessment}</p>
                      <small>
                        {t("Marks", "ಅಂಕಗಳು")}: {record.marks} / {record.maxMarks} ·{" "}
                        {Math.round(
                          (record.marks / record.maxMarks) * 100
                        )}
                        %
                      </small>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : active === "Daily Records" ? (
          <section className="teacher-daily-page">
            <div className="teacher-section-heading">
              <span>{t("CLASSROOM MANAGEMENT", "ತರಗತಿ ನಿರ್ವಹಣೆ")}</span>
              <h2>{t("Daily Records", "ದೈನಂದಿನ ದಾಖಲೆಗಳು")}</h2>
              <p>
                {t(
                  "Maintain attendance and daily learning activities.",
                  "ಹಾಜರಾತಿ ಮತ್ತು ದೈನಂದಿನ ಕಲಿಕಾ ಚಟುವಟಿಕೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="teacher-lesson-form">
              <h3>➕ {t("Add Daily Record", "ದೈನಂದಿನ ದಾಖಲೆ ಸೇರಿಸಿ")}</h3>

              <form onSubmit={saveDailyRecord}>
                <div className="teacher-lesson-fields">
                  <select
                    value={recordStudent}
                    onChange={(e) => setRecordStudent(e.target.value)}
                    required
                    disabled={teacherStudents.length === 0}
                  >
                    <option value="">
                      {t("Select Student", "ವಿದ್ಯಾರ್ಥಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                    </option>
                    {teacherStudents.map((student) => (
                      <option key={student.id} value={student.studentId}>
                        {student.name} - {student.className}
                      </option>
                    ))}
                  </select>

                  <input
                    type="date"
                    value={recordDate}
                    onChange={(e) => setRecordDate(e.target.value)}
                    required
                  />

                  <select
                    value={recordAttendance}
                    onChange={(e) => setRecordAttendance(e.target.value)}
                  >
                    <option value="Present">{t("Present", "ಹಾಜರು")}</option>
                    <option value="Absent">{t("Absent", "ಗೈರು")}</option>
                    <option value="Late">{t("Late", "ತಡವಾಗಿ")}</option>
                  </select>

                  <input
                    type="text"
                    placeholder={t(
                      "Daily activity or lesson completed",
                      "ದೈನಂದಿನ ಚಟುವಟಿಕೆ ಅಥವಾ ಪೂರ್ಣಗೊಂಡ ಪಾಠ"
                    )}
                    value={recordActivity}
                    onChange={(e) => setRecordActivity(e.target.value)}
                    required
                  />

                  <input
                    type="text"
                    placeholder={t(
                      "Teacher remarks (optional)",
                      "ಶಿಕ್ಷಕರ ಟಿಪ್ಪಣಿಗಳು (ಐಚ್ಛಿಕ)"
                    )}
                    value={recordRemarks}
                    onChange={(e) => setRecordRemarks(e.target.value)}
                  />
                </div>

                {dailyRecordError && (
                  <p style={{ color: "#dc2626" }}>{dailyRecordError}</p>
                )}

                {dailyRecordSuccess && (
                  <p style={{ color: "green" }}>{dailyRecordSuccess}</p>
                )}

                <button
                  type="submit"
                  disabled={dailyRecordSaving || teacherStudents.length === 0}
                >
                  {dailyRecordSaving
                    ? t("Saving...", "ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
                    : t("Save Daily Record", "ದೈನಂದಿನ ದಾಖಲೆ ಉಳಿಸಿ")}
                </button>
              </form>

              {teacherStudents.length === 0 && (
                <p>
                  {t(
                    "No assigned students are available.",
                    "ನಿಯೋಜಿತ ವಿದ್ಯಾರ್ಥಿಗಳು ಲಭ್ಯವಿಲ್ಲ."
                  )}
                </p>
              )}
            </div>

            <div className="teacher-created-lessons">
              <h3>
                {t("Daily Records", "ದೈನಂದಿನ ದಾಖಲೆಗಳು")} ({dailyRecords.length})
              </h3>

              {dailyRecordsLoading ? (
                <p>
                  {t(
                    "Loading daily records...",
                    "ದೈನಂದಿನ ದಾಖಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ..."
                  )}
                </p>
              ) : dailyRecords.length === 0 ? (
                <p>
                  {t(
                    "No daily records added yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ದೈನಂದಿನ ದಾಖಲೆಗಳನ್ನು ಸೇರಿಸಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {dailyRecords.map((record) => {
                    const attendanceText =
                      record.attendance === "Present"
                        ? t("Present", "ಹಾಜರು")
                        : record.attendance === "Absent"
                          ? t("Absent", "ಗೈರು")
                          : record.attendance === "Late"
                            ? t("Late", "ತಡವಾಗಿ")
                            : t("Not recorded", "ದಾಖಲಾಗಿಲ್ಲ");
                    return (
                      <article key={record.id}>
                        <span>📅 {record.date}</span>
                        <h3>{record.student}</h3>
                        <p>
                          {t("Attendance", "ಹಾಜರಾತಿ")}: {attendanceText}
                        </p>
                        <p>
                          {t("Activity", "ಚಟುವಟಿಕೆ")}: {record.activity}
                        </p>
                        <small>
                          {record.remarks ||
                            t("No remarks added", "ಯಾವುದೇ ಟಿಪ್ಪಣಿ ಸೇರಿಸಿಲ್ಲ")}
                        </small>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : active === "Settings" ? (
          <section className="teacher-settings-page">
            <div className="teacher-section-heading">
              <span>{t("ACCOUNT PREFERENCES", "ಖಾತೆಯ ಆದ್ಯತೆಗಳು")}</span>
              <h2>{t("Settings", "ಸೆಟ್ಟಿಂಗ್‌ಗಳು")}</h2>
              <p>
                {t(
                  "View your teacher profile and manage preferences.",
                  "ನಿಮ್ಮ ಶಿಕ್ಷಕರ ಪ್ರೊಫೈಲ್ ವೀಕ್ಷಿಸಿ ಮತ್ತು ಆದ್ಯತೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="teacher-settings-card">
              <h3>👤 {t("Teacher Profile", "ಶಿಕ್ಷಕರ ಪ್ರೊಫೈಲ್")}</h3>

              <div className="teacher-settings-fields">
                <label>
                  {t("Teacher Name", "ಶಿಕ್ಷಕರ ಹೆಸರು")}
                  <input type="text" value={teacherName} readOnly />
                </label>

                <label>
                  {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
                  <input type="email" value={teacherEmail} readOnly />
                </label>
              </div>
            </div>

            <div className="teacher-settings-card">
              <h3>🌐 {t("Language Preferences", "ಭಾಷೆಯ ಆದ್ಯತೆಗಳು")}</h3>

              <label>
                {t("Preferred Language", "ಆದ್ಯತೆಯ ಭಾಷೆ")}
                <select
                  value={teacherLanguage}
                  disabled={teacherLanguageSaving}
                  onChange={(e) =>
                    handleLanguageChange(normalizeLanguage(e.target.value))
                  }
                >
                  <option value="English">English</option>
                  <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                </select>
              </label>

              <p>
                {t(
                  "Your preferred language is saved to your account profile.",
                  "ನಿಮ್ಮ ಆದ್ಯತೆಯ ಭಾಷೆಯನ್ನು ನಿಮ್ಮ ಖಾತೆ ಪ್ರೊಫೈಲ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತದೆ."
                )}
              </p>

              {teacherLanguageStatus && (
                <p
                  role={
                    teacherLanguageStatus.type === "error" ? "alert" : "status"
                  }
                  style={{
                    marginTop: "10px",
                    fontWeight: 600,
                    color:
                      teacherLanguageStatus.type === "error"
                        ? "#dc2626"
                        : "#26765b",
                  }}
                >
                  {teacherLanguageStatus.text}
                </p>
              )}
            </div>

            <div className="teacher-settings-card">
              <h3>🔔 {t("Notifications", "ಅಧಿಸೂಚನೆಗಳು")}</h3>

              <label className="teacher-notification-option">
                <span>{t("Enable notifications", "ಅಧಿಸೂಚನೆಗಳನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ")}</span>
                <input
                  type="checkbox"
                  checked={teacherNotifications}
                  onChange={(e) =>
                    setTeacherNotifications(e.target.checked)
                  }
                />
              </label>
            </div>
          </section>
        ) : (
          <section className="teacher-placeholder">
            <span>✨</span>
            <h2>{getMenuLabel(active)}</h2>
            <p>
              {t(
                "This section is ready for the next development phase.",
                "ಈ ವಿಭಾಗವು ಮುಂದಿನ ಹಂತಕ್ಕೆ ಸಿದ್ಧವಾಗಿದೆ."
              )}
            </p>
            <button onClick={() => setActive("Overview")}>
              ← {t("Back to Overview", "ಅವಲೋಕನಕ್ಕೆ ಹಿಂತಿರುಗಿ")}
            </button>
          </section>
        )}

        <footer className="teacher-footer">
          © 2026 PRAGATHI ·{" "}
          {t("LEARN · EXPLORE · GROW", "ಕಲಿಯಿರಿ · ಅನ್ವೇಷಿಸಿ · ಬೆಳೆಯಿರಿ")}
        </footer>
      </section>
    </main>
  );
}