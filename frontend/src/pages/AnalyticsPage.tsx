import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "../api/client";
import PageHeader from "../components/PageHeader";

interface AnalyticsData {
  summary: {
    total_study_minutes: number;
    total_quizzes_taken: number;
    overall_quiz_accuracy: number;
    topic_completion_percent: number;
    current_streak: number;
    longest_streak: number;
  };
  subject_progress: {
    subject: string;
    color: string;
    total_topics: number;
    completed_topics: number;
    completion_percent: number;
    avg_quiz_accuracy: number;
  }[];
  daily_study: {
    date: string;
    minutes: number;
    quiz_accuracy: number | null;
  }[];
  quiz_trend: {
    attempt: number;
    date: string;
    accuracy: number;
    score: number;
    max_score: number;
  }[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AnalyticsData>("/api/analytics")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-16 flex justify-center text-indigo-600">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div>
      <PageHeader
        title="Progress Analytics"
        subtitle="Real-time metrics computed from your study sessions, syllabus completion, and quiz performance."
      />

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Time Spent Studying</div>
          <div className="text-2xl font-bold mt-1">
            {(data.summary.total_study_minutes / 60).toFixed(1)} hrs
          </div>
          <div className="text-[11px] text-slate-400">{data.summary.total_study_minutes} total min</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Overall Quiz Accuracy</div>
          <div className="text-2xl font-bold mt-1">{data.summary.overall_quiz_accuracy}%</div>
          <div className="text-[11px] text-slate-400">{data.summary.total_quizzes_taken} attempts</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Topic Completion</div>
          <div className="text-2xl font-bold mt-1">{data.summary.topic_completion_percent}%</div>
          <div className="text-[11px] text-slate-400">Across all subjects</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Learning Streak</div>
          <div className="text-2xl font-bold mt-1">{data.summary.current_streak} days</div>
          <div className="text-[11px] text-slate-400">Best: {data.summary.longest_streak} days</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="font-bold text-sm mb-4">Weekly Study Time (Last 7 Days, Minutes)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily_study}>
                <defs>
                  <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="date" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Area type="monotone" dataKey="minutes" stroke="#6366f1" fill="url(#studyGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="font-bold text-sm mb-4">Subject-Wise Completion (%) vs Quiz Accuracy (%)</h2>
          {data.subject_progress.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Add subjects and topics to visualize subject progress.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subject_progress}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="subject" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="completion_percent" name="Completion %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="avg_quiz_accuracy" name="Quiz Accuracy %" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="font-bold text-sm mb-4">Quiz Accuracy Improvement Over Time (%)</h2>
          {data.quiz_trend.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              Complete quizzes to track your accuracy trajectory over time.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.quiz_trend}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={11} />
                  <Tooltip />
                  <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
