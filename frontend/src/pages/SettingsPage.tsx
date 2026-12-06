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
      <PageHeader
        eyebrow="Preferences"
        title="Settings & Integrations"
        subtitle="Appearance, weekly test schedule, and live AI / storage diagnostics."
      />

      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-sm">Appearance</h2>
          <p className="text-xs text-zinc-500 mt-0.5">Warm paper light mode or obsidian dark mode.</p>
        </div>
        <button
          onClick={toggleTheme}
          className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold flex items-center gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
        </button>
      </div>

      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
        <h2 className="font-bold text-sm">Weekly Assessment Schedule</h2>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={weeklyEnabled}
            onChange={(e) => setWeeklyEnabled(e.target.checked)}
            className="accent-blue-600"
          />
          <span>Automatically generate a weekly test from topics studied during the week</span>
        </label>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Day of Week (UTC)</label>
            <select
              value={weeklyDay}
              onChange={(e) => setWeeklyDay(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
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
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          {saved ? (
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Preferences saved
            </span>
          ) : (
            <span />
          )}
          <button
            onClick={saveSchedule}
            className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold"
          >
            Save Schedule
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <Server className="w-4 h-4 text-zinc-500" /> System Diagnostics
        </h2>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg bg-[#FAF9F6] dark:bg-zinc-800/60 p-3 border border-zinc-200/70 dark:border-zinc-700/50">
            <div className="text-zinc-500">AI Provider</div>
            <div className="font-semibold font-mono mt-0.5">
              {systemStatus?.ai_configured ? `${systemStatus.provider} (${systemStatus.model})` : "Local Extractive Mode"}
            </div>
          </div>
          <div className="rounded-lg bg-[#FAF9F6] dark:bg-zinc-800/60 p-3 border border-zinc-200/70 dark:border-zinc-700/50">
            <div className="text-zinc-500">Google OAuth</div>
            <div className="font-semibold font-mono mt-0.5">
              {systemStatus?.google_oauth_configured ? "Configured" : "Unconfigured (GOOGLE_CLIENT_ID)"}
            </div>
          </div>
          <div className="rounded-lg bg-[#FAF9F6] dark:bg-zinc-800/60 p-3 border border-zinc-200/70 dark:border-zinc-700/50">
            <div className="text-zinc-500">Image OCR</div>
            <div className="font-semibold font-mono mt-0.5">
              {systemStatus?.ocr_available ? "Available" : "Needs Vision key or TESSERACT_CMD"}
            </div>
          </div>
          <div className="rounded-lg bg-[#FAF9F6] dark:bg-zinc-800/60 p-3 border border-zinc-200/70 dark:border-zinc-700/50">
            <div className="text-zinc-500">Storage</div>
            <div className="font-semibold font-mono mt-0.5">
              {systemStatus?.supabase_storage_configured ? "Supabase Storage" : "Local Disk (./uploads)"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
