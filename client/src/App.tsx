import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAppStore } from './stores/useAppStore';
import { AppLayout } from './layouts/AppLayout';
import { ToastContainer } from './components/ToastContainer';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { WorkspaceDashboardPage } from './pages/WorkspaceDashboardPage';
import { DashboardEditorPage } from './pages/DashboardEditorPage';
import { WorkflowWizardPage } from './pages/WorkflowWizardPage';
import { ResumeWorkspacePage } from './pages/ResumeWorkspacePage';
import { DevicesPage } from './pages/DevicesPage';
import { StateHistoryPage } from './pages/StateHistoryPage';
import { ConflictCenterPage } from './pages/ConflictCenterPage';
import { DiagnosticsPage } from './pages/DiagnosticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';

function RouteTracker() {
  const location = useLocation();
  const { user, activeWorkspaceId, applyLocalMutation, workspaceState } = useAppStore();

  useEffect(() => {
    if (!user || !activeWorkspaceId) return;
    const trackedRoutes = [
      '/dashboard',
      '/editor',
      '/workflow',
      '/devices',
      '/history',
      '/conflicts',
      '/diagnostics',
      '/settings',
    ];
    if (
      trackedRoutes.includes(location.pathname) &&
      workspaceState.navigation.currentRoute !== location.pathname
    ) {
      applyLocalMutation({
        opType: 'SET_PATH',
        targetPath: 'navigation.currentRoute',
        payload: location.pathname,
        fieldChanges: [{ path: 'navigation.currentRoute', newValue: location.pathname }],
        debounceMs: 400,
      });
    }
  }, [location.pathname, user, activeWorkspaceId]);

  return null;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, authChecked } = useAppStore();

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
}

export default function App() {
  const { initApp, setOnline } = useAppStore();

  useEffect(() => {
    void initApp();

    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [initApp, setOnline]);

  return (
    <BrowserRouter>
      <RouteTracker />
      <ToastContainer />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <WorkspaceDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/editor"
          element={
            <ProtectedRoute>
              <DashboardEditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workflow"
          element={
            <ProtectedRoute>
              <WorkflowWizardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/resume"
          element={
            <ProtectedRoute>
              <ResumeWorkspacePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/devices"
          element={
            <ProtectedRoute>
              <DevicesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <StateHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/conflicts"
          element={
            <ProtectedRoute>
              <ConflictCenterPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/diagnostics"
          element={
            <ProtectedRoute>
              <DiagnosticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
