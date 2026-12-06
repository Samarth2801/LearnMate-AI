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
import { AlarmClockGraphic, BooksBulbGraphic } from "../components/BrandMark";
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
      <div className="py-16 flex justify-center text-violet-600">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Progress Analytics"
        subtitle="Computed directly from your study sessions, topic completion, and quiz scores."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">Hours Spent</div>
            <div className="text-2xl font-extrabold mt-1 tabular">
              {(data.summary.total_study_minutes / 60).toFixed(1)}h
            </div>
          </div>
          <AlarmClockGraphic className="w-12 h-10" />
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float">
          <div className="text-xs font-bold text-slate-500">Quiz Accuracy</div>
          <div className="text-2xl font-extrabold mt-1 text-violet-700 tabular">
            {data.summary.overall_quiz_accuracy}%
          </div>
          <div className="text-[11px] text-slate-400 tabular">{data.summary.total_quizzes_taken} attempts</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">Completion</div>
            <div className="text-2xl font-extrabold mt-1 tabular">{data.summary.topic_completion_percent}%</div>
          </div>
          <BooksBulbGraphic className="w-12 h-10" />
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float">
          <div className="text-xs font-bold text-slate-500">Study Streak</div>
          <div className="text-2xl font-extrabold mt-1 tabular">{data.summary.current_streak}d</div>
          <div className="text-[11px] text-slate-400 tabular">Best: {data.summary.longest_streak}d</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float">
          <h2 className="font-bold text-sm mb-4">Weekly Study Time (Minutes)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily_study}>
                <defs>
                  <linearGradient id="studyPurple" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#A78BFA" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} />
                <XAxis dataKey="date" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Area type="monotone" dataKey="minutes" stroke="#6D28D9" fill="url(#studyPurple)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float">
          <h2 className="font-bold text-sm mb-4">Subject Completion (%) vs Accuracy (%)</h2>
          {data.subject_progress.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Add subjects and topics to visualize progress.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subject_progress}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} />
                  <XAxis dataKey="subject" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="completion_percent" name="Completion %" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="avg_quiz_accuracy" name="Accuracy %" fill="#A78BFA" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 p-5 card-float">
          <h2 className="font-bold text-sm mb-4">Exam &amp; Quiz Accuracy Over Time (%)</h2>
          {data.quiz_trend.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400">
              Complete quizzes to track accuracy trajectory.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.quiz_trend}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} />
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis domain={[0, 100]} fontSize={11} />
                  <Tooltip />
                  <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#6D28D9" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
