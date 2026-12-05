import React, { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Edit2, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import AiModeBanner from "../components/AiModeBanner";
import PageHeader from "../components/PageHeader";
import type { StudyDocument, Subject, SyllabusTopic } from "../types";

export default function SyllabusAnalyzerPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [docs, setDocs] = useState<StudyDocument[]>([]);
  const [topics, setTopics] = useState<SyllabusTopic[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Edit / Add topic modal state
  const [editingTopic, setEditingTopic] = useState<SyllabusTopic | null>(null);
  const [addingNew, setAddingNew] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formUnit, setFormUnit] = useState("Unit 1");
  const [formChapter, setFormChapter] = useState("Core Concepts");
  const [formDifficulty, setFormDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [formHours, setFormHours] = useState(2);
  const [formSubtopics, setFormSubtopics] = useState("");
  const [formConcepts, setFormConcepts] = useState("");
  const [formDeps, setFormDeps] = useState("");

  const navigate = useNavigate();

  const loadAll = async (sid?: string) => {
    const [sList, dList] = await Promise.all([
      apiRequest<Subject[]>("/api/subjects"),
      apiRequest<StudyDocument[]>("/api/documents"),
    ]);
    setSubjects(sList);
    setDocs(dList);
    const activeSid = sid ?? (subjectId || sList[0]?.id || "");
    if (activeSid && !subjectId) setSubjectId(activeSid);
    if (!documentId && dList.length > 0) {
      const syl = dList.find((d) => d.doc_category === "syllabus") || dList[0];
      setDocumentId(syl.id);
    }
    const tList = await apiRequest<SyllabusTopic[]>(
      `/api/syllabus/topics${activeSid ? `?subject_id=${activeSid}` : ""}`
    );
    setTopics(tList);
  };

  useEffect(() => {
    loadAll().catch((e) => setError(e instanceof Error ? e.message : "Failed to load."));
  }, []);

  useEffect(() => {
    if (subjectId) {
      apiRequest<SyllabusTopic[]>(`/api/syllabus/topics?subject_id=${subjectId}`)
        .then(setTopics)
        .catch(() => {});
    }
  }, [subjectId]);

  const handleAnalyze = async () => {
    if (!subjectId || !documentId) {
      setError("Select both a subject and an uploaded syllabus document.");
      return;
    }
    setAnalyzing(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{ topics: SyllabusTopic[]; message: string }>("/api/syllabus/analyze", {
        method: "POST",
        body: JSON.stringify({ subject_id: subjectId, document_id: documentId, replace_existing: true }),
      });
      setTopics(res.topics);
      setStatusMsg(res.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Syllabus analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const openEdit = (t: SyllabusTopic) => {
    setAddingNew(false);
    setEditingTopic(t);
    setFormTitle(t.title);
    setFormUnit(t.unit_name);
    setFormChapter(t.chapter_name);
    setFormDifficulty(t.difficulty);
    setFormHours(t.estimated_hours);
    setFormSubtopics(t.subtopics.join(", "));
    setFormConcepts(t.important_concepts.join(", "));
    setFormDeps(t.dependencies.join(", "));
  };

  const openAdd = () => {
    setEditingTopic(null);
    setAddingNew(true);
    setFormTitle("");
    setFormUnit("Unit 1");
    setFormChapter("Custom Topic");
    setFormDifficulty("medium");
    setFormHours(2);
    setFormSubtopics("");
    setFormConcepts("");
    setFormDeps("");
  };

  const saveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      subject_id: subjectId,
      unit_name: formUnit,
      chapter_name: formChapter,
      title: formTitle,
      difficulty: formDifficulty,
      estimated_hours: formHours,
      subtopics: formSubtopics.split(",").map((s) => s.trim()).filter(Boolean),
      important_concepts: formConcepts.split(",").map((s) => s.trim()).filter(Boolean),
      dependencies: formDeps.split(",").map((s) => s.trim()).filter(Boolean),
    };
    if (editingTopic) {
      const updated = await apiRequest<SyllabusTopic>(`/api/syllabus/topics/${editingTopic.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setTopics((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setEditingTopic(null);
    } else if (addingNew) {
      const created = await apiRequest<SyllabusTopic>("/api/syllabus/topics", {
        method: "POST",
        body: JSON.stringify({ ...payload, order_index: topics.length }),
      });
      setTopics((prev) => [...prev, created]);
      setAddingNew(false);
    }
  };

  const deleteTopic = async (id: string) => {
    await apiRequest(`/api/syllabus/topics/${id}`, { method: "DELETE" });
    setTopics((prev) => prev.filter((t) => t.id !== id));
  };

  const toggleCompleted = async (t: SyllabusTopic) => {
    const updated = await apiRequest<SyllabusTopic>(`/api/syllabus/topics/${t.id}`, {
      method: "PUT",
      body: JSON.stringify({ is_completed: !t.is_completed }),
    });
    setTopics((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
  };

  return (
    <div>
      <AiModeBanner />

      <PageHeader
        title="AI Syllabus Analyzer"
        subtitle="Extract units, chapters, subtopics, dependencies, and difficulty from uploaded syllabus documents, then edit before building your roadmap."
        action={
          topics.length > 0 && (
            <button
              onClick={() => navigate("/roadmap")}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm flex items-center gap-1.5"
            >
              <span>Generate Roadmap</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )
        }
      />

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 p-3 text-xs text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Analyzer Controls */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 mb-6">
        <div className="grid md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Target Subject</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">Select subject...</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Uploaded Syllabus / Document</label>
            <select
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">Select uploaded document...</option>
              {docs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.original_filename} ({d.doc_category})
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleAnalyze}
            disabled={analyzing || !subjectId || !documentId}
            className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{analyzing ? "Analyzing..." : "Analyze Syllabus"}</span>
          </button>
        </div>
      </div>

      {/* Extracted Topics */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-base">Structured Syllabus Breakdown ({topics.length} topics)</h2>
          {subjectId && (
            <button
              onClick={openAdd}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Topic
            </button>
          )}
        </div>

        {topics.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            Select a subject and syllabus document above and click <strong>Analyze Syllabus</strong> (or add topics
            manually).
          </p>
        ) : (
          <div className="space-y-3">
            {topics.map((t, idx) => (
              <div
                key={t.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleCompleted(t)}
                    className={`mt-0.5 ${t.is_completed ? "text-emerald-500" : "text-slate-300 hover:text-indigo-500"}`}
                    title="Toggle topic completion"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">#{idx + 1}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-medium">
                        {t.unit_name}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-semibold capitalize ${
                          t.difficulty === "hard"
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                            : t.difficulty === "easy"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                        }`}
                      >
                        {t.difficulty} · {t.estimated_hours}h
                      </span>
                    </div>
                    <h3 className={`font-bold text-sm mt-1 ${t.is_completed ? "line-through text-slate-400" : ""}`}>
                      {t.title}
                    </h3>
                    {t.subtopics.length > 0 && (
                      <div className="text-xs text-slate-500 mt-1">
                        <strong>Subtopics:</strong> {t.subtopics.join(" · ")}
                      </div>
                    )}
                    {t.important_concepts.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {t.important_concepts.map((c) => (
                          <span
                            key={c}
                            className="text-[11px] px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                    {t.dependencies.length > 0 && (
                      <div className="text-[11px] text-slate-400 mt-1.5">
                        Prerequisites: {t.dependencies.join(", ")}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-start">
                  <button
                    onClick={() => openEdit(t)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteTopic(t.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {(editingTopic || addingNew) && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
            <h3 className="font-bold text-lg mb-4">{editingTopic ? "Edit Syllabus Topic" : "Add Syllabus Topic"}</h3>
            <form onSubmit={saveTopic} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Topic Title *</label>
                <input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Unit</label>
                  <input
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Chapter</label>
                  <input
                    value={formChapter}
                    onChange={(e) => setFormChapter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Difficulty</label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as "easy" | "medium" | "hard")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Estimated Hours</label>
                  <input
                    type="number"
                    min={0.5}
                    max={40}
                    step={0.5}
                    value={formHours}
                    onChange={(e) => setFormHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Subtopics (comma-separated)</label>
                <input
                  value={formSubtopics}
                  onChange={(e) => setFormSubtopics(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Important Concepts (comma-separated)</label>
                <input
                  value={formConcepts}
                  onChange={(e) => setFormConcepts(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Prerequisites / Dependencies</label>
                <input
                  value={formDeps}
                  onChange={(e) => setFormDeps(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTopic(null);
                    setAddingNew(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                >
                  Save Topic
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
