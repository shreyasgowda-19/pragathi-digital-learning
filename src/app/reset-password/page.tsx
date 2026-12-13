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

type RecoveryState = "verifying" | "ready" | "invalid" | "completed";

export default function ResetPasswordPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("English");
  const [recoveryState, setRecoveryState] =
    useState<RecoveryState>("verifying");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const t = createTranslator(language);

  useEffect(() => {
    const initialLang = getStoredPublicLanguage();
    setLanguage(initialLang);
    const localT = createTranslator(initialLang);

    let activeMount = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!activeMount) return;

      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setRecoveryState((prev) => (prev === "completed" ? prev : "ready"));
        setErrorMessage("");
      }
    });

    async function verifyRecoveryLink() {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(
          window.location.hash.replace(/^#/, "")
        );

        const urlError =
          searchParams.get("error_description") ||
          hashParams.get("error_description") ||
          searchParams.get("error") ||
          hashParams.get("error");

        if (urlError) {
          if (!activeMount) return;
          setErrorMessage(
            localT(
              "This password reset link is invalid or has expired. Please request a new one.",
              "ಈ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಅಮಾನ್ಯವಾಗಿದೆ ಅಥವಾ ಅವಧಿ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಹೊಸದನ್ನು ವಿನಂತಿಸಿ."
            )
          );
          setRecoveryState("invalid");
          return;
        }

        const code = searchParams.get("code");
        const tokenHash = searchParams.get("token_hash");
        const type = searchParams.get("type");

        if (code) {
          const { data: sessionData } = await supabase.auth.getSession();

          if (!sessionData.session) {
            const { error: exchangeError } =
              await supabase.auth.exchangeCodeForSession(code);

            if (exchangeError) {
              if (!activeMount) return;
              setErrorMessage(
                localT(
                  "This password reset link is invalid or has expired. Please request a new one.",
                  "ಈ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಅಮಾನ್ಯವಾಗಿದೆ ಅಥವಾ ಅವಧಿ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಹೊಸದನ್ನು ವಿನಂತಿಸಿ."
                )
              );
              setRecoveryState("invalid");
              return;
            }
          }
        } else if (tokenHash && type === "recovery") {
          const { error: otpError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: "recovery",
          });

          if (otpError) {
            if (!activeMount) return;
            setErrorMessage(
              localT(
                "This password reset link is invalid or has expired. Please request a new one.",
                "ಈ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಅಮಾನ್ಯವಾಗಿದೆ ಅಥವಾ ಅವಧಿ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಹೊಸದನ್ನು ವಿನಂತಿಸಿ."
              )
            );
            setRecoveryState("invalid");
            return;
          }
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (!activeMount) return;

        if (sessionError || !session) {
          setErrorMessage(
            localT(
              "Your password reset link is invalid or has expired. Please request a new reset link.",
              "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಅಮಾನ್ಯವಾಗಿದೆ ಅಥವಾ ಅವಧಿ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ಹೊಸ ಲಿಂಕ್ ಅನ್ನು ವಿನಂತಿಸಿ."
            )
          );
          setRecoveryState("invalid");
          return;
        }

        setRecoveryState("ready");
      } catch {
        if (!activeMount) return;
        setErrorMessage(
          localT(
            "Unable to verify your password reset link. Please request a new one.",
            "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಅನ್ನು ಪರಿಶೀಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹೊಸದನ್ನು ವಿನಂತಿಸಿ."
          )
        );
        setRecoveryState("invalid");
      }
    }

    verifyRecoveryLink();

    return () => {
      activeMount = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleLanguageSelect = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setStoredPublicLanguage(nextLang);
  };

  async function handleUpdatePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (newPassword.length < 8) {
      setErrorMessage(
        t(
          "Password must be at least 8 characters long.",
          "ಪಾಸ್‌ವರ್ಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು."
        )
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage(
        t("Passwords do not match.", "ಪಾಸ್‌ವರ್ಡ್‌ಗಳು ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.")
      );
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setErrorMessage(
          error.message ||
            t(
              "Unable to update your password. Please try again.",
              "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
            )
        );
        return;
      }

      await supabase.auth.signOut();

      setNewPassword("");
      setConfirmPassword("");
      setRecoveryState("completed");
      setSuccessMessage(
        t(
          "Your password has been updated successfully. You can now sign in with your new password.",
          "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ. ಈಗ ನೀವು ನಿಮ್ಮ ಹೊಸ ಪಾಸ್‌ವರ್ಡ್‌ನೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಬಹುದು."
        )
      );
    } catch {
      setErrorMessage(
        t(
          "Unable to update your password. Please try again.",
          "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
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
            {t("PASSWORD RESET", "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ")}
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
            ✦ {t("ACCOUNT SECURITY", "ಖಾತೆ ಸುರಕ್ಷತೆ")}
          </span>
          <h1>
            {t("Choose a New", "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್")}
            <span>{t("Password", "ಆಯ್ಕೆಮಾಡಿ")}</span>
          </h1>
          <p>
            {t(
              "Set a strong password with at least 8 characters to protect your PRAGATHI account.",
              "ನಿಮ್ಮ PRAGATHI ಖಾತೆಯನ್ನು ರಕ್ಷಿಸಲು ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳ ಬಲವಾದ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಹೊಂದಿಸಿ."
            )}
          </p>

          <div className="portal-features">
            <div>
              <span>🔒</span>{" "}
              {t("Minimum 8 characters required", "ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು ಅಗತ್ಯವಿದೆ")}
            </div>
            <div>
              <span>✓</span>{" "}
              {t("Verified recovery session", "ಪರಿಶೀಲಿಸಿದ ಮರುಪಡೆಯುವಿಕೆ ಸೆಷನ್")}
            </div>
            <div>
              <span>◈</span>{" "}
              {t("Safe sign-in after reset", "ಮರುಹೊಂದಿಸಿದ ನಂತರ ಸುರಕ್ಷಿತ ಸೈನ್-ಇನ್")}
            </div>
          </div>
        </section>

        <section className="portal-panel">
          <div className="portal-panel-heading">
            <div className="portal-users-icon">🔐</div>
            <h2>{t("Set New Password", "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಹೊಂದಿಸಿ")}</h2>
            <p>
              {recoveryState === "verifying"
                ? t(
                    "Verifying your recovery link...",
                    "ನಿಮ್ಮ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಅನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ..."
                  )
                : recoveryState === "invalid"
                  ? t(
                      "This recovery link cannot be used",
                      "ಈ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಅನ್ನು ಬಳಸಲು ಸಾಧ್ಯವಿಲ್ಲ"
                    )
                  : recoveryState === "completed"
                    ? t("Password reset complete", "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವಿಕೆ ಪೂರ್ಣಗೊಂಡಿದೆ")
                    : t(
                        "Enter and confirm your new password",
                        "ನಿಮ್ಮ ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ನಮೂದಿಸಿ ಮತ್ತು ದೃಢೀಕರಿಸಿ"
                      )}
            </p>
          </div>

          <div className="common-login-form">
            {recoveryState === "verifying" ? (
              <p className="common-message" role="status">
                {t(
                  "Please wait while we verify your password reset link...",
                  "ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಅನ್ನು ಪರಿಶೀಲಿಸುವವರೆಗೆ ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಿಸಿ..."
                )}
              </p>
            ) : recoveryState === "invalid" ? (
              <>
                <p
                  className="common-message"
                  role="alert"
                  style={{ color: "#ffb4b4", border: "1px solid #ff6b6b55" }}
                >
                  {errorMessage}
                </p>

                <div style={{ marginTop: "18px", display: "grid", gap: "12px" }}>
                  <a
                    href="/forgot-password"
                    className="common-submit"
                    style={{
                      background: "#168cff",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {t("Request New Reset Link →", "ಹೊಸ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ವಿನಂತಿಸಿ →")}
                  </a>
                  <div className="common-forgot" style={{ margin: 0 }}>
                    <a href="/login">
                      ← {t("Back to Sign In", "ಸೈನ್ ಇನ್‌ಗೆ ಹಿಂತಿರುಗಿ")}
                    </a>
                  </div>
                </div>
              </>
            ) : recoveryState === "completed" ? (
              <>
                <p
                  className="common-message"
                  role="status"
                  style={{ color: "#b8f7d4", border: "1px solid #34d39955" }}
                >
                  {successMessage}
                </p>

                <div style={{ marginTop: "18px" }}>
                  <a
                    href="/login"
                    className="common-submit"
                    style={{
                      background: "#08bda9",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {t(
                      "Sign In with New Password →",
                      "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್‌ನೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ →"
                    )}
                  </a>
                </div>
              </>
            ) : (
              <form onSubmit={handleUpdatePassword} noValidate>
                <label htmlFor="reset-new-password">
                  {t("New Password", "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್")}
                </label>
                <div className="common-password">
                  <input
                    id="reset-new-password"
                    type={showNewPassword ? "text" : "password"}
                    placeholder={t("Minimum 8 characters", "ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು")}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword
                      ? t("Hide", "ಮರೆಮಾಡಿ")
                      : t("Show", "ತೋರಿಸಿ")}
                  </button>
                </div>

                <label htmlFor="reset-confirm-password">
                  {t("Confirm New Password", "ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ")}
                </label>
                <div className="common-password">
                  <input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder={t(
                      "Re-enter your new password",
                      "ನಿಮ್ಮ ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಮತ್ತೆ ನಮೂದಿಸಿ"
                    )}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                  >
                    {showConfirmPassword
                      ? t("Hide", "ಮರೆಮಾಡಿ")
                      : t("Show", "ತೋರಿಸಿ")}
                  </button>
                </div>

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
                    ? t("Updating Password...", "ಪಾಸ್‌ವರ್ಡ್ ನವೀಕರಿಸಲಾಗುತ್ತಿದೆ...")
                    : t("Update Password →", "ಪಾಸ್‌ವರ್ಡ್ ನವೀಕರಿಸಿ →")}
                </button>

                {errorMessage && (
                  <p
                    className="common-message"
                    role="alert"
                    style={{ color: "#ffb4b4", border: "1px solid #ff6b6b55" }}
                  >
                    {errorMessage}
                  </p>
                )}
              </form>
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
