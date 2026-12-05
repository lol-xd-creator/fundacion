import type { ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { fullName, ROLE_LABEL, type Role } from '@fundacion/shared';
import { useAuth } from '../auth/AuthContext';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { Avatar } from '../components/ui/ui';

const icon = (d: string) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

interface NavItem { to: string; label: string; icon: ReactNode; end?: boolean }

/**
 * Navegación por rol. Cada rol define su propio menú; al construir las vistas
 * de profesional y cliente solo hay que agregar sus entradas aquí y sus rutas en App.
 */
const NAV: Record<Role, NavItem[]> = {
  BOARD: [
    { to: '/', label: 'Resumen', end: true, icon: icon('M3 10l7-6 7 6v7a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z') },
    { to: '/directivo', label: 'Directivo', icon: icon('M3 17v-1a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v1M8 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM14 4.5a3 3 0 0 1 0 5.5M17 17v-1a4 4 0 0 0-2.5-3.7') },
    { to: '/profesionales', label: 'Profesionales', icon: icon('M4 7h12v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM7 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 11h12') },
    { to: '/pacientes', label: 'Pacientes', icon: icon('M10 17s-6-3.6-6-8.2A3.3 3.3 0 0 1 10 7a3.3 3.3 0 0 1 6 1.8C16 13.400 10 17 10 17z') },
  ],
  PROFESSIONAL: [],
  CLIENT: [],
};

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  if (!user) return null;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">F</div>Fundación</div>
        <nav className="nav">
          <div className="nav-label">{ROLE_LABEL[user.role]}</div>
          {NAV[user.role].map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {item.icon}{item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <Avatar person={user.person} size="sm" />
          <div className="who">
            <b>{fullName(user.person)}</b>
            <span>{ROLE_LABEL[user.role]}</span>
          </div>
          <button className="btn ghost" onClick={logout} title="Cerrar sesión">Salir</button>
        </div>
      </aside>
      <main className="main">
        {/* Un error en una página no tira abajo el menú; se reinicia al navegar. */}
        <ErrorBoundary key={location.pathname} label="esta página">
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
