
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { verifyUserAccess } from "@/lib/auth";
import LanguageSelector from "@/components/LanguageSelector";
import {
  createTranslator,
  normalizeLanguage,
  saveUserPreferredLanguage,
  type SupportedLanguage,
} from "@/lib/language";

type SchoolAdminMenuId =
  | "Overview"
  | "School Profile"
  | "Manage Teachers"
  | "Manage Students"
  | "Manage Classes"
  | "Reports"
  | "Settings";

const ADMIN_MENU_ITEMS: {
  id: SchoolAdminMenuId;
  icon: string;
  en: string;
  kn: string;
}[] = [
  { id: "Overview", icon: "◫", en: "Overview", kn: "ಅವಲೋಕನ" },
  { id: "School Profile", icon: "🏫", en: "School Profile", kn: "ಶಾಲಾ ವಿವರ" },
  { id: "Manage Teachers", icon: "👩‍🏫", en: "Manage Teachers", kn: "ಶಿಕ್ಷಕರ ನಿರ್ವಹಣೆ" },
  { id: "Manage Students", icon: "🎓", en: "Manage Students", kn: "ವಿದ್ಯಾರ್ಥಿಗಳ ನಿರ್ವಹಣೆ" },
  { id: "Manage Classes", icon: "📚", en: "Manage Classes", kn: "ತರಗತಿಗಳ ನಿರ್ವಹಣೆ" },
  { id: "Reports", icon: "📊", en: "Reports", kn: "ವರದಿಗಳು" },
  { id: "Settings", icon: "⚙️", en: "Settings", kn: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು" },
];

type Teacher = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
};

type Student = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
};

type SchoolClass = {
  id: string;
  name: string;
  section: string;
  teacherId: string | null;
  teacher: string;
};

