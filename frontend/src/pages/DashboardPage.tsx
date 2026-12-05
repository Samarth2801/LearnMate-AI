import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  FolderUp,
  Layers,
  Loader2,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "../api/client";
import AiModeBanner from "../components/AiModeBanner";
import PageHeader from "../components/PageHeader";

interface DashboardData {
  student_name: string;
  total_subjects: number;
  uploaded_materials: number;
  total_topics: number;
  completed_topics: number;
  learning_progress_percent: number;
  today_study_minutes: number;
  daily_goal_minutes: number;
  current_streak: number;
  longest_streak: number;
  due_flashcards: number;
  upcoming_weekly_tests: {
    id: string;
    title: string;
    duration_minutes: number;
    total_questions: number;
    attempted: boolean;
  }[];
  weak_topics_overview: {
    topic_id: string;
    topic_title: string;
    accuracy_percent: number;
    weakness_score: number;
    incorrect_count: number;
  }[];
  today_tasks: {
    id: string;
    title: string;
    task_type: string;
    estimated_minutes: number;
    scheduled_date: string;
    status: string;
  }[];
  recent_activities: {
    id: string;
    type: string;
    description: string;
    duration_minutes: number;
    timestamp: string;
  }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<DashboardData>("/api/dashboard");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-indigo-600">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Loading your personalized workspace...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-6 text-sm text-rose-700 dark:text-rose-300">
        {error || "Could not load dashboard."}
      </div>
    );
  }

  const goalPct = Math.min(100, Math.round((data.today_study_minutes / Math.max(data.daily_goal_minutes, 1)) * 100));

  return (
    <div>
      <AiModeBanner />

      <PageHeader
        title={`Welcome back, ${data.student_name.split(" ")[0]}!`}
        subtitle="Track your syllabus mastery, daily study targets, upcoming tests, and AI recommendations."
        action={
          <>
            <Link
              to="/materials"
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <FolderUp className="w-4 h-4 text-indigo-500" />
              <span>Upload Notes</span>
            </Link>
            <Link
              to="/tutor"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 flex items-center gap-1.5"
            >
              <Bot className="w-4 h-4" />
              <span>Open AI Tutor</span>
            </Link>
          </>
        }
      />

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Subjects</span>
            <BookOpen className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-3xl font-bold mt-2">{data.total_subjects}</div>
          <Link to="/subjects" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline mt-1 inline-block">
            Manage subjects →
          </Link>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Uploaded Materials</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-3xl font-bold mt-2">{data.uploaded_materials}</div>
          <Link to="/materials" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline mt-1 inline-block">
            View &amp; upload files →
          </Link>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Syllabus Progress</span>
            <Sparkles className="w-4 h-4 text-violet-500" />
          </div>
          <div className="text-3xl font-bold mt-2">{data.learning_progress_percent}%</div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500"
              style={{ width: `${data.learning_progress_percent}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {data.completed_topics} of {data.total_topics} topics mastered
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Learning Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-bold mt-2">{data.current_streak} days</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Best streak: {data.longest_streak} days · {data.due_flashcards} flashcards due
          </div>
        </div>
      </div>

      {/* Main Two Columns */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left 2 cols */}
        <div className="lg:col-span-2 space-y-6">
          {/* Daily Study Goal */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-bold text-base">Daily Study Goal</h2>
                <p className="text-xs text-slate-500">
                  {data.today_study_minutes} / {data.daily_goal_minutes} minutes logged today
                </p>
              </div>
              <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{goalPct}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-500 transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>

            {/* Today's Roadmap Tasks */}
            <div className="mt-5">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Up Next on Your Roadmap
                </h3>
                <Link to="/roadmap" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Full Roadmap →
                </Link>
              </div>
              {data.today_tasks.length === 0 ? (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs text-slate-500 flex items-center justify-between">
                  <span>No pending roadmap tasks scheduled for today.</span>
                  <Link to="/roadmap" className="font-semibold text-indigo-600 hover:underline">
                    Generate Roadmap
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {data.today_tasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-slate-300 shrink-0" />
                        <div className="truncate">
                          <div className="text-sm font-medium truncate">{t.title}</div>
                          <div className="text-[11px] text-slate-500 capitalize">
                            {t.task_type} · {t.scheduled_date}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-slate-500 flex items-center gap-1 shrink-0">
                        <Clock className="w-3.5 h-3.5" /> {t.estimated_minutes}m
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Weak Topics Overview */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Weak Topics Overview
              </h2>
              <Link to="/weak-topics" className="text-xs font-semibold text-indigo-600 hover:underline">
                View All Plans →
              </Link>
            </div>
            {data.weak_topics_overview.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4">
                No weak topics flagged yet. Take a <Link to="/practice" className="text-indigo-600 underline">Daily Practice quiz</Link> to analyze your accuracy!
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.weak_topics_overview.map((w) => (
                  <div
                    key={w.topic_id}
                    className="flex items-center justify-between rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/50 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-semibold">{w.topic_title}</div>
                      <div className="text-xs text-slate-500">
                        Accuracy: {w.accuracy_percent}% · {w.incorrect_count} mistakes
                      </div>
                    </div>
                    <Link
                      to="/weak-topics"
                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
                    >
                      Revise <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col */}
        <div className="space-y-6">
          {/* Quick AI Tutor Card */}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-blue-600 text-white p-6 shadow-lg shadow-indigo-500/20">
            <div className="flex items-center gap-2 text-indigo-100 text-xs font-semibold uppercase tracking-wider">
              <Bot className="w-4 h-4" /> AI Personal Tutor
            </div>
            <h3 className="text-lg font-bold mt-2">Stuck on a concept?</h3>
            <p className="text-xs text-indigo-100 mt-1 leading-relaxed">
              Get step-by-step explanations in English or Hindi grounded in your uploaded notes with page citations.
            </p>
            <div className="mt-4 flex gap-2">
              <Link
                to="/tutor"
                className="flex-1 text-center py-2.5 rounded-xl bg-white text-indigo-700 font-bold text-xs hover:bg-indigo-50"
              >
                Ask Tutor Now
              </Link>
              <Link
                to="/flashcards"
                className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs flex items-center gap-1"
              >
                <Layers className="w-3.5 h-3.5" /> Cards
              </Link>
            </div>
          </div>

          {/* Upcoming Weekly Tests */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-indigo-500" />
                Upcoming Weekly Tests
              </h2>
              <Link to="/tests" className="text-xs font-semibold text-indigo-600 hover:underline">
                Manage
              </Link>
            </div>
            {data.upcoming_weekly_tests.length === 0 ? (
              <div className="text-xs text-slate-500">
                No weekly tests generated yet.{" "}
                <Link to="/tests" className="text-indigo-600 underline">
                  Generate one
                </Link>
                .
              </div>
            ) : (
              <div className="space-y-2">
                {data.upcoming_weekly_tests.map((test) => (
                  <Link
                    key={test.id}
                    to="/tests"
                    className="block rounded-xl border border-slate-200 dark:border-slate-800 p-3 hover:border-indigo-300 transition-colors"
                  >
                    <div className="text-xs font-semibold">{test.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex justify-between">
                      <span>
                        {test.total_questions} Qs · {test.duration_minutes}m
                      </span>
                      <span className={test.attempted ? "text-emerald-600 font-medium" : "text-indigo-600 font-medium"}>
                        {test.attempted ? "Completed" : "Pending"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <h2 className="font-bold text-sm mb-3">Recent Activity</h2>
            {data.recent_activities.length === 0 ? (
              <p className="text-xs text-slate-500">Your study sessions, uploads, and quizzes will appear here.</p>
            ) : (
              <div className="space-y-2.5">
                {data.recent_activities.map((a) => (
                  <div key={a.id} className="text-xs border-l-2 border-indigo-400 pl-3 py-0.5">
                    <div className="font-medium text-slate-800 dark:text-slate-200">{a.description}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(a.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
