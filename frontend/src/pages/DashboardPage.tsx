import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  PlaySquare,
  Plus,
} from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiRequest } from "../api/client";
import {
  AlarmClockGraphic,
  BooksBulbGraphic,
  CourseCoverArtwork,
  MedalBadge,
} from "../components/BrandMark";
import type { Subject } from "../types";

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

interface AnalyticsData {
  summary: {
    total_study_minutes: number;
    total_quizzes_taken: number;
    overall_quiz_accuracy: number;
    topic_completion_percent: number;
  };
  daily_study: { date: string; minutes: number; quiz_accuracy: number | null }[];
  quiz_trend: { attempt: number; date: string; accuracy: number }[];
}

function CircularRing({ percent }: { percent: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, percent)) / 100) * c;
  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
        <circle cx="24" cy="24" r={r} stroke="#EDE9FE" strokeWidth="4" fill="none" />
        <circle
          cx="24"
          cy="24"
          r={r}
          stroke="#7C3AED"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          fill="none"
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-slate-800 dark:text-slate-100 tabular">
        {Math.round(percent)}%
      </span>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [chartMode, setChartMode] = useState<"trend" | "daily">("trend");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dash, subjs, ana] = await Promise.all([
        apiRequest<DashboardData>("/api/dashboard"),
        apiRequest<Subject[]>("/api/subjects"),
        apiRequest<AnalyticsData>("/api/analytics"),
      ]);
      setData(dash);
      setSubjects(subjs);
      setAnalytics(ana);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const quickLog = async (mins: number) => {
    await apiRequest("/api/study-sessions", {
      method: "POST",
      body: JSON.stringify({ activity_type: "reading", duration_minutes: mins, notes: `Self-study (${mins}m)` }),
    });
    await loadAll();
  };

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center gap-2 text-violet-600 text-sm font-medium">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Loading your learning dashboard...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 text-sm text-rose-700">
        {error || "Could not load dashboard."}
      </div>
    );
  }

  const totalHours = ((analytics?.summary.total_study_minutes || 0) / 60).toFixed(1);
  const goalPct = Math.min(100, Math.round((data.today_study_minutes / Math.max(data.daily_goal_minutes, 1)) * 100));

  const chartData =
    chartMode === "trend" && (analytics?.quiz_trend.length || 0) > 0
      ? analytics!.quiz_trend.map((q) => ({ label: q.date || `#${q.attempt}`, value: q.accuracy }))
      : (analytics?.daily_study || []).map((d) => ({
          label: d.date,
          value: chartMode === "daily" ? d.minutes : d.quiz_accuracy ?? 0,
        }));

  const highestVal = chartData.length ? Math.max(...chartData.map((c) => c.value)) : 0;

  const achievements = [
    { label: "Syllabus Ready", unlocked: data.total_topics >= 1, accent: "gold" as const },
    { label: "Quiz Starter", unlocked: (analytics?.summary.total_quizzes_taken || 0) >= 1, accent: "silver" as const },
    { label: "3-Day Streak", unlocked: data.longest_streak >= 3, accent: "gold" as const },
    { label: "5+ Topics Done", unlocked: data.completed_topics >= 5, accent: "silver" as const },
  ];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-5">
      {/* Top Lavender Band: Active Courses */}
      <section className="rounded-3xl bg-[#F7F5FD] dark:bg-violet-950/20 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#5B21B6] dark:text-violet-300">Active Courses</h2>
          <Link
            to="/subjects"
            className="px-4 py-1.5 rounded-full border border-[#6D28D9]/40 text-[#6D28D9] dark:text-violet-300 text-xs font-semibold hover:bg-violet-100/70 dark:hover:bg-violet-900/40 transition-colors"
          >
            See All
          </Link>
        </div>

        {subjects.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-8 text-center card-float">
            <BookOpen className="w-8 h-8 text-violet-500 mx-auto mb-2" />
            <div className="font-bold text-sm">No active courses yet</div>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Create your first subject and upload a syllabus or study notes to start your AI roadmap.
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <Link
                to="/subjects"
                className="px-4 py-2 rounded-full purple-btn text-white text-xs font-semibold shadow-sm"
              >
                + Add Subject
              </Link>
              <Link
                to="/materials"
                className="px-4 py-2 rounded-full border border-violet-300 text-violet-700 dark:text-violet-300 text-xs font-semibold"
              >
                Upload Materials
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.slice(0, 3).map((subj, idx) => (
              <Link
                key={subj.id}
                to="/syllabus"
                className="rounded-2xl bg-white dark:bg-slate-900 p-3.5 card-float hover:-translate-y-0.5 transition-all flex flex-col justify-between"
              >
                <div>
                  <CourseCoverArtwork variant={idx} />
                  <h3 className="font-bold text-[15px] text-slate-900 dark:text-white mt-3 line-clamp-2 leading-snug">
                    {subj.name}
                  </h3>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="space-y-1.5 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <PlaySquare className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
                        <span className="tabular">{subj.topic_count} Topics · {subj.document_count} Files</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
                        <span className="tabular">{subj.target_hours}h Target</span>
                      </div>
                    </div>
                    <CircularRing percent={subj.progress_percent} />
                  </div>
                </div>

                <div className="mt-3.5 rounded-full bg-[#F4F1FC] dark:bg-violet-950/50 py-1.5 px-3 text-center text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {subj.exam_date ? `Exam date: ${subj.exam_date}` : `${subj.completed_topic_count}/${subj.topic_count} topics mastered`}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Split: Left Chart / Right Mini Cards + Achievements */}
      <section className="grid lg:grid-cols-12 gap-5">
        {/* Left: Exam & Quiz Statistics */}
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 p-5 card-float border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white">Exam Grade Statistics</h2>
              <p className="text-[11px] text-slate-400">
                {chartMode === "trend" ? "Quiz accuracy (%)" : "Daily study minutes"} · Highest:{" "}
                <span className="font-semibold text-violet-700 dark:text-violet-300 tabular">
                  {highestVal}{chartMode === "trend" ? "%" : "m"}
                </span>
              </p>
            </div>

            <select
              value={chartMode}
              onChange={(e) => setChartMode(e.target.value as "trend" | "daily")}
              className="px-3 py-1 rounded-full border border-violet-300 dark:border-violet-700 text-xs font-semibold text-violet-700 dark:text-violet-300 bg-white dark:bg-slate-900 focus:outline-none"
            >
              <option value="trend">Quiz Scores</option>
              <option value="daily">Study Time</option>
            </select>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="violetArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#A78BFA" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" fontSize={11} stroke="#94A3B8" axisLine={false} tickLine={false} />
                <YAxis fontSize={11} stroke="#94A3B8" axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    border: "none",
                    borderRadius: "10px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#6D28D9"
                  strokeWidth={2.5}
                  fill="url(#violetArea)"
                  dot={{ r: 3, fill: "#7C3AED", strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: 2 Stat Cards + Achievements */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Total Courses</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1 tabular">
                  {data.total_subjects}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 tabular">
                  {data.uploaded_materials} materials · {data.total_topics} topics
                </div>
              </div>
              <BooksBulbGraphic className="w-14 h-12 shrink-0" />
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Hours Spent</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1 tabular">
                  {totalHours}h
                </div>
                <button
                  onClick={() => quickLog(30)}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-violet-600 hover:underline"
                >
                  <Plus className="w-3 h-3" /> Log 30m
                </button>
              </div>
              <AlarmClockGraphic className="w-14 h-12 shrink-0" />
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Achievements</h3>
              <span className="text-xs font-bold text-slate-500 tabular">{unlockedCount}/4</span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              {achievements.map((ach) => (
                <div key={ach.label} className="space-y-1.5">
                  <MedalBadge unlocked={ach.unlocked} accent={ach.accent} />
                  <div
                    className={`text-[11px] leading-tight font-semibold ${
                      ach.unlocked ? "text-slate-700 dark:text-slate-200" : "text-slate-400"
                    }`}
                  >
                    {ach.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Learning Strip: Daily Goal, Today's Tasks, Weak Topics, Recent Activity */}
      <section className="grid lg:grid-cols-3 gap-4">
        {/* Daily Goal & Roadmap Tasks */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float border border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              Daily Study Goal ({goalPct}%)
            </span>
            <Link to="/roadmap" className="text-[11px] font-semibold text-violet-600 hover:underline">
              Roadmap →
            </Link>
          </div>
          <div className="h-2 rounded-full bg-[#EDE9FE] dark:bg-slate-800 overflow-hidden mb-3">
            <div className="h-full rounded-full purple-btn transition-all" style={{ width: `${goalPct}%` }} />
          </div>
          {data.today_tasks.length === 0 ? (
            <p className="text-xs text-slate-400">No pending roadmap tasks for today.</p>
          ) : (
            <div className="space-y-1.5">
              {data.today_tasks.slice(0, 3).map((t) => (
                <div key={t.id} className="flex items-center justify-between text-xs py-1">
                  <span className="flex items-center gap-1.5 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    <span className="truncate">{t.title}</span>
                  </span>
                  <span className="text-slate-400 tabular shrink-0">{t.estimated_minutes}m</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weak Topics & Upcoming Tests */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float border border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              Weak Topics &amp; Weekly Tests
            </span>
            <Link to="/weak-topics" className="text-[11px] font-semibold text-violet-600 hover:underline">
              Details →
            </Link>
          </div>
          {data.weak_topics_overview.length === 0 && data.upcoming_weekly_tests.length === 0 ? (
            <p className="text-xs text-slate-400">Complete a practice quiz or weekly test to track weak topics.</p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {data.weak_topics_overview.slice(0, 2).map((w) => (
                <div key={w.topic_id} className="flex items-center justify-between rounded-xl bg-rose-50/70 dark:bg-rose-950/20 px-2.5 py-1.5">
                  <span className="font-medium truncate">{w.topic_title}</span>
                  <span className="text-rose-600 font-bold tabular">{w.accuracy_percent}%</span>
                </div>
              ))}
              {data.upcoming_weekly_tests.slice(0, 1).map((t) => (
                <Link
                  key={t.id}
                  to="/tests"
                  className="flex items-center justify-between rounded-xl bg-[#F7F5FD] dark:bg-violet-950/30 px-2.5 py-1.5"
                >
                  <span className="flex items-center gap-1.5 font-medium truncate">
                    <CalendarCheck2 className="w-3.5 h-3.5 text-violet-600" /> {t.title}
                  </span>
                  <span className="text-violet-600 font-semibold">{t.attempted ? "Done" : "Take"}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float border border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Recent Activity</span>
            <span className="text-[11px] font-semibold text-violet-600 tabular">{data.current_streak}d streak</span>
          </div>
          {data.recent_activities.length === 0 ? (
            <p className="text-xs text-slate-400">Your uploads and study activity will show here.</p>
          ) : (
            <div className="space-y-1.5">
              {data.recent_activities.slice(0, 3).map((a) => (
                <div key={a.id} className="text-xs text-slate-600 dark:text-slate-300 truncate border-l-2 border-violet-400 pl-2">
                  {a.description}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
