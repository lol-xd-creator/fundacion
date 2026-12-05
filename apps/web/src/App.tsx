import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { Loading } from './components/ui/ui';
import { AppShell } from './layouts/AppShell';
import { LoginPage } from './features/auth/LoginPage';
import { BoardPage } from './features/board/BoardPage';
import { DashboardPage } from './features/board/DashboardPage';
import { ClientDetailPage } from './features/patient/ClientDetailPage';
import { ClientsPage } from './features/patient/ClientsPage';
import { ProfessionalDetailPage } from './features/professional/ProfessionalDetailPage';
import { ProfessionalsPage } from './features/professional/ProfessionalsPage';
import { SessionDetailPage } from './features/professional/SessionDetailPage';

/** Protege las rutas privadas y, a futuro, selecciona el árbol de rutas según el rol. */
function Private() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Private />}>
        {/* Vista del directivo. Las de profesional y cliente se montarán aquí por rol. */}
        <Route index element={<DashboardPage />} />
        <Route path="directivo" element={<BoardPage />} />
        <Route path="profesionales" element={<ProfessionalsPage />} />
        <Route path="profesionales/:id" element={<ProfessionalDetailPage />} />
        <Route path="sesiones/:id" element={<SessionDetailPage />} />
        <Route path="pacientes" element={<ClientsPage />} />
        <Route path="pacientes/:id" element={<ClientDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
