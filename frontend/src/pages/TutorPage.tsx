import React, { useEffect, useState } from "react";
import { BookOpen, Loader2, MessageSquarePlus, MessageSquareText, Send, Trash2 } from "lucide-react";
import { apiRequest } from "../api/client";
import AiModeBanner from "../components/AiModeBanner";
import PageHeader from "../components/PageHeader";
import type { Subject, TutorConversation } from "../types";

const ACTION_MODES = [
  { id: "explain", label: "Explain" },
  { id: "simple", label: "Simple" },
  { id: "step_by_step", label: "Step-by-Step" },
  { id: "examples", label: "Examples" },
  { id: "summarize", label: "Summarize" },
  { id: "important_questions", label: "Exam Qs" },
];

export default function TutorPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [conversations, setConversations] = useState<TutorConversation[]>([]);
  const [activeConv, setActiveConv] = useState<TutorConversation | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [actionMode, setActionMode] = useState("explain");
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<Subject[]>("/api/subjects"),
      apiRequest<TutorConversation[]>("/api/tutor/conversations"),
    ])
      .then(([sList, cList]) => {
        setSubjects(sList);
        setConversations(cList);
        if (cList.length > 0) setActiveConv(cList[0]);
      })
      .catch(() => {});
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const updatedConv = await apiRequest<TutorConversation>("/api/tutor/ask", {
        method: "POST",
        body: JSON.stringify({
          conversation_id: activeConv?.id || null,
          subject_id: subjectId || null,
          question: question.trim(),
          language,
          action_mode: actionMode,
        }),
      });
      setActiveConv(updatedConv);
      setConversations((prev) => [updatedConv, ...prev.filter((c) => c.id !== updatedConv.id)]);
      setQuestion("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach AI Tutor.");
    } finally {
      setSending(false);
    }
  };

  const deleteConv = async (id: string) => {
    await apiRequest(`/api/tutor/conversations/${id}`, { method: "DELETE" });
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConv?.id === id) setActiveConv(null);
  };

  return (
    <div>
      <AiModeBanner />

      <PageHeader
        eyebrow="RAG Study Assistant"
        title="AI Personal Tutor"
        subtitle="Answers grounded strictly in your uploaded notes and syllabus with page citations. Supports English & हिंदी."
        action={
          <button
            onClick={() => setActiveConv(null)}
            className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" /> New Thread
          </button>
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Threads */}
        <div className="lg:col-span-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-3.5 h-[610px] flex flex-col">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 px-2 mb-2.5">
            Conversations
          </div>
          <div className="flex-1 overflow-y-auto space-y-1">
            {conversations.length === 0 ? (
              <p className="text-xs text-zinc-400 px-2">No threads yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setActiveConv(c)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                    activeConv?.id === c.id
                      ? "bg-[#F4F3EF] dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <span className="truncate">{c.title}</span>
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      deleteConv(c.id);
                    }}
                    className="text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Thread Canvas */}
        <div className="lg:col-span-9 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col h-[610px]">
          <div className="px-4 py-3 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs"
              >
                <option value="">All Materials</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-0.5 bg-[#FAF9F6] dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    language === "en" ? "bg-white dark:bg-zinc-900 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-500"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("hi")}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    language === "hi" ? "bg-white dark:bg-zinc-900 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-500"
                  }`}
                >
                  हिंदी
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {ACTION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActionMode(m.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    actionMode === m.id
                      ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                      : "bg-[#F4F3EF] dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {!activeConv || activeConv.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                <MessageSquareText className="w-8 h-8 text-zinc-400 mb-3" />
                <h3 className="font-bold text-sm">Ask anything from your uploaded materials</h3>
                <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                  Answers retrieve matching chunks from your PDFs, slides, and notes with page references—and clearly
                  tell you if a topic isn&apos;t in your materials.
                </p>
              </div>
            ) : (
              activeConv.messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                        : "bg-[#F4F3EF] dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-100 border border-zinc-200/70 dark:border-zinc-700/60"
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    {msg.role === "assistant" && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-zinc-200 dark:border-zinc-700 space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                          <BookOpen className="w-3 h-3" /> Sources
                        </div>
                        {msg.citations.map((c, idx) => (
                          <div key={idx} className="text-[11px] text-zinc-600 dark:text-zinc-300">
                            <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                              [{c.filename}
                              {c.page_number ? ` · p.${c.page_number}` : ""}]
                            </span>{" "}
                            {c.excerpt.slice(0, 120)}...
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {error && <div className="px-5 py-2 text-xs text-rose-600">{error}</div>}

          <form onSubmit={handleSend} className="p-3.5 border-t border-zinc-200/80 dark:border-zinc-800 flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                language === "hi"
                  ? "अपने नोट्स से कोई प्रश्न पूछें..."
                  : "Ask a question from your uploaded study materials..."
              }
              className="flex-1 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
            <button
              type="submit"
              disabled={sending || !question.trim()}
              className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-xs disabled:opacity-50 flex items-center gap-1.5"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>Ask</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
