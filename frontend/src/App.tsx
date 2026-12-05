import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import AnalyticsPage from "./pages/AnalyticsPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import FlashcardsPage from "./pages/FlashcardsPage";
import LandingPage from "./pages/LandingPage";
import MaterialsPage from "./pages/MaterialsPage";
import PracticePage from "./pages/PracticePage";
import ProfilePage from "./pages/ProfilePage";
import ResultsPage from "./pages/ResultsPage";
import RoadmapPage from "./pages/RoadmapPage";
import SettingsPage from "./pages/SettingsPage";
import SubjectsPage from "./pages/SubjectsPage";
import SyllabusAnalyzerPage from "./pages/SyllabusAnalyzerPage";
import TutorPage from "./pages/TutorPage";
import WeakTopicsPage from "./pages/WeakTopicsPage";
import WeeklyTestsPage from "./pages/WeeklyTestsPage";

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/register" element={<AuthPage initialMode="register" />} />

            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/subjects" element={<SubjectsPage />} />
              <Route path="/materials" element={<MaterialsPage />} />
              <Route path="/syllabus" element={<SyllabusAnalyzerPage />} />
              <Route path="/roadmap" element={<RoadmapPage />} />
              <Route path="/tutor" element={<TutorPage />} />
              <Route path="/practice" element={<PracticePage />} />
              <Route path="/tests" element={<WeeklyTestsPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/results/:attemptId" element={<ResultsPage />} />
              <Route path="/weak-topics" element={<WeakTopicsPage />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
