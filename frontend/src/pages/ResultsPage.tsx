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
      <div className="py-16 flex justify-center text-violet-600">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader eyebrow="Evaluation" title="Quiz Results & History" subtitle="Review scores, explanations, and past attempts." />

      {attempts.length === 0 ? (
        <div className="rounded-3xl bg-[#F7F5FD] dark:bg-violet-950/20 p-12 text-center">
          <Trophy className="w-9 h-9 text-violet-500 mx-auto mb-3" />
          <p className="text-xs text-slate-500 mb-4">No completed quizzes yet.</p>
          <Link to="/practice" className="px-5 py-2.5 rounded-full purple-btn text-white text-xs font-bold shadow-md">
            Take Practice Quiz
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 rounded-2xl bg-[#F7F5FD] dark:bg-violet-950/20 p-4 space-y-2 h-fit">
            <div className="text-xs font-bold text-[#5B21B6] dark:text-violet-300 px-1 pb-1">
              Test History ({attempts.length})
            </div>
            {attempts.map((a) => (
              <Link
                key={a.id}
                to={`/results/${a.id}`}
                className={`block rounded-xl p-3 text-xs transition-all ${
                  detail?.id === a.id
                    ? "bg-white dark:bg-slate-900 shadow-sm border border-violet-300"
                    : "bg-white/60 dark:bg-slate-900/50 hover:bg-white"
                }`}
              >
                <div className="font-bold truncate">{a.quiz_title}</div>
                <div className="flex justify-between text-slate-500 mt-1 tabular font-mono text-[11px]">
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
              <div className="rounded-2xl purple-gradient text-white p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-violet-500/20">
                <div>
                  <div className="text-[10px] uppercase font-bold text-white/75">{detail.quiz_type}</div>
                  <h2 className="text-lg font-extrabold mt-0.5">{detail.quiz_title}</h2>
                </div>
                <div className="flex items-center gap-6 tabular">
                  <div>
                    <div className="text-3xl font-extrabold">{detail.accuracy_percent}%</div>
                    <div className="text-xs text-white/80">
                      {detail.score}/{detail.max_score} pts
                    </div>
                  </div>
                  <div className="font-mono text-xs text-white/85 flex items-center gap-1">
                    <Clock className="w-4 h-4" /> {Math.round(detail.time_spent_seconds / 60)}m{" "}
                    {detail.time_spent_seconds % 60}s
                  </div>
                </div>
              </div>

              {detail.answers.map((ans, idx) => (
                <div key={ans.question_id} className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-sm">
                      Q{idx + 1}. {ans.question_text}
                    </div>
                    {ans.is_correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                    )}
                  </div>
                  <div className="mt-3 grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#FAF9FE] dark:bg-slate-800/70 p-3">
                      <span className="font-semibold text-slate-400 block mb-1">Your Answer</span>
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
                    <div className="mt-3 text-xs text-slate-600 dark:text-slate-300 bg-[#F7F5FD] dark:bg-slate-800/50 rounded-xl p-3">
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
