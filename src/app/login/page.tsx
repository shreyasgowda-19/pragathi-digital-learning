"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { verifyUserAccess, type UserRole } from "@/lib/auth";
import LanguageSelector from "@/components/LanguageSelector";
import {
  createTranslator,
  getStoredPublicLanguage,
  setStoredPublicLanguage,
  type SupportedLanguage,
} from "@/lib/language";

const roles = [
  {
    id: "student",
    enName: "Student",
    knName: "ವಿದ್ಯಾರ್ಥಿ",
    icon: "🎓",
    color: "#168cff",
    route: "/student/dashboard",
  },
  {
    id: "teacher",
    enName: "Teacher",
    knName: "ಶಿಕ್ಷಕರು",
    icon: "👩‍🏫",
    color: "#9955ee",
    route: "/teacher/dashboard",
  },
  {
    id: "school-admin",
    enName: "School Admin",
    knName: "ಶಾಲಾ ನಿರ್ವಾಹಕರು",
    icon: "🏫",
    color: "#ef983e",
    route: "/school-admin/dashboard",
  },
  {
    id: "super-admin",
    enName: "Super Admin",
    knName: "ಸೂಪರ್ ಅಡ್ಮಿನ್",
    icon: "🛡️",
    color: "#08bda9",
    route: "/super-admin/dashboard",
  },
];

