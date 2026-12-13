"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import LanguageSelector from "@/components/LanguageSelector";
import {
  createTranslator,
  getStoredPublicLanguage,
  setStoredPublicLanguage,
  type SupportedLanguage,
} from "@/lib/language";

export default function ForgotPasswordPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("English");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    setLanguage(getStoredPublicLanguage());
  }, []);

  const t = createTranslator(language);

  const handleLanguageSelect = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setStoredPublicLanguage(nextLang);
  };

  async function handleResetRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage(
        t(
          "Please enter a valid email address.",
          "ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ."
        )
      );
      return;
    }

    setLoading(true);

    try {
      const redirectTo = `${window.location.origin}/reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        { redirectTo }
      );

      if (error) {
        setErrorMessage(
          error.message ||
            t(
              "Unable to send password reset email.",
              "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಇಮೇಲ್ ಕಳುಹಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
            )
        );
        return;
      }

      setSuccessMessage(
        t(
          "Password reset instructions have been sent. Please check your email inbox and open the reset link.",
          "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಸೂಚನೆಗಳನ್ನು ಕಳುಹಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇಮೇಲ್ ಇನ್‌ಬಾಕ್ಸ್ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಲಿಂಕ್ ತೆರೆಯಿರಿ."
        )
      );
      setEmail("");
    } catch {
      setErrorMessage(
        t(
          "Unable to send password reset email. Please try again.",
          "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಇಮೇಲ್ ಕಳುಹಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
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
            {t("PASSWORD RECOVERY", "ಪಾಸ್‌ವರ್ಡ್ ಮರುಪಡೆಯುವಿಕೆ")}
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
            ✦ {t("ACCOUNT RECOVERY", "ಖಾತೆ ಮರುಪಡೆಯುವಿಕೆ")}
          </span>
          <h1>
            {t("Reset Your", "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್")}
            <span>{t("Password", "ಮರುಹೊಂದಿಸಿ")}</span>
          </h1>
          <p>
            {t(
              "Enter the email address registered with your PRAGATHI account and we will send you a secure link to choose a new password.",
              "ನಿಮ್ಮ PRAGATHI ಖಾತೆಯೊಂದಿಗೆ ನೋಂದಾಯಿಸಲಾದ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ, ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಆಯ್ಕೆ ಮಾಡಲು ನಾವು ನಿಮಗೆ ಸುರಕ್ಷಿತ ಲಿಂಕ್ ಕಳುಹಿಸುತ್ತೇವೆ."
            )}
          </p>

          <div className="portal-features">
            <div>
              <span>🔒</span>{" "}
              {t("Secure Supabase recovery link", "ಸುರಕ್ಷಿತ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್")}
            </div>
            <div>
              <span>✉️</span>{" "}
              {t("Sent directly to your email", "ನಿಮ್ಮ ಇಮೇಲ್‌ಗೆ ನೇರವಾಗಿ ಕಳುಹಿಸಲಾಗುತ್ತದೆ")}
            </div>
            <div>
              <span>⚡</span>{" "}
              {t("Quick return to your portal", "ನಿಮ್ಮ ಪೋರ್ಟಲ್‌ಗೆ ತ್ವರಿತ ಮರಳುವಿಕೆ")}
            </div>
          </div>
        </section>

        <section className="portal-panel">
          <div className="portal-panel-heading">
            <div className="portal-users-icon">🔑</div>
            <h2>{t("Forgot Password", "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿದ್ದೀರಾ")}</h2>
            <p>
              {t(
                "We will email you a link to reset your password",
                "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಲು ನಾವು ನಿಮಗೆ ಇಮೇಲ್ ಲಿಂಕ್ ಕಳುಹಿಸುತ್ತೇವೆ"
              )}
            </p>
          </div>

          <div className="common-login-form">
            <form onSubmit={handleResetRequest} noValidate>
              <label htmlFor="forgot-email">
                {t("Email Address", "ಇಮೇಲ್ ವಿಳಾಸ")}
              </label>
              <input
                id="forgot-email"
                type="email"
                placeholder={t(
                  "Enter your registered email address",
                  "ನಿಮ್ಮ ನೋಂದಾಯಿತ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ"
                )}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <div className="common-forgot">
                <a href="/login">
                  ← {t("Back to Sign In", "ಸೈನ್ ಇನ್‌ಗೆ ಹಿಂತಿರುಗಿ")}
                </a>
              </div>

              <button
                type="submit"
                className="common-submit"
                style={{ background: "#168cff" }}
                disabled={loading}
              >
                {loading
                  ? t("Sending Reset Link...", "ಲಿಂಕ್ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ...")
                  : t("Send Reset Link →", "ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಕಳುಹಿಸಿ →")}
              </button>
            </form>

            {errorMessage && (
              <p
                className="common-message"
                role="alert"
                style={{ color: "#ffb4b4", border: "1px solid #ff6b6b55" }}
              >
                {errorMessage}
              </p>
            )}

            {successMessage && (
              <p
                className="common-message"
                role="status"
                style={{ color: "#b8f7d4", border: "1px solid #34d39955" }}
              >
                {successMessage}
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
