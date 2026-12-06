import React, { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  BarChart2,
  Bell,
  BookMarked,
  CalendarCheck,
  CheckSquare,
  Command,
  FileSpreadsheet,
  Flame,
  FolderOpen,
  Layers,
  LayoutGrid,
  LogOut,
  Map,
  Menu,
  MessageSquareText,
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
import type { NotificationItem } from "../types";

const NAV_GROUPS = [
  {
    label: "Study",
    items: [
      { to: "/dashboard", label: "Overview", icon: LayoutGrid },
      { to: "/subjects", label: "Subjects", icon: BookMarked },
      { to: "/materials", label: "Library", icon: FolderOpen },
      { to: "/syllabus", label: "Syllabus", icon: FileSpreadsheet },
      { to: "/roadmap", label: "Roadmap", icon: Map },
      { to: "/tutor", label: "AI Tutor", icon: MessageSquareText },
    ],
  },
  {
    label: "Practice",
    items: [
      { to: "/practice", label: "Daily Practice", icon: CheckSquare },
      { to: "/tests", label: "Weekly Tests", icon: CalendarCheck },
      { to: "/results", label: "Results", icon: Trophy },
      { to: "/weak-topics", label: "Weak Areas", icon: AlertCircle },
      { to: "/flashcards", label: "Flashcards", icon: Layers },
    ],
  },
  {
    label: "Insights",
    items: [
      { to: "/analytics", label: "Analytics", icon: BarChart2 },
      { to: "/profile", label: "Profile", icon: UserIcon },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const ALL_PAGES = NAV_GROUPS.flatMap((g) => g.items);

export default function Layout() {
  const { user, systemStatus, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    apiRequest<NotificationItem[]>("/api/notifications")
      .then(setNotifications)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setCmdQuery("");
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredPages = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return ALL_PAGES;
    return ALL_PAGES.filter((p) => p.label.toLowerCase().includes(q));
  }, [cmdQuery]);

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
    <div className="min-h-screen flex bg-[#FAF9F6] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Workspace Rail */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[236px] shrink-0 bg-[#F4F3EF] dark:bg-[#101013] border-r border-zinc-200/80 dark:border-zinc-800/80 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200/70 dark:border-zinc-800/70">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-serif text-base italic font-bold">
              L
            </div>
            <span className="font-bold text-[15px] tracking-[-0.02em]">LearnMate</span>
          </Link>
          <button
            className="lg:hidden p-1 rounded-md hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                          isActive
                            ? "bg-white dark:bg-zinc-800/90 text-zinc-950 dark:text-white font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-zinc-200/70 dark:border-zinc-700/60"
                            : "text-zinc-600 dark:text-zinc-400 font-medium hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/40"
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0 opacity-75 group-hover:opacity-100" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-2.5 border-t border-zinc-200/70 dark:border-zinc-800/70 space-y-1.5">
          <Link
            to="/settings"
            className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50"
          >
            <span className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  systemStatus?.ai_configured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span className="font-medium">
                {systemStatus?.ai_configured ? `${systemStatus.provider}` : "Local Mode"}
              </span>
            </span>
            <span className="font-mono text-[10px] text-zinc-400">
              {systemStatus?.model ? systemStatus.model.replace("gemini-", "") : "setup"}
            </span>
          </Link>

          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 sm:px-6 bg-[#FAF9F6]/85 dark:bg-[#09090B]/85 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setCmdOpen(true);
                setCmdQuery("");
              }}
              className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 w-60 justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5" />
                <span>Jump to page...</span>
              </span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 flex items-center gap-0.5">
                <Command className="w-2.5 h-2.5" />K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium tabular">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>{user?.profile?.current_streak ?? 0}d</span>
            </div>

            <Link
              to="/tutor"
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              <span>Ask Tutor</span>
            </Link>

            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-zinc-600" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 relative"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center tabular">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-lg p-2 z-50">
                  <div className="font-semibold text-xs px-2.5 py-2 border-b border-zinc-100 dark:border-zinc-800 text-zinc-500 uppercase tracking-wider">
                    Notifications
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-zinc-400 text-center">All caught up.</div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => markRead(n)}
                          className={`w-full text-left p-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 rounded-lg transition-colors ${
                            !n.is_read ? "bg-blue-50/50 dark:bg-blue-950/20" : ""
                          }`}
                        >
                          <div className="text-xs font-semibold">{n.title}</div>
                          <div className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{n.message}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/profile"
              className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60"
            >
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">
                {(user?.full_name || "S").slice(0, 2).toUpperCase()}
              </div>
              <span className="hidden sm:block text-xs font-semibold max-w-[110px] truncate">
                {user?.full_name}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 lg:p-9 max-w-[1220px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Command Palette (Ctrl+K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-start justify-center pt-24 p-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-zinc-200 dark:border-zinc-800">
              <Search className="w-4 h-4 text-zinc-400" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Type a page name..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <span className="font-mono text-[10px] text-zinc-400">ESC</span>
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5">
              {filteredPages.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.to}
                    onClick={() => {
                      navigate(p.to);
                      setCmdOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Icon className="w-4 h-4 text-zinc-400" />
                    <span className="font-medium">{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