export default function LoginPage() {
  const router = useRouter();

  const [language, setLanguage] = useState<SupportedLanguage>("English");
  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const t = createTranslator(language);
  const selectedRole = roles.find((item) => item.id === role)!;
  const selectedRoleName =
    language === "Kannada" ? selectedRole.knName : selectedRole.enName;

  useEffect(() => {
    setLanguage(getStoredPublicLanguage());
    const params = new URLSearchParams(window.location.search);
    const reason = params.get("reason");
    if (reason) {
      setMessage(reason);
    }
  }, []);

  const handleLanguageSelect = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setStoredPublicLanguage(nextLang);
  };

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("invalid login credentials")) {
          throw new Error(
            t(
              "Invalid email or password.",
              "ತಪ್ಪಾದ ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್."
            )
          );
        }
        if (lower.includes("email not confirmed")) {
          throw new Error(
            t(
              "Please confirm your email address before signing in.",
              "ಸೈನ್ ಇನ್ ಮಾಡುವ ಮೊದಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ದೃಢೀಕರಿಸಿ."
            )
          );
        }
        throw error;
      }

      const roleMap: Record<string, UserRole> = {
        student: "Student",
        teacher: "Teacher",
        "school-admin": "School Admin",
        "super-admin": "Super Admin",
      };

      const access = await verifyUserAccess(roleMap[role]);

      if (access.status === "wrong_role") {
        await supabase.auth.signOut();
        throw new Error(
          t(
            "Your account does not have the selected role.",
            "ನಿಮ್ಮ ಖಾತೆಗೆ ಆಯ್ಕೆಮಾಡಿದ ಪಾತ್ರವಿಲ್ಲ."
          )
        );
      }

      if (access.status !== "authorized") {
        throw new Error(access.message);
      }

      router.push(selectedRole.route);
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : t(
              "Login failed. Please try again.",
              "ಲಾಗಿನ್ ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
            )
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="portal-page">
      <div className="portal-glow portal-glow-one" />
      <div className="portal-glow portal-glow-two" />

      <header className="portal-header">
        <a href="/" className="portal-brand">
          <span className="portal-brand-icon">P</span>
          <span>
            <strong>PRAGATHI</strong>
            <small>
              {t("LEARN · EXPLORE · GROW", "ಕಲಿಯಿರಿ · ಅನ್ವೇಷಿಸಿ · ಬೆಳೆಯಿರಿ")}
            </small>
          </span>
        </a>
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <span className="portal-header-tag">
            {t("SMART LEARNING PLATFORM", "ಸ್ಮಾರ್ಟ್ ಕಲಿಕಾ ವೇದಿಕೆ")}
          </span>
          <LanguageSelector
            value={language}
            onChange={handleLanguageSelect}
            variant="dark"
            ariaLabel={t("Select language", "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
          />
        </div>
      </header>

      <div className="portal-layout">
        <section className="portal-intro">
          <span className="portal-eyebrow">
            ✦ {t("THE FUTURE OF LEARNING", "ಕಲಿಕೆಯ ಭವಿಷ್ಯ")}
          </span>
          <h1>
            {t("Smart School", "ಸ್ಮಾರ್ಟ್ ಶಾಲಾ")}
            <span>{t("Management", "ನಿರ್ವಹಣೆ")}</span>
          </h1>
          <p>
            {t(
              "Bringing students, teachers and schools together through a smarter digital learning experience.",
              "ವಿದ್ಯಾರ್ಥಿಗಳು, ಶಿಕ್ಷಕರು ಮತ್ತು ಶಾಲೆಗಳನ್ನು ಉತ್ತಮ ಡಿಜಿಟಲ್ ಕಲಿಕಾ ಅನುಭವದ ಮೂಲಕ ಒಟ್ಟುಗೂಡಿಸುವುದು."
            )}
          </p>

          <div className="portal-features">
            <div>
              <span>⚡</span> {t("Track Learning Progress", "ಕಲಿಕಾ ಪ್ರಗತಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ")}
            </div>
            <div>
              <span>▥</span> {t("Interactive Education", "ಸಂವಾದಾತ್ಮಕ ಶಿಕ್ಷಣ")}
            </div>
            <div>
              <span>◈</span> {t("Secure & Reliable Platform", "ಸುರಕ್ಷಿತ ಮತ್ತು ವಿಶ್ವಾಸಾರ್ಹ ವೇದಿಕೆ")}
            </div>
          </div>

          <div className="portal-quote">
            ✦{" "}
            {t(
              "Empowering every child to learn, grow and achieve.",
              "ಪ್ರತಿಯೊಂದು ಮಗುವಿಗೂ ಕಲಿಯಲು, ಬೆಳೆಯಲು ಮತ್ತು ಸಾಧಿಸಲು ಶಕ್ತಿ ನೀಡುವುದು."
            )}
          </div>
        </section>

        <section className="portal-panel">
          <div className="portal-panel-heading">
            <div className="portal-users-icon">♟</div>
            <h2>{t("Welcome Back!", "ಮರಳಿ ಸ್ವಾಗತ!")}</h2>
            <p>
              {t(
                "Select your role to access your account",
                "ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಪ್ರವೇಶಿಸಲು ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ"
              )}
            </p>
          </div>

          <div className="portal-grid">
            {roles.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setRole(item.id);
                  setMessage("");
                }}
                className={`portal-card ${item.id} ${role === item.id ? "active" : ""}`}
              >
                <span className="portal-card-icon">{item.icon}</span>
                <span className="portal-card-content">
                  <strong>
                    {language === "Kannada" ? item.knName : item.enName}
                  </strong>
                  <small>
                    {role === item.id
                      ? `✓ ${t("Selected", "ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ")}`
                      : t("Select portal →", "ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ →")}
                  </small>
                </span>
              </button>
            ))}
          </div>

          <div className="common-login-form">
            <div className="selected-role-label">
              {t("Signing in as", "ಈ ಪಾತ್ರದಲ್ಲಿ ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದ್ದೀರಿ")}{" "}
              <strong>{selectedRoleName}</strong>
            </div>

            <form onSubmit={handleLogin}>
              <label htmlFor="login-email">
                {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
              </label>
              <input
                id="login-email"
                type="email"
                placeholder={t(
                  "Enter your email address",
                  "ನಿಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ"
                )}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label htmlFor="login-password">
                {t("Password", "ಪಾಸ್‌ವರ್ಡ್")}
              </label>
              <div className="common-password">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t(
                    "Enter your password",
                    "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ನಮೂದಿಸಿ"
                  )}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? t("Hide", "ಮರೆಮಾಡಿ") : t("Show", "ತೋರಿಸಿ")}
                </button>
              </div>

              <div className="common-forgot">
                <a href="/forgot-password">
                  {t("Forgot password?", "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿದ್ದೀರಾ?")}
                </a>
              </div>

              <button
                type="submit"
                className="common-submit"
                style={{ background: selectedRole.color }}
                disabled={loading}
              >
                {loading
                  ? t("Signing In...", "ಸೈನ್ ಇನ್ ಆಗುತ್ತಿದೆ...")
                  : t(
                      `Sign In as ${selectedRoleName} →`,
                      `${selectedRoleName} ಆಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ →`
                    )}
              </button>
            </form>

            {message && (
              <p className="common-message" role="status">
                {message}
              </p>
            )}
          </div>

          <div className="portal-security">
            🔒 {t("Secure Access", "ಸುರಕ್ಷಿತ ಪ್ರವೇಶ")} &nbsp; ✦{" "}
            {t("Smart Education", "ಸ್ಮಾರ್ಟ್ ಶಿಕ್ಷಣ")}
          </div>
        </section>
      </div>

      <footer className="portal-footer">
        <span>
          {t(
            "Secure | Reliable | Future Ready",
            "ಸುರಕ್ಷಿತ | ವಿಶ್ವಾಸಾರ್ಹ | ಭವಿಷ್ಯಕ್ಕೆ ಸಿದ್ಧ"
          )}
        </span>
        <span>
          {t(
            "PRAGATHI © 2026. All Rights Reserved.",
            "PRAGATHI © 2026. ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ."
          )}
        </span>
      </footer>
    </main>
  );
}
