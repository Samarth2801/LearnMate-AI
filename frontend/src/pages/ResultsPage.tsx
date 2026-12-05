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
      <div className="py-16 flex justify-center text-indigo-600">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Quiz Results & Test History"
        subtitle="Review your scores, question-by-question explanations, and improvement over time."
      />

      {attempts.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
          <Trophy className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <p className="text-sm text-slate-500 mb-4">You haven&apos;t completed any quizzes yet.</p>
          <Link to="/practice" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
            Take a Practice Quiz
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* History sidebar */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2 h-fit">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-2 pb-1">
              Test History ({attempts.length})
            </div>
            {attempts.map((a) => (
              <Link
                key={a.id}
                to={`/results/${a.id}`}
                className={`block rounded-xl p-3 border text-xs transition-all ${
                  detail?.id === a.id
                    ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                }`}
              >
                <div className="font-bold truncate">{a.quiz_title}</div>
                <div className="flex justify-between text-slate-500 mt-1">
                  <span>
                    {a.score}/{a.max_score} ({a.accuracy_percent}%)
                  </span>
                  <span>{a.completed_at ? new Date(a.completed_at).toLocaleDateString() : ""}</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Selected Attempt Review */}
          {detail && (
            <div className="lg:col-span-2 space-y-4">
              <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase font-semibold text-indigo-100">{detail.quiz_type}</div>
                  <h2 className="text-xl font-bold mt-1">{detail.quiz_title}</h2>
                </div>
                <div className="flex items-center gap-6">
                  <div>
                    <div className="text-2xl font-extrabold">{detail.accuracy_percent}%</div>
                    <div className="text-xs text-indigo-100">
                      Score: {detail.score}/{detail.max_score}
                    </div>
                  </div>
                  <div className="text-xs text-indigo-100 flex items-center gap-1">
                    <Clock className="w-4 h-4" /> {Math.round(detail.time_spent_seconds / 60)}m{" "}
                    {detail.time_spent_seconds % 60}s
                  </div>
                </div>
              </div>

              {detail.answers.map((ans, idx) => (
                <div
                  key={ans.question_id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-sm">
                      Q{idx + 1}. {ans.question_text}
                    </div>
                    {ans.is_correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                    )}
                  </div>
                  <div className="mt-3 grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                      <span className="font-semibold text-slate-500 block mb-1">Your Answer</span>
                      <span>
                        {Array.isArray(ans.selected_answer)
                          ? ans.selected_answer.join(", ")
                          : String(ans.selected_answer || "—")}
                      </span>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 p-3">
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
                    <div className="mt-3 text-xs text-slate-600 dark:text-slate-300 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl p-3">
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
