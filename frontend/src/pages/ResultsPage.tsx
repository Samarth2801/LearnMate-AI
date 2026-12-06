import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Loader2, Trophy, XCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import PageHeader from "../components/PageHeader";
import type { QuizAttempt, QuizResultDetail } from "../types";

export default function ResultsPage() {
  const { attemptId } = useParams();
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [detail, setDetail] = useState<QuizResultDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const list = await apiRequest<QuizAttempt[]>("/api/quizzes/attempts");
        setAttempts(list);
        const targetId = attemptId || list[0]?.id;
        if (targetId) {
          const det = await apiRequest<QuizResultDetail>(`/api/quizzes/attempts/${targetId}`);
          setDetail(det);
        } else {
          setDetail(null);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [attemptId]);

  if (loading) {
    return (
      <div className="py-16 flex justify-center text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Evaluation"
        title="Quiz Results & History"
        subtitle="Detailed answer breakdowns, explanations, and past quiz attempts."
      />

      {attempts.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center">
          <Trophy className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
          <p className="text-xs text-zinc-500 mb-4">No completed quizzes yet.</p>
          <Link
            to="/practice"
            className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold"
          >
            Take Practice Quiz
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-1.5 h-fit">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 px-2 pb-1">
              Attempts ({attempts.length})
            </div>
            {attempts.map((a) => (
              <Link
                key={a.id}
                to={`/results/${a.id}`}
                className={`block rounded-lg p-3 border text-xs transition-colors ${
                  detail?.id === a.id
                    ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30"
                    : "border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                }`}
              >
                <div className="font-semibold truncate">{a.quiz_title}</div>
                <div className="flex justify-between text-zinc-500 mt-1 tabular font-mono text-[11px]">
                  <span>
                    {a.score}/{a.max_score} ({a.accuracy_percent}%)
                  </span>
                  <span>{a.completed_at ? new Date(a.completed_at).toLocaleDateString() : ""}</span>
                </div>
              </Link>
            ))}
          </div>

          {detail && (
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-xl bg-zinc-900 dark:bg-zinc-900 border border-zinc-800 text-white p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-mono text-[10px] uppercase text-zinc-400">{detail.quiz_type}</div>
                  <h2 className="text-lg font-bold mt-0.5">{detail.quiz_title}</h2>
                </div>
                <div className="flex items-center gap-6 tabular">
                  <div>
                    <div className="text-2xl font-bold">{detail.accuracy_percent}%</div>
                    <div className="text-xs text-zinc-400">
                      {detail.score}/{detail.max_score} pts
                    </div>
                  </div>
                  <div className="font-mono text-xs text-zinc-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {Math.round(detail.time_spent_seconds / 60)}m{" "}
                    {detail.time_spent_seconds % 60}s
                  </div>
                </div>
              </div>

              {detail.answers.map((ans, idx) => (
                <div
                  key={ans.question_id}
                  className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-sm">
                      Q{idx + 1}. {ans.question_text}
                    </div>
                    {ans.is_correct ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                  </div>
                  <div className="mt-3 grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-[#FAF9F6] dark:bg-zinc-800/70 p-3 border border-zinc-200/70 dark:border-zinc-700/50">
                      <span className="font-semibold text-zinc-500 block mb-1">Your Answer</span>
                      <span>
                        {Array.isArray(ans.selected_answer)
                          ? ans.selected_answer.join(", ")
                          : String(ans.selected_answer || "—")}
                      </span>
                    </div>
                    <div className="rounded-lg bg-emerald-50/60 dark:bg-emerald-950/25 p-3 border border-emerald-200/60 dark:border-emerald-900/50">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300 block mb-1">
                        Correct Answer
                      </span>
                      <span>
                        {Array.isArray(ans.correct_answer)
                          ? ans.correct_answer.join(", ")
                          : String(ans.correct_answer)}
                      </span>
                    </div>
                  </div>
                  {ans.explanation && (
                    <div className="mt-3 text-xs text-zinc-600 dark:text-zinc-300 bg-[#F4F3EF] dark:bg-zinc-800/50 rounded-lg p-3">
                      <strong>Explanation:</strong> {ans.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
