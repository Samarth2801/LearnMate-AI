import React, { useEffect, useState } from "react";
import { CalendarCheck, Clock, Loader2, Play, Sparkles } from "lucide-react";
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
          question_count: 10,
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
        eyebrow="Weekly Checkpoint"
        title="Weekly Tests"
        subtitle="Comprehensive assessments from topics studied over the past 7 days via APScheduler or manual generation."
      />

      {scheduler && (
        <div className="mb-6 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CalendarCheck className="w-4 h-4 text-blue-600 mt-0.5" />
            <div>
              <div className="font-bold text-sm">
                Weekly Scheduler:{" "}
                <span className={scheduler.running ? "text-emerald-600" : "text-amber-600"}>
                  {scheduler.running ? "Active" : "Disabled"}
                </span>
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">
                {scheduler.user_weekly_test_enabled
                  ? `Runs every ${DAYS[scheduler.user_weekly_test_day] ?? "Sunday"} at ${scheduler.user_weekly_test_hour}:00 UTC.`
                  : "Auto-generation paused in Settings."}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs"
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
              className="w-16 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs tabular"
              title="Duration in minutes"
            />
            <button
              onClick={handleManualGenerate}
              disabled={generating}
              className="px-4 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-1.5"
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Generate Weekly Test</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tests.length === 0 ? (
          <div className="col-span-full rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center text-xs text-zinc-500">
            No weekly tests yet. Click <strong>Generate Weekly Test</strong> above once your syllabus has topics.
          </div>
        ) : (
          tests.map((test) => (
            <div
              key={test.id}
              className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {test.is_scheduled ? "Scheduled" : "Manual"}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {new Date(test.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-bold text-sm mt-2.5">{test.title}</h3>
                <div className="text-xs text-zinc-500 mt-1 flex items-center gap-3 tabular">
                  <span>{test.total_questions} Qs</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {test.duration_minutes}m
                  </span>
                </div>
              </div>
              <button
                onClick={() => setActiveQuiz(test)}
                className="mt-4 w-full py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90"
              >
                <Play className="w-3.5 h-3.5" /> Start Test
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
