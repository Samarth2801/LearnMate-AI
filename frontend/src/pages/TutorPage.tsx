import React, { useEffect, useState } from "react";
import { BookOpen, Loader2, MessageSquare, MessageSquarePlus, Send, Trash2 } from "lucide-react";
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
        eyebrow="Personal AI Tutor"
        title="Ask Your Study Materials"
        subtitle="Grounded answers with source document & page citations. Supports English and हिंदी."
        action={
          <button
            onClick={() => setActiveConv(null)}
            className="px-4 py-2 rounded-full border border-violet-300 text-violet-700 dark:text-violet-300 text-xs font-bold flex items-center gap-1.5 hover:bg-violet-50"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" /> New Chat
          </button>
        }
      />

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-3 rounded-2xl bg-[#F7F5FD] dark:bg-violet-950/20 p-4 h-[590px] flex flex-col">
          <div className="text-xs font-bold text-[#5B21B6] dark:text-violet-300 mb-3">Past Chats</div>
          <div className="flex-1 overflow-y-auto space-y-1.5">
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-400">No conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setActiveConv(c)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                    activeConv?.id === c.id
                      ? "bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 font-bold shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:bg-white/60"
                  }`}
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

        <div className="lg:col-span-9 rounded-2xl bg-white dark:bg-slate-900 card-float border border-slate-100 dark:border-slate-800 flex flex-col h-[590px]">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="">All Uploaded Materials</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="flex rounded-full p-0.5 bg-[#F4F1FC] dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    language === "en" ? "purple-btn text-white" : "text-slate-500"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("hi")}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    language === "hi" ? "purple-btn text-white" : "text-slate-500"
                  }`}
                >
                  हिंदी
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ACTION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActionMode(m.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    actionMode === m.id
                      ? "bg-[#EDE9FE] text-[#5B21B6] dark:bg-violet-950 dark:text-violet-300"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500"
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
                <div className="w-12 h-12 rounded-2xl purple-btn text-white flex items-center justify-center mb-3 shadow-md">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-sm">Ask anything from your notes &amp; syllabus</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Every answer searches your uploaded materials first, cites page numbers, and refuses to guess if not
                  found.
                </p>
              </div>
            ) : (
              activeConv.messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "purple-btn text-white shadow-sm"
                        : "bg-[#F7F5FD] dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    {msg.role === "assistant" && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-violet-200/70 dark:border-slate-700 space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1">
                          <BookOpen className="w-3 h-3" /> Sources
                        </div>
                        {msg.citations.map((c, idx) => (
                          <div key={idx} className="text-[11px] text-slate-600 dark:text-slate-300">
                            <strong className="text-violet-700 dark:text-violet-300">
                              {c.filename} {c.page_number ? `(Page ${c.page_number})` : ""}
                            </strong>{" "}
                            — {c.excerpt.slice(0, 120)}...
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

          <form onSubmit={handleSend} className="p-4 border-t border-slate-100 dark:border-slate-800 flex gap-2.5">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                language === "hi"
                  ? "अपने नोट्स से कोई भी प्रश्न पूछें..."
                  : "Ask a question from your uploaded study materials..."
              }
              className="flex-1 px-4 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              disabled={sending || !question.trim()}
              className="px-5 py-2.5 rounded-full purple-btn text-white font-bold text-xs disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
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
