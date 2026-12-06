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
        eyebrow="Revision"
        title="Flashcards & Spaced Repetition"
        subtitle="Auto-generated from your notes with SM-2 Easy / Medium / Difficult scheduling."
        action={
          <>
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="px-4 py-2 rounded-full border border-violet-300 text-violet-700 dark:text-violet-300 text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Card
            </button>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="px-4 py-2 rounded-full purple-btn text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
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

      <div className="rounded-2xl bg-[#F7F5FD] dark:bg-violet-950/20 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          >
            <option value="">All Courses</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={dueOnly}
              onChange={(e) => setDueOnly(e.target.checked)}
              className="accent-violet-600"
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
            className="px-4 py-2 rounded-full purple-btn text-white text-xs font-bold shadow-sm"
          >
            {studyMode ? "Grid View" : `Study Mode (${cards.length})`}
          </button>
        )}
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float mb-6 space-y-3">
          <div className="font-bold text-sm">New Flashcard</div>
          <input
            required
            value={front}
            onChange={(e) => setFront(e.target.value)}
            placeholder="Front (Question / Concept)"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
          />
          <textarea
            required
            rows={2}
            value={back}
            onChange={(e) => setBack(e.target.value)}
            placeholder="Back (Answer)"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
          />
          <button type="submit" className="px-5 py-2 rounded-full purple-btn text-white text-xs font-bold">
            Save Card
          </button>
        </form>
      )}

      {cards.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-12 card-float text-center">
          <Layers className="w-9 h-9 text-violet-500 mx-auto mb-3" />
          <p className="text-xs text-slate-400">
            No flashcards yet. Click <strong>Generate from Notes</strong> or add one manually.
          </p>
        </div>
      ) : studyMode && activeCard ? (
        <div className="max-w-xl mx-auto">
          <div className="text-center font-mono text-xs text-slate-400 mb-3 tabular">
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
              <div className="absolute inset-0 backface-hidden rounded-3xl bg-white dark:bg-slate-900 border-2 border-violet-200 dark:border-violet-800 p-8 flex flex-col items-center justify-center text-center card-float">
                <div className="font-mono text-[10px] uppercase tracking-wider text-violet-600 mb-3 flex items-center gap-1 font-bold">
                  <RotateCw className="w-3 h-3" /> Front · Click to flip
                </div>
                <p className="text-base sm:text-lg font-bold leading-relaxed">{activeCard.front_question}</p>
              </div>
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl purple-gradient text-white p-8 flex flex-col items-center justify-center text-center shadow-xl">
                <div className="font-mono text-[10px] uppercase tracking-wider text-white/75 mb-3 font-bold">Answer</div>
                <p className="text-sm sm:text-base font-medium leading-relaxed">{activeCard.back_answer}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <button
              onClick={() => rateCard(activeCard, "difficult")}
              className="py-2.5 rounded-full bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200"
            >
              Difficult (1d)
            </button>
            <button
              onClick={() => rateCard(activeCard, "medium")}
              className="py-2.5 rounded-full bg-amber-50 text-amber-700 font-bold text-xs border border-amber-200"
            >
              Medium
            </button>
            <button
              onClick={() => rateCard(activeCard, "easy")}
              className="py-2.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200"
            >
              Easy (Boost)
            </button>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => (
            <div key={c.id} className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#5B21B6] text-[10px] font-bold uppercase">
                    {c.difficulty_rating}
                  </span>
                  <button onClick={() => deleteCard(c.id)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="font-bold text-sm">{c.front_question}</div>
                <div className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {c.back_answer}
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 tabular">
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
