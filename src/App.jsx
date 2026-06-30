import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ScoresProvider } from './context/ScoresContext';
import AuthPage from './pages/AuthPage';
import Sidebar from './components/Sidebar';
import DashboardPage from './pages/DashboardPage';
import ResumeAnalyserPage from './pages/ResumeAnalyserPage';
import ResumeVsJDPage from './pages/ResumeVsJDPage';
import GithubInsightsPage from './pages/GithubInsightsPage';
import LinkedinInsightsPage from './pages/LinkedinInsightsPage';
import CodingProfilesPage from './pages/CodingProfilesPage';
import SettingsPage from './pages/SettingsPage';

function AppShell() {
  return (
    <ScoresProvider>
      <div id="app-shell">
        <div className="app-grid">
          <Sidebar />
          <main className="main">
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/resume" element={<ResumeAnalyserPage />} />
              <Route path="/resume-vs-jd" element={<ResumeVsJDPage />} />
              <Route path="/github" element={<GithubInsightsPage />} />
              <Route path="/linkedin" element={<LinkedinInsightsPage />} />
              <Route path="/coding" element={<CodingProfilesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </ScoresProvider>
  );
}

function Gate() {
  const { currentUser } = useAuth();
  return currentUser ? <AppShell /> : <AuthPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