export default function SchoolAdminDashboard() {
  const router = useRouter();
  const [active, setActive] = useState<SchoolAdminMenuId>("Overview");
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [schoolId, setSchoolId] = useState("");

  // School Profile
  const [schoolName, setSchoolName] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [schoolPhone, setSchoolPhone] = useState("");
  const [schoolEmail, setSchoolEmail] = useState("");

  // Admin Settings
  const [adminName, setAdminName] = useState("School Admin");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminLanguage, setAdminLanguage] =
    useState<SupportedLanguage>("English");
  const [languageSaving, setLanguageSaving] = useState(false);
  const [languageStatus, setLanguageStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [adminNotifications, setAdminNotifications] = useState(true);

  const t = createTranslator(adminLanguage);

  const getMenuLabel = (menuId: SchoolAdminMenuId) => {
    const found = ADMIN_MENU_ITEMS.find((item) => item.id === menuId);
    if (!found) return menuId;
    return adminLanguage === "Kannada" ? found.kn : found.en;
  };

  const handleLanguageChange = async (nextLang: SupportedLanguage) => {
    const prevLang = adminLanguage;
    setAdminLanguage(nextLang);
    setLanguageStatus(null);
    setLanguageSaving(true);

    const result = await saveUserPreferredLanguage(nextLang);
    if (result.ok) {
      setAdminLanguage(result.language);
      setLanguageStatus({
        type: "success",
        text:
          result.language === "Kannada"
            ? "ಭಾಷೆಯ ಆದ್ಯತೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಉಳಿಸಲಾಗಿದೆ."
            : "Language preference saved as English.",
      });
    } else {
      setAdminLanguage(prevLang);
      setLanguageStatus({
        type: "error",
        text: result.error,
      });
    }
    setLanguageSaving(false);
  };

  // Change Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordUpdating, setPasswordUpdating] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // Teachers and Students
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // Registration
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");

  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentPassword, setStudentPassword] = useState("");
  const [studentLanguage, setStudentLanguage] = useState("English");
  const [registeringRole, setRegisteringRole] = useState<
    "Teacher" | "Student" | null
  >(null);
  const [teacherRegError, setTeacherRegError] = useState("");
  const [teacherRegSuccess, setTeacherRegSuccess] = useState("");
  const [studentRegError, setStudentRegError] = useState("");
  const [studentRegSuccess, setStudentRegSuccess] = useState("");
  const registering = registeringRole !== null;
  const registerLockRef = useRef(false);

  // Classes
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [newClassName, setNewClassName] = useState("Class 1");
  const [newClassSection, setNewClassSection] = useState("A");
  const [newClassTeacher, setNewClassTeacher] = useState("");

  // Student-class assignments
  const [assignedClassByStudent, setAssignedClassByStudent] =
    useState<Record<string, string>>({});
  const [assigningStudentId, setAssigningStudentId] =
    useState<string | null>(null);

  // Assignments count
  const [assignmentCount, setAssignmentCount] = useState(0);

  // Load dashboard data
  const loadDashboard = async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const access = await verifyUserAccess("School Admin");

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

      if (!profile.school_id) {
        alert(
          t(
            "School Admin profile or school ID not found.",
            "ಶಾಲಾ ನಿರ್ವಾಹಕರ ಪ್ರೊಫೈಲ್ ಅಥವಾ ಶಾಲಾ ID ಕಂಡುಬಂದಿಲ್ಲ."
          )
        );
        return;
      }

      setAuthReady(true);

      const currentSchoolId = profile.school_id;
      setSchoolId(currentSchoolId);

      setAdminName(profile.full_name || "School Admin");
      setAdminEmail(profile.email || user.email || "");
      setAdminLanguage(normalizeLanguage(profile.preferred_language));

      // Load School Profile
      const { data: school, error: schoolError } = await supabase
        .from("schools")
        .select("school_name, school_code, address, phone, email")
        .eq("id", currentSchoolId)
        .maybeSingle();

      if (schoolError) {
        console.error("School loading error:", schoolError);
      }

      if (school) {
        setSchoolName(school.school_name || "");
        setSchoolCode(school.school_code || "");
        setSchoolAddress(school.address || "");
        setSchoolPhone(school.phone || "");
        setSchoolEmail(school.email || "");
      }

      // Load Teachers
      const { data: teacherData, error: teacherError } = await supabase
        .from("profiles")
        .select("id, full_name, email, is_active")
        .eq("school_id", currentSchoolId)
        .eq("role", "Teacher");

      if (teacherError) {
        console.error("Teacher loading error:", teacherError);
      } else {
        setTeachers(
          (teacherData || []).map((teacher) => ({
            id: teacher.id,
            name: teacher.full_name || "Unnamed Teacher",
            email: teacher.email || "",
            isActive: teacher.is_active ?? true,
          }))
        );
      }

      // Load Students
      const { data: studentData, error: studentError } = await supabase
        .from("profiles")
        .select("id, full_name, email, is_active")
        .eq("school_id", currentSchoolId)
        .eq("role", "Student");

      if (studentError) {
        console.error("Student loading error:", studentError);
      } else {
        setStudents(
          (studentData || []).map((student) => ({
            id: student.id,
            name: student.full_name || "Unnamed Student",
            email: student.email || "",
            isActive: student.is_active ?? true,
          }))
        );
      }

      // Load Classes
      const { data: classData, error: classError } = await supabase
        .from("classes")
        .select("id, class_name, section, class_teacher_id")
        .eq("school_id", currentSchoolId)
        .order("created_at", { ascending: false });

      if (classError) {
        console.error("Class loading error:", classError);
      } else {
        const teacherList = (teacherData || []).map((teacher) => ({
          id: teacher.id,
          name: teacher.full_name || "Unnamed Teacher",
        }));

        setClasses(
          (classData || []).map((schoolClass) => ({
            id: schoolClass.id,
            name: schoolClass.class_name,
            section: schoolClass.section,
            teacherId: schoolClass.class_teacher_id,
            teacher:
              teacherList.find(
                (teacher) => teacher.id === schoolClass.class_teacher_id
              )?.name || "",
          }))
        );
      }

      // Load student-class assignments
      const { data: assignmentData, error: classStudentError } =
        await supabase
          .from("class_students")
          .select("student_id, class_id")
          .eq("school_id", currentSchoolId);

      if (classStudentError) {
        console.error(
          "Student-class assignment loading error:",
          classStudentError
        );
      } else {
        const assignmentMap: Record<string, string> = {};

        (assignmentData || []).forEach((item) => {
          assignmentMap[item.student_id] = item.class_id;
        });

        setAssignedClassByStudent(assignmentMap);
      }

      // Load assignment count
      const { count, error: assignmentError } = await supabase
        .from("assignments")
        .select("id", { count: "exact", head: true })
        .eq("school_id", currentSchoolId);

      if (assignmentError) {
        console.error("Assignment count error:", assignmentError);
      } else {
        setAssignmentCount(count || 0);
      }
    } catch (error) {
      console.error("Dashboard loading error:", error);
      alert(
        t(
          "Unable to load dashboard data.",
          "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಡೇಟಾವನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Save School Profile
  const saveSchoolProfile = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!schoolId) {
      alert(t("School ID not found.", "ಶಾಲಾ ID ಕಂಡುಬಂದಿಲ್ಲ."));
      return;
    }

    const { error } = await supabase
      .from("schools")
      .update({
        school_name: schoolName,
        address: schoolAddress,
        phone: schoolPhone || null,
        email: schoolEmail || null,
      })
      .eq("id", schoolId);

    if (error) {
      alert(error.message);
      return;
    }

    alert(
      t(
        "School profile updated successfully!",
        "ಶಾಲಾ ವಿವರಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ!"
      )
    );
  };

  // Register Teacher or Student
  const registerUser = async (
    e: React.FormEvent<HTMLFormElement>,
    role: "Teacher" | "Student",
    fullName: string,
    email: string,
    password: string,
    language: string
  ) => {
    e.preventDefault();

    // Synchronous lock prevents duplicate requests from rapid clicks or Enter presses
    // before React commits the disabled button state.
    if (registerLockRef.current || registeringRole !== null) {
      return;
    }

    const setRegError =
      role === "Teacher" ? setTeacherRegError : setStudentRegError;
    const setRegSuccess =
      role === "Teacher" ? setTeacherRegSuccess : setStudentRegSuccess;

    setRegError("");
    setRegSuccess("");

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedName) {
      setRegError(
        role === "Teacher"
          ? t(
              "Please enter the teacher's full name.",
              "ದಯವಿಟ್ಟು ಶಿಕ್ಷಕರ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ."
            )
          : t(
              "Please enter the student's full name.",
              "ದಯವಿಟ್ಟು ವಿದ್ಯಾರ್ಥಿಯ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ."
            )
      );
      return;
    }

    if (!trimmedEmail || !emailPattern.test(trimmedEmail)) {
      setRegError(
        t(
          "Please enter a valid email address.",
          "ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ."
        )
      );
      return;
    }

    if (password.length < 8) {
      setRegError(
        t(
          "Password must be at least 8 characters long.",
          "ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು."
        )
      );
      return;
    }

    registerLockRef.current = true;
    setRegisteringRole(role);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        setRegError(
          t(
            "Your session has expired. Please log in again.",
            "ನಿಮ್ಮ ಸೆಷನ್ ಅವಧಿ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ."
          )
        );
        return;
      }

      const response = await fetch("/api/register-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          fullName: trimmedName,
          email: trimmedEmail,
          password,
          role,
          language,
        }),
      });

      const result = (await response.json().catch(() => null)) as {
        error?: string;
        code?: string;
        rateLimitType?: "email" | "requests";
        retryAfterSeconds?: number;
        message?: string;
        emailConfirmationRequired?: boolean;
      } | null;

      if (!response.ok) {
        if (
          response.status === 429 ||
          result?.code === "EMAIL_RATE_LIMIT" ||
          result?.code === "REQUEST_RATE_LIMIT"
        ) {
          const retryHint =
            typeof result?.retryAfterSeconds === "number" &&
            result.retryAfterSeconds > 0
              ? t(
                  ` (Retry suggested after about ${result.retryAfterSeconds}s.)`,
                  ` (ಸುಮಾರು ${result.retryAfterSeconds} ಸೆಕೆಂಡುಗಳ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.)`
                )
              : "";

          if (
            result?.code === "EMAIL_RATE_LIMIT" ||
            result?.rateLimitType === "email"
          ) {
            setRegError(
              t(
                "Supabase email-send quota exceeded. Please wait for the quota to reset or review your Supabase Auth SMTP configuration before creating more accounts.",
                "Supabase ಇಮೇಲ್ ಕಳುಹಿಸುವ ಮಿತಿ (quota) ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಮಿತಿ ಮರುಹೊಂದಿಸುವವರೆಗೆ ಕಾಯಿರಿ ಅಥವಾ ಇನ್ನಷ್ಟು ಖಾತೆಗಳನ್ನು ರಚಿಸುವ ಮೊದಲು ನಿಮ್ಮ Supabase Auth SMTP ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ."
              ) + retryHint
            );
          } else {
            setRegError(
              t(
                "Too many registration requests were sent in a short time. Please wait a moment before trying again.",
                "ಕಡಿಮೆ ಅವಧಿಯಲ್ಲಿ ಹಲವು ನೋಂದಣಿ ವಿನಂತಿಗಳನ್ನು ಕಳುಹಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯ ಕಾದು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
              ) + retryHint
            );
          }
          return;
        }

        setRegError(
          result?.error ||
            t("Account creation failed.", "ಖಾತೆ ರಚನೆ ವಿಫಲವಾಗಿದೆ.")
        );
        return;
      }

      if (role === "Teacher") {
        setTeacherName("");
        setTeacherEmail("");
        setTeacherPassword("");
      } else {
        setStudentName("");
        setStudentEmail("");
        setStudentPassword("");
        setStudentLanguage("English");
      }

      const roleLabelKn = role === "Teacher" ? "ಶಿಕ್ಷಕರ" : "ವಿದ್ಯಾರ್ಥಿ";
      const successMessage =
        adminLanguage === "Kannada"
          ? result?.emailConfirmationRequired
            ? `${roleLabelKn} ಖಾತೆಯನ್ನು ರಚಿಸಲಾಗಿದೆ ಮತ್ತು ನಿಮ್ಮ ಶಾಲೆಗೆ ಲಿಂಕ್ ಮಾಡಲಾಗಿದೆ. ಸೈನ್ ಇನ್ ಮಾಡುವ ಮೊದಲು ಬಳಕೆದಾರರು ತಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ದೃಢೀಕರಿಸಬೇಕು.`
            : `${roleLabelKn} ಖಾತೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ರಚಿಸಲಾಗಿದೆ ಮತ್ತು ನಿಮ್ಮ ಶಾಲೆಗೆ ಲಿಂಕ್ ಮಾಡಲಾಗಿದೆ.`
          : result?.emailConfirmationRequired
            ? result?.message ||
              `${role} account created and linked to your school. The user must confirm their email address before signing in.`
            : result?.message ||
              `${role} account created and linked to your school successfully.`;

      setRegSuccess(successMessage);
      await loadDashboard(true);
    } catch (error) {
      console.error("Registration error:", error);
      setRegError(
        t(
          "Unable to register account. Please try again.",
          "ಖಾತೆಯನ್ನು ನೋಂದಾಯಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
        )
      );
    } finally {
      registerLockRef.current = false;
      setRegisteringRole(null);
    }
  };

  // Create Class
  const createClass = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!schoolId) {
      alert(
        t(
          "School ID not found. Please log in again.",
          "ಶಾಲಾ ID ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ."
        )
      );
      return;
    }

    const { data, error } = await supabase
      .from("classes")
      .insert({
        school_id: schoolId,
        class_name: newClassName,
        section: newClassSection,
        class_teacher_id: newClassTeacher || null,
      })
      .select("id, school_id, class_name, section, class_teacher_id")
      .single();

    if (error) {
      console.error("Supabase class insert error:", error);
      alert(
        t("Class could not be saved: ", "ತರಗತಿಯನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ: ") +
          error.message
      );
      return;
    }

    if (!data) {
      alert(
        t(
          "Supabase did not return a saved class record.",
          "ಉಳಿಸಿದ ತರಗತಿ ದಾಖಲೆಯು ಹಿಂತಿರುಗಲಿಲ್ಲ."
        )
      );
      return;
    }

    alert(
      t(
        "Class saved successfully in Supabase!",
        "ತರಗತಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ!"
      )
    );

    setNewClassName("Class 1");
    setNewClassSection("A");
    setNewClassTeacher("");

    await loadDashboard(true);
  };

  // Assign a student to a class
  const assignStudentToClass = async (studentId: string) => {
    const selectedClassId = assignedClassByStudent[studentId];

    if (!selectedClassId) {
      alert(
        t(
          "Please select a class first.",
          "ದಯವಿಟ್ಟು ಮೊದಲು ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ."
        )
      );
      return;
    }

    if (!schoolId) {
      alert(
        t(
          "School ID not found. Please log in again.",
          "ಶಾಲಾ ID ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ."
        )
      );
      return;
    }

    const selectedClass = classes.find(
      (schoolClass) => schoolClass.id === selectedClassId
    );

    if (!selectedClass) {
      alert(
        t(
          "Selected class is not available.",
          "ಆಯ್ಕೆಮಾಡಿದ ತರಗತಿ ಲಭ್ಯವಿಲ್ಲ."
        )
      );
      return;
    }

    setAssigningStudentId(studentId);

    try {
      // Delete any previous class assignment for this student
      const { error: deleteError } = await supabase
        .from("class_students")
        .delete()
        .eq("student_id", studentId)
        .eq("school_id", schoolId);

      if (deleteError) {
        alert(
          t("Unable to update assignment: ", "ನಿಯೋಜನೆಯನ್ನು ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ: ") +
            deleteError.message
        );
        return;
      }

      // Insert selected class assignment
      const { error: insertError } = await supabase
        .from("class_students")
        .insert({
          student_id: studentId,
          class_id: selectedClassId,
          school_id: schoolId,
        });

      if (insertError) {
        alert(
          t("Unable to assign class: ", "ತರಗತಿಯನ್ನು ನಿಯೋಜಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ: ") +
            insertError.message
        );
        return;
      }

      alert(
        t(
          "Student assigned to class successfully!",
          "ವಿದ್ಯಾರ್ಥಿಯನ್ನು ತರಗತಿಗೆ ಯಶಸ್ವಿಯಾಗಿ ನಿಯೋಜಿಸಲಾಗಿದೆ!"
        )
      );
      await loadDashboard(true);
    } catch (error) {
      console.error("Student assignment error:", error);
      alert(
        t(
          "Unable to assign student. Please try again.",
          "ವಿದ್ಯಾರ್ಥಿಯನ್ನು ನಿಯೋಜಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
        )
      );
    } finally {
      setAssigningStudentId(null);
    }
  };

  // Save Admin Language Preference
  const saveSettings = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    await handleLanguageChange(adminLanguage);
  };

  // Change School Admin password
  const handleChangePassword = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordError(
        t(
          "Please complete all password fields.",
          "ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಪಾಸ್‌ವರ್ಡ್ ಕ್ಷೇತ್ರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ."
        )
      );
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(
        t(
          "New password must be at least 8 characters long.",
          "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು."
        )
      );
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError(
        t(
          "New password and confirm password do not match.",
          "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು ದೃಢೀಕರಣ ಪಾಸ್‌ವರ್ಡ್ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ."
        )
      );
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError(
        t(
          "New password must be different from your current password.",
          "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್‌ಗಿಂತ ಭಿನ್ನವಾಗಿರಬೇಕು."
        )
      );
      return;
    }

    setPasswordUpdating(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      const emailToVerify = user?.email || adminEmail;

      if (userError || !user || !emailToVerify) {
        setPasswordError(
          t(
            "Your session has expired. Please log in again.",
            "ನಿಮ್ಮ ಸೆಷನ್ ಅವಧಿ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ."
          )
        );
        return;
      }

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

      if (!supabaseUrl || !supabaseKey) {
        setPasswordError(
          t(
            "Supabase configuration is missing.",
            "Supabase ಕಾನ್ಫಿಗರೇಶನ್ ಲಭ್ಯವಿಲ್ಲ."
          )
        );
        return;
      }

      // Verify current password without overwriting the active browser session.
      const verifyClient = createClient(supabaseUrl, supabaseKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });

      const { error: verifyError } = await verifyClient.auth.signInWithPassword({
        email: emailToVerify,
        password: currentPassword,
      });

      if (verifyError) {
        setPasswordError(
          t(
            "Current password is incorrect.",
            "ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ."
          )
        );
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setPasswordError(
          updateError.message ||
            t(
              "Unable to update your password.",
              "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
            )
        );
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordSuccess(
        t(
          "Password updated successfully!",
          "ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ!"
        )
      );
    } catch {
      setPasswordError(
        t(
          "Unable to update your password. Please try again.",
          "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
        )
      );
    } finally {
      setPasswordUpdating(false);
    }
  };

  if (loading || !authReady) {
    return (
      <main className="school-admin-layout">
        <section className="school-admin-main">
          <h2>
            {t(
              "Loading School Admin Dashboard...",
              "ಶಾಲಾ ನಿರ್ವಾಹಕರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ..."
            )}
          </h2>
        </section>
      </main>
    );
  }

  return (
    <main className="school-admin-layout">
      <aside className="school-admin-sidebar">
        <div className="school-admin-brand">
          <h2>PRAGATHI</h2>
          <p>{t("SCHOOL ADMIN", "ಶಾಲಾ ನಿರ್ವಾಹಕರು")}</p>
        </div>

        <div className="school-admin-profile">
          <div className="school-admin-avatar">SA</div>
          <div>
            <h3>{adminName}</h3>
            <p>{t("Administrator", "ನಿರ್ವಾಹಕರು")}</p>
          </div>
        </div>

        <nav className="school-admin-nav">
          {ADMIN_MENU_ITEMS.map((item) => (
            <button
              key={item.id}
              className={active === item.id ? "active" : ""}
              onClick={() => setActive(item.id)}
            >
              {item.icon}
              <span>{adminLanguage === "Kannada" ? item.kn : item.en}</span>
            </button>
          ))}
        </nav>

        <div className="school-admin-sidebar-footer">
          <p>{t("LEARN · EXPLORE · GROW", "ಕಲಿಯಿರಿ · ಅನ್ವೇಷಿಸಿ · ಬೆಳೆಯಿರಿ")}</p>
        </div>
      </aside>

      <section className="school-admin-main">
        <header className="school-admin-header">
          <div>
            <h2>{getMenuLabel(active)}</h2>
            <p>
              {t(
                "Welcome to your school management workspace.",
                "ನಿಮ್ಮ ಶಾಲಾ ನಿರ್ವಹಣಾ ಕಾರ್ಯಕ್ಷೇತ್ರಕ್ಕೆ ಸ್ವಾಗತ."
              )}
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <LanguageSelector
              value={adminLanguage}
              disabled={languageSaving}
              onChange={handleLanguageChange}
              variant="light"
              ariaLabel={t("Select language", "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
            />
            <div className="school-admin-header-badge">
              {t("School Administrator", "ಶಾಲಾ ನಿರ್ವಾಹಕರು")}
            </div>
          </div>
        </header>

        {/* OVERVIEW */}
        {active === "Overview" ? (
          <section className="school-admin-content">
            <div className="school-admin-welcome">
              <span>{t("SCHOOL MANAGEMENT", "ಶಾಲಾ ನಿರ್ವಹಣೆ")}</span>
              <h1>
                {t(`Welcome, ${adminName}!`, `ಸ್ವಾಗತ, ${adminName}!`)}
              </h1>
              <p>
                {t(
                  "Manage your school, teachers, students and academic activities from one place.",
                  "ನಿಮ್ಮ ಶಾಲೆ, ಶಿಕ್ಷಕರು, ವಿದ್ಯಾರ್ಥಿಗಳು ಮತ್ತು ಶೈಕ್ಷಣಿಕ ಚಟುವಟಿಕೆಗಳನ್ನು ಒಂದೇ ಸ್ಥಳದಿಂದ ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="school-admin-stats">
              <article>
                <span>🏫</span>
                <p>{t("Total Classes", "ಒಟ್ಟು ತರಗತಿಗಳು")}</p>
                <h2>{classes.length}</h2>
              </article>

              <article>
                <span>👩‍🏫</span>
                <p>{t("Total Teachers", "ಒಟ್ಟು ಶಿಕ್ಷಕರು")}</p>
                <h2>{teachers.length}</h2>
              </article>

              <article>
                <span>🎓</span>
                <p>{t("Total Students", "ಒಟ್ಟು ವಿದ್ಯಾರ್ಥಿಗಳು")}</p>
                <h2>{students.length}</h2>
              </article>

              <article>
                <span>📝</span>
                <p>{t("Total Assignments", "ಒಟ್ಟು ಕಾರ್ಯಗಳು")}</p>
                <h2>{assignmentCount}</h2>
              </article>
            </div>
          </section>
        ) : active === "School Profile" ? (
          /* SCHOOL PROFILE */
          <section className="school-admin-profile-page">
            <div className="school-admin-section-heading">
              <span>{t("SCHOOL INFORMATION", "ಶಾಲಾ ಮಾಹಿತಿ")}</span>
              <h1>{t("School Profile", "ಶಾಲಾ ವಿವರ")}</h1>
              <p>
                {t(
                  "View and update your school's basic information.",
                  "ನಿಮ್ಮ ಶಾಲೆಯ ಮೂಲ ಮಾಹಿತಿಯನ್ನು ವೀಕ್ಷಿಸಿ ಮತ್ತು ನವೀಕರಿಸಿ."
                )}
              </p>
            </div>

            <div className="school-admin-profile-form">
              <h3>🏫 {t("School Details", "ಶಾಲೆಯ ವಿವರಗಳು")}</h3>

              <form onSubmit={saveSchoolProfile}>
                <div className="school-admin-profile-fields">
                  <label>
                    {t("School Name", "ಶಾಲೆಯ ಹೆಸರು")}
                    <input
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    {t("School Code", "ಶಾಲೆಯ ಕೋಡ್")}
                    <input value={schoolCode} readOnly />
                  </label>

                  <label>
                    {t("School Address", "ಶಾಲೆಯ ವಿಳಾಸ")}
                    <input
                      value={schoolAddress}
                      onChange={(e) => setSchoolAddress(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    {t("Phone Number", "ದೂರವಾಣಿ ಸಂಖ್ಯೆ")}
                    <input
                      value={schoolPhone}
                      onChange={(e) => setSchoolPhone(e.target.value)}
                    />
                  </label>

                  <label>
                    {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
                    <input
                      type="email"
                      value={schoolEmail}
                      onChange={(e) => setSchoolEmail(e.target.value)}
                    />
                  </label>
                </div>

                <button type="submit">
                  {t("Save School Profile", "ಶಾಲಾ ವಿವರ ಉಳಿಸಿ")}
                </button>
              </form>
            </div>
          </section>
        ) : active === "Manage Teachers" ? (
          /* MANAGE TEACHERS */
          <section className="school-admin-manage-page">
            <div className="school-admin-section-heading">
              <span>{t("STAFF MANAGEMENT", "ಸಿಬ್ಬಂದಿ ನಿರ್ವಹಣೆ")}</span>
              <h1>{t("Manage Teachers", "ಶಿಕ್ಷಕರ ನಿರ್ವಹಣೆ")}</h1>
              <p>
                {t(
                  "View teachers registered under your school.",
                  "ನಿಮ್ಮ ಶಾಲೆಯ ಅಡಿಯಲ್ಲಿ ನೋಂದಾಯಿಸಲಾದ ಶಿಕ್ಷಕರನ್ನು ವೀಕ್ಷಿಸಿ."
                )}
              </p>
            </div>

            <div className="school-admin-teacher-list">
              <h3>
                {t("Teacher Directory", "ಶಿಕ್ಷಕರ ಪಟ್ಟಿ")} ({teachers.length})
              </h3>

              {teachers.length === 0 ? (
                <p className="school-admin-empty">
                  {t(
                    "No teacher accounts are registered under this school yet.",
                    "ಈ ಶಾಲೆಯ ಅಡಿಯಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ಶಿಕ್ಷಕರ ಖಾತೆಗಳನ್ನು ನೋಂದಾಯಿಸಲಾಗಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="school-admin-teacher-grid">
                  {teachers.map((teacher) => (
                    <article key={teacher.id}>
                      <div className="school-admin-teacher-avatar">
                        {teacher.name.charAt(0).toUpperCase()}
                      </div>
                      <h4>{teacher.name}</h4>
                      <p>{teacher.email}</p>
                      <span>
                        {teacher.isActive
                          ? t("Active Account", "ಸಕ್ರಿಯ ಖಾತೆ")
                          : t("Inactive Account", "ನಿಷ್ಕ್ರಿಯ ಖಾತೆ")}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="school-admin-teacher-form">
              <h3>＋ {t("Create Teacher Account", "ಶಿಕ್ಷಕರ ಖಾತೆ ರಚಿಸಿ")}</h3>

              <form
                noValidate
                onSubmit={(e) =>
                  registerUser(
                    e,
                    "Teacher",
                    teacherName,
                    teacherEmail,
                    teacherPassword,
                    "English"
                  )
                }
              >
                <div className="school-admin-teacher-fields">
                  <label>
                    {t("Teacher Name", "ಶಿಕ್ಷಕರ ಹೆಸರು")}
                    <input
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      placeholder={t(
                        "Enter teacher name",
                        "ಶಿಕ್ಷಕರ ಹೆಸರನ್ನು ನಮೂದಿಸಿ"
                      )}
                      required
                    />
                  </label>

                  <label>
                    {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
                    <input
                      type="email"
                      value={teacherEmail}
                      onChange={(e) => setTeacherEmail(e.target.value)}
                      placeholder={t("Enter email", "ಇಮೇಲ್ ನಮೂದಿಸಿ")}
                      required
                    />
                  </label>

                  <label>
                    {t("Initial Password", "ಆರಂಭಿಕ ಪಾಸ್‌ವರ್ಡ್")}
                    <input
                      type="password"
                      value={teacherPassword}
                      onChange={(e) => setTeacherPassword(e.target.value)}
                      placeholder={t("Minimum 8 characters", "ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು")}
                      minLength={8}
                      required
                    />
                  </label>
                </div>

                {teacherRegError && (
                  <p
                    role="alert"
                    style={{ color: "#b33a3a", marginTop: "14px", fontWeight: 600 }}
                  >
                    {teacherRegError}
                  </p>
                )}

                {teacherRegSuccess && (
                  <p
                    role="status"
                    style={{ color: "#26765b", marginTop: "14px", fontWeight: 600 }}
                  >
                    {teacherRegSuccess}
                  </p>
                )}

                <button type="submit" disabled={registering}>
                  {registeringRole === "Teacher"
                    ? t("Creating...", "ರಚಿಸಲಾಗುತ್ತಿದೆ...")
                    : `＋ ${t("Create Teacher", "ಶಿಕ್ಷಕರನ್ನು ರಚಿಸಿ")}`}
                </button>
              </form>
            </div>
          </section>
        ) : active === "Manage Students" ? (
          /* MANAGE STUDENTS */
          <section className="school-admin-manage-page">
            <div className="school-admin-section-heading">
              <span>{t("STUDENT MANAGEMENT", "ವಿದ್ಯಾರ್ಥಿ ನಿರ್ವಹಣೆ")}</span>
              <h1>{t("Manage Students", "ವಿದ್ಯಾರ್ಥಿಗಳ ನಿರ್ವಹಣೆ")}</h1>
              <p>
                {t(
                  "View student accounts and assign them to their classes.",
                  "ವಿದ್ಯಾರ್ಥಿ ಖಾತೆಗಳನ್ನು ವೀಕ್ಷಿಸಿ ಮತ್ತು ಅವರಿಗೆ ತರಗತಿಗಳನ್ನು ನಿಯೋಜಿಸಿ."
                )}
              </p>
            </div>

            <div className="school-admin-teacher-list">
              <h3>
                {t("Student Directory", "ವಿದ್ಯಾರ್ಥಿಗಳ ಪಟ್ಟಿ")} ({students.length})
              </h3>

              {students.length === 0 ? (
                <p className="school-admin-empty">
                  {t(
                    "No student accounts are registered under this school yet.",
                    "ಈ ಶಾಲೆಯ ಅಡಿಯಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ವಿದ್ಯಾರ್ಥಿ ಖಾತೆಗಳನ್ನು ನೋಂದಾಯಿಸಲಾಗಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="school-admin-teacher-grid">
                  {students.map((student) => {
                    const assignedClass = classes.find(
                      (schoolClass) =>
                        schoolClass.id === assignedClassByStudent[student.id]
                    );

                    return (
                      <article key={student.id}>
                        <div className="school-admin-teacher-avatar">
                          {student.name.charAt(0).toUpperCase()}
                        </div>

                        <h4>{student.name}</h4>
                        <p>{student.email}</p>

                        <span>
                          {student.isActive
                            ? t("Active Account", "ಸಕ್ರಿಯ ಖಾತೆ")
                            : t("Inactive Account", "ನಿಷ್ಕ್ರಿಯ ಖಾತೆ")}
                        </span>

                        <div style={{ marginTop: "15px" }}>
                          <label>
                            {t("Assign Class", "ತರಗತಿ ನಿಯೋಜಿಸಿ")}
                            <select
                              value={
                                assignedClassByStudent[student.id] || ""
                              }
                              onChange={(e) =>
                                setAssignedClassByStudent((previous) => ({
                                  ...previous,
                                  [student.id]: e.target.value,
                                }))
                              }
                              style={{
                                width: "100%",
                                padding: "10px",
                                marginTop: "8px",
                                borderRadius: "8px",
                              }}
                            >
                              <option value="">
                                {t("Select a class", "ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                              </option>

                              {classes.map((schoolClass) => (
                                <option
                                  key={schoolClass.id}
                                  value={schoolClass.id}
                                >
                                  {schoolClass.name} - {t("Section", "ವಿಭಾಗ")}{" "}
                                  {schoolClass.section}
                                </option>
                              ))}
                            </select>
                          </label>

                          <p style={{ marginTop: "8px" }}>
                            {t("Current class", "ಪ್ರಸ್ತುತ ತರಗತಿ")}:{" "}
                            {assignedClass
                              ? `${assignedClass.name} - ${t("Section", "ವಿಭಾಗ")} ${assignedClass.section}`
                              : t("Not assigned", "ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ")}
                          </p>

                          <button
                            type="button"
                            onClick={() =>
                              assignStudentToClass(student.id)
                            }
                            disabled={
                              assigningStudentId === student.id ||
                              classes.length === 0
                            }
                            style={{ marginTop: "10px" }}
                          >
                            {assigningStudentId === student.id
                              ? t("Saving...", "ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
                              : t("Save Class Assignment", "ತರಗತಿ ನಿಯೋಜನೆ ಉಳಿಸಿ")}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="school-admin-teacher-form">
              <h3>＋ {t("Create Student Account", "ವಿದ್ಯಾರ್ಥಿ ಖಾತೆ ರಚಿಸಿ")}</h3>

              <form
                noValidate
                onSubmit={(e) =>
                  registerUser(
                    e,
                    "Student",
                    studentName,
                    studentEmail,
                    studentPassword,
                    studentLanguage
                  )
                }
              >
                <div className="school-admin-teacher-fields">
                  <label>
                    {t("Student Name", "ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು")}
                    <input
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder={t(
                        "Enter student name",
                        "ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ"
                      )}
                      required
                    />
                  </label>

                  <label>
                    {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
                    <input
                      type="email"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      placeholder={t("Enter email", "ಇಮೇಲ್ ನಮೂದಿಸಿ")}
                      required
                    />
                  </label>

                  <label>
                    {t("Initial Password", "ಆರಂಭಿಕ ಪಾಸ್‌ವರ್ಡ್")}
                    <input
                      type="password"
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value)}
                      placeholder={t("Minimum 8 characters", "ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು")}
                      minLength={8}
                      required
                    />
                  </label>

                  <label>
                    {t("Preferred Language", "ಆದ್ಯತೆಯ ಭಾಷೆ")}
                    <select
                      value={studentLanguage}
                      onChange={(e) => setStudentLanguage(e.target.value)}
                    >
                      <option value="English">English</option>
                      <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                    </select>
                  </label>
                </div>

                {studentRegError && (
                  <p
                    role="alert"
                    style={{ color: "#b33a3a", marginTop: "14px", fontWeight: 600 }}
                  >
                    {studentRegError}
                  </p>
                )}

                {studentRegSuccess && (
                  <p
                    role="status"
                    style={{ color: "#26765b", marginTop: "14px", fontWeight: 600 }}
                  >
                    {studentRegSuccess}
                  </p>
                )}

                <button type="submit" disabled={registering}>
                  {registeringRole === "Student"
                    ? t("Creating...", "ರಚಿಸಲಾಗುತ್ತಿದೆ...")
                    : `＋ ${t("Create Student", "ವಿದ್ಯಾರ್ಥಿಯನ್ನು ರಚಿಸಿ")}`}
                </button>
              </form>
            </div>
          </section>
        ) : active === "Manage Classes" ? (
          /* MANAGE CLASSES */
          <section className="school-admin-manage-page">
            <div className="school-admin-section-heading">
              <span>{t("ACADEMIC MANAGEMENT", "ಶೈಕ್ಷಣಿಕ ನಿರ್ವಹಣೆ")}</span>
              <h1>{t("Manage Classes", "ತರಗತಿಗಳ ನಿರ್ವಹಣೆ")}</h1>
              <p>
                {t(
                  "Create classes and assign existing teachers.",
                  "ತರಗತಿಗಳನ್ನು ರಚಿಸಿ ಮತ್ತು ಶಿಕ್ಷಕರನ್ನು ನಿಯೋಜಿಸಿ."
                )}
              </p>
            </div>

            <div className="school-admin-teacher-form">
              <h3>＋ {t("Create New Class", "ಹೊಸ ತರಗತಿ ರಚಿಸಿ")}</h3>

              <form onSubmit={createClass}>
                <div className="school-admin-teacher-fields">
                  <label>
                    {t("Class", "ತರಗತಿ")}
                    <select
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                    >
                      <option value="Class 1">{t("Class 1", "ತರಗತಿ 1")}</option>
                      <option value="Class 2">{t("Class 2", "ತರಗತಿ 2")}</option>
                      <option value="Class 3">{t("Class 3", "ತರಗತಿ 3")}</option>
                      <option value="Class 4">{t("Class 4", "ತರಗತಿ 4")}</option>
                      <option value="Class 5">{t("Class 5", "ತರಗತಿ 5")}</option>
                    </select>
                  </label>

                  <label>
                    {t("Section", "ವಿಭಾಗ")}
                    <select
                      value={newClassSection}
                      onChange={(e) => setNewClassSection(e.target.value)}
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                    </select>
                  </label>

                  <label>
                    {t("Assign Teacher", "ಶಿಕ್ಷಕರನ್ನು ನಿಯೋಜಿಸಿ")}
                    <select
                      value={newClassTeacher}
                      onChange={(e) => setNewClassTeacher(e.target.value)}
                    >
                      <option value="">
                        {t("Select a teacher", "ಶಿಕ್ಷಕರನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
                      </option>

                      {teachers.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <button type="submit">
                  ＋ {t("Create Class", "ತರಗತಿ ರಚಿಸಿ")}
                </button>
              </form>
            </div>

            <div className="school-admin-teacher-list">
              <h3>
                {t("Class Directory", "ತರಗತಿಗಳ ಪಟ್ಟಿ")} ({classes.length})
              </h3>

              {classes.length === 0 ? (
                <p className="school-admin-empty">
                  {t(
                    "No classes created yet. Use the form above to create your first class.",
                    "ಇನ್ನೂ ಯಾವುದೇ ತರಗತಿಗಳನ್ನು ರಚಿಸಲಾಗಿಲ್ಲ. ನಿಮ್ಮ ಮೊದಲ ತರಗತಿಯನ್ನು ರಚಿಸಲು ಮೇಲಿನ ಫಾರ್ಮ್ ಬಳಸಿ."
                  )}
                </p>
              ) : (
                <div className="school-admin-teacher-grid">
                  {classes.map((schoolClass) => (
                    <article key={schoolClass.id}>
                      <div className="school-admin-teacher-avatar">📚</div>
                      <h4>
                        {schoolClass.name} - {t("Section", "ವಿಭಾಗ")}{" "}
                        {schoolClass.section}
                      </h4>
                      <p>
                        {t("Teacher", "ಶಿಕ್ಷಕರು")}:{" "}
                        {schoolClass.teacher || t("Not assigned", "ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ")}
                      </p>
                      <span>{t("School Class", "ಶಾಲಾ ತರಗತಿ")}</span>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : active === "Reports" ? (
          /* REPORTS */
          <section className="school-admin-manage-page">
            <div className="school-admin-section-heading">
              <span>{t("SCHOOL ANALYTICS", "ಶಾಲಾ ವಿಶ್ಲೇಷಣೆ")}</span>
              <h1>{t("School Reports", "ಶಾಲಾ ವರದಿಗಳು")}</h1>
              <p>
                {t(
                  "View your school's current database records.",
                  "ನಿಮ್ಮ ಶಾಲೆಯ ಪ್ರಸ್ತುತ ಡೇಟಾಬೇಸ್ ದಾಖಲೆಗಳನ್ನು ವೀಕ್ಷಿಸಿ."
                )}
              </p>
            </div>

            <div className="school-admin-stats">
              <article>
                <span>🎓</span>
                <p>{t("Registered Students", "ನೋಂದಾಯಿತ ವಿದ್ಯಾರ್ಥಿಗಳು")}</p>
                <h2>{students.length}</h2>
              </article>

              <article>
                <span>👩‍🏫</span>
                <p>{t("Registered Teachers", "ನೋಂದಾಯಿತ ಶಿಕ್ಷಕರು")}</p>
                <h2>{teachers.length}</h2>
              </article>

              <article>
                <span>📚</span>
                <p>{t("Created Classes", "ರಚಿಸಿದ ತರಗತಿಗಳು")}</p>
                <h2>{classes.length}</h2>
              </article>

              <article>
                <span>📝</span>
                <p>{t("Assignments", "ಕಾರ್ಯಗಳು")}</p>
                <h2>{assignmentCount}</h2>
              </article>
            </div>

            <div className="school-admin-teacher-list">
              <h3>{t("Class-wise Report", "ತರಗತಿವಾರು ವರದಿ")}</h3>

              {classes.length === 0 ? (
                <p className="school-admin-empty">
                  {t(
                    "No class records available yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ತರಗತಿ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="school-admin-teacher-grid">
                  {classes.map((schoolClass) => {
                    const studentCount = Object.values(
                      assignedClassByStudent
                    ).filter((id) => id === schoolClass.id).length;

                    return (
                      <article key={schoolClass.id}>
                        <div className="school-admin-teacher-avatar">📊</div>
                        <h4>
                          {schoolClass.name} - {t("Section", "ವಿಭಾಗ")}{" "}
                          {schoolClass.section}
                        </h4>
                        <p>
                          {t("Teacher", "ಶಿಕ್ಷಕರು")}:{" "}
                          {schoolClass.teacher ||
                            t("Not assigned", "ನಿಯೋಜಿಸಲಾಗಿಲ್ಲ")}
                        </p>
                        <p>
                          {t("Assigned students", "ನಿಯೋಜಿತ ವಿದ್ಯಾರ್ಥಿಗಳು")}:{" "}
                          {studentCount}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : active === "Settings" ? (
          /* SETTINGS */
          <section className="school-admin-manage-page">
            <div className="school-admin-section-heading">
              <span>{t("ACCOUNT PREFERENCES", "ಖಾತೆಯ ಆದ್ಯತೆಗಳು")}</span>
              <h1>{t("Settings", "ಸೆಟ್ಟಿಂಗ್‌ಗಳು")}</h1>
              <p>
                {t(
                  "Manage your administrator preferences.",
                  "ನಿಮ್ಮ ನಿರ್ವಾಹಕರ ಆದ್ಯತೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="school-admin-teacher-form">
              <h3>⚙️ {t("Administrator Profile", "ನಿರ್ವಾಹಕರ ಪ್ರೊಫೈಲ್")}</h3>

              <form onSubmit={saveSettings}>
                <div className="school-admin-teacher-fields">
                  <label>
                    {t("Administrator Name", "ನಿರ್ವಾಹಕರ ಹೆಸರು")}
                    <input value={adminName} readOnly />
                  </label>

                  <label>
                    {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
                    <input type="email" value={adminEmail} readOnly />
                  </label>

                  <label>
                    {t("Preferred Language", "ಆದ್ಯತೆಯ ಭಾಷೆ")}
                    <select
                      value={adminLanguage}
                      disabled={languageSaving}
                      onChange={(e) =>
                        handleLanguageChange(normalizeLanguage(e.target.value))
                      }
                    >
                      <option value="English">English</option>
                      <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                    </select>
                  </label>
                </div>

                <div className="school-admin-notification-setting">
                  <label>
                    <input
                      type="checkbox"
                      checked={adminNotifications}
                      onChange={(e) =>
                        setAdminNotifications(e.target.checked)
                      }
                    />
                    {t("Enable notifications", "ಅಧಿಸೂಚನೆಗಳನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ")}
                  </label>
                </div>

                {languageStatus && (
                  <p
                    role={languageStatus.type === "error" ? "alert" : "status"}
                    style={{
                      marginTop: "14px",
                      fontWeight: 600,
                      color:
                        languageStatus.type === "error" ? "#b33a3a" : "#26765b",
                    }}
                  >
                    {languageStatus.text}
                  </p>
                )}

                <button type="submit" disabled={languageSaving}>
                  {languageSaving
                    ? t("Saving...", "ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
                    : t("Save Settings", "ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಿ")}
                </button>
              </form>
            </div>

            <div className="school-admin-teacher-form">
              <h3>🔒 {t("Change Password", "ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ")}</h3>

              <form onSubmit={handleChangePassword} noValidate>
                <div className="school-admin-teacher-fields">
                  <label>
                    {t("Current Password", "ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್")}
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder={t(
                        "Enter current password",
                        "ಪ್ರಸ್ತುತ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ"
                      )}
                      autoComplete="current-password"
                      required
                    />
                  </label>

                  <label>
                    {t("New Password", "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್")}
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={t("Minimum 8 characters", "ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು")}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                  </label>

                  <label>
                    {t("Confirm New Password", "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ")}
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder={t(
                        "Re-enter new password",
                        "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಮತ್ತೆ ನಮೂದಿಸಿ"
                      )}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                  </label>
                </div>

                {passwordError && (
                  <p style={{ color: "#b33a3a", marginTop: "14px", fontWeight: 600 }}>
                    {passwordError}
                  </p>
                )}

                {passwordSuccess && (
                  <p style={{ color: "#26765b", marginTop: "14px", fontWeight: 600 }}>
                    {passwordSuccess}
                  </p>
                )}

                <button type="submit" disabled={passwordUpdating}>
                  {passwordUpdating
                    ? t("Updating...", "ನವೀಕರಿಸಲಾಗುತ್ತಿದೆ...")
                    : t("Update Password", "ಪಾಸ್‌ವರ್ಡ್ ನವೀಕರಿಸಿ")}
                </button>
              </form>
            </div>
          </section>
        ) : (
          <section className="school-admin-placeholder">
            <h2>{getMenuLabel(active)}</h2>
            <p>
              {t(
                "This section will be developed in the next steps.",
                "ಈ ವಿಭಾಗವನ್ನು ಮುಂದಿನ ಹಂತಗಳಲ್ಲಿ ಅಭಿವೃದ್ಧಿಪಡಿಸಲಾಗುತ್ತದೆ."
              )}
            </p>
          </section>
        )}
      </section>
    </main>
  );
}
