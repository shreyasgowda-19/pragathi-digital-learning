
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { verifyUserAccess } from "@/lib/auth";
import LanguageSelector from "@/components/LanguageSelector";
import {
  createTranslator,
  normalizeLanguage,
  saveUserPreferredLanguage,
  type SupportedLanguage,
} from "@/lib/language";

const superAdminMenu = [
  "Overview",
  "Register Schools",
  "Approve Schools",
  "Manage Schools",
  "Platform Users",
  "Reports",
  "Settings",
];

const translations: Record<string, string> = {
  Overview: "ಅವಲೋಕನ",
  "Register Schools": "ಶಾಲೆಗಳನ್ನು ನೋಂದಾಯಿಸಿ",
  "Approve Schools": "ಶಾಲೆಗಳನ್ನು ಅನುಮೋದಿಸಿ",
  "Manage Schools": "ಶಾಲೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ",
  "Platform Users": "ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಬಳಕೆದಾರರು",
  Reports: "ವರದಿಗಳು",
  Settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
};

type School = {
  id: string;
  name: string;
  code: string;
  address: string;
  district: string;
  email: string;
  phone: string;
  status: string;
};

type PlatformUser = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  school_id: string | null;
  preferred_language: string;
};

export default function SuperAdminDashboard() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [active, setActive] = useState("Overview");

  const [superAdminName, setSuperAdminName] = useState("Super Admin");
  const [superAdminEmail, setSuperAdminEmail] = useState(
    "admin@pragathi.com"
  );
  const [superAdminLanguage, setSuperAdminLanguage] =
    useState<SupportedLanguage>("English");
  const [languageSaving, setLanguageSaving] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [superAdminNotifications, setSuperAdminNotifications] =
    useState(true);

  const [schoolRegName, setSchoolRegName] = useState("");
  const [schoolRegCode, setSchoolRegCode] = useState("");
  const [schoolRegAddress, setSchoolRegAddress] = useState("");
  const [schoolRegDistrict, setSchoolRegDistrict] = useState("");
  const [schoolRegEmail, setSchoolRegEmail] = useState("");
  const [schoolRegPhone, setSchoolRegPhone] = useState("");

  const [adminRegName, setAdminRegName] = useState("");
  const [adminRegEmail, setAdminRegEmail] = useState("");
  const [adminRegPassword, setAdminRegPassword] = useState("");
  const [adminRegLanguage, setAdminRegLanguage] = useState("English");
  const [schoolRegistering, setSchoolRegistering] = useState(false);
  const [schoolRegError, setSchoolRegError] = useState("");
  const [schoolRegSuccess, setSchoolRegSuccess] = useState("");

  const [registeredSchools, setRegisteredSchools] = useState<School[]>([]);
  const [platformUsers, setPlatformUsers] = useState<PlatformUser[]>([]);

  // School-wise class statistics
  const [schoolClassCounts, setSchoolClassCounts] = useState<
    { school_id: string | null }[]
  >([]);

  // Translation helper
  const t = createTranslator(superAdminLanguage);

  const handleLanguageChange = async (nextLang: SupportedLanguage) => {
    const prevLang = superAdminLanguage;
    setSuperAdminLanguage(nextLang);
    setSettingsStatus(null);
    setLanguageSaving(true);

    const result = await saveUserPreferredLanguage(nextLang);
    if (result.ok) {
      setSuperAdminLanguage(result.language);
      setSettingsStatus({
        type: "success",
        text:
          result.language === "Kannada"
            ? "ಭಾಷೆಯ ಆದ್ಯತೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಉಳಿಸಲಾಗಿದೆ."
            : "Preferred language saved as English.",
      });
    } else {
      setSuperAdminLanguage(prevLang);
      setSettingsStatus({
        type: "error",
        text: result.error,
      });
    }
    setLanguageSaving(false);
  };

  // Translate database status for display only
  const translateStatus = (status: string) => {
    if (superAdminLanguage !== "Kannada") return status;

    const statusTranslations: Record<string, string> = {
      Pending: "ಬಾಕಿ ಇದೆ",
      Approved: "ಅನುಮೋದಿಸಲಾಗಿದೆ",
      Rejected: "ತಿರಸ್ಕರಿಸಲಾಗಿದೆ",
    };

    return statusTranslations[status] || status;
  };

  // Verify Super Admin session and load profile preferences
  useEffect(() => {
    let activeMount = true;

    async function verifyAccess() {
      const access = await verifyUserAccess("Super Admin");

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

      if (access.profile.full_name) {
        setSuperAdminName(access.profile.full_name);
      }

      if (access.profile.email) {
        setSuperAdminEmail(access.profile.email);
      }

      setSuperAdminLanguage(
        normalizeLanguage(access.profile.preferred_language)
      );

      setAuthReady(true);
    }

    verifyAccess();

    return () => {
      activeMount = false;
    };
  }, [router]);

  // Load registered schools
  useEffect(() => {
    if (!authReady) return;

    async function loadSchools() {
      const { data, error } = await supabase
        .from("schools")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error loading schools:", error.message);
        return;
      }

      setRegisteredSchools(
        (data || []).map((school) => ({
          id: school.id,
          name: school.school_name,
          code: school.school_code,
          address: school.address,
          district: school.district,
          email: school.email || "",
          phone: school.phone || "",
          status: school.status,
        }))
      );
    }

    loadSchools();
  }, [authReady]);

  // Load platform users
  useEffect(() => {
    if (!authReady) return;

    async function loadPlatformUsers() {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("full_name", { ascending: true });

      if (error) {
        console.error("Error loading platform users:", error.message);
        return;
      }

      setPlatformUsers(data || []);
    }

    loadPlatformUsers();
  }, [authReady]);

  // Load classes for school-wise reports
  useEffect(() => {
    if (!authReady) return;

    async function loadSchoolClasses() {
      const { data, error } = await supabase
        .from("classes")
        .select("school_id");

      if (error) {
        console.error("Error loading school classes:", error.message);
        return;
      }

      setSchoolClassCounts(data || []);
    }

    loadSchoolClasses();
  }, [authReady]);

  // Dashboard counts
  const totalTeachers = platformUsers.filter(
    (user) => user.role === "Teacher"
  ).length;

  const totalStudents = platformUsers.filter(
    (user) => user.role === "Student"
  ).length;

  const pendingSchools = registeredSchools.filter(
    (school) => school.status === "Pending"
  ).length;

  const approvedSchools = registeredSchools.filter(
    (school) => school.status === "Approved"
  ).length;

  const rejectedSchools = registeredSchools.filter(
    (school) => school.status === "Rejected"
  ).length;

  const totalSchoolAdmins = platformUsers.filter(
    (user) => user.role === "School Admin"
  ).length;

  const totalSuperAdmins = platformUsers.filter(
    (user) => user.role === "Super Admin"
  ).length;

  // School-wise report calculations
  const schoolWiseReports = registeredSchools.map((school) => {
    const schoolUsers = platformUsers.filter(
      (user) => user.school_id === school.id
    );

    const schoolStudents = schoolUsers.filter(
      (user) => user.role === "Student"
    ).length;

    const schoolTeachers = schoolUsers.filter(
      (user) => user.role === "Teacher"
    ).length;

    const schoolAdmins = schoolUsers.filter(
      (user) => user.role === "School Admin"
    ).length;

    const schoolClasses = schoolClassCounts.filter(
      (item) => item.school_id === school.id
    ).length;

    return {
      id: school.id,
      name: school.name,
      code: school.code,
      district: school.district,
      status: school.status,
      students: schoolStudents,
      teachers: schoolTeachers,
      admins: schoolAdmins,
      classes: schoolClasses,
      totalUsers: schoolUsers.length,
    };
  });

  if (!authReady) {
    return (
      <main className="super-admin-layout">
        <section className="super-admin-main">
          <h2>
            {t(
              "Loading Super Admin Dashboard...",
              "ಸೂಪರ್ ಅಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ..."
            )}
          </h2>
        </section>
      </main>
    );
  }

  return (
    <main className="super-admin-layout">
      <aside className="super-admin-sidebar">
        <div className="super-admin-brand">
          <h2>PRAGATHI</h2>
          <p>{t("SUPER ADMIN", "ಸೂಪರ್ ಅಡ್ಮಿನ್")}</p>
        </div>

        <div className="super-admin-profile">
          <div className="super-admin-avatar">SA</div>
          <div>
            <h3>{superAdminName}</h3>
            <p>{t("Platform Administrator", "ವೇದಿಕೆ ನಿರ್ವಾಹಕರು")}</p>
          </div>
        </div>

        <nav className="super-admin-nav">
          {superAdminMenu.map((item) => (
            <button
              key={item}
              className={active === item ? "active" : ""}
              onClick={() => setActive(item)}
            >
              {item === "Overview" && "◫"}
              {item === "Register Schools" && "＋"}
              {item === "Approve Schools" && "✓"}
              {item === "Manage Schools" && "🏫"}
              {item === "Platform Users" && "👥"}
              {item === "Reports" && "📊"}
              {item === "Settings" && "⚙️"}

              <span>
                {superAdminLanguage === "Kannada"
                  ? translations[item]
                  : item}
              </span>
            </button>
          ))}
        </nav>

        <div className="super-admin-sidebar-footer">
          <p>{t("LEARN · EXPLORE · GROW", "ಕಲಿಯಿರಿ · ಅನ್ವೇಷಿಸಿ · ಬೆಳೆಯಿರಿ")}</p>
        </div>
      </aside>

      <section className="super-admin-main">
        <header className="super-admin-header">
          <div>
            <h2>
              {superAdminLanguage === "Kannada"
                ? translations[active]
                : active}
            </h2>

            <p>
              {t(
                "Welcome to your PRAGATHI platform workspace.",
                "ನಿಮ್ಮ PRAGATHI ವೇದಿಕೆಗೆ ಸ್ವಾಗತ."
              )}
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <LanguageSelector
              value={superAdminLanguage}
              disabled={languageSaving}
              onChange={handleLanguageChange}
              variant="light"
              ariaLabel={t("Select language", "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
            />
            <div className="super-admin-header-badge">
              {t("Platform Administrator", "ವೇದಿಕೆ ನಿರ್ವಾಹಕರು")}
            </div>
          </div>
        </header>

        
        {/* OVERVIEW */}
        {active === "Overview" ? (
          <section className="super-admin-content">
            <div className="super-admin-welcome">
              <span>
                {t("PLATFORM MANAGEMENT", "ವೇದಿಕೆ ನಿರ್ವಹಣೆ")}
              </span>

              <h1>
                {t("Welcome, Super Admin!", "ಸ್ವಾಗತ, ಸೂಪರ್ ಅಡ್ಮಿನ್!")}
              </h1>

              <p>
                {t(
                  "Manage schools, monitor platform activity and oversee the PRAGATHI digital learning ecosystem.",
                  "ಶಾಲೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ, ವೇದಿಕೆಯ ಚಟುವಟಿಕೆಗಳನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ ಮತ್ತು PRAGATHI ಡಿಜಿಟಲ್ ಕಲಿಕಾ ವ್ಯವಸ್ಥೆಯನ್ನು ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="super-admin-stats">
              <article>
                <span>🏫</span>
                <p>{t("Total Schools", "ಒಟ್ಟು ಶಾಲೆಗಳು")}</p>
                <h2>{registeredSchools.length}</h2>
              </article>

              <article>
                <span>✓</span>
                <p>{t("Approved Schools", "ಅನುಮೋದಿತ ಶಾಲೆಗಳು")}</p>
                <h2>{approvedSchools}</h2>
              </article>

              <article>
                <span>⏳</span>
                <p>
                  {t("Pending Schools", "ಬಾಕಿ ಇರುವ ಶಾಲೆಗಳು")}
                </p>
                <h2>{pendingSchools}</h2>
              </article>

              <article>
                <span>✕</span>
                <p>
                  {t("Rejected Schools", "ತಿರಸ್ಕರಿಸಿದ ಶಾಲೆಗಳು")}
                </p>
                <h2>{rejectedSchools}</h2>
              </article>

              <article>
                <span>👩‍🏫</span>
                <p>{t("Total Teachers", "ಒಟ್ಟು ಶಿಕ್ಷಕರು")}</p>
                <h2>{totalTeachers}</h2>
              </article>

              <article>
                <span>🎓</span>
                <p>{t("Total Students", "ಒಟ್ಟು ವಿದ್ಯಾರ್ಥಿಗಳು")}</p>
                <h2>{totalStudents}</h2>
              </article>
            </div>
          </section>


        /* REGISTER SCHOOLS */
        ) : active === "Register Schools" ? (
          <section className="super-admin-register-page">
            <div className="super-admin-section-heading">
              <span>{t("SCHOOL ONBOARDING", "ಶಾಲಾ ನೋಂದಣಿ")}</span>

              <h1>
                {t("Register New School", "ಹೊಸ ಶಾಲೆಯನ್ನು ನೋಂದಾಯಿಸಿ")}
              </h1>

              <p>
                {t(
                  "Add government schools to the PRAGATHI learning platform.",
                  "PRAGATHI ಕಲಿಕಾ ವೇದಿಕೆಗೆ ಸರ್ಕಾರಿ ಶಾಲೆಗಳನ್ನು ಸೇರಿಸಿ."
                )}
              </p>
            </div>

            <div className="super-admin-register-form">
              <h3>
                ＋ {t("School Registration Details", "ಶಾಲಾ ನೋಂದಣಿ ವಿವರಗಳು")}
              </h3>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSchoolRegError("");
                  setSchoolRegSuccess("");

                  if (adminRegPassword.length < 8) {
                    setSchoolRegError(
                      t(
                        "School Admin password must be at least 8 characters.",
                        "ಶಾಲಾ ನಿರ್ವಾಹಕರ ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು."
                      )
                    );
                    return;
                  }

                  setSchoolRegistering(true);

                  try {
                    const {
                      data: { session },
                      error: sessionError,
                    } = await supabase.auth.getSession();

                    if (sessionError || !session) {
                      setSchoolRegError(
                        t("Please log in again.", "ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ.")
                      );
                      return;
                    }

                    const response = await fetch("/api/register-school", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                      },
                      body: JSON.stringify({
                        schoolName: schoolRegName,
                        schoolCode: schoolRegCode,
                        address: schoolRegAddress,
                        district: schoolRegDistrict,
                        schoolEmail: schoolRegEmail,
                        schoolPhone: schoolRegPhone,
                        adminFullName: adminRegName,
                        adminEmail: adminRegEmail,
                        adminPassword: adminRegPassword,
                        adminLanguage: adminRegLanguage,
                      }),
                    });

                    const result = await response.json();

                    if (!response.ok || !result.school) {
                      setSchoolRegError(
                        result.error ||
                          t(
                            "Unable to register school.",
                            "ಶಾಲೆಯನ್ನು ನೋಂದಾಯಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
                          )
                      );
                      return;
                    }

                    const savedSchool = result.school;

                    setRegisteredSchools((prev) => [
                      {
                        id: savedSchool.id,
                        name: savedSchool.school_name,
                        code: savedSchool.school_code,
                        address: savedSchool.address,
                        district: savedSchool.district,
                        email: savedSchool.email || "",
                        phone: savedSchool.phone || "",
                        status: savedSchool.status,
                      },
                      ...prev,
                    ]);

                    if (result.adminProfile) {
                      setPlatformUsers((prev) => [
                        ...prev,
                        result.adminProfile as PlatformUser,
                      ]);
                    }

                    setSchoolRegName("");
                    setSchoolRegCode("");
                    setSchoolRegAddress("");
                    setSchoolRegDistrict("");
                    setSchoolRegEmail("");
                    setSchoolRegPhone("");
                    setAdminRegName("");
                    setAdminRegEmail("");
                    setAdminRegPassword("");
                    setAdminRegLanguage("English");

                    setSchoolRegSuccess(
                      superAdminLanguage === "Kannada"
                        ? result.emailConfirmationRequired
                          ? "ಶಾಲೆಯನ್ನು ಬಾಕಿ ಸ್ಥಿತಿಯೊಂದಿಗೆ ನೋಂದಾಯಿಸಲಾಗಿದೆ ಮತ್ತು ಶಾಲಾ ನಿರ್ವಾಹಕರ ಖಾತೆಯನ್ನು ರಚಿಸಲಾಗಿದೆ. ಅನುಮೋದನೆಯ ನಂತರ ಸೈನ್ ಇನ್ ಮಾಡುವ ಮೊದಲು ಶಾಲಾ ನಿರ್ವಾಹಕರು ತಮ್ಮ ಇಮೇಲ್ ಅನ್ನು ದೃಢೀಕರಿಸಬೇಕು."
                          : "ಶಾಲೆ ಮತ್ತು ಆರಂಭಿಕ ಶಾಲಾ ನಿರ್ವಾಹಕರ ಖಾತೆಯನ್ನು ಬಾಕಿ ಸ್ಥಿತಿಯೊಂದಿಗೆ ಯಶಸ್ವಿಯಾಗಿ ನೋಂದಾಯಿಸಲಾಗಿದೆ."
                        : result.message ||
                            "School and initial School Admin registered successfully with Pending status."
                    );
                  } catch {
                    setSchoolRegError(
                      t(
                        "Unable to register school. Please try again.",
                        "ಶಾಲೆಯನ್ನು ನೋಂದಾಯಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
                      )
                    );
                  } finally {
                    setSchoolRegistering(false);
                  }
                }}
              >
                <div className="super-admin-register-fields">
                  <label>
                    {t("School Name", "ಶಾಲೆಯ ಹೆಸರು")}
                    <input
                      value={schoolRegName}
                      onChange={(e) => setSchoolRegName(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    {t("School Code", "ಶಾಲೆಯ ಕೋಡ್")}
                    <input
                      value={schoolRegCode}
                      onChange={(e) => setSchoolRegCode(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    {t("School Address", "ಶಾಲೆಯ ವಿಳಾಸ")}
                    <input
                      value={schoolRegAddress}
                      onChange={(e) => setSchoolRegAddress(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    {t("District", "ಜಿಲ್ಲೆ")}
                    <input
                      value={schoolRegDistrict}
                      onChange={(e) => setSchoolRegDistrict(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    {t("School Email", "ಶಾಲೆಯ ಇಮೇಲ್")}
                    <input
                      type="email"
                      value={schoolRegEmail}
                      onChange={(e) => setSchoolRegEmail(e.target.value)}
                    />
                  </label>

                  <label>
                    {t("Contact Number", "ಸಂಪರ್ಕ ಸಂಖ್ಯೆ")}
                    <input
                      value={schoolRegPhone}
                      onChange={(e) => setSchoolRegPhone(e.target.value)}
                    />
                  </label>
                </div>

                <h3 style={{ marginTop: "28px" }}>
                  👤{" "}
                  {t(
                    "Initial School Admin Account",
                    "ಆರಂಭಿಕ ಶಾಲಾ ನಿರ್ವಾಹಕರ ಖಾತೆ"
                  )}
                </h3>

                <div className="super-admin-register-fields">
                  <label>
                    {t("Full Name", "ಪೂರ್ಣ ಹೆಸರು")}
                    <input
                      value={adminRegName}
                      onChange={(e) => setAdminRegName(e.target.value)}
                      placeholder={t(
                        "Enter School Admin full name",
                        "ಶಾಲಾ ನಿರ್ವಾಹಕರ ಪೂರ್ಣ ಹೆಸರು"
                      )}
                      required
                    />
                  </label>

                  <label>
                    {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
                    <input
                      type="email"
                      value={adminRegEmail}
                      onChange={(e) => setAdminRegEmail(e.target.value)}
                      placeholder={t(
                        "Enter School Admin email",
                        "ಶಾಲಾ ನಿರ್ವಾಹಕರ ಇಮೇಲ್"
                      )}
                      required
                    />
                  </label>

                  <label>
                    {t("Initial Password", "ಆರಂಭಿಕ ಪಾಸ್‌ವರ್ಡ್")}
                    <input
                      type="password"
                      value={adminRegPassword}
                      onChange={(e) => setAdminRegPassword(e.target.value)}
                      placeholder={t(
                        "Minimum 8 characters",
                        "ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು"
                      )}
                      minLength={8}
                      required
                    />
                  </label>

                  <label>
                    {t("Preferred Language", "ಆದ್ಯತೆಯ ಭಾಷೆ")}
                    <select
                      value={adminRegLanguage}
                      onChange={(e) => setAdminRegLanguage(e.target.value)}
                    >
                      <option value="English">English</option>
                      <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                    </select>
                  </label>
                </div>

                {schoolRegError && (
                  <p style={{ color: "#b33a3a", marginTop: "16px", fontWeight: 600 }}>
                    {schoolRegError}
                  </p>
                )}

                {schoolRegSuccess && (
                  <p style={{ color: "#26765b", marginTop: "16px", fontWeight: 600 }}>
                    {schoolRegSuccess}
                  </p>
                )}

                <button type="submit" disabled={schoolRegistering}>
                  {schoolRegistering
                    ? t("Registering...", "ನೋಂದಾಯಿಸಲಾಗುತ್ತಿದೆ...")
                    : `＋ ${t("Register School", "ಶಾಲೆಯನ್ನು ನೋಂದಾಯಿಸಿ")}`}
                </button>
              </form>
            </div>

            <div className="super-admin-register-list">
              <h3>
                {t("Registered Schools", "ನೋಂದಾಯಿತ ಶಾಲೆಗಳು")} (
                {registeredSchools.length})
              </h3>

              {registeredSchools.length === 0 ? (
                <p>
                  {t(
                    "No schools registered yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ಶಾಲೆಗಳು ನೋಂದಾಯಿಸಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="super-admin-school-grid">
                  {registeredSchools.map((school) => (
                    <article key={school.id}>
                      <h4>{school.name}</h4>

                      <p>
                        {t("Code", "ಕೋಡ್")}: {school.code}
                      </p>

                      <p>
                        {t("District", "ಜಿಲ್ಲೆ")}: {school.district}
                      </p>

                      <p>{school.address}</p>

                      <span>{translateStatus(school.status)}</span>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

        /* APPROVE SCHOOLS */
        ) : active === "Approve Schools" ? (
          <section className="super-admin-register-page">
            <div className="super-admin-section-heading">
              <span>
                {t("REGISTRATION MANAGEMENT", "ನೋಂದಣಿ ನಿರ್ವಹಣೆ")}
              </span>

              <h1>{t("Approve Schools", "ಶಾಲೆಗಳನ್ನು ಅನುಮೋದಿಸಿ")}</h1>

              <p>
                {t(
                  "Review and manage school registration requests.",
                  "ಶಾಲಾ ನೋಂದಣಿ ವಿನಂತಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="super-admin-approval-stats">
              <article>
                <p>{t("Pending Requests", "ಬಾಕಿ ಇರುವ ವಿನಂತಿಗಳು")}</p>
                <h2>{pendingSchools}</h2>
              </article>

              <article>
                <p>{t("Approved Schools", "ಅನುಮೋದಿತ ಶಾಲೆಗಳು")}</p>
                <h2>{approvedSchools}</h2>
              </article>

              <article>
                <p>{t("Rejected Requests", "ತಿರಸ್ಕರಿಸಿದ ವಿನಂತಿಗಳು")}</p>
                <h2>{rejectedSchools}</h2>
              </article>
            </div>

            <div className="super-admin-register-list">
              <h3>
                {t(
                  "School Registration Requests",
                  "ಶಾಲಾ ನೋಂದಣಿ ವಿನಂತಿಗಳು"
                )}
              </h3>

              {registeredSchools.length === 0 ? (
                <p>
                  {t(
                    "No school registration requests available yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ಶಾಲಾ ನೋಂದಣಿ ವಿನಂತಿಗಳಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="super-admin-school-grid">
                  {registeredSchools.map((school) => (
                    <article key={school.id}>
                      <h4>{school.name}</h4>

                      <p>
                        {t("School Code", "ಶಾಲೆಯ ಕೋಡ್")}: {school.code}
                      </p>

                      <p>
                        {t("District", "ಜಿಲ್ಲೆ")}: {school.district}
                      </p>

                      <p>
                        {t("Address", "ವಿಳಾಸ")}: {school.address}
                      </p>

                      <p>
                        {t("Email", "ಇಮೇಲ್")}:{" "}
                        {school.email || t("Not provided", "ನೀಡಲಾಗಿಲ್ಲ")}
                      </p>

                      <p>
                        {t("Phone", "ದೂರವಾಣಿ")}:{" "}
                        {school.phone || t("Not provided", "ನೀಡಲಾಗಿಲ್ಲ")}
                      </p>

                      <span>{translateStatus(school.status)}</span>

                      {school.status === "Pending" && (
                        <div className="super-admin-approval-actions">
                          <button
                            onClick={async () => {
                              const { error } = await supabase
                                .from("schools")
                                .update({ status: "Approved" })
                                .eq("id", school.id);

                              if (error) {
                                alert(error.message);
                                return;
                              }

                              setRegisteredSchools((previous) =>
                                previous.map((item) =>
                                  item.id === school.id
                                    ? { ...item, status: "Approved" }
                                    : item
                                )
                              );
                            }}
                          >
                            ✓ {t("Approve", "ಅನುಮೋದಿಸಿ")}
                          </button>

                          <button
                            onClick={async () => {
                              const { error } = await supabase
                                .from("schools")
                                .update({ status: "Rejected" })
                                .eq("id", school.id);

                              if (error) {
                                alert(error.message);
                                return;
                              }

                              setRegisteredSchools((previous) =>
                                previous.map((item) =>
                                  item.id === school.id
                                    ? { ...item, status: "Rejected" }
                                    : item
                                )
                              );
                            }}
                          >
                            ✕ {t("Reject", "ತಿರಸ್ಕರಿಸಿ")}
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

        
        /* MANAGE SCHOOLS */
        ) : active === "Manage Schools" ? (
          <section className="super-admin-register-page">
            <div className="super-admin-section-heading">
              <span>
                {t("PLATFORM MANAGEMENT", "ವೇದಿಕೆ ನಿರ್ವಹಣೆ")}
              </span>

              <h1>
                {t("Manage Schools", "ಶಾಲೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ")}
              </h1>

              <p>
                {t(
                  "View and manage all schools registered on the PRAGATHI platform.",
                  "PRAGATHI ವೇದಿಕೆಯಲ್ಲಿ ನೋಂದಾಯಿಸಲಾದ ಎಲ್ಲಾ ಶಾಲೆಗಳನ್ನು ವೀಕ್ಷಿಸಿ ಮತ್ತು ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="super-admin-register-list">
              <h3>
                {t("All Registered Schools", "ಎಲ್ಲಾ ನೋಂದಾಯಿತ ಶಾಲೆಗಳು")} (
                {registeredSchools.length})
              </h3>

              {registeredSchools.length === 0 ? (
                <p>
                  {t(
                    "No schools have been registered yet.",
                    "ಇನ್ನೂ ಯಾವುದೇ ಶಾಲೆಗಳು ನೋಂದಾಯಿಸಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="super-admin-school-grid">
                  {registeredSchools.map((school) => (
                    <article key={school.id}>
                      <h4>{school.name}</h4>

                      <p>
                        {t("School Code", "ಶಾಲೆಯ ಕೋಡ್")}: {school.code}
                      </p>

                      <p>
                        {t("District", "ಜಿಲ್ಲೆ")}: {school.district}
                      </p>

                      <p>
                        {t("Address", "ವಿಳಾಸ")}: {school.address}
                      </p>

                      <p>
                        {t("Email", "ಇಮೇಲ್")}:{" "}
                        {school.email ||
                          t("Not provided", "ನೀಡಲಾಗಿಲ್ಲ")}
                      </p>

                      <p>
                        {t("Phone", "ದೂರವಾಣಿ")}:{" "}
                        {school.phone ||
                          t("Not provided", "ನೀಡಲಾಗಿಲ್ಲ")}
                      </p>

                      <span>
                        {translateStatus(school.status)}
                      </span>

                      {school.status === "Approved" && (
                        <div className="super-admin-approval-actions">
                          <button
                            type="button"
                            onClick={async () => {
                              const confirmed = window.confirm(
                                t(
                                  `Cancel approval for ${school.name}?`,
                                  `${school.name} ಶಾಲೆಯ ಅನುಮೋದನೆಯನ್ನು ರದ್ದುಗೊಳಿಸಬೇಕೆ?`
                                )
                              );

                              if (!confirmed) return;

                              const { error } = await supabase
                                .from("schools")
                                .update({ status: "Rejected" })
                                .eq("id", school.id)
                                .eq("status", "Approved");

                              if (error) {
                                alert(error.message);
                                return;
                              }

                              setRegisteredSchools((previous) =>
                                previous.map((item) =>
                                  item.id === school.id
                                    ? {
                                        ...item,
                                        status: "Rejected",
                                      }
                                    : item
                                )
                              );

                              alert(
                                t(
                                  "School approval cancelled successfully!",
                                  "ಶಾಲೆಯ ಅನುಮೋದನೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ!"
                                )
                              );
                            }}
                          >
                            ✕ {t("Cancel Approval", "ಅನುಮೋದನೆ ರದ್ದುಮಾಡಿ")}
                          </button>
                        </div>
                      )}

                      {school.status === "Rejected" && (
                        <p>
                          {t(
                            "This school is not currently approved.",
                            "ಈ ಶಾಲೆಗೆ ಪ್ರಸ್ತುತ ಅನುಮೋದನೆ ಇಲ್ಲ."
                          )}
                        </p>
                      )}

                      {school.status === "Pending" && (
                        <p>
                          {t(
                            "Waiting for approval.",
                            "ಅನುಮೋದನೆಗಾಗಿ ಕಾಯಲಾಗುತ್ತಿದೆ."
                          )}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

        /* PLATFORM USERS */
        ) : active === "Platform Users" ? (
          <section className="super-admin-register-page">
            <div className="super-admin-section-heading">
              <span>{t("USER MANAGEMENT", "ಬಳಕೆದಾರರ ನಿರ್ವಹಣೆ")}</span>

              <h1>{t("Platform Users", "ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಬಳಕೆದಾರರು")}</h1>

              <p>
                {t(
                  "Overview of user roles across the PRAGATHI platform.",
                  "PRAGATHI ವೇದಿಕೆಯಲ್ಲಿನ ಬಳಕೆದಾರರ ಪಾತ್ರಗಳ ವಿವರ."
                )}
              </p>
            </div>

            <div className="super-admin-user-grid">
              <article>
                <span>🎓</span>
                <h3>{t("Students", "ವಿದ್ಯಾರ್ಥಿಗಳು")}</h3>
                <h2>{totalStudents}</h2>
                <p>
                  {t(
                    "Primary school learners from Classes 1–5.",
                    "1 ರಿಂದ 5ನೇ ತರಗತಿಯ ಪ್ರಾಥಮಿಕ ಶಾಲಾ ವಿದ್ಯಾರ್ಥಿಗಳು."
                  )}
                </p>
                <strong>
                  {t("Managed by School Admin", "ಶಾಲಾ ನಿರ್ವಾಹಕರ ನಿರ್ವಹಣೆ")}
                </strong>
              </article>

              <article>
                <span>👩‍🏫</span>
                <h3>{t("Teachers", "ಶಿಕ್ಷಕರು")}</h3>
                <h2>{totalTeachers}</h2>
                <p>
                  {t(
                    "Teachers who create lessons and monitor student progress.",
                    "ಪಾಠಗಳನ್ನು ರಚಿಸುವ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿಗಳ ಪ್ರಗತಿಯನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡುವ ಶಿಕ್ಷಕರು."
                  )}
                </p>
                <strong>
                  {t("Managed by School Admin", "ಶಾಲಾ ನಿರ್ವಾಹಕರ ನಿರ್ವಹಣೆ")}
                </strong>
              </article>

              <article>
                <span>🏫</span>
                <h3>{t("School Admins", "ಶಾಲಾ ನಿರ್ವಾಹಕರು")}</h3>
                <h2>{totalSchoolAdmins}</h2>
                <p>
                  {t(
                    "Administrators responsible for individual schools.",
                    "ಪ್ರತ್ಯೇಕ ಶಾಲೆಗಳ ಜವಾಬ್ದಾರಿಯನ್ನು ಹೊಂದಿರುವ ನಿರ್ವಾಹಕರು."
                  )}
                </p>
                <strong>
                  {t("Managed by Super Admin", "ಸೂಪರ್ ಅಡ್ಮಿನ್ ನಿರ್ವಹಣೆ")}
                </strong>
              </article>

              <article>
                <span>🛡️</span>
                <h3>{t("Super Admins", "ಸೂಪರ್ ಅಡ್ಮಿನ್‌ಗಳು")}</h3>
                <h2>{totalSuperAdmins}</h2>
                <p>
                  {t(
                    "Administrators who oversee the entire platform.",
                    "ಸಂಪೂರ್ಣ ವೇದಿಕೆಯನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡುವ ನಿರ್ವಾಹಕರು."
                  )}
                </p>
                <strong>
                  {t("Platform-level access", "ವೇದಿಕೆಯ ಸಂಪೂರ್ಣ ಪ್ರವೇಶ")}
                </strong>
              </article>

              <article>
                <span>👥</span>
                <h3>{t("Total Platform Users", "ಒಟ್ಟು ವೇದಿಕೆ ಬಳಕೆದಾರರು")}</h3>
                <h2>{platformUsers.length}</h2>
              </article>
            </div>
          </section>

        /* REPORTS */
        ) : active === "Reports" ? (
          <section className="super-admin-register-page">
            <div className="super-admin-section-heading">
              <span>{t("PLATFORM ANALYTICS", "ವೇದಿಕೆ ವಿಶ್ಲೇಷಣೆ")}</span>

              <h1>{t("Platform Reports", "ವೇದಿಕೆಯ ವರದಿಗಳು")}</h1>

              <p>
                {t(
                  "View registration and user statistics across PRAGATHI.",
                  "PRAGATHI ವೇದಿಕೆಯ ನೋಂದಣಿ ಮತ್ತು ಬಳಕೆದಾರರ ಅಂಕಿಅಂಶಗಳನ್ನು ವೀಕ್ಷಿಸಿ."
                )}
              </p>
            </div>

            {/* Overall platform statistics */}
            <div className="super-admin-stats">
              <article>
                <span>🏫</span>
                <p>
                  {t("Total Registered Schools", "ಒಟ್ಟು ನೋಂದಾಯಿತ ಶಾಲೆಗಳು")}
                </p>
                <h2>{registeredSchools.length}</h2>
              </article>

              <article>
                <span>✓</span>
                <p>{t("Approved Schools", "ಅನುಮೋದಿತ ಶಾಲೆಗಳು")}</p>
                <h2>{approvedSchools}</h2>
              </article>

              <article>
                <span>⏳</span>
                <p>{t("Pending Schools", "ಬಾಕಿ ಇರುವ ಶಾಲೆಗಳು")}</p>
                <h2>{pendingSchools}</h2>
              </article>

              <article>
                <span>✕</span>
                <p>{t("Rejected Schools", "ತಿರಸ್ಕರಿಸಿದ ಶಾಲೆಗಳು")}</p>
                <h2>{rejectedSchools}</h2>
              </article>

              <article>
                <span>🎓</span>
                <p>{t("Total Students", "ಒಟ್ಟು ವಿದ್ಯಾರ್ಥಿಗಳು")}</p>
                <h2>{totalStudents}</h2>
              </article>

              <article>
                <span>👩‍🏫</span>
                <p>{t("Total Teachers", "ಒಟ್ಟು ಶಿಕ್ಷಕರು")}</p>
                <h2>{totalTeachers}</h2>
              </article>

              <article>
                <span>👥</span>
                <p>{t("Total Platform Users", "ಒಟ್ಟು ವೇದಿಕೆ ಬಳಕೆದಾರರು")}</p>
                <h2>{platformUsers.length}</h2>
              </article>
            </div>

            {/* Registration summary */}
            <div className="super-admin-register-list">
              <h3>{t("Registration Summary", "ನೋಂದಣಿ ಸಾರಾಂಶ")}</h3>

              <p>
                {t("Total Schools", "ಒಟ್ಟು ಶಾಲೆಗಳು")}:{" "}
                {registeredSchools.length}
              </p>

              <p>
                {t("Approved Schools", "ಅನುಮೋದಿತ ಶಾಲೆಗಳು")}:{" "}
                {approvedSchools}
              </p>

              <p>
                {t("Pending Schools", "ಬಾಕಿ ಇರುವ ಶಾಲೆಗಳು")}:{" "}
                {pendingSchools}
              </p>

              <p>
                {t("Rejected Schools", "ತಿರಸ್ಕರಿಸಿದ ಶಾಲೆಗಳು")}:{" "}
                {rejectedSchools}
              </p>

              <p>
                {t("Total School Admins", "ಒಟ್ಟು ಶಾಲಾ ನಿರ್ವಾಹಕರು")}:{" "}
                {totalSchoolAdmins}
              </p>

              <p>
                {t("Total Super Admins", "ಒಟ್ಟು ಸೂಪರ್ ಅಡ್ಮಿನ್‌ಗಳು")}:{" "}
                {totalSuperAdmins}
              </p>
            </div>

            {/* School-wise reports */}
            <div className="super-admin-register-list">
              <h3>
                📊 {t("School-wise Reports", "ಶಾಲಾವಾರು ವರದಿಗಳು")}
              </h3>

              <p>
                {t(
                  "View students, teachers and classes registered under each school.",
                  "ಪ್ರತಿ ಶಾಲೆಯ ಅಡಿಯಲ್ಲಿ ನೋಂದಾಯಿಸಲಾದ ವಿದ್ಯಾರ್ಥಿಗಳು, ಶಿಕ್ಷಕರು ಮತ್ತು ತರಗತಿಗಳನ್ನು ವೀಕ್ಷಿಸಿ."
                )}
              </p>

              {schoolWiseReports.length === 0 ? (
                <p>
                  {t(
                    "No school data available for reports.",
                    "ವರದಿಗಳಿಗಾಗಿ ಯಾವುದೇ ಶಾಲಾ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ."
                  )}
                </p>
              ) : (
                <div className="super-admin-school-grid">
                  {schoolWiseReports.map((school) => (
                    <article key={school.id}>
                      <h4>{school.name}</h4>

                      <p>
                        {t("School Code", "ಶಾಲೆಯ ಕೋಡ್")}: {school.code}
                      </p>

                      <p>
                        {t("District", "ಜಿಲ್ಲೆ")}: {school.district}
                      </p>

                      <span>{translateStatus(school.status)}</span>

                      <hr />

                      <p>
                        🎓 {t("Students", "ವಿದ್ಯಾರ್ಥಿಗಳು")}:{" "}
                        <strong>{school.students}</strong>
                      </p>

                      <p>
                        👩‍🏫 {t("Teachers", "ಶಿಕ್ಷಕರು")}:{" "}
                        <strong>{school.teachers}</strong>
                      </p>

                      <p>
                        🏫 {t("School Admins", "ಶಾಲಾ ನಿರ್ವಾಹಕರು")}:{" "}
                        <strong>{school.admins}</strong>
                      </p>

                      <p>
                        📚 {t("Classes", "ತರಗತಿಗಳು")}:{" "}
                        <strong>{school.classes}</strong>
                      </p>

                      <p>
                        👥 {t("Total Users", "ಒಟ್ಟು ಬಳಕೆದಾರರು")}:{" "}
                        <strong>{school.totalUsers}</strong>
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="super-admin-register-list">
              <h3>{t("Report Information", "ವರದಿ ಮಾಹಿತಿ")}</h3>

              <p>
                {t(
                  "These reports use the registration and user data currently available on the platform.",
                  "ಈ ವರದಿಗಳು ಪ್ರಸ್ತುತ ವೇದಿಕೆಯಲ್ಲಿ ಲಭ್ಯವಿರುವ ನೋಂದಣಿ ಮತ್ತು ಬಳಕೆದಾರರ ಮಾಹಿತಿಯನ್ನು ಬಳಸುತ್ತವೆ."
                )}
              </p>

              <p>
                {t(
                  "School-wise statistics depend on the school_id assigned to each user and class.",
                  "ಶಾಲಾವಾರು ಅಂಕಿಅಂಶಗಳು ಪ್ರತಿ ಬಳಕೆದಾರ ಮತ್ತು ತರಗತಿಗೆ ನೀಡಲಾದ school_id ಅನ್ನು ಅವಲಂಬಿಸಿವೆ."
                )}
              </p>
            </div>
          </section>

        /* SETTINGS */
        ) : active === "Settings" ? (
          <section className="super-admin-register-page">
            <div className="super-admin-section-heading">
              <span>{t("ACCOUNT PREFERENCES", "ಖಾತೆಯ ಆದ್ಯತೆಗಳು")}</span>

              <h1>
                {t("Super Admin Settings", "ಸೂಪರ್ ಅಡ್ಮಿನ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳು")}
              </h1>

              <p>
                {t(
                  "Manage your platform administrator profile.",
                  "ನಿಮ್ಮ ವೇದಿಕೆ ನಿರ್ವಾಹಕರ ಪ್ರೊಫೈಲ್ ಅನ್ನು ನಿರ್ವಹಿಸಿ."
                )}
              </p>
            </div>

            <div className="super-admin-register-form">
              <h3>{t("Profile Information", "ಪ್ರೊಫೈಲ್ ಮಾಹಿತಿ")}</h3>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSettingsStatus(null);
                  setSettingsSaving(true);

                  try {
                    const {
                      data: { user },
                      error: userError,
                    } = await supabase.auth.getUser();

                    if (userError || !user) {
                      setSettingsStatus({
                        type: "error",
                        text: t(
                          "Please log in again.",
                          "ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ."
                        ),
                      });
                      return;
                    }

                    const trimmedName = superAdminName.trim() || "Super Admin";

                    const { data: updatedProfile, error } = await supabase
                      .from("profiles")
                      .update({
                        full_name: trimmedName,
                        preferred_language: superAdminLanguage,
                      })
                      .eq("id", user.id)
                      .select("full_name, preferred_language")
                      .single();

                    if (error || !updatedProfile) {
                      setSettingsStatus({
                        type: "error",
                        text:
                          t(
                            "Could not save settings: ",
                            "ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ: "
                          ) + (error?.message || ""),
                      });
                      return;
                    }

                    setSuperAdminName(updatedProfile.full_name || trimmedName);
                    setSuperAdminLanguage(
                      normalizeLanguage(updatedProfile.preferred_language)
                    );
                    setSettingsStatus({
                      type: "success",
                      text: t(
                        "Settings and preferred language saved successfully!",
                        "ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಮತ್ತು ಆದ್ಯತೆಯ ಭಾಷೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ!"
                      ),
                    });
                  } finally {
                    setSettingsSaving(false);
                  }
                }}
              >
                <div className="super-admin-register-fields">
                  <label>
                    {t("Administrator Name", "ನಿರ್ವಾಹಕರ ಹೆಸರು")}
                    <input
                      value={superAdminName}
                      onChange={(e) => setSuperAdminName(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
                    <input type="email" value={superAdminEmail} readOnly />
                  </label>

                  <label>
                    {t("Preferred Language", "ಆದ್ಯತೆಯ ಭಾಷೆ")}
                    <select
                      value={superAdminLanguage}
                      disabled={languageSaving}
                      onChange={(e) =>
                        handleLanguageChange(normalizeLanguage(e.target.value))
                      }
                    >
                      <option value="English">English</option>
                      <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                    </select>
                  </label>

                  <p>
                    {t("Selected Language", "ಆಯ್ಕೆ ಮಾಡಿದ ಭಾಷೆ")}:{" "}
                    {superAdminLanguage === "Kannada" ? "ಕನ್ನಡ" : "English"}
                  </p>
                </div>

                <label className="super-admin-notification-option">
                  <input
                    type="checkbox"
                    checked={superAdminNotifications}
                    onChange={(e) =>
                      setSuperAdminNotifications(e.target.checked)
                    }
                  />

                  {t(
                    "Receive platform notifications",
                    "ವೇದಿಕೆಯ ಅಧಿಸೂಚನೆಗಳನ್ನು ಸ್ವೀಕರಿಸಿ"
                  )}
                </label>

                {settingsStatus && (
                  <p
                    role={settingsStatus.type === "error" ? "alert" : "status"}
                    style={{
                      marginTop: "14px",
                      fontWeight: 600,
                      color:
                        settingsStatus.type === "error"
                          ? "#b33a3a"
                          : "#26765b",
                    }}
                  >
                    {settingsStatus.text}
                  </p>
                )}

                <button type="submit" disabled={settingsSaving || languageSaving}>
                  {settingsSaving
                    ? t("Saving...", "ಉಳಿಸಲಾಗುತ್ತಿದೆ...")
                    : t("Save Settings", "ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಿ")}
                </button>
              </form>
            </div>
          </section>
        ) : (
          <section className="super-admin-placeholder">
            <h2>
              {superAdminLanguage === "Kannada"
                ? translations[active] || active
                : active}
            </h2>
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
