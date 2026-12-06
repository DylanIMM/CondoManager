import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MainLayout } from './layouts/MainLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { TiposAlicuotaPage } from './pages/alicuotas/TiposAlicuotaPage';
import { ValoresAlicuotaPage } from './pages/alicuotas/ValoresAlicuotaPage';
import { LoginPage } from './pages/auth/LoginPage';
import { CategoriasPage } from './pages/categorias/CategoriasPage';
import { ComprobantesPage } from './pages/comprobantes/ComprobantesPage';
import { CondominiosPage } from './pages/condominios/CondominiosPage';
import { DuenoAlicuotasPage } from './pages/dueno/DuenoAlicuotasPage';
import { DuenoDashboardPage } from './pages/dueno/DuenoDashboardPage';
import { DuenoPerfilPage } from './pages/dueno/DuenoPerfilPage';
import { DuenoUnidadesPage } from './pages/dueno/DuenoUnidadesPage';
import { GastosPage } from './pages/gastos/GastosPage';
import { PagosPage } from './pages/pagos/PagosPage';
import { ProveedoresPage } from './pages/proveedores/ProveedoresPage';
import { UnidadesPage } from './pages/unidades/UnidadesPage';
import { UsuariosPage } from './pages/usuarios/UsuariosPage';
import type { RolUsuario } from './types/domain';

function ProtectedRoute({
  allowedRole,
  children,
}: {
  allowedRole: RolUsuario;
  children: ReactNode;
}) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.rol !== allowedRole) {
    return (
      <Navigate
        to={user.rol === 'ADMIN' ? '/admin/dashboard' : '/dueno/dashboard'}
        replace
      />
    );
  }
  return <MainLayout>{children}</MainLayout>;
}

function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.rol === 'ADMIN' ? '/admin/dashboard' : '/dueno/dashboard'}
      replace
    />
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/condominios"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <CondominiosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/unidades"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <UnidadesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <UsuariosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/tipos-alicuota"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <TiposAlicuotaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/valores-alicuota"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <ValoresAlicuotaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/pagos"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <PagosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/gastos"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <GastosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categorias"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <CategoriasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/proveedores"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <ProveedoresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/comprobantes"
            element={
              <ProtectedRoute allowedRole="ADMIN">
                <ComprobantesPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dueno/dashboard"
            element={
              <ProtectedRoute allowedRole="DUENO">
                <DuenoDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dueno/unidades"
            element={
              <ProtectedRoute allowedRole="DUENO">
                <DuenoUnidadesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dueno/alicuotas"
            element={
              <ProtectedRoute allowedRole="DUENO">
                <DuenoAlicuotasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dueno/registrar-pago"
            element={<Navigate to="/dueno/pagos" replace />}
          />
          <Route
            path="/dueno/pagos"
            element={
              <ProtectedRoute allowedRole="DUENO">
                <PagosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dueno/comprobantes"
            element={
              <ProtectedRoute allowedRole="DUENO">
                <ComprobantesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dueno/perfil"
            element={
              <ProtectedRoute allowedRole="DUENO">
                <DuenoPerfilPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
