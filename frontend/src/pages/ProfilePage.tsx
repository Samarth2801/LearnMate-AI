import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { apiRequest } from "../api/client";
import PageHeader from "../components/PageHeader";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState("");
  const [educationLevel, setEducationLevel] = useState("college");
  const [institution, setInstitution] = useState("");
  const [targetExam, setTargetExam] = useState("");
  const [dailyHours, setDailyHours] = useState(2.5);
  const [knowledgeLevel, setKnowledgeLevel] = useState("intermediate");
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      if (user.profile) {
        setEducationLevel(user.profile.education_level);
        setInstitution(user.profile.institution || "");
        setTargetExam(user.profile.target_exam || "");
        setDailyHours(user.profile.daily_study_hours);
        setKnowledgeLevel(user.profile.knowledge_level);
        setPreferredLanguage(user.profile.preferred_language);
        setBio(user.profile.bio || "");
      }
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await apiRequest<User>("/api/profile", {
        method: "PUT",
        body: JSON.stringify({
          full_name: fullName,
          education_level: educationLevel,
          institution: institution || null,
          target_exam: targetExam || null,
          daily_study_hours: dailyHours,
          knowledge_level: knowledgeLevel,
          preferred_language: preferredLanguage,
          bio: bio || null,
        }),
      });
      await refreshUser();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="Account"
        title="Student Profile"
        subtitle="Manage your academic profile, daily study targets, and preferred tutor language."
      />

      <form
        onSubmit={handleSave}
        className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input
              disabled
              value={user?.email || ""}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/50 text-sm text-zinc-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Education Level</label>
            <select
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            >
              <option value="school">School Student</option>
              <option value="college">College Student</option>
              <option value="university">University Student</option>
              <option value="competitive">Competitive Exam Aspirant</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">School / University</label>
            <input
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Optional"
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Target Exam</label>
            <input
              value={targetExam}
              onChange={(e) => setTargetExam(e.target.value)}
              placeholder="e.g. Semester Finals / GATE / JEE"
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Daily Study Goal (Hours)</label>
            <input
              type="number"
              min={0.5}
              max={16}
              step={0.5}
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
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
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Preferred Tutor Language</label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
            >
              <option value="en">English</option>
              <option value="hi">Hindi (हिंदी)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Learning Goals / Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Your goals this semester..."
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-800 text-sm"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Profile updated
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold flex items-center gap-2"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Save Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
}
