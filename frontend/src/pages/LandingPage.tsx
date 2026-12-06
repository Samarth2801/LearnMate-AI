import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, FileText, Map, MessageSquareText, Moon, Sun } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const PREVIEW_TABS = [
  {
    id: "syllabus",
    label: "1. Syllabus Breakdown",
    icon: FileText,
    title: "CS201 · Data Structures & Algorithms",
    meta: "Extracted from dsa_syllabus.pdf · 4 Units · 18h est.",
    items: [
      { tag: "Unit 1 · Easy", name: "Asymptotic Analysis & Recurrence Relations", sub: "Big-O, Theta, Master Theorem" },
      { tag: "Unit 2 · Medium", name: "Binary Search Trees & AVL Rotations", sub: "Traversals, LL/RR/LR Balancing" },
      { tag: "Unit 3 · Hard", name: "Shortest Path & Topological Sort", sub: "Dijkstra, Bellman-Ford, DAGs" },
    ],
  },
  {
    id: "roadmap",
    label: "2. Day-Wise Roadmap",
    icon: Map,
    title: "2.5h / day · Target Exam: May 28",
    meta: "Ordered by prerequisites · Revision every 3 topics",
    items: [
      { tag: "Day 1 · 90m", name: "Study: Asymptotic Analysis", sub: "Objective: Compare O(n log n) vs O(n²) bounds" },
      { tag: "Day 2 · 60m", name: "Practice: Linked Lists & Stacks", sub: "5 timed MCQs + pointer dry-runs" },
      { tag: "Day 3 · 45m", name: "Revision Checkpoint: Unit 1", sub: "Spaced-repetition flashcards + quick test" },
    ],
  },
  {
    id: "tutor",
    label: "3. Cited AI Tutor",
    icon: MessageSquareText,
    title: "Q: Why does Dijkstra fail on negative edge weights?",
    meta: "English / हिंदी · Grounded in uploaded notes only",
    items: [
      {
        tag: "trees_notes.pdf · p.14",
        name: "Greedy finalization assumes non-negative edges",
        sub: "Once a vertex is popped from the min-heap, later negative edges cannot lower its finalized distance.",
      },
      {
        tag: "Guardrail",
        name: "Zero hallucination policy",
        sub: "If an answer isn't in your uploaded syllabus or notes, LearnMate tells you directly.",
      },
    ],
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("syllabus");

  const currentPreview = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/85 dark:bg-[#09090B]/85 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-serif text-base italic font-bold">
              L
            </div>
            <span className="font-bold text-[15px] tracking-[-0.02em]">LearnMate</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-zinc-600" />}
            </button>
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-1.5 hover:opacity-90"
              >
                <span>Open Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/50 dark:hover:bg-zinc-800"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90"
                >
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="max-w-6xl mx-auto px-5 pt-14 sm:pt-20 pb-16">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600 dark:text-blue-400 mb-4">
              Your Syllabus · Your Pace · Your Tutor
            </div>
            <h1 className="text-4xl sm:text-[52px] font-bold tracking-[-0.03em] leading-[1.06] text-zinc-950 dark:text-zinc-50">
              Turn messy course notes into a{" "}
              <span className="font-serif italic font-normal text-blue-600 dark:text-blue-400">
                calm, daily study plan.
              </span>
            </h1>
            <p className="mt-5 text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg">
              Upload your PDFs, slides, and syllabus. LearnMate breaks down every unit, schedules topics before your
              exam date, tutors you in English or Hindi with page citations, and tracks weak areas automatically.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={user ? "/dashboard" : "/register"}
                className="px-6 py-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-semibold hover:opacity-90 flex items-center gap-2"
              >
                <span>{user ? "Go to Overview" : "Create your study studio"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="px-5 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                Sign in
              </Link>
            </div>

            <div className="mt-8 pt-6 border-t border-zinc-200/80 dark:border-zinc-800/80 grid grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-bold text-zinc-900 dark:text-zinc-100">PDF · DOCX · PPTX</div>
                <div className="text-zinc-500 mt-0.5">Page-indexed parsing</div>
              </div>
              <div>
                <div className="font-bold text-zinc-900 dark:text-zinc-100">English &amp; हिंदी</div>
                <div className="text-zinc-500 mt-0.5">Grounded RAG tutor</div>
              </div>
              <div>
                <div className="font-bold text-zinc-900 dark:text-zinc-100">SM-2 + Weekly Tests</div>
                <div className="text-zinc-500 mt-0.5">Weak-topic remediation</div>
              </div>
            </div>
          </div>

          {/* Interactive Product Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-[0_12px_40px_-15px_rgba(0,0,0,0.08)] overflow-hidden">
              <div className="px-3 py-2.5 bg-[#F4F3EF] dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5 overflow-x-auto">
                {PREVIEW_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                        active
                          ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm border border-zinc-200/80 dark:border-zinc-700"
                          : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                  <div>
                    <div className="font-bold text-sm">{currentPreview.title}</div>
                    <div className="text-xs text-zinc-500 mt-0.5">{currentPreview.meta}</div>
                  </div>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold">
                    LIVE FLOW
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {currentPreview.items.map((item) => (
                    <div
                      key={item.name}
                      className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-950/50 p-3.5"
                    >
                      <div className="font-mono text-[10px] text-blue-600 dark:text-blue-400 font-semibold">
                        {item.tag}
                      </div>
                      <div className="font-semibold text-sm mt-1">{item.name}</div>
                      <div className="text-xs text-zinc-500 mt-0.5">{item.sub}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Bento Capabilities */}
      <section className="max-w-6xl mx-auto px-5 pb-20">
        <div className="grid md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <div className="font-mono text-xs text-zinc-400 mb-3">01 / INGESTION</div>
            <h3 className="font-bold text-base">Your real files, never generic fluff</h3>
            <p className="text-sm text-zinc-500 mt-2 leading-relaxed">
              Every syllabus breakdown, quiz question, and tutor answer is grounded directly in the PDFs, DOCX notes,
              and slides you upload.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <div className="font-mono text-xs text-zinc-400 mb-3">02 / EXECUTION</div>
            <h3 className="font-bold text-base">Adaptive daily pacing &amp; weekly tests</h3>
            <p className="text-sm text-zinc-500 mt-2 leading-relaxed">
              Reschedule missed days without losing momentum, review spaced flashcards, and take weekly tests built from
              topics you studied that week.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <div className="font-mono text-xs text-zinc-400 mb-3">03 / MASTERY</div>
            <h3 className="font-bold text-base">Catch weak topics before exam day</h3>
            <p className="text-sm text-zinc-500 mt-2 leading-relaxed">
              Repeated mistakes and low-accuracy topics automatically surface with targeted revision notes and one-click
              retests.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" /> Built for school, college &amp; competitive prep
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
