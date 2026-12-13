"use client";

import { useEffect, useState } from "react";
import LanguageSelector from "@/components/LanguageSelector";
import {
  createTranslator,
  getStoredPublicLanguage,
  setStoredPublicLanguage,
  type SupportedLanguage,
} from "@/lib/language";

const classes = [
  {
    enName: "Class 1",
    knName: "ತರಗತಿ 1",
    number: "01",
    icon: "🌱",
    color: "mint",
    enDesc: "Discover the joy of learning.",
    knDesc: "ಕಲಿಕೆಯ ಸಂತೋಷವನ್ನು ಅನ್ವೇಷಿಸಿ.",
  },
  {
    enName: "Class 2",
    knName: "ತರಗತಿ 2",
    number: "02",
    icon: "📚",
    color: "peach",
    enDesc: "Build your knowledge every day.",
    knDesc: "ಪ್ರತಿದಿನ ನಿಮ್ಮ ಜ್ಞಾನವನ್ನು ಬೆಳೆಸಿ.",
  },
  {
    enName: "Class 3",
    knName: "ತರಗತಿ 3",
    number: "03",
    icon: "🎨",
    color: "purple",
    enDesc: "Explore your creative world.",
    knDesc: "ನಿಮ್ಮ ಸೃಜನಶೀಲ ಜಗತ್ತನ್ನು ಅನ್ವೇಷಿಸಿ.",
  },
  {
    enName: "Class 4",
    knName: "ತರಗತಿ 4",
    number: "04",
    icon: "🔭",
    color: "yellow",
    enDesc: "Discover, experiment and grow.",
    knDesc: "ಅನ್ವೇಷಿಸಿ, ಪ್ರಯೋಗ ಮಾಡಿ ಮತ್ತು ಬೆಳೆಯಿರಿ.",
  },
  {
    enName: "Class 5",
    knName: "ತರಗತಿ 5",
    number: "05",
    icon: "🚀",
    color: "blue",
    enDesc: "Prepare for bigger adventures.",
    knDesc: "ದೊಡ್ಡ ಸಾಹಸಗಳಿಗೆ ಸಿದ್ಧರಾಗಿ.",
  },
];

const features = [
  {
    icon: "📖",
    enTitle: "Smart Learning",
    knTitle: "ಸ್ಮಾರ್ಟ್ ಕಲಿಕೆ",
    enDesc: "Engaging lessons that make learning easier and more enjoyable.",
    knDesc: "ಕಲಿಕೆಯನ್ನು ಸುಲಭ ಮತ್ತು ಆನಂದದಾಯಕವಾಗಿಸುವ ಆಕರ್ಷಕ ಪಾಠಗಳು.",
  },
  {
    icon: "🌍",
    enTitle: "Local Languages",
    knTitle: "ಸ್ಥಳೀಯ ಭಾಷೆಗಳು",
    enDesc: "Learn comfortably with English and Kannada language support.",
    knDesc: "ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡ ಭಾಷಾ ಬೆಂಬಲದೊಂದಿಗೆ ಆರಾಮವಾಗಿ ಕಲಿಯಿರಿ.",
  },
  {
    icon: "✏️",
    enTitle: "Fun Assessments",
    knTitle: "ಮೋಜಿನ ಮೌಲ್ಯಮಾಪನಗಳು",
    enDesc: "Build confidence through interactive quizzes and activities.",
    knDesc: "ಸಂವಾದಾತ್ಮಕ ಕಾರ್ಯಗಳು ಮತ್ತು ಚಟುವಟಿಕೆಗಳ ಮೂಲಕ ಆತ್ಮವಿಶ್ವಾಸ ಬೆಳೆಸಿ.",
  },
  {
    icon: "📡",
    enTitle: "Offline Access",
    knTitle: "ಆಫ್‌ಲೈನ್ ಪ್ರವೇಶ",
    enDesc: "Continue learning with lessons available without internet.",
    knDesc: "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆಯೂ ಲಭ್ಯವಿರುವ ಪಾಠಗಳೊಂದಿಗೆ ಕಲಿಕೆಯನ್ನು ಮುಂದುವರಿಸಿ.",
  },
];

