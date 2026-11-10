
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const roles = [
  { id: "student", name: "Student", icon: "🎓", color: "#168cff", route: "/student/dashboard" },
  { id: "teacher", name: "Teacher", icon: "👩‍🏫", color: "#9955ee", route: "/teacher/dashboard" },
  { id: "school-admin", name: "School Admin", icon: "🏫", color: "#ef983e", route: "/school-admin/dashboard" },
  { id: "super-admin", name: "Super Admin", icon: "🛡️", color: "#08bda9", route: "/super-admin/dashboard" },
];

export default function LoginPage() {
  const router = useRouter();

  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedRole = roles.find((item) => item.id === role)!;

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        throw new Error("Your account profile was not found. Please contact your administrator.");
      }

      const roleMap: Record<string, string> = {
        student: "Student",
        teacher: "Teacher",
        "school-admin": "School Admin",
        "super-admin": "Super Admin",
      };

      if (profile.role !== roleMap[role]) {
        await supabase.auth.signOut();
        throw new Error("Your account does not have the selected role.");
      }

      router.push(selectedRole.route);
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Login failed. Please try again."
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
            <small>LEARN · EXPLORE · GROW</small>
          </span>
        </a>
        <span className="portal-header-tag">SMART LEARNING PLATFORM</span>
      </header>

      <div className="portal-layout">
        <section className="portal-intro">
          <span className="portal-eyebrow">✦ THE FUTURE OF LEARNING</span>
          <h1>
            Smart School
            <span>Management</span>
          </h1>
          <p>
            Bringing students, teachers and schools together
            through a smarter digital learning experience.
          </p>

          <div className="portal-features">
            <div><span>⚡</span> Track Learning Progress</div>
            <div><span>▥</span> Interactive Education</div>
            <div><span>◈</span> Secure & Reliable Platform</div>
          </div>

          <div className="portal-quote">
            ✦ Empowering every child to learn, grow and achieve.
          </div>
        </section>

        <section className="portal-panel">
          <div className="portal-panel-heading">
            <div className="portal-users-icon">♟</div>
            <h2>Welcome Back!</h2>
            <p>Select your role to access your account</p>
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
                  <strong>{item.name}</strong>
                  <small>
                    {role === item.id ? "✓ Selected" : "Select portal →"}
                  </small>
                </span>
              </button>
            ))}
          </div>

          <div className="common-login-form">
            <div className="selected-role-label">
              Signing in as <strong>{selectedRole.name}</strong>
            </div>

            <form onSubmit={handleLogin}>
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label htmlFor="login-password">Password</label>
              <div className="common-password">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <div className="common-forgot">
                <a href="/forgot-password">Forgot password?</a>
              </div>

              <button
                type="submit"
                className="common-submit"
                style={{ background: selectedRole.color }}
                disabled={loading}
              >
                {loading ? "Signing In..." : `Sign In as ${selectedRole.name} →`}
              </button>
            </form>

            {message && (
              <p className="common-message" role="status">{message}</p>
            )}
          </div>

          <div className="portal-security">
            🔒 Secure Access &nbsp; ✦ Smart Education
          </div>
        </section>
      </div>

      <footer className="portal-footer">
        <span>Secure | Reliable | Future Ready</span>
        <span>PRAGATHI © 2026. All Rights Reserved.</span>
      </footer>
    </main>
  );
}
