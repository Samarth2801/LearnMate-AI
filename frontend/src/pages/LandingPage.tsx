import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  FileUp,
  GraduationCap,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Target,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const FEATURES = [
  {
    icon: FileUp,
    title: "Smart Study Material Upload",
    desc: "Upload PDFs, DOCX, PPTX, TXT, and images. Automatic page-indexed text extraction & chunking.",
  },
  {
    icon: BookOpen,
    title: "AI Syllabus Analyzer",
    desc: "Extracts units, chapters, subtopics, dependencies, and difficulty—editable before planning.",
  },
  {
    icon: Calendar,
    title: "Personalized Learning Roadmap",
    desc: "Day-wise schedule tailored to your exam date, daily hours, and knowledge level with rescheduling.",
  },
  {
    icon: Bot,
    title: "RAG-Grounded AI Tutor",
    desc: "Ask questions in English or Hindi with exact source document and page number citations.",
  },
  {
    icon: Target,
    title: "Quizzes, Weekly Tests & Weak Topics",
    desc: "Auto-graded practice, scheduled weekly tests, and personalized weak-topic remediation plans.",
  },
  {
    icon: Layers,
    title: "Spaced-Repetition Flashcards",
    desc: "Auto-generated recall cards with Easy/Medium/Difficult SM-2 review scheduling & analytics.",
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-white/80 dark:bg-slate-950/80 border-b border-slate-200/70 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight">LearnMate AI</span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 flex items-center gap-1.5"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-indigo-500/25 hover:opacity-95"
                >
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden py-16 sm:py-24 px-4 sm:px-6">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100/70 via-transparent to-transparent dark:from-indigo-950/50" />
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/70 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Personal Learning Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
            Your Syllabus. Your Pace.{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 bg-clip-text text-transparent">
              Your Personal AI Tutor.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto leading-relaxed">
            Upload your syllabus, lecture slides, PDFs, and class notes. LearnMate AI builds a custom day-by-day
            roadmap, answers questions directly from your material in English or Hindi, generates weekly tests, and
            pinpoints weak topics before exam day.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to={user ? "/dashboard" : "/register"}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-lg shadow-indigo-500/25 hover:opacity-95 flex items-center justify-center gap-2"
            >
              <span>{user ? "Go to My Dashboard" : "Start Learning Smarter"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Student Sign In
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> School, College &amp; Competitive Exams
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Source-Cited RAG Answers
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> English &amp; Hindi Support
            </span>
          </div>
        </div>
      </section>

      {/* Workflow Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-3">
            End-to-End Learning Pipeline
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-center">
            {[
              "1. Upload Materials",
              "2. Syllabus Breakdown",
              "3. Custom Roadmap",
              "4. Cited AI Tutor",
              "5. Quizzes & Tests",
              "6. Weak Topic Mastery",
            ].map((step) => (
              <div
                key={step}
                className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 px-3 py-3 text-xs font-semibold"
              >
                {step}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 pb-20">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 hover:shadow-lg hover:border-indigo-300 dark:hover:border-indigo-700 transition-all"
              >
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500/15 to-cyan-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg">{f.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-14 rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 p-8 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-indigo-500/20">
          <div>
            <div className="flex items-center gap-2 text-indigo-100 text-xs font-semibold uppercase tracking-wider">
              <BarChart3 className="w-4 h-4" /> Built for Real Academic Progress
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">Ready to turn your syllabus into an actionable plan?</h2>
          </div>
          <Link
            to={user ? "/dashboard" : "/register"}
            className="px-6 py-3 rounded-2xl bg-white text-indigo-700 font-bold text-sm hover:bg-indigo-50 shrink-0"
          >
            Create Student Account →
          </Link>
        </div>
      </section>
    </div>
  );
}
