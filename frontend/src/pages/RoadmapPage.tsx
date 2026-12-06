import React, { useEffect, useMemo, useState } from "react";
import { Calendar as CalendarIcon, CheckCircle2, Circle, Clock, List, Loader2, Sparkles } from "lucide-react";
import { apiRequest } from "../api/client";
import AiModeBanner from "../components/AiModeBanner";
import PageHeader from "../components/PageHeader";
import type { LearningRoadmap, StudyTask, Subject } from "../types";

export default function RoadmapPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [roadmaps, setRoadmaps] = useState<LearningRoadmap[]>([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [dailyHours, setDailyHours] = useState(2.5);
  const [examDate, setExamDate] = useState("");
  const [knowledgeLevel, setKnowledgeLevel] = useState("intermediate");
  const [viewMode, setViewMode] = useState<"timeline" | "calendar">("timeline");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({});

  const load = async () => {
    const [sList, rList] = await Promise.all([
      apiRequest<Subject[]>("/api/subjects"),
      apiRequest<LearningRoadmap[]>("/api/roadmaps"),
    ]);
    setSubjects(sList);
    setRoadmaps(rList);
  };

  useEffect(() => {
    load().catch((e) => setError(e instanceof Error ? e.message : "Failed to load roadmaps."));
  }, []);

  const activeRoadmap = roadmaps[0] || null;

  const groupedByDate = useMemo(() => {
    if (!activeRoadmap) return [];
    const map: Record<string, StudyTask[]> = {};
    for (const t of activeRoadmap.tasks) {
      map[t.scheduled_date] = map[t.scheduled_date] || [];
      map[t.scheduled_date].push(t);
    }
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [activeRoadmap]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const rm = await apiRequest<LearningRoadmap>("/api/roadmaps/generate", {
        method: "POST",
        body: JSON.stringify({
          subject_id: selectedSubject || null,
          daily_hours: dailyHours,
          exam_date: examDate || null,
          knowledge_level: knowledgeLevel,
        }),
      });
      setRoadmaps((prev) => [rm, ...prev.filter((r) => r.id !== rm.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate roadmap.");
    } finally {
      setGenerating(false);
    }
  };

  const toggleTask = async (task: StudyTask) => {
    const nextStatus = task.status === "completed" ? "pending" : "completed";
    const updated = await apiRequest<StudyTask>(`/api/roadmaps/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    setRoadmaps((prev) =>
      prev.map((rm) =>
        rm.id === task.roadmap_id
          ? { ...rm, tasks: rm.tasks.map((x) => (x.id === updated.id ? updated : x)) }
          : rm
      )
    );
  };

  const rescheduleTask = async (task: StudyTask) => {
    const targetDate = rescheduleDates[task.id];
    if (!targetDate) return;
    const updated = await apiRequest<StudyTask>(`/api/roadmaps/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ scheduled_date: targetDate }),
    });
    setRoadmaps((prev) =>
      prev.map((rm) =>
        rm.id === task.roadmap_id
          ? { ...rm, tasks: rm.tasks.map((x) => (x.id === updated.id ? updated : x)) }
          : rm
      )
    );
  };

  const completedCount = activeRoadmap?.tasks.filter((t) => t.status === "completed").length ?? 0;
  const totalCount = activeRoadmap?.tasks.length ?? 0;

  return (
    <div>
      <AiModeBanner />

      <PageHeader
        eyebrow="Schedule"
        title="Personalized Learning Roadmap"
        subtitle="Day-wise study schedule built from your syllabus topics, dependencies, and exam date."
        action={
          <div className="flex rounded-full bg-[#F4F1FC] dark:bg-slate-800 p-1">
            <button
              onClick={() => setViewMode("timeline")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                viewMode === "timeline" ? "purple-btn text-white shadow-sm" : "text-slate-500"
              }`}
            >
              <List className="w-3.5 h-3.5" /> Timeline
            </button>
            <button
              onClick={() => setViewMode("calendar")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                viewMode === "calendar" ? "purple-btn text-white shadow-sm" : "text-slate-500"
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" /> Calendar
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="rounded-3xl bg-[#F7F5FD] dark:bg-violet-950/20 p-5 mb-6">
        <form
          onSubmit={handleGenerate}
          className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Course</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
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
            <label className="block text-xs font-semibold mb-1">Daily Hours</label>
            <input
              type="number"
              min={0.5}
              max={14}
              step={0.5}
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Exam Date</label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Level</label>
            <select
              value={knowledgeLevel}
              onChange={(e) => setKnowledgeLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={generating}
            className="py-2.5 px-4 rounded-full purple-btn text-white font-bold text-xs disabled:opacity-60 flex items-center justify-center gap-1.5 shadow-md"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{generating ? "Planning..." : "Generate Plan"}</span>
          </button>
        </form>
      </div>

      {!activeRoadmap ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 p-10 card-float text-center text-xs text-slate-400">
          No roadmap yet. Analyze a syllabus first, then click <strong>Generate Plan</strong>.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-base text-[#5B21B6] dark:text-violet-300">{activeRoadmap.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{activeRoadmap.summary}</p>
            </div>
            <div className="flex items-center gap-5 text-xs tabular">
              <div className="text-right">
                <div className="font-extrabold text-base text-violet-700">
                  {completedCount}/{totalCount}
                </div>
                <div className="text-slate-400">Tasks Done</div>
              </div>
              <div className="text-right">
                <div className="font-extrabold text-base">{activeRoadmap.total_days} days</div>
                <div className="text-slate-400">{activeRoadmap.total_estimated_hours}h total</div>
              </div>
            </div>
          </div>

          {viewMode === "timeline" ? (
            <div className="space-y-4">
              {groupedByDate.map(([dateStr, tasks]) => (
                <div key={dateStr} className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-bold text-xs uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      {new Date(dateStr + "T00:00:00").toDateString()}
                    </span>
                    <span className="text-xs text-slate-400 tabular">
                      {tasks.reduce((acc, t) => acc + t.estimated_minutes, 0)} min
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {tasks.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-2xl p-4 transition-colors ${
                          t.status === "completed"
                            ? "bg-emerald-50/50 dark:bg-emerald-950/15"
                            : "bg-[#FAF9FE] dark:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <button
                              onClick={() => toggleTask(t)}
                              className={`mt-0.5 ${
                                t.status === "completed" ? "text-emerald-500" : "text-slate-300 hover:text-violet-600"
                              }`}
                            >
                              {t.status === "completed" ? (
                                <CheckCircle2 className="w-5 h-5" />
                              ) : (
                                <Circle className="w-5 h-5" />
                              )}
                            </button>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-2 py-0.5 rounded-full bg-[#EDE9FE] text-[#5B21B6] text-[10px] font-bold uppercase">
                                  {t.task_type}
                                </span>
                                <span className="text-[11px] text-slate-500 flex items-center gap-1 tabular">
                                  <Clock className="w-3 h-3" /> {t.estimated_minutes}m
                                </span>
                              </div>
                              <h3
                                className={`font-bold text-sm mt-1 ${
                                  t.status === "completed" ? "line-through text-slate-400" : ""
                                }`}
                              >
                                {t.title}
                              </h3>
                              {t.learning_objectives.length > 0 && (
                                <ul className="mt-1.5 text-xs text-slate-500 list-disc list-inside space-y-0.5">
                                  {t.learning_objectives.map((o, idx) => (
                                    <li key={idx}>{o}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>

                          {t.status !== "completed" && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <input
                                type="date"
                                value={rescheduleDates[t.id] || t.scheduled_date}
                                onChange={(e) =>
                                  setRescheduleDates((prev) => ({ ...prev, [t.id]: e.target.value }))
                                }
                                className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                              />
                              <button
                                onClick={() => rescheduleTask(t)}
                                className="px-3 py-1 rounded-full bg-[#EDE9FE] text-violet-700 hover:bg-violet-600 hover:text-white text-xs font-bold transition-colors"
                              >
                                Move
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {groupedByDate.map(([dateStr, tasks]) => (
                <div key={dateStr} className="rounded-2xl bg-white dark:bg-slate-900 p-4 card-float">
                  <div className="font-bold text-xs text-violet-600 mb-3">{dateStr}</div>
                  <div className="space-y-2">
                    {tasks.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => toggleTask(t)}
                        className={`w-full text-left p-3 rounded-xl text-xs transition-colors ${
                          t.status === "completed"
                            ? "bg-emerald-50/50 line-through text-slate-400"
                            : "bg-[#F7F5FD] dark:bg-slate-800 hover:bg-[#EDE9FE]"
                        }`}
                      >
                        <div className="font-bold">{t.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 capitalize tabular">
                          {t.task_type} · {t.estimated_minutes}m
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
