---
title: "UI Design System"
status: "stable"
sources: ["docs/DESIGN.md", "frontend/src/components/Layout.tsx", "frontend/src/components/BrandMark.tsx", "frontend/src/pages/DashboardPage.tsx"]
last_updated: 2026-12-06
---

# UI Design System

Recreates the user's selected lavender-framed purple dashboard design across all 16 React pages.

## Visual Structure
- **Frame:** `#F3F0FF` outer canvas wrapping a floating white `rounded-[28px]` shell (`shell-float`).
- **Purple Sidebar (`Layout.tsx`):** Vertical gradient (`#8B5CF6 -> #7C3AED -> #5B21B6`), raised lotus brand tile (`LotusLogo`), clean navigation list, and a live **"Exam Starts In"** flip-digit countdown card linked to the nearest subject `exam_date`.
- **Dashboard (`DashboardPage.tsx`):**
  - **Active Courses** `#F7F5FD` section with 3 floating white cards, custom `CourseCoverArtwork`, circular SVG progress rings, and status pills.
  - **Exam Grade Statistics** smooth purple Recharts `AreaChart` alongside **Total Courses**, **Hours Spent**, and **Achievements** (`0/4`–`4/4` `MedalBadge` icons).

## Related Pages
- [[system-architecture]]
- [[syllabus-and-roadmap-engine]]
- [[authentication-and-isolation]]
