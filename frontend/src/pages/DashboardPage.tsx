import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Circle,
  Clock,
  FolderOpen,
  Loader2,
  MessageSquareText,
  Plus,
} from "lucide-react";
import { apiRequest } from "../api/client";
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
  const [loggingMins, setLoggingMins] = useState(false);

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

  const quickLogMinutes = async (mins: number) => {
    setLoggingMins(true);
    try {
      await apiRequest("/api/study-sessions", {
        method: "POST",
        body: JSON.stringify({ activity_type: "reading", duration_minutes: mins, notes: `Logged ${mins}m self-study` }),
      });
      await loadDashboard();
    } finally {
      setLoggingMins(false);
    }
  };

  const completeTaskInline = async (taskId: string) => {
    await apiRequest(`/api/roadmaps/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "completed" }),
    });
    await loadDashboard();
  };

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-zinc-500 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading workspace...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-5 text-sm text-rose-700 dark:text-rose-300">
        {error || "Could not load dashboard."}
      </div>
    );
  }

  const goalPct = Math.min(100, Math.round((data.today_study_minutes / Math.max(data.daily_goal_minutes, 1)) * 100));

  return (
    <div>
      <PageHeader
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
        title={`Good to see you, ${data.student_name.split(" ")[0]}`}
        subtitle="Your active subjects, today's roadmap queue, and revision priorities."
        action={
          <>
            <Link
              to="/materials"
              className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Upload Notes</span>
            </Link>
            <Link
              to="/tutor"
              className="px-3.5 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 flex items-center gap-1.5"
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              <span>AI Tutor</span>
            </Link>
          </>
        }
      />

      {/* Clean Hairline Stat Strip */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200/80 dark:divide-zinc-800/80 mb-6">
        <Link to="/subjects" className="p-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors">
          <div className="text-[11px] font-medium text-zinc-500">Subjects</div>
          <div className="text-2xl font-bold mt-1 tabular">{data.total_subjects}</div>
          <div className="text-[11px] text-zinc-400 mt-0.5">{data.uploaded_materials} materials uploaded</div>
        </Link>

        <Link to="/syllabus" className="p-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors">
          <div className="text-[11px] font-medium text-zinc-500">Syllabus Mastery</div>
          <div className="text-2xl font-bold mt-1 tabular">{data.learning_progress_percent}%</div>
          <div className="text-[11px] text-zinc-400 mt-0.5 tabular">
            {data.completed_topics} of {data.total_topics} topics done
          </div>
        </Link>

        <Link to="/flashcards" className="p-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors">
          <div className="text-[11px] font-medium text-zinc-500">Flashcards Due</div>
          <div className="text-2xl font-bold mt-1 tabular">{data.due_flashcards}</div>
          <div className="text-[11px] text-zinc-400 mt-0.5">Spaced repetition queue</div>
        </Link>

        <div className="p-4">
          <div className="text-[11px] font-medium text-zinc-500">Study Streak</div>
          <div className="text-2xl font-bold mt-1 tabular">{data.current_streak} days</div>
          <div className="text-[11px] text-zinc-400 mt-0.5 tabular">Best: {data.longest_streak} days</div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left 8 cols */}
        <div className="lg:col-span-8 space-y-6">
          {/* Today's Focus & Quick Log */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="font-bold text-sm">Today&apos;s Study Focus</h2>
                <p className="text-xs text-zinc-500 tabular mt-0.5">
                  {data.today_study_minutes} / {data.daily_goal_minutes} min completed ({goalPct}%)
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => quickLogMinutes(15)}
                  disabled={loggingMins}
                  className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> 15m
                </button>
                <button
                  onClick={() => quickLogMinutes(30)}
                  disabled={loggingMins}
                  className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> 30m
                </button>
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden mb-5">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Today&apos;s Queue
              </span>
              <Link to="/roadmap" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                Full roadmap →
              </Link>
            </div>

            {data.today_tasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 p-4 text-xs text-zinc-500 flex items-center justify-between">
                <span>No pending roadmap tasks for today.</span>
                <Link to="/roadmap" className="font-semibold text-zinc-900 dark:text-zinc-100 hover:underline">
                  Build roadmap →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-200/80 dark:border-zinc-800 rounded-lg">
                {data.today_tasks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-3.5 py-2.5 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40">
                    <button
                      onClick={() => completeTaskInline(t.id)}
                      className="flex items-center gap-3 text-left min-w-0 group"
                      title="Mark completed"
                    >
                      {t.status === "completed" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-300 group-hover:text-blue-600 shrink-0" />
                      )}
                      <div className="truncate">
                        <div className="text-sm font-medium truncate">{t.title}</div>
                        <div className="text-[11px] text-zinc-400 capitalize">
                          {t.task_type} · {t.scheduled_date}
                        </div>
                      </div>
                    </button>
                    <span className="font-mono text-xs text-zinc-500 flex items-center gap-1 shrink-0 tabular">
                      <Clock className="w-3 h-3" /> {t.estimated_minutes}m
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Weak Topics */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500" />
                Weak Areas Needing Review
              </h2>
              <Link to="/weak-topics" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                View plans →
              </Link>
            </div>

            {data.weak_topics_overview.length === 0 ? (
              <p className="text-xs text-zinc-500 py-2">
                No weak topics detected yet. Take a{" "}
                <Link to="/practice" className="text-blue-600 underline">
                  practice quiz
                </Link>{" "}
                to evaluate accuracy.
              </p>
            ) : (
              <div className="space-y-2">
                {data.weak_topics_overview.map((w) => (
                  <Link
                    key={w.topic_id}
                    to="/weak-topics"
                    className="flex items-center justify-between rounded-lg border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2.5 hover:border-rose-300 dark:hover:border-rose-800 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-semibold">{w.topic_title}</div>
                      <div className="text-xs text-zinc-500 tabular">
                        {w.accuracy_percent}% accuracy · {w.incorrect_count} mistakes
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-zinc-400" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 4 cols */}
        <div className="lg:col-span-4 space-y-6">
          {/* Weekly Tests */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-blue-600" />
                Weekly Assessments
              </h2>
              <Link to="/tests" className="text-xs font-medium text-blue-600 hover:underline">
                Open
              </Link>
            </div>
            {data.upcoming_weekly_tests.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No weekly tests yet.{" "}
                <Link to="/tests" className="text-blue-600 underline">
                  Generate one
                </Link>
                .
              </p>
            ) : (
              <div className="space-y-2">
                {data.upcoming_weekly_tests.map((test) => (
                  <Link
                    key={test.id}
                    to="/tests"
                    className="block rounded-lg border border-zinc-200/80 dark:border-zinc-800 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <div className="text-xs font-semibold">{test.title}</div>
                    <div className="text-[11px] text-zinc-500 mt-1 flex justify-between tabular">
                      <span>
                        {test.total_questions} Qs · {test.duration_minutes}m
                      </span>
                      <span className={test.attempted ? "text-emerald-600 font-semibold" : "text-blue-600 font-semibold"}>
                        {test.attempted ? "Done" : "Pending"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Activity Log */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <h2 className="font-bold text-sm mb-3">Recent Activity</h2>
            {data.recent_activities.length === 0 ? (
              <p className="text-xs text-zinc-500">Uploads, completed tasks, and quizzes show up here.</p>
            ) : (
              <div className="space-y-3">
                {data.recent_activities.map((a) => (
                  <div key={a.id} className="text-xs border-l-2 border-zinc-300 dark:border-zinc-700 pl-3">
                    <div className="font-medium text-zinc-800 dark:text-zinc-200">{a.description}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5 font-mono">
                      {new Date(a.timestamp).toLocaleDateString()}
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
