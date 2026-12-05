import React, { useEffect, useState } from "react";
import { AlertTriangle, BookOpen, Layers, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import PageHeader from "../components/PageHeader";
import QuizRunner from "../components/QuizRunner";
import type { Quiz, QuizResultDetail, WeakTopic } from "../types";

export default function WeakTopicsPage() {
  const [topics, setTopics] = useState<WeakTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [retestQuiz, setRetestQuiz] = useState<Quiz | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<WeakTopic[]>("/api/weak-topics");
      setTopics(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const startRetest = async (w: WeakTopic) => {
    setBusyId(w.topic_id);
    try {
      const quiz = await apiRequest<Quiz>("/api/quizzes/generate", {
        method: "POST",
        body: JSON.stringify({
          subject_id: w.subject_id,
          topic_id: w.topic_id,
          quiz_type: "retest",
          question_count: 5,
          duration_minutes: 10,
        }),
      });
      setRetestQuiz(quiz);
    } finally {
      setBusyId(null);
    }
  };

  const generateRevisionCards = async (w: WeakTopic) => {
    setBusyId(w.topic_id);
    try {
      await apiRequest("/api/flashcards/generate", {
        method: "POST",
        body: JSON.stringify({ subject_id: w.subject_id, topic_id: w.topic_id, count: 5 }),
      });
      navigate("/flashcards");
    } finally {
      setBusyId(null);
    }
  };

  const refreshPlan = async (w: WeakTopic) => {
    setBusyId(w.topic_id);
    try {
      await apiRequest(`/api/weak-topics/${w.topic_id}/refresh-plan`, { method: "POST" });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  if (retestQuiz) {
    return (
      <QuizRunner
        quiz={retestQuiz}
        onCancel={() => setRetestQuiz(null)}
        onCompleted={(res: QuizResultDetail) => navigate(`/results/${res.id}`)}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Weak Topic Detection & Improvement Plans"
        subtitle="Automatically identifies low-accuracy topics and repeated mistakes from your real quiz attempts."
      />

      {loading ? (
        <div className="py-16 flex justify-center text-indigo-600">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : topics.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          No topic performance data recorded yet. Complete a practice quiz or weekly test to analyze strengths and weak
          areas.
        </div>
      ) : (
        <div className="space-y-4">
          {topics.map((w) => (
            <div
              key={w.id}
              className={`rounded-2xl bg-white dark:bg-slate-900 border p-6 ${
                w.is_weak
                  ? "border-rose-200 dark:border-rose-900/60"
                  : "border-emerald-200 dark:border-emerald-900/60"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                        w.is_weak
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                          : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {w.is_weak ? "Needs Revision" : "On Track"}
                    </span>
                    <span className="text-xs text-slate-500">{w.subject_name}</span>
                  </div>
                  <h3 className="font-bold text-lg mt-1.5">{w.topic_title}</h3>
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-4">
                    <span>Accuracy: {w.accuracy_percent}%</span>
                    <span>
                      Attempts: {w.attempts_count} ({w.correct_count} right / {w.incorrect_count} wrong)
                    </span>
                    <span>Repeated Mistakes: {w.repeated_mistakes}</span>
                    <span>Time Spent: {Math.round(w.total_time_seconds / 60)} min</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => startRetest(w)}
                    disabled={busyId === w.topic_id}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Retest Topic
                  </button>
                  <button
                    onClick={() => generateRevisionCards(w)}
                    disabled={busyId === w.topic_id}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Layers className="w-3.5 h-3.5" /> Flashcards
                  </button>
                  <button
                    onClick={() => refreshPlan(w)}
                    disabled={busyId === w.topic_id}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    title="Refresh improvement plan"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {w.improvement_plan && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="font-bold text-slate-700 dark:text-slate-200 mb-1">Revision Summary</div>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {w.improvement_plan.revision_summary}
                    </p>
                    {w.improvement_plan.action_steps && w.improvement_plan.action_steps.length > 0 && (
                      <ul className="mt-2 list-disc list-inside text-slate-600 dark:text-slate-400 space-y-0.5">
                        {w.improvement_plan.action_steps.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-500" /> Recommended Notes
                    </div>
                    {w.improvement_plan.recommended_notes && w.improvement_plan.recommended_notes.length > 0 ? (
                      <div className="space-y-1.5">
                        {w.improvement_plan.recommended_notes.map((rn, idx) => (
                          <div key={idx} className="rounded-lg bg-slate-50 dark:bg-slate-800/70 p-2.5">
                            <span className="font-semibold">
                              {rn.filename} {rn.page_number ? `(Page ${rn.page_number})` : ""}
                            </span>
                            <p className="text-slate-500 mt-0.5 line-clamp-2">{rn.excerpt}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400">Upload subject notes to link exact page excerpts here.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
