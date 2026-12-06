import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { apiRequest } from "../api/client";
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
    apiRequest<{ google_enabled: boolean }>("/api/auth/providers")
      .then((res) => setGoogleEnabled(res.google_enabled))
      .catch(() => {});
  }, []);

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
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF9F6] dark:bg-[#09090B]">
      {/* Left editorial panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-[#F4F3EF] dark:bg-[#101013] border-r border-zinc-200 dark:border-zinc-800">
        <Link to="/" className="flex items-center gap-2.5 w-fit">
          <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-serif text-base italic font-bold">
            L
          </div>
          <span className="font-bold text-[15px] tracking-[-0.02em]">LearnMate</span>
        </Link>

        <div className="max-w-md">
          <h2 className="text-4xl font-bold tracking-[-0.03em] leading-tight">
            Study with structure,{" "}
            <span className="font-serif italic font-normal text-blue-600 dark:text-blue-400">not guesswork.</span>
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-4 leading-relaxed">
            Your uploaded notes, syllabus breakdown, roadmap tasks, quizzes, and flashcards stay private to your
            student workspace.
          </p>
        </div>

        <div className="text-xs text-zinc-400 font-mono">LearnMate Studio · Local &amp; Cloud Ready</div>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 mb-6">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to home
          </Link>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-7 shadow-sm">
            <h1 className="text-xl font-bold tracking-tight">
              {mode === "login" ? "Sign in to your studio" : "Create your student account"}
            </h1>
            <p className="text-xs text-zinc-500 mt-1 mb-5">
              {mode === "login" ? "Pick up right where your roadmap left off." : "Set your daily pace and target goals."}
            </p>

            <div className="grid grid-cols-2 p-1 rounded-lg bg-[#F4F3EF] dark:bg-zinc-800 mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`py-1.5 rounded-md text-xs font-semibold transition-all ${
                  mode === "login"
                    ? "bg-white dark:bg-zinc-900 shadow-sm text-zinc-900 dark:text-white"
                    : "text-zinc-500"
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
                className={`py-1.5 rounded-md text-xs font-semibold transition-all ${
                  mode === "register"
                    ? "bg-white dark:bg-zinc-900 shadow-sm text-zinc-900 dark:text-white"
                    : "text-zinc-500"
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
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
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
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
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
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
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                />
              </div>

              {mode === "register" && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Level</label>
                    <select
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs"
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
                      className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Language</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs"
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
                      className="w-full px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-sm hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{mode === "login" ? "Sign In" : "Create Account"}</span>
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-center">
              <p className="text-[11px] text-zinc-400">
                {googleEnabled
                  ? "Google OAuth enabled via /api/auth/google."
                  : "Google Sign-In is disabled until GOOGLE_CLIENT_ID is set in .env."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
