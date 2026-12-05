import React, { useEffect, useState } from "react";
import { Layers, Loader2, Plus, RotateCw, Sparkles, Trash2 } from "lucide-react";
import { apiRequest } from "../api/client";
import PageHeader from "../components/PageHeader";
import type { Flashcard, Subject } from "../types";

export default function FlashcardsPage() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [studyIndex, setStudyIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [studyMode, setStudyMode] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const params = new URLSearchParams();
    if (subjectId) params.set("subject_id", subjectId);
    if (dueOnly) params.set("due_only", "true");
    const [cList, sList] = await Promise.all([
      apiRequest<Flashcard[]>(`/api/flashcards?${params.toString()}`),
      apiRequest<Subject[]>("/api/subjects"),
    ]);
    setCards(cList);
    setSubjects(sList);
  };

  useEffect(() => {
    load().catch(() => {});
  }, [subjectId, dueOnly]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      await apiRequest<Flashcard[]>("/api/flashcards/generate", {
        method: "POST",
        body: JSON.stringify({ subject_id: subjectId || null, count: 8 }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate flashcards.");
    } finally {
      setGenerating(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/api/flashcards", {
      method: "POST",
      body: JSON.stringify({ subject_id: subjectId || null, front_question: front, back_answer: back }),
    });
    setFront("");
    setBack("");
    setShowAdd(false);
    await load();
  };

  const rateCard = async (card: Flashcard, rating: "easy" | "medium" | "difficult") => {
    const updated = await apiRequest<Flashcard>(`/api/flashcards/${card.id}/review`, {
      method: "POST",
      body: JSON.stringify({ rating }),
    });
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setFlipped(false);
    setStudyIndex((idx) => (idx + 1 < cards.length ? idx + 1 : 0));
  };

  const deleteCard = async (id: string) => {
    await apiRequest(`/api/flashcards/${id}`, { method: "DELETE" });
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const activeCard = cards[studyIndex] || cards[0];

  return (
    <div>
      <PageHeader
        title="Flashcards & Spaced Repetition"
        subtitle="Auto-generate active recall flashcards from your notes and schedule reviews using SM-2 spacing."
        action={
          <>
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> New Card
            </button>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Generate from Notes</span>
            </button>
          </>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Controls */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={dueOnly}
              onChange={(e) => setDueOnly(e.target.checked)}
              className="accent-indigo-600"
            />
            <span>Due for review only</span>
          </label>
        </div>

        {cards.length > 0 && (
          <button
            onClick={() => {
              setStudyMode((v) => !v);
              setStudyIndex(0);
              setFlipped(false);
            }}
            className="px-4 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold"
          >
            {studyMode ? "Grid View" : `Start Revision Mode (${cards.length})`}
          </button>
        )}
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 mb-6 space-y-3"
        >
          <div className="font-bold text-sm">Create Custom Flashcard</div>
          <input
            required
            value={front}
            onChange={(e) => setFront(e.target.value)}
            placeholder="Front (Question / Concept)"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <textarea
            required
            rows={2}
            value={back}
            onChange={(e) => setBack(e.target.value)}
            placeholder="Back (Answer / Explanation)"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
            Save Flashcard
          </button>
        </form>
      )}

      {cards.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center">
          <Layers className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
          <p className="text-sm text-slate-500">
            No flashcards found. Click <strong>Generate from Notes</strong> or add your own card!
          </p>
        </div>
      ) : studyMode && activeCard ? (
        <div className="max-w-xl mx-auto">
          <div className="text-center text-xs text-slate-500 mb-3">
            Card {studyIndex + 1} of {cards.length} · Interval: {activeCard.interval_days}d · Reviews:{" "}
            {activeCard.review_count}
          </div>
          <div
            onClick={() => setFlipped((f) => !f)}
            className="cursor-pointer rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-800 p-10 min-h-[260px] flex flex-col items-center justify-center text-center shadow-lg transition-all hover:border-indigo-400"
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-500 mb-3 flex items-center gap-1">
              <RotateCw className="w-3.5 h-3.5" /> {flipped ? "Answer (Back)" : "Question (Front) — Click to flip"}
            </div>
            <p className="text-base sm:text-lg font-semibold leading-relaxed">
              {flipped ? activeCard.back_answer : activeCard.front_question}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <button
              onClick={() => rateCard(activeCard, "difficult")}
              className="py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-bold text-xs border border-rose-200 dark:border-rose-800 hover:bg-rose-100"
            >
              Difficult (1d)
            </button>
            <button
              onClick={() => rateCard(activeCard, "medium")}
              className="py-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-bold text-xs border border-amber-200 dark:border-amber-800 hover:bg-amber-100"
            >
              Medium
            </button>
            <button
              onClick={() => rateCard(activeCard, "easy")}
              className="py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
            >
              Easy (Boost)
            </button>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold uppercase">
                    {c.difficulty_rating}
                  </span>
                  <button
                    onClick={() => deleteCard(c.id)}
                    className="text-slate-400 hover:text-rose-500"
                    title="Delete card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="font-bold text-sm">{c.front_question}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {c.back_answer}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span>Reviewed {c.review_count}x</span>
                <span>Next: {new Date(c.next_review_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
