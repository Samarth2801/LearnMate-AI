import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { apiRequest } from "../api/client";
import { LotusLogo } from "../components/BrandMark";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types";

interface AuthProps {
  initialMode?: "login" | "register";
}

export default function AuthPage({ initialMode = "login" }: AuthProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [educationLevel, setEducationLevel] = useState("college");
  const [targetExam, setTargetExam] = useState("");
  const [dailyHours, setDailyHours] = useState(2.5);
  const [language, setLanguage] = useState("en");
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [devLoginEnabled, setDevLoginEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { user, loginWithToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (user) navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    apiRequest<{ google_enabled: boolean; dev_login_enabled?: boolean }>("/api/auth/providers")
      .then((res) => {
        setGoogleEnabled(res.google_enabled);
        setDevLoginEnabled(Boolean(res.dev_login_enabled));
      })
      .catch(() => {});
  }, []);

  const handleDevLogin = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const data = await apiRequest<{ access_token: string; user: User }>("/api/auth/dev-login", {
        method: "POST",
      });
      loginWithToken(data.access_token, data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Developer login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (mode === "register" && fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : {
              full_name: fullName.trim(),
              email,
              password,
              education_level: educationLevel,
              target_exam: targetExam.trim() || null,
              daily_study_hours: dailyHours,
              preferred_language: language,
            };

      const data = await apiRequest<{ access_token: string; user: User }>(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });
      loginWithToken(data.access_token, data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F0FF] dark:bg-[#0D0A1A] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white dark:bg-[#141026] rounded-[28px] shell-float p-4 grid md:grid-cols-12 gap-6">
        {/* Left Purple Brand Card */}
        <div className="hidden md:flex md:col-span-5 rounded-[22px] purple-gradient p-7 text-white flex-col justify-between">
          <Link to="/" className="w-16 h-16 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
            <LotusLogo className="w-10 h-10 text-white" />
          </Link>

          <div>
            <h2 className="text-2xl font-extrabold leading-snug">Your Syllabus. Your Pace. Your Personal AI Tutor.</h2>
            <p className="text-xs text-white/80 mt-3 leading-relaxed">
              Upload your notes, track exam countdowns, practice daily quizzes, and master weak topics with grounded
              explanations.
            </p>
          </div>

          <div className="rounded-2xl bg-white/15 p-3.5 text-xs">
            Private student workspace · Secured with JWT authentication
          </div>
        </div>

        {/* Right Form */}
        <div className="md:col-span-7 p-4 sm:p-6 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {mode === "login" ? "Welcome Back" : "Create Student Account"}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {mode === "login" ? "Sign in to access your courses and roadmap" : "Start learning smarter today"}
              </p>
            </div>
            <Link to="/" className="text-xs font-semibold text-violet-600 hover:underline">
              Home
            </Link>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-full bg-[#F4F1FC] dark:bg-slate-800 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-bold transition-all ${
                mode === "login" ? "purple-btn text-white shadow-sm" : "text-slate-500"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-bold transition-all ${
                mode === "register" ? "purple-btn text-white shadow-sm" : "text-slate-500"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Samarth Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-900 text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-900 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-900 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>

            {mode === "register" && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold mb-1">Level</label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-900 text-xs"
                  >
                    <option value="school">School</option>
                    <option value="college">College</option>
                    <option value="university">University</option>
                    <option value="competitive">Competitive Exam</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Daily Hours</label>
                  <input
                    type="number"
                    min={0.5}
                    max={14}
                    step={0.5}
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-900 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-900 text-xs"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिंदी)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Target Exam</label>
                  <input
                    type="text"
                    value={targetExam}
                    onChange={(e) => setTargetExam(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full purple-btn text-white font-bold text-sm shadow-md shadow-violet-500/25 hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === "login" ? "Sign In" : "Create Account"}</span>
            </button>
          </form>

          {devLoginEnabled && (
            <button
              type="button"
              onClick={handleDevLogin}
              disabled={submitting}
              className="w-full mt-3 py-2.5 rounded-full border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 font-bold text-xs hover:bg-violet-50 dark:hover:bg-violet-950/40 transition-colors"
            >
              1-Click Developer Demo Login (Sample Courses Included)
            </button>
          )}

          <p className="mt-4 text-center text-[11px] text-slate-400">
            {googleEnabled
              ? "Google OAuth enabled via /api/auth/google."
              : "Google Login disabled until GOOGLE_CLIENT_ID is set in .env."}
          </p>
        </div>
      </div>
    </div>
  );
}
