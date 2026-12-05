import React, { useEffect, useState } from "react";
import { CalendarCheck2, Clock, Loader2, Play, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import PageHeader from "../components/PageHeader";
import QuizRunner from "../components/QuizRunner";
import type { Quiz, QuizResultDetail, Subject } from "../types";

interface SchedulerInfo {
  enabled: boolean;
  running: boolean;
  check_interval_minutes: number;
  next_check_at?: string | null;
  user_weekly_test_enabled: boolean;
  user_weekly_test_day: number;
  user_weekly_test_hour: number;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function WeeklyTestsPage() {
  const [tests, setTests] = useState<Quiz[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [scheduler, setScheduler] = useState<SchedulerInfo | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [duration, setDuration] = useState(30);
  const [questionCount, setQuestionCount] = useState(10);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const load = async () => {
    const [qList, sList, sched] = await Promise.all([
      apiRequest<Quiz[]>("/api/quizzes?quiz_type=weekly_test"),
      apiRequest<Subject[]>("/api/subjects"),
      apiRequest<SchedulerInfo>("/api/quizzes/scheduler-status"),
    ]);
    setTests(qList);
    setSubjects(sList);
    setScheduler(sched);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleManualGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const quiz = await apiRequest<Quiz>("/api/quizzes/generate", {
        method: "POST",
        body: JSON.stringify({
          subject_id: subjectId || null,
          quiz_type: "weekly_test",
          question_count: questionCount,
          duration_minutes: duration,
        }),
      });
      setTests((prev) => [quiz, ...prev]);
      setActiveQuiz(quiz);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate weekly test.");
    } finally {
      setGenerating(false);
    }
  };

  if (activeQuiz) {
    return (
      <QuizRunner
        quiz={activeQuiz}
        onCancel={() => setActiveQuiz(null)}
        onCompleted={(res: QuizResultDetail) => navigate(`/results/${res.id}`)}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Weekly Comprehensive Tests"
        subtitle="Assesses topics studied over the past 7 days. Automatic APScheduler generation or manual on-demand generation."
      />

      {scheduler && (
        <div className="mb-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CalendarCheck2 className="w-5 h-5 text-indigo-500 mt-0.5" />
            <div>
              <div className="font-bold text-sm">
                Background Weekly Scheduler:{" "}
                <span className={scheduler.running ? "text-emerald-600" : "text-amber-600"}>
                  {scheduler.running ? "Active (APScheduler running)" : "Disabled"}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {scheduler.user_weekly_test_enabled
                  ? `Scheduled every ${DAYS[scheduler.user_weekly_test_day] ?? "Sunday"} at ${scheduler.user_weekly_test_hour}:00 UTC.`
                  : "Auto-generation paused in your Settings. Use manual generation below anytime."}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            >
              <option value="">All Studied Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={5}
              max={180}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-20 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              title="Duration in minutes"
            />
            <button
              onClick={handleManualGenerate}
              disabled={generating}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Generate Weekly Test Now</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tests.length === 0 ? (
          <div className="col-span-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
            No weekly tests created yet. Click <strong>Generate Weekly Test Now</strong> above once your syllabus has
            topics.
          </div>
        ) : (
          tests.map((test) => (
            <div
              key={test.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {test.is_scheduled ? "Scheduled" : "Manual"}
                  </span>
                  <span className="text-xs text-slate-400">{new Date(test.created_at).toLocaleDateString()}</span>
                </div>
                <h3 className="font-bold text-base mt-2">{test.title}</h3>
                <div className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                  <span>{test.total_questions} questions</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {test.duration_minutes} min
                  </span>
                </div>
              </div>
              <button
                onClick={() => setActiveQuiz(test)}
                className="mt-4 w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-indigo-700"
              >
                <Play className="w-3.5 h-3.5" /> Take Weekly Test
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
