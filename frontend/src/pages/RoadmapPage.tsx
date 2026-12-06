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
        title="Learning Roadmap"
        subtitle="Dependency-ordered daily study schedule calibrated to your exam date and pace."
        action={
          <div className="flex rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-0.5">
            <button
              onClick={() => setViewMode("timeline")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 ${
                viewMode === "timeline" ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900" : "text-zinc-500"
              }`}
            >
              <List className="w-3.5 h-3.5" /> Timeline
            </button>
            <button
              onClick={() => setViewMode("calendar")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 ${
                viewMode === "calendar" ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900" : "text-zinc-500"
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" /> Calendar
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleGenerate}
        className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 mb-6 grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end"
      >
        <div>
          <label className="block text-xs font-semibold mb-1">Subject Scope</label>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
          >
            <option value="">All Analyzed Subjects</option>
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
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Exam Date</label>
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Knowledge Level</label>
          <select
            value={knowledgeLevel}
            onChange={(e) => setKnowledgeLevel(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
          >
            <option value="beginner">Beginner (+time)</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced (fast)</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={generating}
          className="py-2 px-4 rounded-lg bg-blue-600 text-white font-semibold text-xs disabled:opacity-60 flex items-center justify-center gap-2 hover:bg-blue-700"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{generating ? "Planning..." : "Generate Plan"}</span>
        </button>
      </form>

      {!activeRoadmap ? (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center text-xs text-zinc-500">
          No roadmap yet. Analyze a syllabus first, then click <strong>Generate Plan</strong> above.
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-base">{activeRoadmap.title}</h2>
              <p className="text-xs text-zinc-500 mt-0.5">{activeRoadmap.summary}</p>
            </div>
            <div className="flex items-center gap-5 text-xs tabular">
              <div className="text-right">
                <div className="font-bold text-base text-blue-600">
                  {completedCount}/{totalCount}
                </div>
                <div className="text-zinc-500">Tasks done</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-base">{activeRoadmap.total_days} days</div>
                <div className="text-zinc-500">{activeRoadmap.total_estimated_hours}h total</div>
              </div>
            </div>
          </div>

          {viewMode === "timeline" ? (
            <div className="space-y-4">
              {groupedByDate.map(([dateStr, tasks]) => (
                <div
                  key={dateStr}
                  className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5"
                >
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-100 dark:border-zinc-800">
                    <span className="font-bold text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-200">
                      {new Date(dateStr + "T00:00:00").toDateString()}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-400 tabular">
                      {tasks.reduce((acc, t) => acc + t.estimated_minutes, 0)} min
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {tasks.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-lg border p-3.5 transition-colors ${
                          t.status === "completed"
                            ? "border-emerald-200/80 bg-emerald-50/40 dark:bg-emerald-950/15 dark:border-emerald-900"
                            : "border-zinc-200/80 dark:border-zinc-800"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <button
                              onClick={() => toggleTask(t)}
                              className={`mt-0.5 ${
                                t.status === "completed" ? "text-emerald-600" : "text-zinc-300 hover:text-blue-600"
                              }`}
                            >
                              {t.status === "completed" ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <Circle className="w-4 h-4" />
                              )}
                            </button>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono px-1.5 py-0.5 rounded bg-[#F4F3EF] dark:bg-zinc-800 text-[10px] font-semibold uppercase">
                                  {t.task_type}
                                </span>
                                <span className="font-mono text-[11px] text-zinc-500 flex items-center gap-1 tabular">
                                  <Clock className="w-3 h-3" /> {t.estimated_minutes}m
                                </span>
                                {t.dependencies_note && (
                                  <span className="text-[11px] text-zinc-400">{t.dependencies_note}</span>
                                )}
                              </div>
                              <h3
                                className={`font-semibold text-sm mt-1 ${
                                  t.status === "completed" ? "line-through text-zinc-400" : ""
                                }`}
                              >
                                {t.title}
                              </h3>
                              {t.learning_objectives.length > 0 && (
                                <ul className="mt-1.5 text-xs text-zinc-500 list-disc list-inside space-y-0.5">
                                  {t.learning_objectives.map((o, idx) => (
                                    <li key={idx}>{o}</li>
                                  ))}
                                </ul>
                              )}
                              {t.practice_activities.length > 0 && (
                                <div className="mt-1.5 text-[11px] text-zinc-500">
                                  <strong>Practice:</strong> {t.practice_activities.join(" · ")}
                                </div>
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
                                className="px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-xs"
                              />
                              <button
                                onClick={() => rescheduleTask(t)}
                                className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold"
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
                <div
                  key={dateStr}
                  className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4"
                >
                  <div className="font-mono font-bold text-xs text-zinc-500 mb-3">{dateStr}</div>
                  <div className="space-y-2">
                    {tasks.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => toggleTask(t)}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                          t.status === "completed"
                            ? "border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/15 line-through text-zinc-400"
                            : "border-zinc-200 dark:border-zinc-800 hover:border-blue-500"
                        }`}
                      >
                        <div className="font-semibold">{t.title}</div>
                        <div className="text-[11px] text-zinc-500 mt-0.5 capitalize tabular">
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
