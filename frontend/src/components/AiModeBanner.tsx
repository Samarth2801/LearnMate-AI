import React from "react";
import { Info } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AiModeBanner() {
  const { systemStatus } = useAuth();
  if (!systemStatus || systemStatus.ai_configured) return null;

  return (
    <div className="mb-5 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
      <div className="flex items-start sm:items-center gap-2">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
        <span>
          Running in <strong>Local Extractive Mode</strong> (document parsing, RAG retrieval, and scheduling work
          locally). Add <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900">GEMINI_API_KEY</code> or{" "}
          <code className="px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900">OPENAI_API_KEY</code> in{" "}
          <code>.env</code> to enable generative LLM tutoring &amp; synthesis.
        </span>
      </div>
      <Link to="/settings" className="font-semibold text-indigo-700 dark:text-indigo-300 hover:underline shrink-0">
        View AI Setup →
      </Link>
    </div>
  );
}
