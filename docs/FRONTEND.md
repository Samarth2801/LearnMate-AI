# FRONTEND.md — Frontend Architecture & Routing

## 1. Stack & Build
- React 18 + TypeScript + Vite 6 + Tailwind CSS 3 + Recharts 2 + Lucide Icons.
- Dev server runs on `http://localhost:5173` and proxies `/api/*` to `http://127.0.0.1:8000` (`frontend/vite.config.ts`).
- Production build runs `tsc -b && vite build` into `frontend/dist/`.

## 2. State & Auth Flow
- `src/api/client.ts`: Centralized `apiRequest<T>()` attaching `Authorization: Bearer <token>` from `localStorage` (`learnmate_token`). Automatically dispatches `learnmate:unauthorized` on HTTP `401`.
- `src/context/AuthContext.tsx`: Hydrates `/api/auth/me` and `/api/profile/system-status`.
- `src/context/ThemeContext.tsx`: Persists `light` / `dark` class on `document.documentElement`.

## 3. All 16 Application Routes
- Public: `/` (`LandingPage`), `/login` & `/register` (`AuthPage` with optional 1-click Dev Login in `APP_ENV=development`).
- Protected (`Layout.tsx` + `ProtectedRoute.tsx`):
  - `/dashboard` (`DashboardPage`)
  - `/subjects` (`SubjectsPage`)
  - `/materials` (`MaterialsPage`)
  - `/syllabus` (`SyllabusAnalyzerPage`)
  - `/roadmap` (`RoadmapPage`)
  - `/tutor` (`TutorPage`)
  - `/practice` (`PracticePage`)
  - `/tests` (`WeeklyTestsPage`)
  - `/results`, `/results/:attemptId` (`ResultsPage`)
  - `/weak-topics` (`WeakTopicsPage`)
  - `/flashcards` (`FlashcardsPage`)
  - `/analytics` (`AnalyticsPage`)
  - `/profile` (`ProfilePage`)
  - `/settings` (`SettingsPage`)
