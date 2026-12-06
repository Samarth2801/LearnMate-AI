import React, { useEffect, useState } from "react";
import { BookMarked, Calendar, Edit3, Loader2, Plus, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import PageHeader from "../components/PageHeader";
import type { Subject } from "../types";

const COLORS = ["#2563eb", "#059669", "#d97706", "#dc2626", "#7c3aed", "#0891b2"];

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [examDate, setExamDate] = useState("");
  const [targetHours, setTargetHours] = useState(25);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<Subject[]>("/api/subjects");
      setSubjects(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load subjects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setCode("");
    setDescription("");
    setColor(COLORS[0]);
    setExamDate("");
    setTargetHours(25);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (s: Subject) => {
    setEditing(s);
    setName(s.name);
    setCode(s.code || "");
    setDescription(s.description || "");
    setColor(s.color);
    setExamDate(s.exam_date || "");
    setTargetHours(s.target_hours);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim() || null,
        description: description.trim() || null,
        color,
        exam_date: examDate || null,
        target_hours: targetHours,
      };
      if (editing) {
        await apiRequest(`/api/subjects/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await apiRequest("/api/subjects", { method: "POST", body: JSON.stringify(payload) });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save subject.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this subject and its syllabus topics?")) return;
    await apiRequest(`/api/subjects/${id}`, { method: "DELETE" });
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Curriculum"
        title="My Subjects"
        subtitle="Manage your courses, exam dates, and topic mastery across each subject."
        action={
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New Subject
          </button>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-12 text-center bg-white dark:bg-zinc-900">
          <BookMarked className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
          <h3 className="font-bold text-base">No subjects yet</h3>
          <p className="text-xs text-zinc-500 mt-1 mb-4">Add your first course to attach syllabus files and notes.</p>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold"
          >
            + Add Subject
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((s) => (
            <div
              key={s.id}
              className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    <div>
                      <h3 className="font-bold text-sm leading-snug">{s.name}</h3>
                      {s.code && <span className="font-mono text-[11px] text-zinc-400">{s.code}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="p-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 text-zinc-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {s.description && <p className="text-xs text-zinc-500 mt-2.5 line-clamp-2">{s.description}</p>}

                <div className="mt-4">
                  <div className="flex justify-between text-[11px] mb-1 tabular">
                    <span className="text-zinc-500">
                      {s.completed_topic_count}/{s.topic_count} topics
                    </span>
                    <span className="font-semibold">{s.progress_percent}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${s.progress_percent}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500 tabular">
                <span>{s.document_count} files</span>
                {s.exam_date ? (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {s.exam_date}
                  </span>
                ) : (
                  <span>Target: {s.target_hours}h</span>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link
                  to="/materials"
                  className="text-center py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  Materials
                </Link>
                <Link
                  to="/syllabus"
                  className="text-center py-1.5 rounded-lg bg-[#F4F3EF] dark:bg-zinc-800 text-xs font-semibold hover:bg-zinc-200/70 dark:hover:bg-zinc-700"
                >
                  Syllabus
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-base">{editing ? "Edit Subject" : "New Subject"}</h2>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Subject Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Operating Systems"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Course Code</label>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="CS301"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Target Hours</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={targetHours}
                    onChange={(e) => setTargetHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Exam Date (optional)</label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key modules or goals..."
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tag Color</label>
                <div className="flex gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-6 h-6 rounded-full border-2 ${
                        color === c ? "border-zinc-900 dark:border-white scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-sm disabled:opacity-60"
              >
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Subject"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
