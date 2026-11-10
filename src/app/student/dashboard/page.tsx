
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const subjects = [
  { name: "Mathematics", icon: "🔢", lessons: 24, progress: 75 },
  { name: "English", icon: "📖", lessons: 18, progress: 60 },
  { name: "Kannada", icon: "ಕ", lessons: 20, progress: 85 },
  { name: "Science", icon: "🔬", lessons: 16, progress: 45 },
];

const activities = [
  { title: "Introduction to Numbers", subject: "Mathematics", time: "Today", icon: "🔢" },
  { title: "Basic English Grammar", subject: "English", time: "Yesterday", icon: "📖" },
  { title: "Our Environment", subject: "Science", time: "2 days ago", icon: "🌱" },
];

const progressData = {
  overallMarks: 82,
  overallGrade: "A",
  completedLessons: 12,
  totalLessons: 20,
  subjects: [
    { name: "Mathematics", icon: "🔢", marks: 88, grade: "A", progress: 75 },
    { name: "English", icon: "📖", marks: 76, grade: "B", progress: 60 },
    { name: "Kannada", icon: "ಕ", marks: 92, grade: "A+", progress: 85 },
    { name: "Science", icon: "🔬", marks: 72, grade: "B", progress: 45 },
  ],
  assessments: [
    { title: "Numbers Quiz", subject: "Mathematics", marks: "18/20", date: "Nov 06" },
    { title: "Grammar Test", subject: "English", marks: "15/20", date: "Nov 04" },
    { title: "Environment Quiz", subject: "Science", marks: "16/20", date: "Nov 02" },
  ],
  improvements: ["Fractions", "English Grammar", "Basic Science Concepts"],
};

const testsData = {
  upcomingTests: [
    {
      title: "Mathematics Unit Test",
      subject: "Mathematics",
      date: "Nov 12, 2026",
      time: "10:00 AM",
      status: "Upcoming",
    },
    {
      title: "English Grammar Test",
      subject: "English",
      date: "Nov 15, 2026",
      time: "11:00 AM",
      status: "Upcoming",
    },
  ],
  results: [
    {
      title: "Numbers Quiz",
      subject: "Mathematics",
      marks: "18/20",
      feedback: "Excellent work!",
    },
    {
      title: "Grammar Test",
      subject: "English",
      marks: "15/20",
      feedback: "Good effort. Keep practising!",
    },
  ],
};

const offlineMaterials = [
  {
    id: 1,
    title: "Introduction to Numbers",
    subject: "Mathematics",
    type: "Video",
    size: "24 MB",
    duration: "12 min",
    icon: "🎥",
  },
  {
    id: 2,
    title: "Basic English Grammar",
    subject: "English",
    type: "PDF",
    size: "3 MB",
    duration: "8 pages",
    icon: "📄",
  },
  {
    id: 3,
    title: "Our Environment",
    subject: "Science",
    type: "Video",
    size: "32 MB",
    duration: "15 min",
    icon: "🎥",
  },
  {
    id: 4,
    title: "Kannada Learning Notes",
    subject: "Kannada",
    type: "PDF",
    size: "2 MB",
    duration: "6 pages",
    icon: "📄",
  },
];

const achievementsData = {
  points: 450,
  level: "Learning Explorer",
  badges: [
    {
      title: "Quick Learner",
      description: "Completed 5 learning lessons",
      icon: "⚡",
      earned: true,
    },
    {
      title: "Math Star",
      description: "Scored well in Mathematics",
      icon: "🔢",
      earned: true,
    },
    {
      title: "Reading Champion",
      description: "Completed reading activities",
      icon: "📚",
      earned: true,
    },
    {
      title: "Perfect Attendance",
      description: "Maintain excellent attendance",
      icon: "🌟",
      earned: false,
    },
    {
      title: "Quiz Master",
      description: "Complete 10 quizzes",
      icon: "🏆",
      earned: false,
    },
    {
      title: "Science Explorer",
      description: "Complete all Science activities",
      icon: "🔬",
      earned: false,
    },
  ],
};

const studentSettings = {
  name: "Student Name",
  studentId: "STU001",
  school: "Government Primary School",
  className: "Class 5",
  section: "A",
  language: "English",
};

type StudentAssignment = {
  id: string;
  title: string;
  description: string | null;
  subject: string;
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
type StudentLearningMaterial = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  subject: string;
  language: string;
  filePath: string;
};
type StudentClass = {
  id: string;
  class_name: string;
  section: string | null;
};

type StudentSubject = {
  id: string;
  subject_name: string;
};

