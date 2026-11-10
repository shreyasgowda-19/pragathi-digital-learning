"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase";

const teacherMenu = [
  "Overview",
  "My Classes",
  "My Students",
  "Manage Lessons",
  "Learning Materials",
  "Tests & Assignments",
  "Student Performance",
  "Daily Records",
  "Settings",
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
  const [active, setActive] = useState("Overview");

  const [teacherClasses, setTeacherClasses] = useState<TeacherClass[]>([]);
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState("");

  const [teacherStudents, setTeacherStudents] = useState<TeacherStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState("");

  const [teacherName, setTeacherName] = useState("Teacher Name");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherLanguage, setTeacherLanguage] = useState("English");
  const [teacherNotifications, setTeacherNotifications] = useState(true);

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
          .select("id, school_id, full_name, email, role, preferred_language")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;
        console.log("TEACHER PROFILE ROLE CHECK:", {
  role: profile.role,
  fullName: profile.full_name,
  hasSchoolId: Boolean(profile.school_id),
});
console.log("ACTUAL PROFILE ROLE:", JSON.stringify(profile.role));
        if (String(profile.role || "").trim().toLowerCase() !== "teacher") {
          throw new Error("This account is not registered as a teacher.");
        }

        setTeacherName(profile.full_name || "Teacher Name");
        setTeacherEmail(profile.email || user.email || "");
        setTeacherLanguage(profile.preferred_language || "English");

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
            setPerformanceStudent(liveStudents[0].name);
            setRecordStudent(liveStudents[0].name);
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


  // Upload learning material
  async function uploadLearningMaterial(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setMaterialError("");
    setMaterialSuccess("");

    if (
      !materialTitle.trim() ||
      !materialClass ||
      !materialSubjectId ||
      !materialFile
    ) {
      setMaterialError("Please complete all fields and select a file.");
      return;
    }

    if (!schoolId || !teacherId) {
      setMaterialError("Teacher profile information is missing.");
      return;
    }

    const file = materialFile;
    const allowedTypes = ["application/pdf", "video/mp4", "video/webm"];

    if (!allowedTypes.includes(file.type)) {
      setMaterialError("Only PDF, MP4 and WebM files are allowed.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setMaterialError("File size must not exceed 50 MB.");
      return;
    }

    const selectedClass = teacherClasses.find(
      (item) => item.id === materialClass
    );

    const selectedSubject = materialSubjects.find(
      (item) => item.id === materialSubjectId
    );

    if (!selectedClass || !selectedSubject) {
      setMaterialError("Please select a valid class and subject.");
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
          contentType: file.type,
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
            subject_id: materialSubjectId,
            title: materialTitle.trim(),
            description: materialDescription.trim() || null,
            material_type: materialType,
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
          subject: selectedSubject.subject_name,
          subjectId: materialSubjectId,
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

      setMaterialSuccess("Learning material uploaded successfully!");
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
      "Are you sure you want to delete this learning material?"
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
          "Material record deleted. The stored file could not be removed."
        );
      } else {
        setMaterialSuccess("Learning material deleted successfully.");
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
    setAssignmentError("Please complete all required fields.");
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

    console.log("ASSIGNMENT INSERT DIAGNOSTICS", {
      authenticatedUserId: user.id,
      teacherIdFromState: teacherId,
      profileId: profile.id,
      profileRole: profile.role,
      profileSchoolId: profile.school_id,
      selectedClassId: selectedClassData.id,
      selectedClassSchoolId: selectedClassData.school_id,
      selectedClassTeacherId: selectedClassData.class_teacher_id,
      selectedSubjectId: selectedSubjectData.id,
      selectedSubjectSchoolId: selectedSubjectData.school_id,
      payloadCreatedBy: assignmentPayload.created_by,
      payloadSchoolId: assignmentPayload.school_id,
      authenticatedUserMatchesTeacherState: user.id === teacherId,
      payload: assignmentPayload,
    });

    if (user.id !== teacherId) {
      throw new Error(
        "The authenticated user does not match the teacher profile loaded on this page. Refresh and log in again."
      );
    }

    const { data: roleCheck, error: roleCheckError } =
      await supabase.rpc("current_user_role");

    const { data: schoolCheck, error: schoolCheckError } =
      await supabase.rpc("current_user_school_id");

    console.log("RLS DIAGNOSTIC:", {
      authenticatedUser: user.id,
      profileRole: profile.role,
      profileSchoolId: profile.school_id,
      databaseRole: roleCheck,
      databaseSchoolId: schoolCheck,
      roleCheckError: roleCheckError?.message,
      schoolCheckError: schoolCheckError?.message,
    });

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

    setAssignmentSuccess("Assignment created and saved successfully!");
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
    setDailyRecordError("Please complete all required fields.");
    return;
  }

  const selectedStudent = teacherStudents.find(
    (student) => student.id === recordStudent
  );

  if (!selectedStudent) {
    setDailyRecordError("Please select a valid student.");
    return;
  }

  if (!schoolId || !teacherId) {
    setDailyRecordError("Teacher or school information is unavailable.");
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
      ...current,
      {
        id: Date.now(),
        student: selectedStudent.name,
        date: recordDate,
        attendance: recordAttendance,
        activity: recordActivity.trim(),
        remarks: recordRemarks.trim(),
      },
    ]);

    setRecordActivity("");
    setRecordRemarks("");

    setDailyRecordSuccess("Daily record and attendance saved successfully!");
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
      `Enter whole-number marks between 0 and ${reviewingSubmission.maxMarks}.`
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

    setReviewSuccess("Marks and feedback saved successfully.");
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


  return (
    <main className="teacher-dashboard">
      <aside className="teacher-sidebar">
        <div className="teacher-brand">
          <h2>PRAGATHI</h2>
          <span>TEACHER PORTAL</span>
        </div>

        <div className="teacher-profile">
          <div className="teacher-avatar">
            {teacherName.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{teacherName}</strong>
            <span>Teacher Account</span>
          </div>
        </div>

        <nav className="teacher-menu">
          {teacherMenu.map((item, index) => (
            <button
              key={item}
              className={active === item ? "active" : ""}
              onClick={() => setActive(item)}
            >
              <span>
                {["⌂", "▣", "👨‍🎓", "✎", "📚", "📝", "📊", "📅", "⚙"][index]}
              </span>
              {item}
            </button>
          ))}
        </nav>

        <div className="teacher-sidebar-footer">
          <p>LEARN · EXPLORE · GROW</p>
          <button onClick={() => (window.location.href = "/login")}>
            ↪ Sign Out
          </button>
        </div>
      </aside>

      <section className="teacher-main">
        <header className="teacher-header">
          <div>
            <span>PRAGATHI / TEACHER</span>
            <h1>{active}</h1>
          </div>
          <div className="teacher-header-avatar">
            {teacherName.charAt(0).toUpperCase()}
          </div>
        </header>

        {active === "Overview" ? (
          <section className="teacher-content">
            <div className="teacher-welcome">
              <span>TEACHER DASHBOARD</span>
              <h2>Welcome, {teacherName}! 👋</h2>
              <p>
                Manage your classroom and support every student's learning
                journey.
              </p>
            </div>

            <div className="teacher-stats">
              <article>
                <span>👨‍🎓</span>
                <strong>{studentsLoading ? "..." : teacherStudents.length}</strong>
                <p>Assigned Students</p>
              </article>

              <article>
                <span>🏫</span>
                <strong>{classesLoading ? "..." : teacherClasses.length}</strong>
                <p>My Assigned Classes</p>
              </article>

              <article>
                <span>📚</span>
                <strong>{lessons.length}</strong>
                <p>Lessons Created</p>
              </article>

              <article>
                <span>📝</span>
                <strong>{assignments.length}</strong>
                <p>Assignments Created</p>
              </article>
            </div>

            <div className="teacher-overview-card">
              <h2>Quick Actions</h2>
              <div className="teacher-quick-actions">
                <button onClick={() => setActive("Manage Lessons")}>
                  📚 Create Lesson
                </button>
                <button onClick={() => setActive("Tests & Assignments")}>
                  📝 Create Assignment
                </button>
                <button onClick={() => setActive("My Students")}>
                  👨‍🎓 View Students
                </button>
                <button onClick={() => setActive("Student Performance")}>
                  📊 View Performance
                </button>
              </div>
            </div>
          </section>
        ) : active === "My Classes" ? (
          <section className="teacher-classes-page">
            <div className="teacher-section-heading">
              <span>CLASSROOM MANAGEMENT</span>
              <h2>My Classes</h2>
              <p>View the classrooms assigned to your teacher account.</p>
            </div>

            {classesLoading ? (
              <div className="teacher-placeholder">
                <h2>Loading your classes...</h2>
                <p>Please wait while we retrieve your assigned classes.</p>
              </div>
            ) : classesError && teacherClasses.length === 0 ? (
              <div className="teacher-placeholder">
                <span>🏫</span>
                <h2>No Classes to Display</h2>
                <p>{classesError}</p>
              </div>
            ) : (
              <>
                <div className="teacher-class-summary">
                  <article>
                    <strong>{teacherClasses.length}</strong>
                    <span>Assigned Classes</span>
                  </article>
                  <article>
                    <strong>—</strong>
                    <span>Student Count</span>
                  </article>
                  <article>
                    <strong>
                      {new Set(teacherClasses.map((item) => item.name)).size}
                    </strong>
                    <span>Grade Levels</span>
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
                        <small>SECTION {classItem.section}</small>
                      </div>

                      <h2>{classItem.name}</h2>
                      <p>Primary School</p>

                      <div className="teacher-class-students">
                        <strong>
                          👨‍🎓{" "}
                          {
                            teacherStudents.filter(
                              (student) => student.classId === classItem.id
                            ).length
                          }
                        </strong>
                        <span>Assigned Students</span>
                      </div>

                      <div className="teacher-class-subjects">
                        <strong>Subjects</strong>
                        <div>
                          <span>Subject details not configured</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setStudentClassFilter(classItem.id);
                          setActive("My Students");
                        }}
                      >
                        View Students →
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
              <span>STUDENT MANAGEMENT</span>
              <h2>My Students</h2>
              <p>View students assigned to your classrooms.</p>
            </div>

            <div className="teacher-student-summary">
              <article>
                <strong>{studentsLoading ? "..." : teacherStudents.length}</strong>
                <span>Assigned Students</span>
              </article>
              <article>
                <strong>{teacherClasses.length}</strong>
                <span>Assigned Classes</span>
              </article>
              <article>
                <strong>—</strong>
                <span>Attendance Records</span>
              </article>
            </div>

            <div className="teacher-student-controls">
              <input
                type="text"
                placeholder="Search student name or email..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />

              <select
                value={studentClassFilter}
                onChange={(e) => setStudentClassFilter(e.target.value)}
              >
                <option value="All Classes">All Classes</option>
                {teacherClasses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} - Section {item.section}
                  </option>
                ))}
              </select>
            </div>

            <div className="teacher-student-table-wrapper">
              <table className="teacher-student-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Email Address</th>
                    <th>Class</th>
                    <th>Attendance</th>
                    <th>Learning Status</th>
                  </tr>
                </thead>

                <tbody>
                  {studentsLoading ? (
                    <tr>
                      <td colSpan={5}>Loading students...</td>
                    </tr>
                  ) : studentsError ? (
                    <tr>
                      <td colSpan={5}>{studentsError}</td>
                    </tr>
                  ) : filteredStudents.length > 0 ? (
                    filteredStudents.map((student) => (
                      <tr key={student.id}>
                        <td>
                          <strong>{student.name}</strong>
                        </td>
                        <td>{student.email}</td>
                        <td>
                          {student.className} - Section {student.section}
                        </td>
                        <td>
                          <span className="teacher-status">Not recorded</span>
                        </td>
                        <td>
                          <span className="teacher-progress-status">
                            Not available
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5}>
                        {teacherStudents.length === 0
                          ? "No students have been assigned to your classes yet."
                          : "No students match your search."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="teacher-section-heading">
              Student details are retrieved from your school's database.
            </p>
          </section>
        ) : active === "Manage Lessons" ? (
          <section className="teacher-lessons-page">
            <div className="teacher-section-heading">
              <span>CONTENT MANAGEMENT</span>
              <h2>Manage Lessons</h2>
              <p>Create and organize lessons for your students.</p>
            </div>

            <div className="teacher-lesson-form">
              <h3>
                {editingLessonId ? "✏️ Edit Lesson" : "➕ Create New Lesson"}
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
                    setLessonError("Please complete all required fields.");
                    return;
                  }

                  if (!schoolId || !teacherId) {
                    setLessonError("Teacher profile information is missing.");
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
                      setLessonSuccess("Lesson updated successfully.");
                    } else {
                      const { error } = await supabase
                        .from("lessons")
                        .insert([lessonData]);

                      if (error) throw error;
                      setLessonSuccess("Lesson saved successfully.");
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
                    setLessonError(error?.message || "Unable to save lesson.");
                  } finally {
                    setLessonSaving(false);
                  }
                }}
              >
                <label>Lesson Title</label>
                <input
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Enter lesson title"
                  required
                />

                <div className="teacher-lesson-fields">
                  <div>
                    <label>Select Class</label>
                    <select
                      value={lessonClass}
                      onChange={(e) => setLessonClass(e.target.value)}
                      required
                    >
                      <option value="">Select Class</option>
                      {teacherClasses.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} - Section {item.section}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Subject</label>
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
                          ? "Loading subjects..."
                          : "Select Subject"}
                      </option>
                      {lessonSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.subject_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Language</label>
                    <select
                      value={lessonLanguage}
                      onChange={(e) => setLessonLanguage(e.target.value)}
                    >
                      <option>English</option>
                      <option>Kannada</option>
                    </select>
                  </div>
                </div>

                <label>Lesson Description</label>
                <textarea
                  value={lessonDescription}
                  onChange={(e) => setLessonDescription(e.target.value)}
                  placeholder="Write a short lesson description..."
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
                    ? "Saving..."
                    : editingLessonId
                      ? "Update Lesson"
                      : "Create Lesson"}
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
                    Cancel Edit
                  </button>
                )}
              </form>
            </div>

            <div className="teacher-created-lessons">
              <h3>Created Lessons ({lessons.length})</h3>

              {lessonsLoading ? (
                <p>Loading saved lessons...</p>
              ) : lessons.length === 0 ? (
                <p>No lessons created yet. Create your first lesson above.</p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {lessons.map((lesson) => (
                    <article key={lesson.id}>
                      <span>📚 {lesson.subject}</span>
                      <h3>{lesson.title}</h3>
                      <p>{lesson.description || "No description added."}</p>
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
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={lessonDeletingId === lesson.id}
                          onClick={async () => {
                            const confirmed = window.confirm(
                              "Are you sure you want to delete this lesson?"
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

                              setLessonSuccess("Lesson deleted successfully.");
                            } catch (error: any) {
                              console.error("Lesson deletion error:", error);
                              setLessonError(
                                error?.message || "Unable to delete lesson."
                              );
                            } finally {
                              setLessonDeletingId(null);
                            }
                          }}
                        >
                          {lessonDeletingId === lesson.id
                            ? "Deleting..."
                            : "Delete"}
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
              <span>RESOURCE MANAGEMENT</span>
              <h2>Learning Materials</h2>
              <p>Upload and organize PDF notes and video lessons.</p>
            </div>

            <div className="teacher-lesson-form">
              <h3>➕ Upload Learning Material</h3>

              <form onSubmit={uploadLearningMaterial}>
                <label>Material Title</label>
                <input
                  type="text"
                  placeholder="Enter material title"
                  value={materialTitle}
                  onChange={(e) => setMaterialTitle(e.target.value)}
                  required
                />

                <label>Material Description</label>
                <textarea
                  placeholder="Enter a short description"
                  rows={3}
                  value={materialDescription}
                  onChange={(e) => setMaterialDescription(e.target.value)}
                />

                <div className="teacher-lesson-fields">
                  <div>
                    <label>Material Type</label>
                    <select
                      value={materialType}
                      onChange={(e) => setMaterialType(e.target.value)}
                    >
                      <option value="PDF">PDF Notes</option>
                      <option value="Video">Video Lesson</option>
                    </select>
                  </div>

                  <div>
                    <label>Class</label>
                    <select
                      value={materialClass}
                      onChange={(e) => setMaterialClass(e.target.value)}
                      required
                    >
                      <option value="">Select Class</option>
                      {teacherClasses.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} - Section {cls.section}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Subject</label>
                    <select
                      value={materialSubjectId}
                      onChange={(e) => setMaterialSubjectId(e.target.value)}
                      required
                      disabled={materialSubjects.length === 0}
                    >
                      <option value="">Select Subject</option>
                      {materialSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.subject_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Language</label>
                    <select
                      value={materialLanguage}
                      onChange={(e) => setMaterialLanguage(e.target.value)}
                    >
                      <option>English</option>
                      <option>Kannada</option>
                    </select>
                  </div>
                </div>

                <label>Select PDF or Video File (Maximum 50 MB)</label>
                <input
                  id="learning-material-file"
                  type="file"
                  accept=".pdf,.mp4,.webm,application/pdf,video/mp4,video/webm"
                  onChange={(e) => {
                    setMaterialFile(e.target.files?.[0] || null);
                    setMaterialError("");
                  }}
                  required
                />

                {materialFile && (
                  <p>
                    Selected: {materialFile.name} (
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
                  disabled={
                    materialUploading ||
                    teacherClasses.length === 0 ||
                    materialSubjects.length === 0
                  }
                >
                  {materialUploading ? "Uploading..." : "Upload Material"}
                </button>
              </form>
            </div>

            <div className="teacher-created-lessons">
              <h3>Uploaded Materials ({materials.length})</h3>

              {materialsLoading ? (
                <p>Loading learning materials...</p>
              ) : materials.length === 0 ? (
                <p>No learning materials uploaded yet.</p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {materials.map((material) => (
                    <article key={material.id}>
                      <span>
                        {material.type === "PDF" ? "📄" : "🎥"} {material.type}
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
                          View Material
                        </button>

                        <button
                          type="button"
                          disabled={materialDeletingId === material.id}
                          onClick={() => deleteLearningMaterial(material)}
                        >
                          {materialDeletingId === material.id
                            ? "Deleting..."
                            : "Delete"}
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
              <span>ASSESSMENT MANAGEMENT</span>
              <h2>Tests & Assignments</h2>
              <p>Create assignments and track upcoming assessments.</p>
            </div>

            <div className="teacher-lesson-form">
              <h3>➕ Create New Assignment</h3>

              <form onSubmit={createAssignment}>
                <label>Assignment Title</label>
                <input
                  type="text"
                  placeholder="Enter assignment title"
                  value={assignmentTitle}
                  onChange={(e) => setAssignmentTitle(e.target.value)}
                  required
                />

                <label>Assignment Description</label>
                <textarea
                  placeholder="Enter assignment instructions (optional)"
                  rows={3}
                  value={assignmentDescription}
                  onChange={(e) =>
                    setAssignmentDescription(e.target.value)
                  }
                />

                <div className="teacher-lesson-fields">
                  <div>
                    <label>Select Class</label>
                    <select
                      value={assignmentClass}
                      onChange={(e) => setAssignmentClass(e.target.value)}
                      required
                    >
                      <option value="">Select Class</option>
                      {teacherClasses.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} - Section {cls.section}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Select Subject</label>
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
                          ? "No subjects available"
                          : "Select Subject"}
                      </option>
                      {assignmentSubjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.subject_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Due Date</label>
                    <input
                      type="date"
                      value={assignmentDueDate}
                      onChange={(e) => setAssignmentDueDate(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label>Maximum Marks</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="Maximum marks"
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
                  {assignmentSaving ? "Saving..." : "Create Assignment"}
                </button>
              </form>
            </div>

            <div className="teacher-created-lessons">
              <h3>Created Assignments ({assignments.length})</h3>

              {assignmentsLoading ? (
                <p>Loading saved assignments...</p>
              ) : assignmentError ? (
                <p style={{ color: "#dc2626", whiteSpace: "pre-wrap" }}>
                  {assignmentError}
                </p>
              ) : assignments.length === 0 ? (
                <p>No assignments created yet.</p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {assignments.map((assignment) => (
                    <article key={assignment.id}>
                      <span>📝 {assignment.subject}</span>
                      <h3>{assignment.title}</h3>
                      <p>{assignment.description || "No description added."}</p>
                      <p>{assignment.className}</p>
                      <small>
                        Due: {assignment.dueDate} · Maximum Marks:{" "}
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
                Student Submissions ({teacherSubmissions.length})
              </h3>

              {submissionsLoading ? (
                <p>Loading student submissions...</p>
              ) : submissionsError ? (
                <p style={{ color: "#dc2626" }}>{submissionsError}</p>
              ) : teacherSubmissions.length === 0 ? (
                <p>No student submissions received yet.</p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {teacherSubmissions.map((submission) => (
                    <article key={submission.id}>
                      <span>📩 {submission.status}</span>

                      <h3>{submission.studentName}</h3>

                      <p>
                        Assignment: {submission.assignmentTitle}
                      </p>

                      <p>
                        {submission.submissionText ||
                          "No written answer provided."}
                      </p>

                      <small>
                        Submitted:{" "}
                        {submission.submittedAt
                          ? new Date(
                              submission.submittedAt
                            ).toLocaleString()
                          : "Date unavailable"}
                      </small>

                      {submission.status === "Reviewed" && (
                        <>
                          <p>
                            Marks: {submission.marksObtained} /{" "}
                            {submission.maxMarks}
                          </p>
                          <p>
                            Feedback: {submission.feedback || "No feedback"}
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
                          ? "Edit Review"
                          : "Review Submission"}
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
                <h3>Review Student Submission</h3>

                <p>
                  Student: {reviewingSubmission.studentName}
                </p>

                <p>
                  Assignment: {reviewingSubmission.assignmentTitle}
                </p>

                <p>
                  Maximum Marks: {reviewingSubmission.maxMarks}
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
                    placeholder="Enter marks"
                    value={reviewMarks}
                    onChange={(e) => setReviewMarks(e.target.value)}
                    required
                  />

                  <textarea
                    value={reviewFeedback}
                    onChange={(e) => setReviewFeedback(e.target.value)}
                    placeholder="Enter feedback for the student..."
                    rows={4}
                  />

                  <button type="submit" disabled={reviewSaving}>
                    {reviewSaving ? "Saving..." : "Save Review"}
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
                    Cancel
                  </button>
                </form>
              </div>
            )}

          </section>
        ) : active === "Student Performance" ? (

          <section className="teacher-performance-page">
            <div className="teacher-section-heading">
              <span>ACADEMIC ANALYTICS</span>
              <h2>Student Performance</h2>
              <p>Record marks and monitor students' academic progress.</p>
            </div>

            <div className="teacher-lesson-form">
              <h3>➕ Record Student Marks</h3>

              <form
                onSubmit={(e) => {
                  e.preventDefault();

                  const marks = Number(performanceMarks);
                  const maxMarks = Number(performanceMaxMarks);

                  if (
                    !performanceStudent ||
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
                      student: performanceStudent,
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
                      <option key={student.id} value={student.id}>
  {student.name} - {student.className}
</option>
                    ))}
                  </select>

                  <select
                    value={performanceSubject}
                    onChange={(e) => setPerformanceSubject(e.target.value)}
                  >
                    <option>English</option>
                    <option>Kannada</option>
                    <option>Mathematics</option>
                    <option>Science</option>
                  </select>

                  <select
                    value={performanceAssessment}
                    onChange={(e) =>
                      setPerformanceAssessment(e.target.value)
                    }
                  >
                    <option>Test</option>
                    <option>Assignment</option>
                    <option>Quiz</option>
                  </select>

                  <input
                    type="number"
                    min="0"
                    placeholder="Marks obtained"
                    value={performanceMarks}
                    onChange={(e) => setPerformanceMarks(e.target.value)}
                    required
                  />

                  <input
                    type="number"
                    min="1"
                    placeholder="Maximum marks"
                    value={performanceMaxMarks}
                    onChange={(e) => setPerformanceMaxMarks(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" disabled={teacherStudents.length === 0}>
                  Save Performance
                </button>
              </form>

              {teacherStudents.length === 0 && (
                <p>No assigned students are available.</p>
              )}
            </div>

            <div className="teacher-created-lessons">
              <h3>Performance Records ({performanceRecords.length})</h3>

              {performanceRecords.length === 0 ? (
                <p>No performance records added yet.</p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {performanceRecords.map((record) => (
                    <article key={record.id}>
                      <span>📊 {record.subject}</span>
                      <h3>{record.student}</h3>
                      <p>{record.assessment}</p>
                      <small>
                        Marks: {record.marks} / {record.maxMarks} ·{" "}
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
              <span>CLASSROOM MANAGEMENT</span>
              <h2>Daily Records</h2>
              <p>Maintain attendance and daily learning activities.</p>
            </div>

            <div className="teacher-lesson-form">
              <h3>➕ Add Daily Record</h3>

             
<form onSubmit={saveDailyRecord}>
  <div className="teacher-lesson-fields">
    <select
      value={recordStudent}
      onChange={(e) => setRecordStudent(e.target.value)}
      required
      disabled={teacherStudents.length === 0}
    >
      <option value="">Select Student</option>
      {teacherStudents.map((student) => (
        <option key={student.id} value={student.id}>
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
      <option value="Present">Present</option>
      <option value="Absent">Absent</option>
      <option value="Late">Late</option>
    </select>

    <input
      type="text"
      placeholder="Daily activity or lesson completed"
      value={recordActivity}
      onChange={(e) => setRecordActivity(e.target.value)}
      required
    />

    <input
      type="text"
      placeholder="Teacher remarks (optional)"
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
    {dailyRecordSaving ? "Saving..." : "Save Daily Record"}
  </button>
</form>


              {teacherStudents.length === 0 && (
                <p>No assigned students are available.</p>
              )}
            </div>

            <div className="teacher-created-lessons">
              <h3>Daily Records ({dailyRecords.length})</h3>

              {dailyRecords.length === 0 ? (
                <p>No daily records added yet.</p>
              ) : (
                <div className="teacher-created-lesson-grid">
                  {dailyRecords.map((record) => (
                    <article key={record.id}>
                      <span>📅 {record.date}</span>
                      <h3>{record.student}</h3>
                      <p>Attendance: {record.attendance}</p>
                      <p>Activity: {record.activity}</p>
                      <small>{record.remarks || "No remarks added"}</small>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : active === "Settings" ? (
          <section className="teacher-settings-page">
            <div className="teacher-section-heading">
              <span>ACCOUNT PREFERENCES</span>
              <h2>Settings</h2>
              <p>View your teacher profile and manage preferences.</p>
            </div>

            <div className="teacher-settings-card">
              <h3>👤 Teacher Profile</h3>

              <div className="teacher-settings-fields">
                <label>
                  Teacher Name
                  <input type="text" value={teacherName} readOnly />
                </label>

                <label>
                  Email Address
                  <input type="email" value={teacherEmail} readOnly />
                </label>
              </div>
            </div>

            <div className="teacher-settings-card">
              <h3>🌐 Language Preferences</h3>

              <label>
                Preferred Language
                <select
                  value={teacherLanguage}
                  onChange={(e) => setTeacherLanguage(e.target.value)}
                >
                  <option>English</option>
                  <option>Kannada</option>
                </select>
              </label>

              <p>Language changes are currently local to this page.</p>
            </div>

            <div className="teacher-settings-card">
              <h3>🔔 Notifications</h3>

              <label className="teacher-notification-option">
                <span>Enable notifications</span>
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
            <h2>{active}</h2>
            <p>This section is ready for the next development phase.</p>
            <button onClick={() => setActive("Overview")}>
              ← Back to Overview
            </button>
          </section>
        )}

        <footer className="teacher-footer">
          © 2026 PRAGATHI · LEARN · EXPLORE · GROW
        </footer>
      </section>
    </main>
  );
}