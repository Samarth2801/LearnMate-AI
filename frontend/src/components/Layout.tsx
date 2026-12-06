import React, { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck2,
  ClipboardCheck,
  FileText,
  FolderUp,
  Home,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Sun,
  Trophy,
  User as UserIcon,
  X,
} from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import type { NotificationItem, StudyDocument, Subject } from "../types";
import { BookStackGraphic, LotusLogo } from "./BrandMark";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/subjects", label: "Courses", icon: BookOpen },
  { to: "/materials", label: "Materials", icon: FolderUp },
  { to: "/syllabus", label: "Syllabus", icon: FileText },
  { to: "/roadmap", label: "Schedule", icon: Calendar },
  { to: "/tutor", label: "AI Tutor", icon: MessageSquare },
  { to: "/tests", label: "Exam", icon: CalendarCheck2 },
  { to: "/practice", label: "Practice", icon: ClipboardCheck },
  { to: "/results", label: "Results", icon: Trophy },
  { to: "/weak-topics", label: "Weak Topics", icon: AlertCircle },
  { to: "/flashcards", label: "Flashcards", icon: Layers },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [docs, setDocs] = useState<StudyDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    apiRequest<NotificationItem[]>("/api/notifications").then(setNotifications).catch(() => {});
    apiRequest<Subject[]>("/api/subjects").then(setSubjects).catch(() => {});
    apiRequest<StudyDocument[]>("/api/documents").then(setDocs).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  // Compute nearest upcoming exam from user's subjects
  const nextExam = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const upcoming = subjects
      .filter((s) => s.exam_date)
      .map((s) => ({ subject: s, target: new Date(`${s.exam_date}T09:00:00`) }))
      .filter((x) => x.target.getTime() > nowMs)
      .sort((a, b) => a.target.getTime() - b.target.getTime());
    return upcoming[0] || null;
  }, [subjects, nowMs]);

  const countdown = useMemo(() => {
    if (!nextExam) return { d: "00", h: "00", m: "00" };
    const diff = Math.max(0, nextExam.target.getTime() - nowMs);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    return {
      d: String(Math.min(days, 99)).padStart(2, "0"),
      h: String(hours).padStart(2, "0"),
      m: String(mins).padStart(2, "0"),
    };
  }, [nextExam, nowMs]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; sub: string; to: string }[] = [];
    NAV_ITEMS.filter((n) => n.label.toLowerCase().includes(q)).forEach((n) =>
      results.push({ label: n.label, sub: "Page", to: n.to })
    );
    subjects
      .filter((s) => s.name.toLowerCase().includes(q) || (s.code || "").toLowerCase().includes(q))
      .forEach((s) => results.push({ label: s.name, sub: "Course / Subject", to: "/subjects" }));
    docs
      .filter((d) => d.original_filename.toLowerCase().includes(q))
      .forEach((d) => results.push({ label: d.original_filename, sub: "Study Material", to: "/materials" }));
    return results.slice(0, 7);
  }, [searchQuery, subjects, docs]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markRead = async (n: NotificationItem) => {
    if (!n.is_read) {
      await apiRequest(`/api/notifications/${n.id}/read`, { method: "PATCH" }).catch(() => {});
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div className="min-h-screen bg-[#F3F0FF] dark:bg-[#0D0A1A] p-0 sm:p-4 lg:p-6">
      <div className="max-w-[1400px] mx-auto bg-white dark:bg-[#141026] sm:rounded-[28px] shell-float p-3 sm:p-4 flex gap-5 min-h-[calc(100vh-3rem)] relative">
        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/45 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Purple Gradient Sidebar */}
        <aside
          className={`fixed lg:static inset-y-3 left-3 z-40 w-[225px] shrink-0 rounded-[24px] purple-gradient p-4 flex flex-col justify-between text-white shadow-xl shadow-violet-600/20 transition-transform duration-200 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-[120%] lg:translate-x-0"
          }`}
        >
          <div>
            {/* Brand Tile */}
            <div className="flex items-center justify-between lg:justify-center mb-6 pt-1">
              <Link
                to="/dashboard"
                className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] shadow-lg shadow-black/15 border border-white/15 flex items-center justify-center hover:scale-[1.03] transition-transform"
                title="LearnMate AI"
              >
                <LotusLogo className="w-12 h-12 text-white" />
              </Link>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nav Items */}
            <nav className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] transition-all ${
                        isActive
                          ? "text-white font-semibold bg-white/15 shadow-sm"
                          : "text-white/65 hover:text-white hover:bg-white/10 font-medium"
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Bottom Exam Countdown Card */}
          <div className="mt-4 space-y-2.5">
            <Link
              to="/subjects"
              className="block rounded-2xl bg-white text-slate-900 p-3.5 text-center shadow-lg shadow-black/15 hover:scale-[1.01] transition-transform"
            >
              <div className="text-xs font-bold text-slate-800">
                {nextExam ? "Exam Starts In" : "No Exam Date Set"}
              </div>
              {nextExam && (
                <div className="text-[10px] text-violet-600 font-semibold truncate mt-0.5">
                  {nextExam.subject.name}
                </div>
              )}

              <div className="mt-2.5 flex items-center justify-center gap-1 font-mono tabular">
                {[
                  { val: countdown.d, lbl: "Days" },
                  { val: countdown.h, lbl: "Hours" },
                  { val: countdown.m, lbl: "Minutes" },
                ].map((unit, idx) => (
                  <React.Fragment key={unit.lbl}>
                    <div className="flex flex-col items-center">
                      <div className="flex gap-0.5">
                        <span className="w-4 h-6 rounded-[4px] purple-btn text-white text-xs font-bold flex items-center justify-center shadow-sm">
                          {unit.val[0]}
                        </span>
                        <span className="w-4 h-6 rounded-[4px] purple-btn text-white text-xs font-bold flex items-center justify-center shadow-sm">
                          {unit.val[1]}
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-400 font-sans mt-1">{unit.lbl}</span>
                    </div>
                    {idx < 2 && <span className="text-violet-700 font-bold text-sm -mt-3">:</span>}
                  </React.Fragment>
                ))}
              </div>

              <div className="mt-2 flex justify-center">
                <BookStackGraphic className="w-20 h-12" />
              </div>
            </Link>

            <div className="flex items-center justify-between px-2 pt-1 text-[11px] text-white/75">
              <Link to="/profile" className="hover:text-white flex items-center gap-1">
                <UserIcon className="w-3.5 h-3.5" /> Profile
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="hover:text-white flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Canvas */}
        <div className="flex-1 flex flex-col min-w-0 py-1 pr-1">
          {/* Top Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5 text-violet-700" />
              </button>

              <Link to="/profile" className="flex items-center gap-3 group">
                <div className="w-11 h-11 rounded-full purple-btn text-white font-bold text-sm flex items-center justify-center shadow-md shadow-violet-500/20">
                  {(user?.full_name || "S").slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-medium">Welcome</div>
                  <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight group-hover:text-violet-700 transition-colors">
                    {user?.full_name || "Student"}
                  </div>
                </div>
              </Link>
            </div>

            {/* Search + Action Icon Buttons */}
            <div className="flex items-center gap-2.5 flex-1 justify-end max-w-xl">
              <div className="relative flex-1 max-w-md hidden sm:block">
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm focus-within:border-violet-400">
                  <Search className="w-4 h-4 text-slate-400" />
                  <input
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search courses, exam, materials..."
                    className="w-full bg-transparent text-xs text-slate-700 dark:text-slate-200 focus:outline-none placeholder:text-slate-400"
                  />
                </div>
                {searchFocused && searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 z-50">
                    {searchResults.map((r, i) => (
                      <button
                        key={i}
                        onMouseDown={() => {
                          navigate(r.to);
                          setSearchQuery("");
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F7F5FD] dark:hover:bg-slate-800 flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold truncate">{r.label}</span>
                        <span className="text-[10px] text-violet-600 font-semibold">{r.sub}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={toggleTheme}
                className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-600" />
                )}
              </button>

              <Link
                to="/tutor"
                className="w-10 h-10 rounded-xl purple-btn text-white flex items-center justify-center shadow-md shadow-violet-500/25 hover:opacity-95 transition-opacity"
                title="AI Personal Tutor"
              >
                <MessageSquare className="w-4 h-4" />
              </Link>

              <div className="relative">
                <button
                  onClick={() => setNotifOpen((v) => !v)}
                  className="w-10 h-10 rounded-xl purple-btn text-white flex items-center justify-center shadow-md shadow-violet-500/25 hover:opacity-95 transition-opacity relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-3 z-50">
                    <div className="font-bold text-xs px-2 pb-2 border-b border-slate-100 dark:border-slate-800 text-violet-700 dark:text-violet-300">
                      Notifications
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-xs text-slate-400 text-center">No notifications yet.</div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => markRead(n)}
                            className={`w-full text-left p-2.5 hover:bg-[#F7F5FD] dark:hover:bg-slate-800/60 rounded-xl ${
                              !n.is_read ? "bg-violet-50/50 dark:bg-violet-950/20" : ""
                            }`}
                          >
                            <div className="text-xs font-semibold">{n.title}</div>
                            <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
