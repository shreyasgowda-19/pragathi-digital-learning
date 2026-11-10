
const classes = [
  { name: "Class 1", number: "01", icon: "🌱", color: "mint", desc: "Discover the joy of learning." },
  { name: "Class 2", number: "02", icon: "📚", color: "peach", desc: "Build your knowledge every day." },
  { name: "Class 3", number: "03", icon: "🎨", color: "purple", desc: "Explore your creative world." },
  { name: "Class 4", number: "04", icon: "🔭", color: "yellow", desc: "Discover, experiment and grow." },
  { name: "Class 5", number: "05", icon: "🚀", color: "blue", desc: "Prepare for bigger adventures." },
];

const features = [
  { icon: "📖", title: "Smart Learning", desc: "Engaging lessons that make learning easier and more enjoyable." },
  { icon: "🌍", title: "Local Languages", desc: "Learn comfortably with English and Kannada language support." },
  { icon: "✏️", title: "Fun Assessments", desc: "Build confidence through interactive quizzes and activities." },
  { icon: "📡", title: "Offline Access", desc: "Continue learning with lessons available without internet." },
];

export default function Home() {
  return (
    <main>
      <div className="announcement">
        <span>✦</span> Every child deserves access to quality education.
      </div>

      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-logo">P</span>
          <span className="brand-name">
            PRAGATHI
            <small>LEARN · EXPLORE · GROW</small>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#classes">Classes</a>
          <a href="#features">Features</a>
          <a href="#about">About us</a>
        </nav>

        <div className="nav-right">
          <span className="language">🌐 EN | ಕನ್ನಡ</span>
          <a href="/login" className="nav-login">Login <span>↗</span></a>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-content">
          <div className="hero-label">
            <span className="label-dot"></span>
            THE FUTURE OF LEARNING STARTS HERE
          </div>

          <h1>
            Small Steps.
            <br />
            <span>Big Dreams.</span>
            <br />
            Brighter Futures.
          </h1>

          <p>
            A world of knowledge, creativity and discovery is waiting
            for you. Learn at your own pace, explore new ideas and
            make every day an opportunity to grow.
          </p>

          <div className="hero-actions">
            <a href="#classes" className="button-primary">
              Start Learning <span>→</span>
            </a>
            <a href="#about" className="button-outline">
              Discover PRAGATHI <span>↗</span>
            </a>
          </div>

          <div className="hero-points">
            <span>✓ Classes 1–5</span>
            <span>✓ English & Kannada</span>
            <span>✓ Offline-friendly learning</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-glow"></div>
          <div className="visual-orbit orbit-one"></div>
          <div className="visual-orbit orbit-two"></div>

          <div className="floating-card floating-top">
            <span>⭐</span>
            <div><strong>Keep learning!</strong><small>Every day is a new beginning.</small></div>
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
            <div><strong>Dream. Discover. Do.</strong><small>Your learning journey matters.</small></div>
          </div>
        </div>
      </section>

      <section className="numbers">
        <div><strong>05</strong><span>Learning Classes</span></div>
        <div><strong>02</strong><span>Language Options</span></div>
        <div><strong>04</strong><span>Learning Features</span></div>
        <div><strong>∞</strong><span>Possibilities to Explore</span></div>
      </section>

      <section className="classes-section" id="classes">
        <div className="section-heading">
          <span className="section-label">YOUR JOURNEY BEGINS HERE</span>
          <h2>Choose your <span>learning path.</span></h2>
          <p>Every class brings a new adventure. Find yours and start exploring.</p>
        </div>

        <div className="class-grid">
          {classes.map((item) => (
            <a href="/login" className={`class-card ${item.color}`} key={item.number}>
              <div className="class-card-top">
                <span className="class-emoji">{item.icon}</span>
                <span className="class-no">{item.number}</span>
              </div>
              <h3>{item.name}</h3>
              <p>{item.desc}</p>
              <div className="class-link">Explore class <span>↗</span></div>
            </a>
          ))}
        </div>
      </section>

      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="section-label">LEARNING WITHOUT LIMITS</span>
          <h2>More than lessons. <span>A better experience.</span></h2>
          <p>Designed to make quality digital education more accessible.</p>
        </div>

        <div className="feature-grid">
          {features.map((item, index) => (
            <article className="feature-card" key={item.title}>
              <div className={`feature-icon feature-${index}`}>{item.icon}</div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <span className="feature-arrow">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="about-visual">
          <div className="about-circle"></div>
          <div className="about-emoji">🌳</div>
          <div className="about-note">Knowledge grows everywhere. 🌱</div>
        </div>

        <div className="about-content">
          <span className="section-label">OUR VISION</span>
          <h2>Every child. Every village. <span>Every opportunity.</span></h2>
          <p>
            PRAGATHI aims to bridge the digital learning gap by
            bringing accessible, multilingual and engaging education
            closer to rural government school students.
          </p>
          <a href="#features" className="button-primary">Explore our vision →</a>
        </div>
      </section>

      <section className="language-section">
        <span className="section-label">LEARN IN YOUR LANGUAGE</span>
        <h2>Understanding begins with language.</h2>
        <p>Explore learning experiences in the language you are comfortable with.</p>
        <div className="language-options">
          <div className="language-option"><span>🇬🇧</span><div><strong>English</strong><small>Learn with confidence</small></div></div>
          <div className="language-option"><span>ಕ</span><div><strong>ಕನ್ನಡ</strong><small>ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕಲಿಯಿರಿ</small></div></div>
        </div>
      </section>

      <section className="final-banner">
        <div>
          <span>YOUR FUTURE STARTS TODAY</span>
          <h2>Ready to discover something wonderful?</h2>
          <p>Take your first step towards a brighter learning journey.</p>
        </div>
        <a href="#classes" className="banner-button">Explore Classes ↗</a>
        <div className="banner-decoration">✦</div>
      </section>

      <footer className="footer">
        <div className="footer-main">
          <a href="#home" className="brand footer-brand">
            <span className="brand-logo">P</span>
            <span className="brand-name">PRAGATHI<small>LEARN · EXPLORE · GROW</small></span>
          </a>
          <p>Making digital education accessible, engaging and meaningful for every child.</p>
        </div>
        <div className="footer-bottom">
          <span>© 2026 PRAGATHI. All rights reserved.</span>
          <a href="#home">Back to top ↑</a>
        </div>
      </footer>
    </main>
  );
}

