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
      <div className="py-16 flex justify-center text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div>
      <PageHeader
        eyebrow="Performance"
        title="Progress Analytics"
        subtitle="Computed directly from your logged study sessions, topic completion, and quiz scores."
      />

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200/80 dark:divide-zinc-800/80 mb-6">
        <div className="p-4">
          <div className="text-[11px] font-medium text-zinc-500">Study Time</div>
          <div className="text-2xl font-bold mt-1 tabular">
            {(data.summary.total_study_minutes / 60).toFixed(1)} hrs
          </div>
          <div className="text-[11px] text-zinc-400 tabular">{data.summary.total_study_minutes} total min</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-medium text-zinc-500">Quiz Accuracy</div>
          <div className="text-2xl font-bold mt-1 tabular">{data.summary.overall_quiz_accuracy}%</div>
          <div className="text-[11px] text-zinc-400 tabular">{data.summary.total_quizzes_taken} attempts</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-medium text-zinc-500">Topic Completion</div>
          <div className="text-2xl font-bold mt-1 tabular">{data.summary.topic_completion_percent}%</div>
          <div className="text-[11px] text-zinc-400">Across all subjects</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-medium text-zinc-500">Learning Streak</div>
          <div className="text-2xl font-bold mt-1 tabular">{data.summary.current_streak} days</div>
          <div className="text-[11px] text-zinc-400 tabular">Best: {data.summary.longest_streak} days</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5">
          <h2 className="font-bold text-sm mb-4">Weekly Study Time (Minutes)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily_study}>
                <defs>
                  <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="date" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Area type="monotone" dataKey="minutes" stroke="#2563eb" fill="url(#studyGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5">
          <h2 className="font-bold text-sm mb-4">Subject Completion (%) vs Accuracy (%)</h2>
          {data.subject_progress.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-zinc-400">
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
                  <Bar dataKey="completion_percent" name="Completion %" fill="#18181b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="avg_quiz_accuracy" name="Accuracy %" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5">
          <h2 className="font-bold text-sm mb-4">Quiz Accuracy Over Time (%)</h2>
          {data.quiz_trend.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-zinc-400">
              Complete quizzes to track accuracy trajectory.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.quiz_trend}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={11} />
                  <Tooltip />
                  <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#059669" strokeWidth={2.5} dot={{ r: 3.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
