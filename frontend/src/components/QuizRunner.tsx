import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import { apiRequest } from "../api/client";
import type { Quiz, QuizResultDetail } from "../types";

interface Props {
  quiz: Quiz;
  onCompleted: (result: QuizResultDetail) => void;
  onCancel: () => void;
}

export default function QuizRunner({ quiz, onCompleted, onCancel }: Props) {
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalLimit = quiz.duration_minutes * 60;

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [quiz.id]);

  const remaining = Math.max(0, totalLimit - elapsedSeconds);
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  const toggleMulti = (qid: string, opt: string) => {
    const prev = Array.isArray(answers[qid]) ? (answers[qid] as string[]) : [];
    const next = prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt];
    setAnswers((p) => ({ ...p, [qid]: next }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        time_spent_seconds: Math.max(elapsedSeconds, 5),
        answers: quiz.questions.map((q) => ({
          question_id: q.id,
          selected_answer: answers[q.id] ?? "",
          time_spent_seconds: Math.max(5, Math.round(elapsedSeconds / Math.max(quiz.questions.length, 1))),
        })),
      };
      const result = await apiRequest<QuizResultDetail>(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      onCompleted(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit quiz.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4 sticky top-20 z-10 shadow-sm">
        <div>
          <h2 className="font-bold text-lg">{quiz.title}</h2>
          <div className="text-xs text-slate-500">
            {quiz.total_questions} questions · {quiz.duration_minutes} min limit
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold text-sm flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </span>
          </div>
          <button
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            Exit
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>Submit Quiz</span>
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl bg-rose-50 text-rose-700 p-3 text-xs">{error}</div>}

      <div className="space-y-4">
        {quiz.questions.map((q, idx) => (
          <div
            key={q.id}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span className="font-bold text-indigo-600">
                Question {idx + 1} · {q.question_type.replace("_", " ").toUpperCase()}
              </span>
              <span>
                {q.difficulty} · {q.points} pt(s)
              </span>
            </div>
            <p className="font-semibold text-sm mb-4">{q.question_text}</p>

            {(q.question_type === "mcq" || q.question_type === "true_false") && q.options && (
              <div className="space-y-2">
                {q.options.map((opt) => (
                  <label
                    key={opt}
                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-sm transition-all ${
                      answers[q.id] === opt
                        ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === opt}
                      onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                      className="accent-indigo-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.question_type === "multi_select" && q.options && (
              <div className="space-y-2">
                {q.options.map((opt) => {
                  const selected = Array.isArray(answers[q.id]) && (answers[q.id] as string[]).includes(opt);
                  return (
                    <label
                      key={opt}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-sm transition-all ${
                        selected
                          ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleMulti(q.id, opt)}
                        className="accent-indigo-600"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {q.question_type === "short_answer" && (
              <textarea
                rows={3}
                value={(answers[q.id] as string) || ""}
                onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                placeholder="Write a concise answer mentioning the key concepts..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
