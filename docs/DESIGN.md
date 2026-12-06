# DESIGN.md — LearnMate AI Visual Design System

## 1. Visual Identity & Surfaces
- **Outer Canvas:** `#F3F0FF` (Light) / `#0D0A1A` (Dark)
- **App Shell Container:** Floating white `rounded-[28px]` frame (`shell-float`: `0 24px 60px -18px rgba(91, 33, 182, 0.16)`)
- **Primary Sidebar Rail:** `rounded-[24px]` vertical gradient (`#8B5CF6` → `#7C3AED` → `#5B21B6`), raised lotus brand badge, white active items, translucent `white/65` inactive items, and bottom white `"Exam Starts In"` countdown card.
- **Section Container Tint:** `#F7F5FD` (`rounded-3xl`) behind featured cards (e.g., *Active Courses*).
- **Card Surfaces:** Pure white `#FFFFFF` (`dark:bg-slate-900`), `rounded-2xl`, `card-float` (`0 10px 30px -10px rgba(91, 33, 182, 0.12)`).

## 2. Color & Accent Tokens
- **Primary Gradient Action (`purple-btn`):** `linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)`
- **Soft Pill Tint:** `#F4F1FC` / `#EDE9FE` with `#5B21B6` text
- **Semantic Status:** Emerald (`#10B981`) for mastery/success, Amber (`#F59E0B`) for local-mode/streaks, Rose (`#EF4444`) for weak topics/errors.

## 3. Typography
- **UI Sans:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`, `800`)
- **Numeric / Code:** `JetBrains Mono` with `tabular-nums` on timers, scores, percentages, and page citations.

## 4. Custom Vector Assets (`frontend/src/components/BrandMark.tsx`)
- `LotusLogo`: Brand mark in sidebar & auth/landing tiles.
- `CourseCoverArtwork`: 3 thematic SVG/gradient course card banners.
- `BooksBulbGraphic` & `AlarmClockGraphic`: 3D-style dashboard KPI illustrations.
- `BookStackGraphic` & `MedalBadge`: Sidebar countdown illustration & unlocked/locked achievement medals.
