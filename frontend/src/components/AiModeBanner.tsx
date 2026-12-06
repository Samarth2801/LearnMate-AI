import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AiModeBanner() {
  const { systemStatus } = useAuth();
  if (!systemStatus || systemStatus.ai_configured) return null;

  return (
    <div className="mb-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-400">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
        <span>
          Local extractive mode active — configure <code className="font-mono text-[11px]">GEMINI_API_KEY</code> or{" "}
          <code className="font-mono text-[11px]">OPENAI_API_KEY</code> in <code className="font-mono text-[11px]">.env</code> for full LLM synthesis.
        </span>
      </div>
      <Link to="/settings" className="font-medium text-zinc-900 dark:text-zinc-100 hover:underline shrink-0">
        Settings →
      </Link>
    </div>
  );
}
