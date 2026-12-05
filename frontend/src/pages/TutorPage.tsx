import React, { useEffect, useState } from "react";
import { BookOpen, Bot, Loader2, MessageSquarePlus, Send, Trash2 } from "lucide-react";
import { apiRequest } from "../api/client";
import AiModeBanner from "../components/AiModeBanner";
import PageHeader from "../components/PageHeader";
import type { Subject, TutorConversation } from "../types";

const ACTION_MODES = [
  { id: "explain", label: "Explain" },
  { id: "simple", label: "Simple Language" },
  { id: "step_by_step", label: "Step-by-Step" },
  { id: "examples", label: "Examples" },
  { id: "summarize", label: "Summarize" },
  { id: "important_questions", label: "Important Qs" },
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
        title="AI Personal Tutor"
        subtitle="Grounded in your uploaded notes and syllabus with document & page citations. Supports English & Hindi."
        action={
          <button
            onClick={() => setActiveConv(null)}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold flex items-center gap-1.5"
          >
            <MessageSquarePlus className="w-4 h-4 text-indigo-500" /> New Chat
          </button>
        }
      />

      <div className="grid lg:grid-cols-4 gap-5">
        {/* Conversation History */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 h-[620px] flex flex-col">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Past Study Chats
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5">
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-400">No conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer ${
                    activeConv?.id === c.id
                      ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold"
                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                  onClick={() => setActiveConv(c)}
                >
                  <span className="truncate">{c.title}</span>
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      deleteConv(c.id);
                    }}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col h-[620px]">
          {/* Controls bar */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="">All Uploaded Materials</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    language === "en" ? "bg-indigo-600 text-white" : "text-slate-500"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("hi")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    language === "hi" ? "bg-indigo-600 text-white" : "text-slate-500"
                  }`}
                >
                  हिंदी (Hindi)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ACTION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActionMode(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    actionMode === m.id
                      ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {!activeConv || activeConv.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                <Bot className="w-10 h-10 text-indigo-500 mb-3" />
                <h3 className="font-bold text-base">Ask anything from your study materials</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Every answer searches your uploaded PDFs, slides, and notes first, cites page numbers, and refuses
                  to guess if the answer isn&apos;t in your materials.
                </p>
              </div>
            ) : (
              activeConv.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    {msg.role === "assistant" && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                          <BookOpen className="w-3 h-3" /> Sources Referenced
                        </div>
                        {msg.citations.map((c, idx) => (
                          <div key={idx} className="text-[11px] text-slate-600 dark:text-slate-300">
                            <strong>
                              {c.filename} {c.page_number ? `(Page ${c.page_number})` : ""}
                            </strong>{" "}
                            — &ldquo;{c.excerpt.slice(0, 120)}...&rdquo;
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

          {/* Input */}
          <form onSubmit={handleSend} className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2.5">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                language === "hi"
                  ? "अपने नोट्स से कोई भी प्रश्न पूछें..."
                  : "Ask a question from your syllabus or uploaded notes..."
              }
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={sending || !question.trim()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold text-sm disabled:opacity-50 flex items-center gap-1.5"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Ask</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
