
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const adminMenu = [
  "Overview",
  "School Profile",
  "Manage Teachers",
  "Manage Students",
  "Manage Classes",
  "Reports",
  "Settings",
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
  const [active, setActive] = useState("Overview");
  const [loading, setLoading] = useState(true);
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
  const [adminLanguage, setAdminLanguage] = useState("English");
  const [adminNotifications, setAdminNotifications] = useState(true);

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
  const [registering, setRegistering] = useState(false);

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
  const loadDashboard = async () => {
    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        alert("Please log in again.");
        return;
      }

      // Load School Admin profile
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("school_id, full_name, email, preferred_language")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError || !profile?.school_id) {
        console.error(profileError);
        alert("School Admin profile or school ID not found.");
        return;
      }

      const currentSchoolId = profile.school_id;
      setSchoolId(currentSchoolId);

      setAdminName(profile.full_name || "School Admin");
      setAdminEmail(profile.email || user.email || "");
      setAdminLanguage(profile.preferred_language || "English");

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
      alert("Unable to load dashboard data.");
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
      alert("School ID not found.");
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

    alert("School profile updated successfully!");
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
    setRegistering(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        alert("Please log in again.");
        return;
      }

      const response = await fetch("/api/register-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
          language,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Account creation failed.");
        return;
      }

      alert(`${role} account created successfully!`);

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

      await loadDashboard();
    } catch (error) {
      console.error("Registration error:", error);
      alert("Unable to register account. Please try again.");
    } finally {
      setRegistering(false);
    }
  };

  // Create Class
  const createClass = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!schoolId) {
      alert("School ID not found. Please log in again.");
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
      alert("Class could not be saved: " + error.message);
      return;
    }

    if (!data) {
      alert("Supabase did not return a saved class record.");
      return;
    }

    alert("Class saved successfully in Supabase!");

    setNewClassName("Class 1");
    setNewClassSection("A");
    setNewClassTeacher("");

    await loadDashboard();
  };

  // Assign a student to a class
  const assignStudentToClass = async (studentId: string) => {
    const selectedClassId = assignedClassByStudent[studentId];

    if (!selectedClassId) {
      alert("Please select a class first.");
      return;
    }

    if (!schoolId) {
      alert("School ID not found. Please log in again.");
      return;
    }

    const selectedClass = classes.find(
      (schoolClass) => schoolClass.id === selectedClassId
    );

    if (!selectedClass) {
      alert("Selected class is not available.");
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
        alert("Unable to update assignment: " + deleteError.message);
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
        alert("Unable to assign class: " + insertError.message);
        return;
      }

      alert("Student assigned to class successfully!");
      await loadDashboard();
    } catch (error) {
      console.error("Student assignment error:", error);
      alert("Unable to assign student. Please try again.");
    } finally {
      setAssigningStudentId(null);
    }
  };

  // Save Admin Language Preference
  const saveSettings = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Please log in again.");
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        preferred_language: adminLanguage,
      })
      .eq("id", user.id);

    if (error) {
      alert(error.message);
      return;
    }

    alert("Language preference saved successfully!");
  };

  if (loading) {
    return (
      <main className="school-admin-layout">
        <section className="school-admin-main">
          <h2>Loading School Admin Dashboard...</h2>
        </section>
      </main>
    );
  }

  return (
    <main className="school-admin-layout">
      <aside className="school-admin-sidebar">
        <div className="school-admin-brand">
          <h2>PRAGATHI</h2>
          <p>SCHOOL ADMIN</p>
        </div>

        <div className="school-admin-profile">
          <div className="school-admin-avatar">SA</div>
          <div>
            <h3>{adminName}</h3>
            <p>Administrator</p>
          </div>
        </div>

        <nav className="school-admin-nav">
          {adminMenu.map((item) => (
            <button
              key={item}
              className={active === item ? "active" : ""}
              onClick={() => setActive(item)}
            >
              {item === "Overview" && "◫"}
              {item === "School Profile" && "🏫"}
              {item === "Manage Teachers" && "👩‍🏫"}
              {item === "Manage Students" && "🎓"}
              {item === "Manage Classes" && "📚"}
              {item === "Reports" && "📊"}
              {item === "Settings" && "⚙️"}
              <span>{item}</span>
            </button>
          ))}
        </nav>

        <div className="school-admin-sidebar-footer">
          <p>LEARN · EXPLORE · GROW</p>
        </div>
      </aside>

      <section className="school-admin-main">
        <header className="school-admin-header">
          <div>
            <h2>{active}</h2>
            <p>Welcome to your school management workspace.</p>
          </div>

          <div className="school-admin-header-badge">
            School Administrator
          </div>
        </header>

        {/* OVERVIEW */}
        {active === "Overview" ? (
          <section className="school-admin-content">
            <div className="school-admin-welcome">
              <span>SCHOOL MANAGEMENT</span>
              <h1>Welcome, {adminName}!</h1>
              <p>
                Manage your school, teachers, students and academic
                activities from one place.
              </p>
            </div>

            <div className="school-admin-stats">
              <article>
                <span>🏫</span>
                <p>Total Classes</p>
                <h2>{classes.length}</h2>
              </article>

              <article>
                <span>👩‍🏫</span>
                <p>Total Teachers</p>
                <h2>{teachers.length}</h2>
              </article>

              <article>
                <span>🎓</span>
                <p>Total Students</p>
                <h2>{students.length}</h2>
              </article>

              <article>
                <span>📝</span>
                <p>Total Assignments</p>
                <h2>{assignmentCount}</h2>
              </article>
            </div>
          </section>
        ) : active === "School Profile" ? (
          /* SCHOOL PROFILE */
          <section className="school-admin-profile-page">
            <div className="school-admin-section-heading">
              <span>SCHOOL INFORMATION</span>
              <h1>School Profile</h1>
              <p>
                View and update your school's basic information.
              </p>
            </div>

            <div className="school-admin-profile-form">
              <h3>🏫 School Details</h3>

              <form onSubmit={saveSchoolProfile}>
                <div className="school-admin-profile-fields">
                  <label>
                    School Name
                    <input
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    School Code
                    <input value={schoolCode} readOnly />
                  </label>

                  <label>
                    School Address
                    <input
                      value={schoolAddress}
                      onChange={(e) => setSchoolAddress(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    Phone Number
                    <input
                      value={schoolPhone}
                      onChange={(e) => setSchoolPhone(e.target.value)}
                    />
                  </label>

                  <label>
                    Email Address
                    <input
                      type="email"
                      value={schoolEmail}
                      onChange={(e) => setSchoolEmail(e.target.value)}
                    />
                  </label>
                </div>

                <button type="submit">Save School Profile</button>
              </form>
            </div>
          </section>
        ) : active === "Manage Teachers" ? (
          /* MANAGE TEACHERS */
          <section className="school-admin-manage-page">
            <div className="school-admin-section-heading">
              <span>STAFF MANAGEMENT</span>
              <h1>Manage Teachers</h1>
              <p>View teachers registered under your school.</p>
            </div>

            <div className="school-admin-teacher-list">
              <h3>Teacher Directory ({teachers.length})</h3>

              {teachers.length === 0 ? (
                <p className="school-admin-empty">
                  No teacher accounts are registered under this school yet.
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
                          ? "Active Account"
                          : "Inactive Account"}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="school-admin-teacher-form">
              <h3>＋ Create Teacher Account</h3>

              <form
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
                    Teacher Name
                    <input
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      placeholder="Enter teacher name"
                      required
                    />
                  </label>

                  <label>
                    Email Address
                    <input
                      type="email"
                      value={teacherEmail}
                      onChange={(e) => setTeacherEmail(e.target.value)}
                      placeholder="Enter email"
                      required
                    />
                  </label>

                  <label>
                    Initial Password
                    <input
                      type="password"
                      value={teacherPassword}
                      onChange={(e) => setTeacherPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      minLength={8}
                      required
                    />
                  </label>
                </div>

                <button type="submit" disabled={registering}>
                  {registering ? "Creating..." : "＋ Create Teacher"}
                </button>
              </form>
            </div>
          </section>
        ) : active === "Manage Students" ? (
          /* MANAGE STUDENTS */
          <section className="school-admin-manage-page">
            <div className="school-admin-section-heading">
              <span>STUDENT MANAGEMENT</span>
              <h1>Manage Students</h1>
              <p>
                View student accounts and assign them to their classes.
              </p>
            </div>

            <div className="school-admin-teacher-list">
              <h3>Student Directory ({students.length})</h3>

              {students.length === 0 ? (
                <p className="school-admin-empty">
                  No student accounts are registered under this school yet.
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
                            ? "Active Account"
                            : "Inactive Account"}
                        </span>

                        <div style={{ marginTop: "15px" }}>
                          <label>
                            Assign Class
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
                              <option value="">Select a class</option>

                              {classes.map((schoolClass) => (
                                <option
                                  key={schoolClass.id}
                                  value={schoolClass.id}
                                >
                                  {schoolClass.name} - Section{" "}
                                  {schoolClass.section}
                                </option>
                              ))}
                            </select>
                          </label>

                          <p style={{ marginTop: "8px" }}>
                            Current class:{" "}
                            {assignedClass
                              ? `${assignedClass.name} - Section ${assignedClass.section}`
                              : "Not assigned"}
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
                              ? "Saving..."
                              : "Save Class Assignment"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="school-admin-teacher-form">
              <h3>＋ Create Student Account</h3>

              <form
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
                    Student Name
                    <input
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Enter student name"
                      required
                    />
                  </label>

                  <label>
                    Email Address
                    <input
                      type="email"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      placeholder="Enter email"
                      required
                    />
                  </label>

                  <label>
                    Initial Password
                    <input
                      type="password"
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      minLength={8}
                      required
                    />
                  </label>

                  <label>
                    Preferred Language
                    <select
                      value={studentLanguage}
                      onChange={(e) => setStudentLanguage(e.target.value)}
                    >
                      <option>English</option>
                      <option>Kannada</option>
                    </select>
                  </label>
                </div>

                <button type="submit" disabled={registering}>
                  {registering ? "Creating..." : "＋ Create Student"}
                </button>
              </form>
            </div>
          </section>
        ) : active === "Manage Classes" ? (
          /* MANAGE CLASSES */
          <section className="school-admin-manage-page">
            <div className="school-admin-section-heading">
              <span>ACADEMIC MANAGEMENT</span>
              <h1>Manage Classes</h1>
              <p>Create classes and assign existing teachers.</p>
            </div>

            <div className="school-admin-teacher-form">
              <h3>＋ Create New Class</h3>

              <form onSubmit={createClass}>
                <div className="school-admin-teacher-fields">
                  <label>
                    Class
                    <select
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                    >
                      <option>Class 1</option>
                      <option>Class 2</option>
                      <option>Class 3</option>
                      <option>Class 4</option>
                      <option>Class 5</option>
                    </select>
                  </label>

                  <label>
                    Section
                    <select
                      value={newClassSection}
                      onChange={(e) => setNewClassSection(e.target.value)}
                    >
                      <option>A</option>
                      <option>B</option>
                      <option>C</option>
                    </select>
                  </label>

                  <label>
                    Assign Teacher
                    <select
                      value={newClassTeacher}
                      onChange={(e) => setNewClassTeacher(e.target.value)}
                    >
                      <option value="">Select a teacher</option>

                      {teachers.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <button type="submit">＋ Create Class</button>
              </form>
            </div>

            <div className="school-admin-teacher-list">
              <h3>Class Directory ({classes.length})</h3>

              {classes.length === 0 ? (
                <p className="school-admin-empty">
                  No classes created yet. Use the form above to create your
                  first class.
                </p>
              ) : (
                <div className="school-admin-teacher-grid">
                  {classes.map((schoolClass) => (
                    <article key={schoolClass.id}>
                      <div className="school-admin-teacher-avatar">📚</div>
                      <h4>
                        {schoolClass.name} - Section {schoolClass.section}
                      </h4>
                      <p>
                        Teacher: {schoolClass.teacher || "Not assigned"}
                      </p>
                      <span>School Class</span>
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
              <span>SCHOOL ANALYTICS</span>
              <h1>School Reports</h1>
              <p>View your school's current database records.</p>
            </div>

            <div className="school-admin-stats">
              <article>
                <span>🎓</span>
                <p>Registered Students</p>
                <h2>{students.length}</h2>
              </article>

              <article>
                <span>👩‍🏫</span>
                <p>Registered Teachers</p>
                <h2>{teachers.length}</h2>
              </article>

              <article>
                <span>📚</span>
                <p>Created Classes</p>
                <h2>{classes.length}</h2>
              </article>

              <article>
                <span>📝</span>
                <p>Assignments</p>
                <h2>{assignmentCount}</h2>
              </article>
            </div>

            <div className="school-admin-teacher-list">
              <h3>Class-wise Report</h3>

              {classes.length === 0 ? (
                <p className="school-admin-empty">
                  No class records available yet.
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
                          {schoolClass.name} - Section {schoolClass.section}
                        </h4>
                        <p>
                          Teacher: {schoolClass.teacher || "Not assigned"}
                        </p>
                        <p>Assigned students: {studentCount}</p>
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
              <span>ACCOUNT PREFERENCES</span>
              <h1>Settings</h1>
              <p>Manage your administrator preferences.</p>
            </div>

            <div className="school-admin-teacher-form">
              <h3>⚙️ Administrator Profile</h3>

              <form onSubmit={saveSettings}>
                <div className="school-admin-teacher-fields">
                  <label>
                    Administrator Name
                    <input value={adminName} readOnly />
                  </label>

                  <label>
                    Email Address
                    <input type="email" value={adminEmail} readOnly />
                  </label>

                  <label>
                    Preferred Language
                    <select
                      value={adminLanguage}
                      onChange={(e) => setAdminLanguage(e.target.value)}
                    >
                      <option>English</option>
                      <option>Kannada</option>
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
                    Enable notifications
                  </label>
                </div>

                <button type="submit">Save Settings</button>
              </form>
            </div>
          </section>
        ) : (
          <section className="school-admin-placeholder">
            <h2>{active}</h2>
            <p>This section will be developed in the next steps.</p>
          </section>
        )}
      </section>
    </main>
  );
}
