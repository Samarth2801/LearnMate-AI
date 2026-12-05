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
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Settings & Integrations"
        subtitle="Customize theme, weekly test automation, and inspect external AI / storage integration status."
      />

      {/* Appearance */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-base">Appearance</h2>
          <p className="text-xs text-slate-500 mt-0.5">Switch between light neutral and dark mode.</p>
        </div>
        <button
          onClick={toggleTheme}
          className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
        </button>
      </div>

      {/* Weekly Test Scheduler */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="font-bold text-base">Weekly Comprehensive Test Schedule</h2>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={weeklyEnabled}
            onChange={(e) => setWeeklyEnabled(e.target.checked)}
            className="accent-indigo-600"
          />
          <span>Automatically generate a weekly test from topics studied during the week</span>
        </label>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Day of Week (UTC)</label>
            <select
              value={weeklyDay}
              onChange={(e) => setWeeklyDay(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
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
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Preferences saved
            </span>
          ) : (
            <span />
          )}
          <button
            onClick={saveSchedule}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            Save Schedule
          </button>
        </div>
      </div>

      {/* Integration Status */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="font-bold text-base flex items-center gap-2">
          <Server className="w-4 h-4 text-indigo-500" /> Environment &amp; AI Provider Diagnostics
        </h2>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-slate-500">AI Generation Mode</div>
            <div className="font-bold mt-0.5">
              {systemStatus?.ai_configured ? `${systemStatus.provider} (${systemStatus.model})` : "Local Extractive Mode"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-slate-500">Google OAuth Login</div>
            <div className="font-bold mt-0.5">
              {systemStatus?.google_oauth_configured ? "Configured" : "Not configured (GOOGLE_CLIENT_ID)"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-slate-500">Image OCR (JPG/PNG)</div>
            <div className="font-bold mt-0.5">
              {systemStatus?.ocr_available ? "Available" : "Needs Vision API key or TESSERACT_CMD"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-slate-500">File Storage Backend</div>
            <div className="font-bold mt-0.5">
              {systemStatus?.supabase_storage_configured ? "Supabase Storage" : "Local Disk (./uploads)"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
