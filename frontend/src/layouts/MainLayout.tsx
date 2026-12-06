import {
  Building2,
  CreditCard,
  FileCheck,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Tags,
  Truck,
  UserCircle,
  Wallet,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

const adminNavItems: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/admin/condominios', label: 'Condominios', icon: <Building2 className="w-4 h-4" /> },
  { to: '/admin/unidades', label: 'Unidades', icon: <Home className="w-4 h-4" /> },
  { to: '/admin/tipos-alicuota', label: 'Tipos de alícuota', icon: <Tags className="w-4 h-4" /> },
  { to: '/admin/valores-alicuota', label: 'Asignar alícuotas', icon: <Wallet className="w-4 h-4" /> },
  { to: '/admin/pagos', label: 'Pagos', icon: <CreditCard className="w-4 h-4" /> },
  { to: '/admin/gastos', label: 'Gastos', icon: <Receipt className="w-4 h-4" /> },
  { to: '/admin/categorias', label: 'Categorías', icon: <FolderKanban className="w-4 h-4" /> },
  { to: '/admin/proveedores', label: 'Proveedores', icon: <Truck className="w-4 h-4" /> },
  { to: '/admin/comprobantes', label: 'Comprobantes', icon: <FileCheck className="w-4 h-4" /> },
];

const duenoNavItems: NavItem[] = [
  { to: '/dueno/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/dueno/unidades', label: 'Mis unidades', icon: <Home className="w-4 h-4" /> },
  { to: '/dueno/alicuotas', label: 'Mis alícuotas', icon: <Wallet className="w-4 h-4" /> },
  { to: '/dueno/pagos', label: 'Pagos Alícuotas', icon: <CreditCard className="w-4 h-4" /> },
  { to: '/dueno/comprobantes', label: 'Mis comprobantes', icon: <FileCheck className="w-4 h-4" /> },
  { to: '/dueno/perfil', label: 'Mi perfil', icon: <UserCircle className="w-4 h-4" /> },
];

export function MainLayout({ children }: { children: ReactNode }) {
  const { user, logout, adminCondominios, selectedCondominioId, setSelectedCondominioId } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = user?.rol === 'ADMIN' ? adminNavItems : duenoNavItems;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-background text-on-surface">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-primary-container/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-primary-container text-on-primary flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Building2 className="w-4 h-4 text-on-primary" />
            </div>
            <span className="font-bold text-base tracking-tight">CondoManager</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-on-primary-container hover:text-on-primary"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-primary-container hover:bg-white/5 hover:text-on-primary'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="px-3 py-2 mb-2">
            <p className="text-xs font-semibold text-on-primary truncate">
              {user?.nombre} {user?.apellido}
            </p>
            <p className="text-[11px] text-on-primary-container uppercase tracking-wider">
              {user?.rol === 'ADMIN' ? 'Administrador' : 'Dueño'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-on-primary-container hover:bg-white/5 hover:text-on-primary transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-surface-container-lowest border-b border-outline-variant/50 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
            aria-label="Abrir menú"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 ml-auto">
            {user?.rol === 'ADMIN' && adminCondominios.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-on-surface-variant hidden sm:inline">
                  Condominio:
                </span>
                <select
                  value={selectedCondominioId ?? ''}
                  onChange={(e) =>
                    setSelectedCondominioId(e.target.value ? Number(e.target.value) : null)
                  }
                  className="text-sm font-medium rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  aria-label="Seleccionar condominio"
                >
                  {adminCondominios.map((c) => (
                    <option key={c.idCondominio} value={c.idCondominio}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
