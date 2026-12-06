import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AiModeBanner() {
  const { systemStatus } = useAuth();
  if (!systemStatus || systemStatus.ai_configured) return null;

  return (
    <div className="mb-4 rounded-2xl border border-violet-200 dark:border-violet-800/60 bg-[#F7F5FD] dark:bg-violet-950/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
        <span>
          Local extractive mode active — set <code className="font-mono text-[11px]">GEMINI_API_KEY</code> or{" "}
          <code className="font-mono text-[11px]">OPENAI_API_KEY</code> in <code className="font-mono text-[11px]">.env</code> for full LLM synthesis.
        </span>
      </div>
      <Link to="/settings" className="font-semibold text-violet-700 dark:text-violet-300 hover:underline shrink-0">
        Settings →
      </Link>
    </div>
  );
}
