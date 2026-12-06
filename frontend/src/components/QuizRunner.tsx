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
    <div className="space-y-4">
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 flex flex-wrap items-center justify-between gap-4 sticky top-16 z-10 shadow-sm">
        <div>
          <h2 className="font-bold text-base">{quiz.title}</h2>
          <div className="text-xs text-zinc-500 tabular">
            {quiz.total_questions} questions · {quiz.duration_minutes} min limit
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="font-mono px-3 py-1.5 rounded-lg bg-[#F4F3EF] dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold text-xs flex items-center gap-1.5 tabular">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            <span>
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </span>
          </div>
          <button
            onClick={onCancel}
            className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold"
          >
            Exit
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>Submit</span>
          </button>
        </div>
      </div>

      {error && <div className="rounded-lg bg-rose-50 text-rose-700 p-3 text-xs">{error}</div>}

      <div className="space-y-4">
        {quiz.questions.map((q, idx) => (
          <div
            key={q.id}
            className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5"
          >
            <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-2 font-mono">
              <span className="font-bold text-blue-600 dark:text-blue-400">
                Q{idx + 1} · {q.question_type.replace("_", " ").toUpperCase()}
              </span>
              <span>
                {q.difficulty} · {q.points} pt(s)
              </span>
            </div>
            <p className="font-semibold text-sm mb-3.5">{q.question_text}</p>

            {(q.question_type === "mcq" || q.question_type === "true_false") && q.options && (
              <div className="space-y-2">
                {q.options.map((opt) => (
                  <label
                    key={opt}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer text-sm transition-colors ${
                      answers[q.id] === opt
                        ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30"
                        : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === opt}
                      onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                      className="accent-blue-600"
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
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer text-sm transition-colors ${
                        selected
                          ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30"
                          : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleMulti(q.id, opt)}
                        className="accent-blue-600"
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
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
