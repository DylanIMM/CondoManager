import { createContext, useContext, useState, type ReactNode } from 'react';
import { db } from '../services/mockService';
import type { Admin, Condominio, Dueno, RolUsuario } from '../types/domain';

interface SessionUser {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  rol: RolUsuario;
  adminData?: Admin;
  duenoData?: Dueno;
}

interface AuthContextValue {
  user: SessionUser | null;
  selectedCondominioId: number | null;
  setSelectedCondominioId: (id: number | null) => void;
  adminCondominios: Condominio[];
  login: (email: string, contrasena: string) => { ok: boolean; error?: string };
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [selectedCondominioId, setSelectedCondominioId] = useState<number | null>(null);

  const login = (email: string, contrasena: string) => {
    const normalizedEmail = email.trim().toLowerCase();

    const admin = db.admins.find(
      (a) => a.email.toLowerCase() === normalizedEmail && a.contrasena === contrasena,
    );
    if (admin) {
      if (!admin.activo) {
        return { ok: false, error: 'La cuenta de administrador se encuentra inactiva.' };
      }
      const conds = db.condominios.filter((c) => c.idAdmin === admin.id);
      setUser({
        id: admin.id,
        nombre: admin.nombre,
        apellido: admin.apellido,
        email: admin.email,
        rol: 'ADMIN',
        adminData: admin,
      });
      setSelectedCondominioId(conds[0]?.idCondominio ?? null);
      return { ok: true };
    }

    const dueno = db.duenos.find(
      (d) => d.email.toLowerCase() === normalizedEmail && d.contrasena === contrasena,
    );
    if (dueno) {
      if (!dueno.activo) {
        return { ok: false, error: 'La cuenta de dueño se encuentra inactiva.' };
      }
      setUser({
        id: dueno.id,
        nombre: dueno.nombre,
        apellido: dueno.apellido,
        email: dueno.email,
        rol: 'DUENO',
        duenoData: dueno,
      });
      setSelectedCondominioId(null);
      return { ok: true };
    }

    return { ok: false, error: 'Credenciales inválidas.' };
  };

  const logout = () => {
    setUser(null);
    setSelectedCondominioId(null);
  };

  const adminCondominios =
    user?.rol === 'ADMIN'
      ? db.condominios.filter((c) => c.idAdmin === user.id)
      : [];

  return (
    <AuthContext.Provider
      value={{
        user,
        selectedCondominioId,
        setSelectedCondominioId,
        adminCondominios,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
