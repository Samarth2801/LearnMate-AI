import React from "react";

export function LotusLogo({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path
        d="M32 10C28 20 26 29 32 42C38 29 36 20 32 10Z"
        fill="currentColor"
      />
      <path
        d="M19 16C19 26 22 35 31 44C28 33 25 23 19 16Z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M45 16C39 23 36 33 33 44C42 35 45 26 45 16Z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M11 26C14 35 20 42 30 47C24 39 18 31 11 26Z"
        fill="currentColor"
        opacity="0.85"
      />
      <path
        d="M53 26C46 31 40 39 34 47C44 42 50 35 53 26Z"
        fill="currentColor"
        opacity="0.85"
      />
      <path
        d="M14 44C20 49 27 51 32 51C37 51 44 49 50 44C43 47 37 48 32 48C27 48 21 47 14 44Z"
        fill="currentColor"
        opacity="0.9"
      />
    </svg>
  );
}

export function BookStackGraphic({ className = "w-24 h-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 76" fill="none" className={className} aria-hidden="true">
      <rect x="18" y="54" width="84" height="14" rx="4" fill="#3B82F6" />
      <rect x="22" y="56" width="76" height="10" rx="2" fill="#EFF6FF" />
      <rect x="14" y="54" width="12" height="14" rx="3" fill="#1D4ED8" />

      <rect x="22" y="38" width="80" height="14" rx="4" fill="#10B981" />
      <rect x="26" y="40" width="72" height="10" rx="2" fill="#ECFDF5" />
      <rect x="18" y="38" width="12" height="14" rx="3" fill="#047857" />

      <rect x="16" y="22" width="84" height="14" rx="4" fill="#F59E0B" />
      <rect x="20" y="24" width="76" height="10" rx="2" fill="#FFFBEB" />
      <rect x="12" y="22" width="12" height="14" rx="3" fill="#D97706" />

      <rect x="24" y="7" width="76" height="13" rx="4" fill="#EF4444" />
      <rect x="28" y="9" width="68" height="9" rx="2" fill="#FEF2F2" />
      <rect x="20" y="7" width="12" height="13" rx="3" fill="#B91C1C" />
    </svg>
  );
}

export function BooksBulbGraphic({ className = "w-14 h-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 64" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="40" width="46" height="11" rx="3" fill="#3B82F6" />
      <rect x="10" y="42" width="38" height="7" rx="2" fill="#EFF6FF" />
      <rect x="8" y="28" width="44" height="11" rx="3" fill="#F59E0B" />
      <rect x="12" y="30" width="36" height="7" rx="2" fill="#FFFBEB" />
      <circle cx="48" cy="24" r="14" fill="url(#bulbGrad)" />
      <rect x="43" y="37" width="10" height="6" rx="2" fill="#94A3B8" />
      <defs>
        <linearGradient id="bulbGrad" x1="36" y1="10" x2="60" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F472B6" />
          <stop offset="1" stopColor="#9333EA" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function AlarmClockGraphic({ className = "w-14 h-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 68 64" fill="none" className={className} aria-hidden="true">
      <circle cx="17" cy="14" r="7" fill="#EF4444" />
      <circle cx="51" cy="14" r="7" fill="#EF4444" />
      <circle cx="34" cy="34" r="22" fill="#EF4444" />
      <circle cx="34" cy="34" r="16" fill="#FFFFFF" />
      <path d="M34 22V34L42 38" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 53L16 59M47 53L52 59" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function CourseCoverArtwork({ variant }: { variant: number }) {
  const idx = Math.abs(variant) % 3;
  if (idx === 0) {
    return (
      <div className="h-28 w-full rounded-xl overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#312E81] relative p-3 flex items-center justify-center">
        <div className="absolute -left-4 -top-4 w-20 h-20 rounded-full bg-cyan-500/20 blur-xl" />
        <div className="absolute right-2 bottom-1 w-20 h-20 rounded-full bg-violet-500/30 blur-xl" />
        <div className="relative flex items-center gap-2">
          <div className="px-3 py-2 rounded-lg bg-cyan-500/90 text-white font-bold text-xs shadow-lg">NOTES</div>
          <div className="w-10 h-16 rounded-lg border-2 border-indigo-300/60 bg-slate-900/80 flex flex-col justify-center items-center gap-1 px-1">
            <span className="w-6 h-1 rounded bg-cyan-400" />
            <span className="w-5 h-1 rounded bg-violet-400" />
            <span className="w-6 h-1 rounded bg-amber-400" />
          </div>
          <div className="px-3 py-2 rounded-lg bg-amber-500/90 text-white font-bold text-xs shadow-lg">QUIZ</div>
        </div>
      </div>
    );
  }
  if (idx === 1) {
    return (
      <div className="h-28 w-full rounded-xl overflow-hidden bg-gradient-to-br from-[#92400E] via-[#B45309] to-[#D97706] relative p-3 flex items-end justify-center gap-2">
        <div className="w-8 h-10 rounded-t-full border-4 border-amber-300 border-b-0" />
        <div className="w-9 h-8 rounded-md bg-sky-200 shadow-md" />
        <div className="w-10 h-16 rounded-md bg-amber-300 shadow-lg" />
        <div className="w-9 h-11 rounded-md bg-white/95 shadow-md" />
      </div>
    );
  }
  return (
    <div className="h-28 w-full rounded-xl overflow-hidden bg-gradient-to-br from-[#2E1065] via-[#4C1D95] to-[#6D28D9] relative p-3 flex items-center justify-center">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(167,139,250,0.35),transparent_60%)]" />
      <div className="relative flex items-center gap-3">
        <div className="w-6 h-8 rounded-b-lg bg-violet-300/80 border-t-4 border-white/80" />
        <div className="w-16 h-12 rounded-lg bg-violet-950/90 border border-violet-300/50 p-1.5 shadow-xl transform -rotate-6">
          <div className="w-full h-1.5 rounded bg-cyan-400/80 mb-1" />
          <div className="w-4/5 h-1 rounded bg-violet-300/70 mb-1" />
          <div className="w-3/5 h-1 rounded bg-pink-400/70" />
        </div>
      </div>
    </div>
  );
}

export function MedalBadge({ unlocked, accent = "gold" }: { unlocked: boolean; accent?: "gold" | "silver" }) {
  const diskColor = !unlocked
    ? "#CBD5E1"
    : accent === "gold"
    ? "#F97316"
    : "#94A3B8";
  const innerColor = !unlocked
    ? "#E2E8F0"
    : accent === "gold"
    ? "#FB923C"
    : "#CBD5E1";
  const ribbonMain = unlocked ? "#7C3AED" : "#CBD5E1";
  const ribbonDark = unlocked ? "#5B21B6" : "#94A3B8";

  return (
    <svg viewBox="0 0 48 56" fill="none" className="w-11 h-12 mx-auto" aria-hidden="true">
      <path d="M14 4H22L24 22H16L14 4Z" fill={ribbonMain} />
      <path d="M26 4H34L32 22H24L26 4Z" fill={ribbonDark} />
      <circle cx="24" cy="36" r="14" fill={diskColor} />
      <circle cx="24" cy="36" r="10.5" fill={innerColor} />
      <path
        d="M24 29.5L26 33.6L30.5 34.2L27.2 37.4L28 41.8L24 39.7L20 41.8L20.8 37.4L17.5 34.2L22 33.6L24 29.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
