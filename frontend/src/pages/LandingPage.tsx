import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarCheck2, CheckCircle2, MessageSquare, Moon, Sparkles, Sun } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { AlarmClockGraphic, BooksBulbGraphic, CourseCoverArtwork, LotusLogo, MedalBadge } from "../components/BrandMark";

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[#F3F0FF] dark:bg-[#0D0A1A] text-slate-900 dark:text-slate-100 p-0 sm:p-4 lg:p-6">
      <div className="max-w-[1320px] mx-auto bg-white dark:bg-[#141026] sm:rounded-[28px] shell-float overflow-hidden">
        {/* Top Header */}
        <header className="px-6 sm:px-10 h-20 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl purple-btn text-white flex items-center justify-center shadow-md shadow-violet-500/25">
              <LotusLogo className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-base tracking-tight">LearnMate AI</div>
              <div className="text-[11px] text-violet-600 dark:text-violet-400 font-semibold">Personal AI Tutor</div>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
            {user ? (
              <Link
                to="/dashboard"
                className="px-5 py-2.5 rounded-full purple-btn text-white text-xs font-bold shadow-md shadow-violet-500/25 flex items-center gap-1.5 hover:opacity-95"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 text-xs font-bold hover:bg-violet-50 dark:hover:bg-violet-950/40"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2.5 rounded-full purple-btn text-white text-xs font-bold shadow-md shadow-violet-500/25 hover:opacity-95"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </header>

        {/* Hero Section */}
        <section className="px-6 sm:px-10 py-12 sm:py-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F4F1FC] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-300 text-xs font-bold mb-5">
              <Sparkles className="w-3.5 h-3.5" /> Your Syllabus. Your Pace. Your Personal AI Tutor.
            </span>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-slate-900 dark:text-white">
              Master Every Subject with Your{" "}
              <span className="text-[#7C3AED]">AI Study Studio</span>
            </h1>

            <p className="mt-5 text-sm sm:text-base text-slate-500 dark:text-slate-300 leading-relaxed max-w-lg">
              Upload your syllabus, lecture slides, PDFs, and notes. LearnMate AI builds a custom roadmap, answers
              questions in English or Hindi with page citations, generates weekly tests, and tracks weak areas.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={user ? "/dashboard" : "/register"}
                className="px-6 py-3 rounded-full purple-btn text-white text-sm font-bold shadow-lg shadow-violet-500/25 flex items-center gap-2 hover:opacity-95"
              >
                <span>{user ? "Go to Dashboard" : "Create Free Student Account"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="px-6 py-3 rounded-full border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 text-sm font-bold hover:bg-violet-50 dark:hover:bg-violet-950/40"
              >
                Student Login
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-5 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-violet-600" /> PDF · DOCX · PPTX · Images
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-violet-600" /> English &amp; हिंदी Tutor
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-violet-600" /> Weekly Tests &amp; Flashcards
              </span>
            </div>
          </div>

          {/* Visual Preview Matching Dashboard Cards */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#F7F5FD] dark:bg-violet-950/20 p-5 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white dark:bg-slate-900 p-3.5 card-float">
                  <CourseCoverArtwork variant={0} />
                  <div className="font-bold text-sm mt-3">Data Structures &amp; Algorithms</div>
                  <div className="mt-2 rounded-full bg-[#F4F1FC] dark:bg-violet-950/50 py-1 px-3 text-[11px] text-center text-slate-600 dark:text-slate-300">
                    Personalized Roadmap Ready
                  </div>
                </div>
                <div className="rounded-2xl bg-white dark:bg-slate-900 p-3.5 card-float">
                  <CourseCoverArtwork variant={2} />
                  <div className="font-bold text-sm mt-3">Operating Systems &amp; DBMS</div>
                  <div className="mt-2 rounded-full bg-[#F4F1FC] dark:bg-violet-950/50 py-1 px-3 text-[11px] text-center text-slate-600 dark:text-slate-300">
                    RAG Cited Tutor Active
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-white dark:bg-slate-900 p-3 card-float flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">Courses</div>
                    <div className="text-lg font-extrabold">All Units</div>
                  </div>
                  <BooksBulbGraphic className="w-10 h-9" />
                </div>
                <div className="rounded-2xl bg-white dark:bg-slate-900 p-3 card-float flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">Focus</div>
                    <div className="text-lg font-extrabold">Your Pace</div>
                  </div>
                  <AlarmClockGraphic className="w-10 h-9" />
                </div>
                <div className="rounded-2xl bg-white dark:bg-slate-900 p-3 card-float flex items-center justify-center gap-2">
                  <MedalBadge unlocked accent="gold" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Row */}
        <section className="px-6 sm:px-10 pb-12">
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                icon: BookOpen,
                title: "Smart Syllabus & Notes",
                desc: "Upload PDFs, DOCX, PPTX, TXT, or images. Topics, subtopics, dependencies, and difficulty are extracted automatically.",
              },
              {
                icon: MessageSquare,
                title: "Cited AI Personal Tutor",
                desc: "Get step-by-step explanations, examples, and exam questions in English or Hindi grounded in your uploaded files.",
              },
              {
                icon: CalendarCheck2,
                title: "Weekly Tests & Weak Topics",
                desc: "Practice quizzes, scheduled weekly assessments, spaced-repetition flashcards, and weak-area remediation.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl bg-[#F7F5FD] dark:bg-violet-950/20 p-5">
                  <div className="w-10 h-10 rounded-xl purple-btn text-white flex items-center justify-center mb-3 shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base">{item.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
