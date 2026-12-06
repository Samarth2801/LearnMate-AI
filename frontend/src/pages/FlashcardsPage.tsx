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
        eyebrow="Active Recall"
        title="Flashcards"
        subtitle="Auto-generated from your uploaded notes and scheduled via SM-2 spaced repetition."
        action={
          <>
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Card
            </button>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-1.5"
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Generate from Notes</span>
            </button>
          </>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs"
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
              className="accent-blue-600"
            />
            <span>Due only</span>
          </label>
        </div>

        {cards.length > 0 && (
          <button
            onClick={() => {
              setStudyMode((v) => !v);
              setStudyIndex(0);
              setFlipped(false);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            {studyMode ? "Grid View" : `Study Mode (${cards.length})`}
          </button>
        )}
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 mb-6 space-y-3"
        >
          <div className="font-bold text-sm">New Flashcard</div>
          <input
            required
            value={front}
            onChange={(e) => setFront(e.target.value)}
            placeholder="Front (Question / Concept)"
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
          />
          <textarea
            required
            rows={2}
            value={back}
            onChange={(e) => setBack(e.target.value)}
            placeholder="Back (Answer)"
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold"
          >
            Save Card
          </button>
        </form>
      )}

      {cards.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-12 text-center">
          <Layers className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
          <p className="text-xs text-zinc-500">
            No flashcards yet. Click <strong>Generate from Notes</strong> or create one manually.
          </p>
        </div>
      ) : studyMode && activeCard ? (
        <div className="max-w-xl mx-auto">
          <div className="text-center font-mono text-xs text-zinc-400 mb-3 tabular">
            Card {studyIndex + 1} / {cards.length} · Interval {activeCard.interval_days}d · Reviewed{" "}
            {activeCard.review_count}x
          </div>

          <div className="perspective-1000">
            <div
              onClick={() => setFlipped((f) => !f)}
              className={`relative cursor-pointer min-h-[260px] transition-transform duration-500 transform-style-3d ${
                flipped ? "rotate-y-180" : ""
              }`}
            >
              <div className="absolute inset-0 backface-hidden rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 flex flex-col items-center justify-center text-center shadow-sm">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 mb-3 flex items-center gap-1">
                  <RotateCw className="w-3 h-3" /> Front · Click to flip
                </div>
                <p className="text-base sm:text-lg font-semibold leading-relaxed">{activeCard.front_question}</p>
              </div>
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-[#F4F3EF] dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 p-8 flex flex-col items-center justify-center text-center shadow-sm">
                <div className="font-mono text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3">
                  Answer
                </div>
                <p className="text-sm sm:text-base font-medium leading-relaxed">{activeCard.back_answer}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <button
              onClick={() => rateCard(activeCard, "difficult")}
              className="py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold text-xs border border-rose-200 dark:border-rose-800"
            >
              Difficult (1d)
            </button>
            <button
              onClick={() => rateCard(activeCard, "medium")}
              className="py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold text-xs border border-amber-200 dark:border-amber-800"
            >
              Medium
            </button>
            <button
              onClick={() => rateCard(activeCard, "easy")}
              className="py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold text-xs border border-emerald-200 dark:border-emerald-800"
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
              className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono px-1.5 py-0.5 rounded bg-[#F4F3EF] dark:bg-zinc-800 text-[10px] font-bold uppercase">
                    {c.difficulty_rating}
                  </span>
                  <button
                    onClick={() => deleteCard(c.id)}
                    className="text-zinc-400 hover:text-rose-600"
                    title="Delete card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="font-semibold text-sm">{c.front_question}</div>
                <div className="text-xs text-zinc-500 mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  {c.back_answer}
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between font-mono text-[10px] text-zinc-400 tabular">
                <span>Reviewed {c.review_count}x</span>
                <span>Due {new Date(c.next_review_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
