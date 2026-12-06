import React, { useEffect, useState } from "react";
import { CheckCircle2, Moon, Server, Sun } from "lucide-react";
import { apiRequest } from "../api/client";
import PageHeader from "../components/PageHeader";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function SettingsPage() {
  const { user, systemStatus, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [weeklyEnabled, setWeeklyEnabled] = useState(true);
  const [weeklyDay, setWeeklyDay] = useState(6);
  const [weeklyHour, setWeeklyHour] = useState(18);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user?.profile) {
      setWeeklyEnabled(user.profile.weekly_test_enabled);
      setWeeklyDay(user.profile.weekly_test_day);
      setWeeklyHour(user.profile.weekly_test_hour);
    }
  }, [user]);

  const saveSchedule = async () => {
    setSaved(false);
    await apiRequest("/api/profile", {
      method: "PUT",
      body: JSON.stringify({
        theme,
        weekly_test_enabled: weeklyEnabled,
        weekly_test_day: weeklyDay,
        weekly_test_hour: weeklyHour,
      }),
    });
    await refreshUser();
    setSaved(true);
  };

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader eyebrow="Preferences" title="Settings & Diagnostics" subtitle="Theme, weekly test schedule, and AI provider status." />

      <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float flex items-center justify-between">
        <div>
          <h2 className="font-bold text-sm">Appearance</h2>
          <p className="text-xs text-slate-500 mt-0.5">Switch between lavender light and dark mode.</p>
        </div>
        <button
          onClick={toggleTheme}
          className="px-4 py-2 rounded-full border border-violet-300 text-violet-700 dark:text-violet-300 text-xs font-bold flex items-center gap-2 hover:bg-violet-50"
        >
          {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float space-y-4">
        <h2 className="font-bold text-sm">Weekly Assessment Schedule</h2>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={weeklyEnabled}
            onChange={(e) => setWeeklyEnabled(e.target.checked)}
            className="accent-violet-600"
          />
          <span>Automatically generate a weekly test from topics studied during the week</span>
        </label>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Day of Week (UTC)</label>
            <select
              value={weeklyDay}
              onChange={(e) => setWeeklyDay(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
            >
              {DAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Hour (UTC 0–23)</label>
            <input
              type="number"
              min={0}
              max={23}
              value={weeklyHour}
              onChange={(e) => setWeeklyHour(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          {saved ? (
            <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Preferences saved
            </span>
          ) : (
            <span />
          )}
          <button onClick={saveSchedule} className="px-5 py-2 rounded-full purple-btn text-white text-xs font-bold shadow-sm">
            Save Schedule
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 card-float space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2 text-[#5B21B6] dark:text-violet-300">
          <Server className="w-4 h-4" /> System Diagnostics
        </h2>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-[#FAF9FE] dark:bg-slate-800/60 p-3">
            <div className="text-slate-400">AI Provider</div>
            <div className="font-bold font-mono mt-0.5">
              {systemStatus?.ai_configured ? `${systemStatus.provider} (${systemStatus.model})` : "Local Extractive Mode"}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF9FE] dark:bg-slate-800/60 p-3">
            <div className="text-slate-400">Google OAuth</div>
            <div className="font-bold font-mono mt-0.5">
              {systemStatus?.google_oauth_configured ? "Configured" : "Unconfigured (GOOGLE_CLIENT_ID)"}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF9FE] dark:bg-slate-800/60 p-3">
            <div className="text-slate-400">Image OCR</div>
            <div className="font-bold font-mono mt-0.5">
              {systemStatus?.ocr_available ? "Available" : "Needs Vision key or TESSERACT_CMD"}
            </div>
          </div>
          <div className="rounded-xl bg-[#FAF9FE] dark:bg-slate-800/60 p-3">
            <div className="text-slate-400">Storage</div>
            <div className="font-bold font-mono mt-0.5">
              {systemStatus?.supabase_storage_configured ? "Supabase Storage" : "Local Disk (./uploads)"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
