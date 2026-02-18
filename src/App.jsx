import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import DashboardLayout from './components/layout/DashboardLayout';

// Icons for nav
import {
  Users, FileText, Building2, UserCircle,
} from 'lucide-react';

// Pages
import Login from './pages/Login';
import LoadingSpinner from './components/ui/LoadingSpinner';

// Admin pages
import AdminLeads from './pages/admin/LeadPipeline';
import AdminChangeOrders from './pages/admin/ChangeOrders';
import AdminActiveProjects from './pages/admin/ActiveProjects';
import AdminProjectDetail from './pages/admin/ProjectDetail';
import AdminProfile from './pages/admin/ProfileSettings';

// PM pages
import PMChangeOrders from './pages/pm/ChangeOrders';
import PMActiveProjects from './pages/pm/ActiveProjects';
import PMProjectDetail from './pages/pm/ProjectDetail';
import PMProfile from './pages/pm/ProfileSettings';

// Client pages
import ClientDashboard from './pages/client/ClientDashboard';
import ClientProfile from './pages/client/ClientProfile';

// ─── Nav Config ─────────────────────────────────────────────────────────────

const ADMIN_NAV = [
  { to: '/admin/leads', icon: Users, label: 'Lead Pipeline' },
  { to: '/admin/change-orders', icon: FileText, label: 'Change Orders' },
  { to: '/admin/projects', icon: Building2, label: 'Active Projects' },
  { to: '/admin/profile', icon: UserCircle, label: 'Profile Settings' },
];

const PM_NAV = [
  { to: '/pm/change-orders', icon: FileText, label: 'Change Orders' },
  { to: '/pm/projects', icon: Building2, label: 'Active Projects' },
  { to: '/pm/profile', icon: UserCircle, label: 'Profile Settings' },
];

// ─── Protected Route Helpers ─────────────────────────────────────────────────

function RequireAuth({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading..." />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  if (role && user.role !== role) {
    if (user.role === 'admin') return <Navigate to="/admin/leads" replace />;
    if (user.role === 'pm') return <Navigate to="/pm/change-orders" replace />;
    if (user.role === 'client') return <Navigate to="/client" replace />;
  }

  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading..." />
      </div>
    );
  }

  if (user) {
    if (user.role === 'admin') return <Navigate to="/admin/leads" replace />;
    if (user.role === 'pm') return <Navigate to="/pm/change-orders" replace />;
    if (user.role === 'client') return <Navigate to="/client" replace />;
  }

  return children;
}

// ─── App Router ──────────────────────────────────────────────────────────────

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route
        path="/login"
        element={
          <GuestOnly>
            <Login />
          </GuestOnly>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <RequireAuth role="admin">
            <DashboardLayout navItems={ADMIN_NAV} />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="leads" replace />} />
        <Route path="leads" element={<AdminLeads />} />
        <Route path="change-orders" element={<AdminChangeOrders />} />
        <Route path="projects" element={<AdminActiveProjects />} />
        <Route path="projects/:id" element={<AdminProjectDetail />} />
        <Route path="profile" element={<AdminProfile />} />
      </Route>

      {/* PM Routes */}
      <Route
        path="/pm"
        element={
          <RequireAuth role="pm">
            <DashboardLayout navItems={PM_NAV} />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="change-orders" replace />} />
        <Route path="change-orders" element={<PMChangeOrders />} />
        <Route path="projects" element={<PMActiveProjects />} />
        <Route path="projects/:id" element={<PMProjectDetail />} />
        <Route path="profile" element={<PMProfile />} />
      </Route>

      {/* Client Routes */}
      <Route
        path="/client"
        element={
          <RequireAuth role="client">
            <ClientDashboard />
          </RequireAuth>
        }
      />
      <Route
        path="/client/profile"
        element={
          <RequireAuth role="client">
            <ClientProfile />
          </RequireAuth>
        }
      />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
