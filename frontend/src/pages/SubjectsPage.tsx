import React, { useEffect, useState } from "react";
import { BookOpen, Calendar, Edit3, Loader2, PlaySquare, Plus, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import { CourseCoverArtwork } from "../components/BrandMark";
import PageHeader from "../components/PageHeader";
import type { Subject } from "../types";

const COLORS = ["#7C3AED", "#2563EB", "#D97706", "#059669", "#EC4899", "#0891B2"];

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
        eyebrow="Courses"
        title="My Subjects"
        subtitle="Manage courses, exam countdown dates, materials, and completion progress."
        action={
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-full purple-btn text-white text-xs font-bold shadow-md shadow-violet-500/20 hover:opacity-95 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Course
          </button>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center text-violet-600">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-3xl bg-[#F7F5FD] dark:bg-violet-950/20 p-12 text-center">
          <BookOpen className="w-10 h-10 text-violet-500 mx-auto mb-3" />
          <h3 className="font-bold text-base">No courses added yet</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">Add your first subject to start uploading notes &amp; syllabus.</p>
          <button
            onClick={openCreate}
            className="px-5 py-2.5 rounded-full purple-btn text-white text-xs font-bold shadow-md"
          >
            + Add First Course
          </button>
        </div>
      ) : (
        <div className="rounded-3xl bg-[#F7F5FD] dark:bg-violet-950/20 p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((s, idx) => (
            <div
              key={s.id}
              className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float flex flex-col justify-between hover:-translate-y-0.5 transition-all"
            >
              <div>
                <CourseCoverArtwork variant={idx} />
                <div className="flex items-start justify-between gap-2 mt-3">
                  <div>
                    <h3 className="font-bold text-base leading-snug">{s.name}</h3>
                    {s.code && <span className="text-xs text-violet-600 font-semibold">{s.code}</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg hover:bg-violet-50 dark:hover:bg-slate-800 text-slate-400 hover:text-violet-600"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {s.description && <p className="text-xs text-slate-500 mt-2 line-clamp-2">{s.description}</p>}

                <div className="mt-3 space-y-1 text-xs text-slate-500 tabular">
                  <div className="flex items-center gap-1.5">
                    <PlaySquare className="w-3.5 h-3.5 text-violet-600" />
                    <span>{s.topic_count} Topics · {s.document_count} Materials</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-violet-600" />
                    <span>{s.exam_date ? `Exam: ${s.exam_date}` : `Target: ${s.target_hours}h`}</span>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-2 rounded-full bg-[#EDE9FE] dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full purple-btn" style={{ width: `${s.progress_percent}%` }} />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular text-right font-semibold">
                    {s.progress_percent}% complete
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link
                  to="/materials"
                  className="text-center py-1.5 rounded-full bg-[#F4F1FC] dark:bg-slate-800 text-xs font-semibold text-violet-700 dark:text-violet-300"
                >
                  Materials
                </Link>
                <Link
                  to="/syllabus"
                  className="text-center py-1.5 rounded-full purple-btn text-white text-xs font-semibold"
                >
                  Syllabus
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-6 card-float">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg">{editing ? "Edit Course" : "New Course"}</h2>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Course / Subject Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Operating Systems"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Course Code</label>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="CS301"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Exam Date (drives sidebar countdown)</label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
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
                      className={`w-7 h-7 rounded-full border-2 ${
                        color === c ? "border-slate-900 dark:border-white scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-full purple-btn text-white font-bold text-sm shadow-md"
              >
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Course"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