export default function Home() {
  const [language, setLanguage] = useState<SupportedLanguage>("English");

  useEffect(() => {
    setLanguage(getStoredPublicLanguage());
  }, []);

  const t = createTranslator(language);

  const handleSelectLanguage = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setStoredPublicLanguage(nextLang);
  };

  return (
    <main>
      <div className="announcement">
        <span>✦</span>{" "}
        {t(
          "Every child deserves access to quality education.",
          "ಪ್ರತಿಯೊಂದು ಮಗುವಿಗೂ ಗುಣಮಟ್ಟದ ಶಿಕ್ಷಣದ ಹಕ್ಕಿದೆ."
        )}
      </div>

      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-logo">P</span>
          <span className="brand-name">
            PRAGATHI
            <small>
              {t("LEARN · EXPLORE · GROW", "ಕಲಿಯಿರಿ · ಅನ್ವೇಷಿಸಿ · ಬೆಳೆಯಿರಿ")}
            </small>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#home">{t("Home", "ಮುಖಪುಟ")}</a>
          <a href="#classes">{t("Classes", "ತರಗತಿಗಳು")}</a>
          <a href="#features">{t("Features", "ವೈಶಿಷ್ಟ್ಯಗಳು")}</a>
          <a href="#about">{t("About us", "ನಮ್ಮ ಬಗ್ಗೆ")}</a>
        </nav>

        <div className="nav-right">
          <LanguageSelector
            value={language}
            onChange={handleSelectLanguage}
            variant="dark"
            ariaLabel={t("Select language", "ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ")}
          />
          <a href="/login" className="nav-login">
            {t("Login", "ಲಾಗಿನ್")} <span>↗</span>
          </a>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-content">
          <div className="hero-label">
            <span className="label-dot"></span>
            {t(
              "THE FUTURE OF LEARNING STARTS HERE",
              "ಕಲಿಕೆಯ ಭವಿಷ್ಯ ಇಲ್ಲಿಂದ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ"
            )}
          </div>

          <h1>
            {t("Small Steps.", "ಸಣ್ಣ ಹೆಜ್ಜೆಗಳು.")}
            <br />
            <span>{t("Big Dreams.", "ದೊಡ್ಡ ಕನಸುಗಳು.")}</span>
            <br />
            {t("Brighter Futures.", "ಉಜ್ವಲ ಭವಿಷ್ಯ.")}
          </h1>

          <p>
            {t(
              "A world of knowledge, creativity and discovery is waiting for you. Learn at your own pace, explore new ideas and make every day an opportunity to grow.",
              "ಜ್ಞಾನ, ಸೃಜನಶೀಲತೆ ಮತ್ತು ಅನ್ವೇಷಣೆಯ ಜಗತ್ತು ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿದೆ. ನಿಮ್ಮದೇ ವೇಗದಲ್ಲಿ ಕಲಿಯಿರಿ, ಹೊಸ ವಿಚಾರಗಳನ್ನು ಅನ್ವೇಷಿಸಿ ಮತ್ತು ಪ್ರತಿದಿನ ಬೆಳೆಯಿರಿ."
            )}
          </p>

          <div className="hero-actions">
            <a href="#classes" className="button-primary">
              {t("Start Learning", "ಕಲಿಕೆ ಪ್ರಾರಂಭಿಸಿ")} <span>→</span>
            </a>
            <a href="#about" className="button-outline">
              {t("Discover PRAGATHI", "PRAGATHI ತಿಳಿಯಿರಿ")} <span>↗</span>
            </a>
          </div>

          <div className="hero-points">
            <span>✓ {t("Classes 1–5", "ತರಗತಿ 1–5")}</span>
            <span>✓ {t("English & Kannada", "ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಕನ್ನಡ")}</span>
            <span>✓ {t("Offline-friendly learning", "ಆಫ್‌ಲೈನ್ ಸ್ನೇಹಿ ಕಲಿಕೆ")}</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-glow"></div>
          <div className="visual-orbit orbit-one"></div>
          <div className="visual-orbit orbit-two"></div>

          <div className="floating-card floating-top">
            <span>⭐</span>
            <div>
              <strong>{t("Keep learning!", "ಕಲಿಯುತ್ತಿರಿ!")}</strong>
              <small>
                {t("Every day is a new beginning.", "ಪ್ರತಿದಿನವೂ ಹೊಸ ಆರಂಭ.")}
              </small>
            </div>
          </div>

          <div className="visual-main">
            <div className="visual-sun">✦</div>
            <div className="visual-cloud">☁️</div>
            <div className="visual-books">📚</div>
            <div className="visual-cap">🎓</div>
            <div className="visual-plant">🌿</div>
            <div className="visual-ground"></div>
          </div>

          <div className="floating-card floating-bottom">
            <span>💡</span>
            <div>
              <strong>{t("Dream. Discover. Do.", "ಕನಸು ಕಾಣಿ. ಅನ್ವೇಷಿಸಿ. ಸಾಧಿಸಿ.")}</strong>
              <small>
                {t(
                  "Your learning journey matters.",
                  "ನಿಮ್ಮ ಕಲಿಕಾ ಪಯಣ ಮಹತ್ವದ್ದಾಗಿದೆ."
                )}
              </small>
            </div>
          </div>
        </div>
      </section>

      <section className="numbers">
        <div>
          <strong>05</strong>
          <span>{t("Learning Classes", "ಕಲಿಕಾ ತರಗತಿಗಳು")}</span>
        </div>
        <div>
          <strong>02</strong>
          <span>{t("Language Options", "ಭಾಷಾ ಆಯ್ಕೆಗಳು")}</span>
        </div>
        <div>
          <strong>04</strong>
          <span>{t("Learning Features", "ಕಲಿಕಾ ವೈಶಿಷ್ಟ್ಯಗಳು")}</span>
        </div>
        <div>
          <strong>∞</strong>
          <span>{t("Possibilities to Explore", "ಅನ್ವೇಷಿಸಲು ಅವಕಾಶಗಳು")}</span>
        </div>
      </section>

      <section className="classes-section" id="classes">
        <div className="section-heading">
          <span className="section-label">
            {t("YOUR JOURNEY BEGINS HERE", "ನಿಮ್ಮ ಪಯಣ ಇಲ್ಲಿಂದ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ")}
          </span>
          <h2>
            {t("Choose your ", "ನಿಮ್ಮ ")}
            <span>{t("learning path.", "ಕಲಿಕಾ ಮಾರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.")}</span>
          </h2>
          <p>
            {t(
              "Every class brings a new adventure. Find yours and start exploring.",
              "ಪ್ರತಿ ತರಗತಿಯೂ ಹೊಸ ಸಾಹಸವನ್ನು ತರುತ್ತದೆ. ನಿಮ್ಮ ತರಗತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಅನ್ವೇಷಣೆ ಪ್ರಾರಂಭಿಸಿ."
            )}
          </p>
        </div>

        <div className="class-grid">
          {classes.map((item) => (
            <a href="/login" className={`class-card ${item.color}`} key={item.number}>
              <div className="class-card-top">
                <span className="class-emoji">{item.icon}</span>
                <span className="class-no">{item.number}</span>
              </div>
              <h3>{language === "Kannada" ? item.knName : item.enName}</h3>
              <p>{language === "Kannada" ? item.knDesc : item.enDesc}</p>
              <div className="class-link">
                {t("Explore class", "ತರಗತಿ ನೋಡಿ")} <span>↗</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="section-label">
            {t("LEARNING WITHOUT LIMITS", "ಮಿತಿಯಿಲ್ಲದ ಕಲಿಕೆ")}
          </span>
          <h2>
            {t("More than lessons. ", "ಪಾಠಗಳಿಗಿಂತ ಹೆಚ್ಚು. ")}
            <span>{t("A better experience.", "ಉತ್ತಮ ಅನುಭವ.")}</span>
          </h2>
          <p>
            {t(
              "Designed to make quality digital education more accessible.",
              "ಗುಣಮಟ್ಟದ ಡಿಜಿಟಲ್ ಶಿಕ್ಷಣವನ್ನು ಸುಲಭವಾಗಿ ತಲುಪಿಸುವಂತೆ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ."
            )}
          </p>
        </div>

        <div className="feature-grid">
          {features.map((item, index) => (
            <article className="feature-card" key={item.enTitle}>
              <div className={`feature-icon feature-${index}`}>{item.icon}</div>
              <h3>{language === "Kannada" ? item.knTitle : item.enTitle}</h3>
              <p>{language === "Kannada" ? item.knDesc : item.enDesc}</p>
              <span className="feature-arrow">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="about-visual">
          <div className="about-circle"></div>
          <div className="about-emoji">🌳</div>
          <div className="about-note">
            {t("Knowledge grows everywhere. 🌱", "ಜ್ಞಾನ ಎಲ್ಲೆಡೆಯೂ ಬೆಳೆಯುತ್ತದೆ. 🌱")}
          </div>
        </div>

        <div className="about-content">
          <span className="section-label">{t("OUR VISION", "ನಮ್ಮ ದೃಷ್ಟಿಕೋನ")}</span>
          <h2>
            {t("Every child. Every village. ", "ಪ್ರತಿ ಮಗು. ಪ್ರತಿ ಗ್ರಾಮ. ")}
            <span>{t("Every opportunity.", "ಪ್ರತಿ ಅವಕಾಶ.")}</span>
          </h2>
          <p>
            {t(
              "PRAGATHI aims to bridge the digital learning gap by bringing accessible, multilingual and engaging education closer to rural government school students.",
              "ಗ್ರಾಮೀಣ ಸರ್ಕಾರಿ ಶಾಲಾ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಸುಲಭ, ಬಹುಭಾಷಾ ಮತ್ತು ಆಕರ್ಷಕ ಶಿಕ್ಷಣವನ್ನು ಹತ್ತಿರ ತರುವ ಮೂಲಕ ಡಿಜಿಟಲ್ ಕಲಿಕೆಯ ಅಂತರವನ್ನು ಕಡಿಮೆ ಮಾಡುವುದು PRAGATHI ಯ ಗುರಿಯಾಗಿದೆ."
            )}
          </p>
          <a href="#features" className="button-primary">
            {t("Explore our vision →", "ನಮ್ಮ ದೃಷ್ಟಿಕೋನವನ್ನು ನೋಡಿ →")}
          </a>
        </div>
      </section>

      <section className="language-section">
        <span className="section-label">
          {t("LEARN IN YOUR LANGUAGE", "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕಲಿಯಿರಿ")}
        </span>
        <h2>
          {t(
            "Understanding begins with language.",
            "ತಿಳುವಳಿಕೆ ಭಾಷೆಯಿಂದ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ."
          )}
        </h2>
        <p>
          {t(
            "Explore learning experiences in the language you are comfortable with.",
            "ನಿಮಗೆ ಸುಲಭವಾದ ಭಾಷೆಯಲ್ಲಿ ಕಲಿಕಾ ಅನುಭವವನ್ನು ಆಯ್ಕೆಮಾಡಿ."
          )}
        </p>
        <div className="language-options">
          <button
            type="button"
            className="language-option"
            onClick={() => handleSelectLanguage("English")}
            style={{
              cursor: "pointer",
              borderColor: language === "English" ? "#65baff" : undefined,
            }}
          >
            <span>🇬🇧</span>
            <div>
              <strong>English</strong>
              <small>{t("Learn with confidence", "ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ಕಲಿಯಿರಿ")}</small>
            </div>
          </button>
          <button
            type="button"
            className="language-option"
            onClick={() => handleSelectLanguage("Kannada")}
            style={{
              cursor: "pointer",
              borderColor: language === "Kannada" ? "#65baff" : undefined,
            }}
          >
            <span>ಕ</span>
            <div>
              <strong>ಕನ್ನಡ</strong>
              <small>ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕಲಿಯಿರಿ</small>
            </div>
          </button>
        </div>
      </section>

      <section className="final-banner">
        <div>
          <span>{t("YOUR FUTURE STARTS TODAY", "ನಿಮ್ಮ ಭವಿಷ್ಯ ಇಂದೇ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ")}</span>
          <h2>
            {t(
              "Ready to discover something wonderful?",
              "ಅದ್ಭುತವಾದುದನ್ನು ಅನ್ವೇಷಿಸಲು ಸಿದ್ಧರಿದ್ದೀರಾ?"
            )}
          </h2>
          <p>
            {t(
              "Take your first step towards a brighter learning journey.",
              "ಉಜ್ವಲ ಕಲಿಕಾ ಪಯಣದತ್ತ ನಿಮ್ಮ ಮೊದಲ ಹೆಜ್ಜೆ ಇಡಿ."
            )}
          </p>
        </div>
        <a href="#classes" className="banner-button">
          {t("Explore Classes", "ತರಗತಿಗಳನ್ನು ನೋಡಿ")} ↗
        </a>
        <div className="banner-decoration">✦</div>
      </section>

      <footer className="footer">
        <div className="footer-main">
          <a href="#home" className="brand footer-brand">
            <span className="brand-logo">P</span>
            <span className="brand-name">
              PRAGATHI
              <small>
                {t("LEARN · EXPLORE · GROW", "ಕಲಿಯಿರಿ · ಅನ್ವೇಷಿಸಿ · ಬೆಳೆಯಿರಿ")}
              </small>
            </span>
          </a>
          <p>
            {t(
              "Making digital education accessible, engaging and meaningful for every child.",
              "ಪ್ರತಿಯೊಂದು ಮಗುವಿಗೂ ಡಿಜಿಟಲ್ ಶಿಕ್ಷಣವನ್ನು ಸುಲಭ, ಆಕರ್ಷಕ ಮತ್ತು ಅರ್ಥಪೂರ್ಣವಾಗಿಸುವುದು."
            )}
          </p>
        </div>
        <div className="footer-bottom">
          <span>
            {t(
              "© 2026 PRAGATHI. All rights reserved.",
              "© 2026 PRAGATHI. ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ."
            )}
          </span>
          <a href="#home">{t("Back to top ↑", "ಮೇಲಕ್ಕೆ ಹಿಂತಿರುಗಿ ↑")}</a>
        </div>
      </footer>
    </main>
  );
}
