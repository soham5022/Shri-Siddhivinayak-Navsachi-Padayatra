import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AuthProvider } from './context/AuthContext';
import { EventProvider } from './context/EventContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';

const RegistrationPage = lazy(() =>
  import('./pages/RegistrationPage').then((m) => ({ default: m.RegistrationPage }))
);
const DigitalPassPage = lazy(() =>
  import('./pages/DigitalPassPage').then((m) => ({ default: m.DigitalPassPage }))
);
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const StaffLoginPage = lazy(() =>
  import('./pages/StaffLoginPage').then((m) => ({ default: m.StaffLoginPage }))
);
const VolunteerPortalPage = lazy(() =>
  import('./pages/VolunteerPortalPage').then((m) => ({ default: m.VolunteerPortalPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminRegistrationControlPage = lazy(() =>
  import('./pages/AdminRegistrationControlPage').then((m) => ({
    default: m.AdminRegistrationControlPage,
  }))
);
const AdminTestRegistrationPage = lazy(() =>
  import('./pages/AdminTestRegistrationPage').then((m) => ({
    default: m.AdminTestRegistrationPage,
  }))
);

function RouteLoadingFallback() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-[#FFF5DF] flex items-center justify-center text-sm text-[#450609]">
      {t('common.loading')}
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <EventProvider>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/register" element={<RegistrationPage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/pass" element={<DigitalPassPage />} />
                <Route path="/pass/:code" element={<DigitalPassPage />} />
                <Route path="/login" element={<StaffLoginPage />} />
                <Route
                  path="/volunteer"
                  element={
                    <ProtectedRoute allowedRoles={['volunteer', 'event_admin', 'super_admin']}>
                      <VolunteerPortalPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['event_admin', 'super_admin']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/settings/registration"
                  element={
                    <ProtectedRoute allowedRoles={['event_admin', 'super_admin']}>
                      <AdminRegistrationControlPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/testing/registration"
                  element={
                    <ProtectedRoute allowedRoles={['event_admin', 'super_admin']}>
                      <AdminTestRegistrationPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </EventProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