export default function StudentDashboard() {

  const [active, setActive] = useState("Overview");
  const [language, setLanguage] = useState("English");

  const [studentClasses, setStudentClasses] = useState<StudentClass[]>([]);
  const [studentSubjects, setStudentSubjects] = useState<StudentSubject[]>([]);
  const [classesLoading, setClassesLoading] = useState(false);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [academicError, setAcademicError] = useState("");

  const [dailyRecords, setDailyRecords] = useState({
    attendance: { present: 0, absent: 0, percentage: 0 },
    activities: [] as {
      title: string;
      subject: string;
      time: string;
      status: string;
    }[],
    remarks: [] as {
      teacher: string;
      message: string;
      date: string;
    }[],
  });
  const [dailyRecordsLoading, setDailyRecordsLoading] = useState(false);
  const [dailyRecordsError, setDailyRecordsError] = useState("");

  const [studentAssignments, setStudentAssignments] = useState<StudentAssignment[]>([]);
  const [studentMaterials, setStudentMaterials] = useState<StudentLearningMaterial[]>([]);
  const [offlineSavedMaterials, setOfflineSavedMaterials] = useState<StudentLearningMaterial[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsError, setMaterialsError] = useState("");
  const [downloadedMaterialIds, setDownloadedMaterialIds] = useState<string[]>([]);
  const [downloadedMaterialsLoaded, setDownloadedMaterialsLoaded] = useState(false);

  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const [assignmentsError, setAssignmentsError] = useState("");
  const [studentSubmissions, setStudentSubmissions] = useState<Record<string, StudentSubmission>>({});
  const [selectedAssignment, setSelectedAssignment] = useState<StudentAssignment | null>(null);
  const [submissionText, setSubmissionText] = useState("");
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [submissionSuccess, setSubmissionSuccess] = useState("");


async function downloadOfflineMaterial(material: StudentLearningMaterial) {
  try {
    const cache = await caches.open("pragathi-learning-materials-v1");
    const cacheKey = `/pragathi-offline/${material.id}`;

    let response = await cache.match(cacheKey);

    if (!response) {
      const { data, error } = await supabase.storage
        .from("learning-materials")
        .createSignedUrl(material.filePath, 3600);

      if (error) throw error;

      const fileResponse = await fetch(data.signedUrl);

      if (!fileResponse.ok) {
        throw new Error("Unable to download this material.");
      }

      response = fileResponse.clone();
      await cache.put(cacheKey, fileResponse);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    const extension =
      material.type === "PDF"
        ? "pdf"
        : blob.type.includes("webm")
          ? "webm"
          : "mp4";

    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${material.title}.${extension}`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

    // Save downloaded material details locally.
    const saved = localStorage.getItem(
      "pragathi-offline-material-details"
    );

    const previousMaterials: StudentLearningMaterial[] = saved
      ? JSON.parse(saved)
      : [];

    const updatedMaterials = [
      ...previousMaterials.filter(
        (item) => item.id !== material.id
      ),
      material,
    ];

    localStorage.setItem(
      "pragathi-offline-material-details",
      JSON.stringify(updatedMaterials)
    );

    setOfflineSavedMaterials(updatedMaterials);

    setDownloadedMaterialIds((previous) =>
      previous.includes(material.id)
        ? previous
        : [...previous, material.id]
    );
  } catch (error) {
    console.error("OFFLINE DOWNLOAD ERROR:", error);

    alert(
      error instanceof Error
        ? error.message
        : "Unable to download this material."
    );
  }
}


async function openOfflineMaterial(material: StudentLearningMaterial) {
  try {
    const cache = await caches.open("pragathi-learning-materials-v1");
    const cacheKey = `/pragathi-offline/${material.id}`;

    const response = await cache.match(cacheKey);

    if (!response) {
      alert("This material has not been downloaded yet.");
      return;
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    window.open(objectUrl, "_blank");

    setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 60000);
  } catch (error) {
    console.error("OFFLINE MATERIAL OPEN ERROR:", error);
    alert("Unable to open this offline material.");
  }
}

  useEffect(() => {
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
        throw new Error("Please sign in to view your classes and subjects.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("school_id, role")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;

      if (!profile?.school_id) {
        throw new Error("Your school information was not found.");
      }

      if (profile.role?.trim().toLowerCase() !== "student") {
        throw new Error("This page is only available to student accounts.");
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

      if (classIds.length > 0) {
        const { data: classData, error: classError } = await supabase
          .from("classes")
          .select("id, class_name, section")
          .eq("school_id", profile.school_id)
          .in("id", classIds);

        if (classError) throw classError;

        setStudentClasses(classData || []);
      } else {
        setStudentClasses([]);
      }

      const { data: subjectData, error: subjectError } = await supabase
        .from("subjects")
        .select("id, subject_name")
        .eq("school_id", profile.school_id)
        .order("subject_name");

      if (subjectError) throw subjectError;

      setStudentSubjects(subjectData || []);
    } catch (error) {
      console.error("STUDENT CLASSES AND SUBJECTS ERROR:", error);

      setAcademicError(
        error instanceof Error
          ? error.message
          : "Unable to load your classes and subjects."
      );
    } finally {
      setClassesLoading(false);
      setSubjectsLoading(false);
    }
  }

  loadStudentClassesAndSubjects();
}, []);

useEffect(() => {
  async function loadStudentDailyRecords() {
    try {
      setDailyRecordsLoading(true);
      setDailyRecordsError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please sign in to view your daily records.");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("school_id, role")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      if (!profile?.school_id) {
        throw new Error("Student school information was not found.");
      }

      if (profile.role?.trim().toLowerCase() !== "student") {
        throw new Error("This page is only available to student accounts.");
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
      console.log(
  "STUDENT DAILY RECORDS RESULT:",
  JSON.stringify(
    {
      dailyRecords: dailyResult.data,
      dailyError: dailyResult.error,
      attendance: attendanceResult.data,
      attendanceError: attendanceResult.error,
    },
    null,
    2
  )
);

      if (dailyResult.error) throw dailyResult.error;
      if (attendanceResult.error) throw attendanceResult.error;

      const attendanceRows = attendanceResult.data || [];

      const present = attendanceRows.filter(
        (row) => row.status === "Present"
      ).length;

      const absent = attendanceRows.filter(
        (row) => row.status === "Absent"
      ).length;

      const percentage =
        attendanceRows.length > 0
          ? Math.round((present / attendanceRows.length) * 100)
          : 0;

      const formatDate = (date: string) =>
        new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });

      const activityRows = dailyResult.data || [];

      setDailyRecords({
        attendance: {
          present,
          absent,
          percentage,
        },
        activities: activityRows.map((row) => ({
          title: row.activity,
          subject: "Learning Activity",
          time: formatDate(row.record_date),
          status: "Completed",
        })),
        remarks: activityRows
          .filter((row) => Boolean(row.remarks?.trim()))
          .map((row) => ({
            teacher: "Class Teacher",
            message: row.remarks as string,
            date: formatDate(row.record_date),
          })),
      });
    } catch (error) {
      console.error("STUDENT DAILY RECORDS FETCH ERROR:", error);

      setDailyRecordsError(
        error instanceof Error
          ? error.message
          : "Unable to load daily records."
      );
    } finally {
      setDailyRecordsLoading(false);
    }
  }

  loadStudentDailyRecords();
}, []);

useEffect(() => {
  async function loadStudentMaterials() {
    try {
      setMaterialsLoading(true);
      setMaterialsError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please sign in to view learning materials.");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("school_id, role")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      if (!profile?.school_id) {
        throw new Error("Student school information was not found.");
      }

      if (profile.role?.trim().toLowerCase() !== "student") {
        throw new Error("This page is only available to student accounts.");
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

      const { data: materials, error: materialsError } = await supabase
        .from("learning_materials")
        .select(
          "id, title, description, material_type, file_path, language, subject_id"
        )
        .eq("school_id", profile.school_id)
        .in("class_id", classIds)
        .order("created_at", { ascending: false });

      if (materialsError) throw materialsError;

      const subjectIds = [
        ...new Set(
          (materials || [])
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
        (materials || []).map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          type: item.material_type,
          subject: item.subject_id
            ? subjectMap[item.subject_id] || "Subject"
            : "General",
          language: item.language || "English",
          filePath: item.file_path,
        }))
      );
    } catch (error) {
      console.error("STUDENT MATERIALS FETCH ERROR:", error);

      setMaterialsError(
        error instanceof Error
          ? error.message
          : "Unable to load learning materials."
      );
    } finally {
      setMaterialsLoading(false);
    }
  }

  loadStudentMaterials();
}, []);




useEffect(() => {
  const loadDownloadedMaterials = async () => {
    try {
      const saved = localStorage.getItem(
        "pragathi-downloaded-materials"
      );

      const savedDetails = localStorage.getItem(
        "pragathi-offline-material-details"
      );

      const parsedIds: unknown = saved
        ? JSON.parse(saved)
        : [];

      const parsedDetails: unknown = savedDetails
        ? JSON.parse(savedDetails)
        : [];

      const savedIds = Array.isArray(parsedIds)
        ? parsedIds.filter(
            (id): id is string => typeof id === "string"
          )
        : [];

      const details: StudentLearningMaterial[] =
        Array.isArray(parsedDetails) ? parsedDetails : [];

      if (!("caches" in window)) {
        setDownloadedMaterialIds([]);
        setOfflineSavedMaterials([]);
        return;
      }

      const cache = await caches.open(
        "pragathi-learning-materials-v1"
      );

      const verifiedIds: string[] = [];

      for (const id of savedIds) {
        const response = await cache.match(
          `/pragathi-offline/${id}`
        );

        if (response) {
          verifiedIds.push(id);
        }
      }

      const verifiedMaterials = details.filter(
        (material) => verifiedIds.includes(material.id)
      );

      setDownloadedMaterialIds(verifiedIds);
      setOfflineSavedMaterials(verifiedMaterials);

      localStorage.setItem(
        "pragathi-downloaded-materials",
        JSON.stringify(verifiedIds)
      );

      localStorage.setItem(
        "pragathi-offline-material-details",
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



useEffect(() => {
  if (!downloadedMaterialsLoaded) return;

  localStorage.setItem(
    "pragathi-downloaded-materials",
    JSON.stringify(downloadedMaterialIds)
  );
}, [downloadedMaterialIds, downloadedMaterialsLoaded]);



  // Fetch assignments and existing student submissions.
  useEffect(() => {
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
          throw new Error("Please sign in to view your assignments.");
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, school_id, role")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;

        if (!profile) {
          throw new Error("Student profile was not found.");
        }

        if (profile.role?.trim().toLowerCase() !== "student") {
          throw new Error(`Invalid student role: ${profile.role}`);
        }

        if (!profile.school_id) {
          throw new Error("Student school ID is missing.");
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

        const { data: assignments, error: assignmentError } = await supabase
          .from("assignments")
          .select("id, title, description, due_date, max_marks, class_id, subject_id")
          .eq("school_id", profile.school_id)
          .in("class_id", classIds)
          .order("due_date", { ascending: true });

        if (assignmentError) throw assignmentError;

        const subjectIds = [
          ...new Set(
            (assignments || [])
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

        const mappedAssignments: StudentAssignment[] = (assignments || []).map(
          (assignment) => ({
            id: assignment.id,
            title: assignment.title,
            description: assignment.description,
            subject: assignment.subject_id
              ? subjectMap[assignment.subject_id] || "Subject"
              : "General",
            dueDate: assignment.due_date,
            maxMarks: assignment.max_marks,
          })
        );

        setStudentAssignments(mappedAssignments);

        // Fetch submissions belonging to this logged-in student.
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
            : "Unable to load assignments."
        );
      } finally {
        setAssignmentsLoading(false);
      }
    };

    fetchAssignments();
  }, []);

  // Submit a text answer to Supabase.
  const submitAssignment = async () => {
    if (!selectedAssignment) return;

    const answer = submissionText.trim();

    if (!answer) {
      setSubmissionError("Please write your answer before submitting.");
      return;
    }

    if (studentSubmissions[selectedAssignment.id]) {
      setSubmissionError("You have already submitted this assignment.");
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
        throw new Error("Please sign in again before submitting.");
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
      setSubmissionSuccess("Your assignment has been submitted successfully!");
    } catch (error) {
      console.error("STUDENT SUBMISSION ERROR:", error);

      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "23505"
      ) {
        setSubmissionError("You have already submitted this assignment.");
      } else {
        setSubmissionError(
          error instanceof Error
            ? error.message
            : "Unable to submit your assignment."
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

  const menu = [
    "Overview",
    "My Classes",
    "My Subjects",
    "Learning Materials",
    "Tests & Assignments",
    "Academic Progress",
    "Daily Records",
    "Offline Downloads",
    "Achievements",
    "Settings",
  ];
  const materialsToDisplay =
  studentMaterials.length > 0
    ? studentMaterials
    : offlineSavedMaterials;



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

        <p className="student-menu-label">LEARNING MENU</p>

        <nav className="student-menu">
          {menu.map((item, index) => (
            <button
              key={item}
              className={
                active === item
                  ? "student-menu-item selected"
                  : "student-menu-item"
              }
              onClick={() => setActive(item)}
            >
              <span>
                {[
                  "⌂",
                  "▣",
                  "▤",
                  "📚",
                  "✎",
                  "📊",
                  "📅",
                  "⬇",
                  "🏆",
                  "⚙",
                ][index]}
              </span>
              {item}
            </button>
          ))}
        </nav>

        <div className="student-sidebar-bottom">
          <div className="student-help-icon">💡</div>
          <strong>Keep Learning!</strong>
          <p>Every small step takes you closer to your dreams.</p>
        </div>

        <a href="/login" className="student-logout">
          ↪ Sign Out
        </a>
      </aside>

      <section className="student-main">
        <header className="student-topbar">
          <div>
            <span className="student-breadcrumb">
              STUDENT PORTAL / {active.toUpperCase()}
            </span>
            <h2>{active}</h2>
          </div>

          <div className="student-top-actions">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option>English</option>
              <option>ಕನ್ನಡ</option>
            </select>
            <div className="student-avatar">S</div>
          </div>
        </header>

        {active === "Overview" ? (
          <>
            <section className="student-welcome">
              <div>
                <span>✦ YOUR LEARNING JOURNEY</span>
                <h1>Hello, Student! 👋</h1>
                <p>
                  Welcome back! Ready to discover something wonderful today?
                </p>
                <button onClick={() => setActive("My Subjects")}>
                  Continue Learning →
                </button>
              </div>
              <div className="student-welcome-art">🎓</div>
            </section>

            <section className="student-stats">
              <article>
                <span>📚</span>
                <strong>{classesLoading ? "…" : studentClasses.length}</strong>
                <small>My Classes</small>
              </article>
              <article>
                <span>📖</span>
                <strong>{subjectsLoading ? "…" : studentSubjects.length}</strong>
                <small>My Subjects</small>
              </article>
              <article>
                <span>✓</span>
                <strong>{studentMaterials.length}</strong>
                <small>Learning Materials</small>
              </article>
              <article>
                <span>🏆</span>
                <strong>{studentAssignments.length}</strong>
                <small>Assignments</small>
              </article>
            </section>

            <section className="student-section">
              <div className="student-section-heading">
                <div>
                  <span>YOUR LEARNING</span>
                  <h2>My Subjects</h2>
                </div>
                <button onClick={() => setActive("My Subjects")}>
                  View all →
                </button>
              </div>

              <div className="student-subject-grid">
                {studentSubjects.slice(0, 4).map((subject) => (
                  <article className="student-subject-card" key={subject.id}>
                    <div className="student-subject-icon">📘</div>
                    <h3>{subject.subject_name}</h3>
                    <p>
                      {studentMaterials.filter((material) => material.subject === subject.subject_name).length}
                      {" "}learning materials
                    </p>
                    <button onClick={() => setActive("Learning Materials")}>
                      Explore Materials →
                    </button>
                  </article>
                ))}
                {studentSubjects.length === 0 && (
                  <p>No school subjects have been added yet.</p>
                )}
              </div>
            </section>

            <section className="student-section">
              <div className="student-section-heading">
                <div>
                  <span>RECENT ACTIVITY</span>
                  <h2>Continue Where You Left</h2>
                </div>
                <button onClick={() => setActive("Learning Materials")}>
                  View all →
                </button>
              </div>

              <div className="student-activity-list">
                {dailyRecords.activities.slice(0, 4).map((activity, index) => (
                  <article className="student-activity" key={`${activity.title}-${index}`}>
                    <span className="student-activity-icon">📚</span>
                    <div>
                      <strong>{activity.title}</strong>
                      <small>{activity.subject}</small>
                    </div>
                    <time>{activity.time}</time>
                    <span>{activity.status}</span>
                  </article>
                ))}
                {dailyRecords.activities.length === 0 && (
                  <p>No recent learning activity has been recorded yet.</p>
                )}
              </div>
            </section>
          </>
        ) : active === "My Classes" ? (
          <section className="student-section">
            <div className="student-section-heading">
              <span>YOUR ENROLMENT</span>
              <h2>My Classes</h2>
              <p>Classes assigned to your student account.</p>
            </div>
            {classesLoading ? (
              <div className="student-placeholder">Loading your classes...</div>
            ) : academicError ? (
              <div className="student-placeholder">
                <p>{academicError}</p>
              </div>
            ) : studentClasses.length === 0 ? (
              <div className="student-placeholder">
                <h3>No class enrolment found</h3>
                <p>Ask your School Admin to add your account to a class.</p>
              </div>
            ) : (
              <div className="student-subject-grid">
                {studentClasses.map((item) => (
                  <article className="student-subject-card" key={item.id}>
                    <div className="student-subject-icon">🏫</div>
                    <h3>{item.class_name}</h3>
                    <p>Section: {item.section || "Not assigned"}</p>
                    <button type="button" onClick={() => setActive("My Subjects")}>
                      View Subjects →
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : active === "My Subjects" ? (
          <section className="student-section">
            <div className="student-section-heading">
              <span>YOUR CURRICULUM</span>
              <h2>My Subjects</h2>
              <p>Subjects currently listed for your school.</p>
            </div>
            {subjectsLoading ? (
              <div className="student-placeholder">Loading subjects...</div>
            ) : academicError ? (
              <div className="student-placeholder"><p>{academicError}</p></div>
            ) : studentSubjects.length === 0 ? (
              <div className="student-placeholder">
                <h3>No subjects available</h3>
                <p>Your School Admin needs to add subjects for your school.</p>
              </div>
            ) : (
              <div className="student-subject-grid">
                {studentSubjects.map((subject) => {
                  const materialCount = studentMaterials.filter(
                    (material) => material.subject === subject.subject_name
                  ).length;
                  const assignmentCount = studentAssignments.filter(
                    (assignment) => assignment.subject === subject.subject_name
                  ).length;
                  return (
                    <article className="student-subject-card" key={subject.id}>
                      <div className="student-subject-icon">📘</div>
                      <h3>{subject.subject_name}</h3>
                      <p>{materialCount} learning materials</p>
                      <p>{assignmentCount} assignments</p>
                      <button type="button" onClick={() => setActive("Learning Materials")}>
                        Explore Materials →
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
            <p className="student-description">
              Subject list is school-wide because a class-to-subject mapping has not yet been configured.
            </p>
          </section>
          ) : active === "My Classes" ? (
  <section className="student-academic-section">
    <h2>My Classes</h2>
    <p>View the classes assigned to you.</p>

    {classesLoading ? (
      <p>Loading your classes...</p>
    ) : academicError ? (
      <p>{academicError}</p>
    ) : studentClasses.length === 0 ? (
      <p>You have not been assigned to a class yet.</p>
    ) : (
      <div className="student-academic-grid">
        {studentClasses.map((item) => (
          <div className="student-academic-card" key={item.id}>
            <h3>{item.class_name}</h3>
            <p>Section: {item.section || "Not assigned"}</p>
          </div>
        ))}
      </div>
    )}
  </section>

) : active === "My Subjects" ? (
  <section className="student-academic-section">
    <h2>My Subjects</h2>
    <p>Explore the subjects available at your school.</p>

    {subjectsLoading ? (
      <p>Loading subjects...</p>
    ) : academicError ? (
      <p>{academicError}</p>
    ) : studentSubjects.length === 0 ? (
      <p>No subjects have been added by your school yet.</p>
    ) : (
      <div className="student-academic-grid">
        {studentSubjects.map((item) => (
          <div className="student-academic-card" key={item.id}>
            <h3>{item.subject_name}</h3>
            <p>Learning subject</p>
          </div>
        ))}
      </div>
    )}
  </section>

        ) : active === "Academic Progress" ? (
          <section className="academic-progress">
            <div className="academic-summary">
              <div>
                <span>OVERALL PERFORMANCE</span>
                <h1>{progressData.overallMarks}%</h1>
                <p>Keep learning and improving every day!</p>
              </div>
              <div className="academic-grade">
                <span>YOUR GRADE</span>
                <strong>{progressData.overallGrade}</strong>
              </div>
            </div>

            <div className="academic-stats">
              <article>
                <span>📚</span>
                <strong>
                  {progressData.completedLessons}/{progressData.totalLessons}
                </strong>
                <small>Lessons Completed</small>
              </article>
              <article>
                <span>🏆</span>
                <strong>{progressData.overallMarks}%</strong>
                <small>Overall Marks</small>
              </article>
              <article>
                <span>📊</span>
                <strong>{progressData.subjects.length}</strong>
                <small>Subjects Tracked</small>
              </article>
            </div>

            <div className="academic-section">
              <span>SUBJECT-WISE PERFORMANCE</span>
              <h2>My Academic Progress</h2>

              <div className="academic-subject-grid">
                {progressData.subjects.map((subject) => (
                  <article className="academic-subject-card" key={subject.name}>
                    <div className="academic-subject-heading">
                      <span>{subject.icon}</span>
                      <strong>{subject.name}</strong>
                      <b>{subject.grade}</b>
                    </div>
                    <h3>{subject.marks}%</h3>
                    <small>Assessment Marks</small>

                    <div className="student-progress-info">
                      <span>Learning Progress</span>
                      <strong>{subject.progress}%</strong>
                    </div>
                    <div className="student-progress">
                      <div style={{ width: `${subject.progress}%` }} />
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="academic-section">
              <span>ASSESSMENT HISTORY</span>
              <h2>Recent Test Results</h2>

              <div className="academic-results">
                {progressData.assessments.map((test) => (
                  <article key={test.title}>
                    <div>
                      <strong>{test.title}</strong>
                      <small>
                        {test.subject} · {test.date}
                      </small>
                    </div>
                    <b>{test.marks}</b>
                  </article>
                ))}
              </div>
            </div>

            <div className="academic-improve">
              <span>💡</span>
              <div>
                <h3>Topics to Improve</h3>
                <p>Spend some extra learning time on these topics.</p>
                <ul>
                  {progressData.improvements.map((topic) => (
                    <li key={topic}>{topic}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

) : active === "Learning Materials" ? (
  <section className="student-section">
    <div className="student-section-heading">
      <span>YOUR STUDY RESOURCES</span>
      <h2>Learning Materials</h2>
      <p>Lessons and study resources shared by your teachers.</p>
    </div>

    
{materialsLoading && materialsToDisplay.length === 0 ? (
  <div className="student-placeholder">
    Loading learning materials...
  </div>
) : materialsToDisplay.length === 0 ? (
  <div className="student-placeholder">
    <h3>No learning materials available</h3>
    <p>
      {materialsError
        ? "Connect to the internet to load your learning materials."
        : "Your teachers have not uploaded materials for your classes yet."}
    </p>
  </div>
) : (
  <div className="offline-grid">
    {materialsToDisplay.map((material) => {
      const isDownloaded = downloadedMaterialIds.includes(material.id);

      return (
        <article className="offline-card" key={material.id}>
          <div className="offline-card-icon">
            {material.type === "PDF" ? "📄" : "🎥"}
          </div>

          <span className="offline-type">{material.type}</span>
          <h3>{material.title}</h3>
          <p>{material.subject}</p>

          <div className="offline-details">
            <span>{material.language}</span>
            <span>
              {isDownloaded ? "Available offline" : "Not downloaded"}
            </span>
          </div>

          {isDownloaded && (
            <button
              className="offline-download-btn"
              type="button"
              onClick={() => openOfflineMaterial(material)}
            >
              Open Offline
            </button>
          )}

          <button
            className="offline-download-btn"
            type="button"
            onClick={() => downloadOfflineMaterial(material)}
          >
            {isDownloaded ? "↓ Download Again" : "↓ Download Material"}
          </button>
        </article>
      );
    })}
  </div>
)}


    <div className="offline-sync">
      <span>🔄</span>
      <div>
        <h3>Offline Learning</h3>
        <p>
          Downloaded materials are saved in your browser's local cache.
          You can access the cached files without requesting them again
          from the server.
        </p>
      </div>
    </div>
  </section>

) : active === "Tests & Assignments" ? (
  <section className="student-section">
    <div className="student-section-heading">
      <span>YOUR CLASSWORK</span>
      <h2>Tests & Assignments</h2>
      <p>Assignments shared by your teachers. Submit your answer and check teacher feedback.</p>
    </div>
    {assignmentsLoading ? (
      <div className="student-placeholder">Loading assignments...</div>
    ) : assignmentsError ? (
      <div className="student-placeholder">
        <h3>Unable to load assignments</h3>
        <p>{assignmentsError}</p>
      </div>
    ) : studentAssignments.length === 0 ? (
      <div className="student-placeholder">
        <h3>No assignments available</h3>
        <p>Your teachers have not assigned any work to your enrolled classes yet.</p>
      </div>
    ) : (
      <div className="offline-grid">
        {studentAssignments.map((assignment) => {
          const submission = studentSubmissions[assignment.id];
          return (
            <article className="offline-card" key={assignment.id}>
              <div className="offline-card-icon">📝</div>
              <span className="offline-type">{assignment.subject}</span>
              <h3>{assignment.title}</h3>
              <p>{assignment.description || "No additional instructions."}</p>
              <div className="offline-details">
                <span>Due: {new Date(assignment.dueDate).toLocaleDateString("en-IN")}</span>
                <span>Max marks: {assignment.maxMarks}</span>
              </div>
              <p>
                Status: <strong>{submission?.status || "Not submitted"}</strong>
              </p>
              {submission?.status === "Reviewed" && (
                <p>
                  Marks: {submission.marks_obtained ?? "Not provided"} / {assignment.maxMarks}
                </p>
              )}
              <button
                className="offline-download-btn"
                type="button"
                onClick={() => openAssignment(assignment)}
              >
                {submission ? "View Submission & Feedback" : "Open Assignment"}
              </button>
            </article>
          );
        })}
      </div>
    )}
  </section>
) : active === "Daily Records" ? (
  <section className="student-section">
    <div className="student-section-heading">
      <span>YOUR SCHOOL ACTIVITY</span>
      <h2>Daily Records</h2>
      <p>Attendance, learning activities and teacher remarks recorded for you.</p>
    </div>
    {dailyRecordsLoading ? (
      <div className="student-placeholder">Loading daily records...</div>
    ) : dailyRecordsError ? (
      <div className="student-placeholder">
        <h3>Unable to load daily records</h3>
        <p>{dailyRecordsError}</p>
      </div>
    ) : (
      <>
        <div className="student-stats">
          <article><span>✓</span><strong>{dailyRecords.attendance.present}</strong><small>Days Present</small></article>
          <article><span>—</span><strong>{dailyRecords.attendance.absent}</strong><small>Days Absent</small></article>
          <article><span>📊</span><strong>{dailyRecords.attendance.percentage}%</strong><small>Attendance</small></article>
          <article><span>📚</span><strong>{dailyRecords.activities.length}</strong><small>Recorded Activities</small></article>
        </div>
        <div className="academic-section">
          <h2>Learning Activities</h2>
          {dailyRecords.activities.length === 0 ? (
            <p>No learning activities have been recorded yet.</p>
          ) : (
            <div className="academic-results">
              {dailyRecords.activities.map((activity, index) => (
                <article key={`${activity.title}-${index}`}>
                  <div><strong>{activity.title}</strong><small>{activity.subject} · {activity.time}</small></div>
                  <b>{activity.status}</b>
                </article>
              ))}
            </div>
          )}
        </div>
        <div className="academic-section">
          <h2>Teacher Remarks</h2>
          {dailyRecords.remarks.length === 0 ? (
            <p>No teacher remarks have been added yet.</p>
          ) : (
            <div className="academic-results">
              {dailyRecords.remarks.map((remark, index) => (
                <article key={`${remark.date}-${index}`}>
                  <div><strong>{remark.teacher}</strong><small>{remark.date}</small><p>{remark.message}</p></div>
                </article>
              ))}
            </div>
          )}
        </div>
      </>
    )}
  </section>
  
  ) : active === "My Classes" ? (
  <section className="student-academic-section">
    <h2>My Classes</h2>
    <p>View the classes assigned to you.</p>

    {classesLoading ? (
      <p>Loading your classes...</p>
    ) : academicError ? (
      <p>{academicError}</p>
    ) : studentClasses.length === 0 ? (
      <p>You have not been assigned to a class yet.</p>
    ) : (
      <div className="student-academic-grid">
        {studentClasses.map((item) => (
          <div className="student-academic-card" key={item.id}>
            <h3>{item.class_name}</h3>
            <p>Section: {item.section || "Not assigned"}</p>
          </div>
        ))}
      </div>
    )}
  </section>

) : active === "My Subjects" ? (
  <section className="student-academic-section">
    <h2>My Subjects</h2>
    <p>Explore the subjects available at your school.</p>

    {subjectsLoading ? (
      <p>Loading subjects...</p>
    ) : academicError ? (
      <p>{academicError}</p>
    ) : studentSubjects.length === 0 ? (
      <p>No subjects have been added by your school yet.</p>
    ) : (
      <div className="student-academic-grid">
        {studentSubjects.map((item) => (
          <div className="student-academic-card" key={item.id}>
            <h3>{item.subject_name}</h3>
            <p>Learning subject</p>
          </div>
        ))}
      </div>
    )}
  </section>


) : active === "Offline Downloads" ? (
  <section className="offline-page">
    <div className="offline-heading">
      <span>LEARN ANYTIME · ANYWHERE</span>
      <h2>Offline Learning</h2>
      <p>Download your study materials for offline access.</p>
    </div>

    <div className="offline-banner">
      <div>
        <span>📥</span>
        <h2>Your Learning Library</h2>
        <p>Your downloaded learning materials.</p>
      </div>
      <strong>{materialsToDisplay.length} Materials</strong>
    </div>

    <div className="offline-filters">
      <h2>Available Learning Materials</h2>
      <p>Open previously downloaded materials or download new ones.</p>
    </div>

    {materialsLoading && materialsToDisplay.length === 0 ? (
      <div className="student-placeholder">
        Loading learning materials...
      </div>
    ) : materialsToDisplay.length === 0 ? (
      <div className="student-placeholder">
        <h3>No learning materials available</h3>
        <p>
          Connect to the internet and check your Learning Materials section.
        </p>
      </div>
    ) : (
      <div className="offline-grid">
        {materialsToDisplay.map((material) => {
          const isDownloaded = downloadedMaterialIds.includes(material.id);

          return (
            <article className="offline-card" key={material.id}>
              <div className="offline-card-icon">
                {material.type === "PDF" ? "📄" : "🎥"}
              </div>

              <span className="offline-type">{material.type}</span>
              <h3>{material.title}</h3>
              <p>{material.subject}</p>

              <div className="offline-details">
                <span>{material.language}</span>
                <span>
                  {isDownloaded ? "Available offline" : "Not downloaded"}
                </span>
              </div>

              {isDownloaded && (
                <button
                  className="offline-download-btn"
                  type="button"
                  onClick={() => openOfflineMaterial(material)}
                >
                  Open Offline
                </button>
              )}

              <button
                className="offline-download-btn"
                type="button"
                onClick={() => downloadOfflineMaterial(material)}
              >
                {isDownloaded ? "↓ Download Again" : "↓ Download Material"}
              </button>
            </article>
          );
        })}
      </div>
    )}

    <div className="offline-sync">
      <span>🔄</span>
      <div>
        <h3>Offline Learning</h3>
        <p>
          Downloaded materials are stored in your browser for offline access.
        </p>
      </div>
    </div>
  </section>


) : active === "Achievements" ? (

          <section className="achievements-page">
            <div className="achievements-heading">
              <span>CELEBRATE YOUR LEARNING JOURNEY</span>
              <h2>My Achievements 🏆</h2>
              <p>Every small step brings you closer to success!</p>
            </div>

            <div className="achievements-banner">
              <div>
                <span>⭐ TOTAL POINTS</span>
                <h1>{achievementsData.points}</h1>
                <p>Keep learning to earn more points!</p>
              </div>

              <div className="achievements-level">
                <span>YOUR LEVEL</span>
                <strong>{achievementsData.level}</strong>
              </div>
            </div>

            <div className="achievements-section">
              <h2>🎖️ Badges & Rewards</h2>
              <p>Collect badges by completing your learning goals.</p>

              <div className="achievements-grid">
                {achievementsData.badges.map((badge) => (
                  <article
                    className={`achievement-card ${
                      badge.earned ? "earned" : "locked"
                    }`}
                    key={badge.title}
                  >
                    <div className="achievement-icon">{badge.icon}</div>
                    <h3>{badge.title}</h3>
                    <p>{badge.description}</p>
                    <span className="achievement-status">
                      {badge.earned ? "✓ Earned" : "🔒 Locked"}
                    </span>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : active === "Settings" ? (
          <section className="settings-page">
            <div className="settings-heading">
              <span>PERSONALISE YOUR EXPERIENCE</span>
              <h2>My Settings ⚙️</h2>
              <p>Manage your profile and learning preferences.</p>
            </div>

            <div className="settings-card">
              <div className="settings-profile">
                <div className="settings-avatar">S</div>
                <div>
                  <h3>{studentSettings.name}</h3>
                  <p>{studentSettings.studentId}</p>
                </div>
              </div>

              <h3 className="settings-subtitle">Student Information</h3>

              <div className="settings-info-grid">
                <div>
                  <span>School</span>
                  <strong>{studentSettings.school}</strong>
                </div>
                <div>
                  <span>Class</span>
                  <strong>{studentSettings.className}</strong>
                </div>
                <div>
                  <span>Section</span>
                  <strong>{studentSettings.section}</strong>
                </div>
                <div>
                  <span>Student ID</span>
                  <strong>{studentSettings.studentId}</strong>
                </div>
              </div>
            </div>

            <div className="settings-card">
              <h3 className="settings-subtitle">🌐 Language Preferences</h3>
              <p className="settings-description">
                Choose your preferred learning language.
              </p>

              <div className="settings-language-options">
                <button
                  type="button"
                  className={language === "English" ? "selected" : ""}
                  onClick={() => setLanguage("English")}
                >
                  English
                  {language === "English" && <span>✓</span>}
                </button>

                <button
                  type="button"
                  className={language === "ಕನ್ನಡ" ? "selected" : ""}
                  onClick={() => setLanguage("ಕನ್ನಡ")}
                >
                  ಕನ್ನಡ
                  {language === "ಕನ್ನಡ" && <span>✓</span>}
                </button>
              </div>
            </div>

            <div className="settings-card">
              <h3 className="settings-subtitle">🔔 Notifications</h3>
              <p className="settings-description">
                Notification preferences will be available here.
              </p>
              <div className="settings-note">
                Stay updated about assignments, tests and learning activities.
              </div>
            </div>
          </section>
        ) : (
          <section className="student-placeholder">
            <span>✨</span>
            <h2>{active}</h2>
            <p>This section is ready for the next development phase.</p>
            <button onClick={() => setActive("Overview")}>
              ← Back to Overview
            </button>
          </section>
        )}

        <footer className="student-footer">
          © 2026 PRAGATHI · LEARN · EXPLORE · GROW
        </footer>
      </section>

      {/* Assignment submission dialog */}
      {selectedAssignment && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(5, 15, 35, 0.72)",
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
              color: "#172033",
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
              <h2 style={{ margin: 0 }}>Assignment Details</h2>
              <button type="button" onClick={closeAssignment}>
                ✕ Close
              </button>
            </div>

            <h3>{selectedAssignment.title}</h3>

            <p>
              <strong>Subject:</strong> {selectedAssignment.subject}
            </p>

            <p>
              <strong>Due date:</strong>{" "}
              {new Date(selectedAssignment.dueDate).toLocaleDateString(
                "en-IN",
                {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                }
              )}
            </p>

            <p>
              <strong>Maximum marks:</strong> {selectedAssignment.maxMarks}
            </p>

            {selectedAssignment.description && (
              <div style={{ margin: "18px 0" }}>
                <strong>Instructions</strong>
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
                Your Answer
              </label>

              {studentSubmissions[selectedAssignment.id] ? (
                <>
                  <div
                    style={{
                      padding: "14px",
                      background: "#f1f5f9",
                      borderRadius: "10px",
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.6,
                    }}
                  >
                    {studentSubmissions[selectedAssignment.id]
                      .submission_text || "No text answer was saved."}
                  </div>

                  <p style={{ marginTop: "14px" }}>
                    <strong>Status: </strong>
                    {studentSubmissions[selectedAssignment.id].status}
                  </p>

                  {studentSubmissions[selectedAssignment.id].submitted_at && (
                    <p>
                      <strong>Submitted on: </strong>
                      {new Date(
                        studentSubmissions[selectedAssignment.id].submitted_at!
                      ).toLocaleString("en-IN")}
                    </p>
                  )}

                  {studentSubmissions[selectedAssignment.id].status ===
                    "Reviewed" && (
                    <div
                      style={{
                        marginTop: "16px",
                        padding: "16px",
                        background: "#ecfdf5",
                        borderRadius: "10px",
                      }}
                    >
                      <h3>Teacher's Review</h3>

                      <p>
                        <strong>Marks: </strong>
                        {studentSubmissions[selectedAssignment.id]
                          .marks_obtained ?? "Not provided"}{" "}
                        / {selectedAssignment.maxMarks}
                      </p>

                      <p>
                        <strong>Feedback: </strong>
                        {studentSubmissions[selectedAssignment.id].feedback ||
                          "No feedback provided yet."}
                      </p>
                    </div>
                  )}

                  {studentSubmissions[selectedAssignment.id].status ===
                    "Submitted" && (
                    <p style={{ marginTop: "14px" }}>
                      Your answer has been submitted. You cannot edit it now.
                      Your teacher will review it.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <textarea
                    id="assignment-answer"
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder="Write your assignment answer here..."
                    rows={7}
                    disabled={submissionLoading}
                    style={{
                      width: "100%",
                      padding: "14px",
                      border: "1px solid #cbd5e1",
                      borderRadius: "10px",
                      resize: "vertical",
                      font: "inherit",
                      boxSizing: "border-box",
                    }}
                  />

                  <p
                    style={{
                      fontSize: "13px",
                      color: "#64748b",
                      marginTop: "6px",
                    }}
                  >
                    Check your answer before submitting. You can submit only
                    once.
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
                      background: "#155eef",
                      color: "#ffffff",
                      fontWeight: 600,
                      cursor: submissionLoading ? "not-allowed" : "pointer",
                      opacity: submissionLoading ? 0.6 : 1,
                    }}
                  >
                    {submissionLoading ? "Submitting..." : "Submit Assignment"}
                  </button>
                </>
              )}

              {submissionError && (
                <p style={{ color: "#dc2626", marginTop: "12px" }}>
                  {submissionError}
                </p>
              )}

              {submissionSuccess && (
                <p style={{ color: "#15803d", marginTop: "12px" }}>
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
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                background: "#ffffff",
                cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
