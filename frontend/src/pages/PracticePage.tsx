import React, { useEffect, useState } from "react";
import { CheckSquare, Loader2, Play, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import AiModeBanner from "../components/AiModeBanner";
import PageHeader from "../components/PageHeader";
import QuizRunner from "../components/QuizRunner";
import type { Quiz, QuizResultDetail, Subject, SyllabusTopic } from "../types";

export default function PracticePage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<SyllabusTopic[]>([]);
  const [recentQuizzes, setRecentQuizzes] = useState<Quiz[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [quizType, setQuizType] = useState<"daily_practice" | "topic_test">("daily_practice");
  const [questionCount, setQuestionCount] = useState(6);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [selectedTypes, setSelectedTypes] = useState<string[]>(["mcq", "multi_select", "true_false", "short_answer"]);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const load = async () => {
    const [sList, tList, qList] = await Promise.all([
      apiRequest<Subject[]>("/api/subjects"),
      apiRequest<SyllabusTopic[]>("/api/syllabus/topics"),
      apiRequest<Quiz[]>("/api/quizzes"),
    ]);
    setSubjects(sList);
    setTopics(tList);
    setRecentQuizzes(qList.filter((q) => q.quiz_type !== "weekly_test"));
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const filteredTopics = subjectId ? topics.filter((t) => t.subject_id === subjectId) : topics;

  const toggleType = (type: string) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? (prev.length > 1 ? prev.filter((x) => x !== type) : prev) : [...prev, type]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const quiz = await apiRequest<Quiz>("/api/quizzes/generate", {
        method: "POST",
        body: JSON.stringify({
          subject_id: subjectId || null,
          topic_id: topicId || null,
          quiz_type: quizType,
          question_count: questionCount,
          duration_minutes: durationMinutes,
          question_types: selectedTypes,
        }),
      });
      setActiveQuiz(quiz);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate quiz.");
    } finally {
      setGenerating(false);
    }
  };

  if (activeQuiz) {
    return (
      <QuizRunner
        quiz={activeQuiz}
        onCancel={() => setActiveQuiz(null)}
        onCompleted={(result: QuizResultDetail) => navigate(`/results/${result.id}`)}
      />
    );
  }

  return (
    <div>
      <AiModeBanner />

      <PageHeader
        eyebrow="Practice Studio"
        title="Daily Practice & Topic Quizzes"
        subtitle="Build timed quizzes from your analyzed syllabus topics and uploaded study notes."
      />

      {error && (
        <div className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleGenerate}
        className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 mb-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Mode</label>
            <select
              value={quizType}
              onChange={(e) => setQuizType(e.target.value as "daily_practice" | "topic_test")}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            >
              <option value="daily_practice">Daily Practice</option>
              <option value="topic_test">Topic-Wise Test</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Subject</label>
            <select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setTopicId("");
              }}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Topic (optional)</label>
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            >
              <option value="">All Analyzed Topics</option>
              {filteredTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Questions</label>
              <input
                type="number"
                min={2}
                max={30}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Minutes</label>
              <input
                type="number"
                min={5}
                max={120}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "mcq", label: "MCQ" },
              { id: "multi_select", label: "Multiple Answer" },
              { id: "true_false", label: "True / False" },
              { id: "short_answer", label: "Short Answer" },
            ].map((qt) => (
              <button
                key={qt.id}
                type="button"
                onClick={() => toggleType(qt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  selectedTypes.includes(qt.id)
                    ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100"
                    : "border-zinc-200 dark:border-zinc-700 text-zinc-500"
                }`}
              >
                {qt.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={generating}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-700 disabled:opacity-60"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{generating ? "Generating..." : "Start Practice Quiz"}</span>
          </button>
        </div>
      </form>

      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5">
        <h2 className="font-bold text-sm mb-4 flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-zinc-500" />
          Generated Quizzes
        </h2>
        {recentQuizzes.length === 0 ? (
          <p className="text-xs text-zinc-500">No practice quizzes generated yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentQuizzes.map((q) => (
              <div
                key={q.id}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase text-blue-600">
                    {q.quiz_type.replace("_", " ")}
                  </div>
                  <div className="font-semibold text-sm mt-1">{q.title}</div>
                  <div className="text-xs text-zinc-500 mt-1 tabular">
                    {q.total_questions} Qs · {q.duration_minutes}m
                  </div>
                </div>
                <button
                  onClick={() => setActiveQuiz(q)}
                  className="mt-3 w-full py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold flex items-center justify-center gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Play className="w-3 h-3" /> Attempt
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
