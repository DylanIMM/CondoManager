import { Building2, Lock, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@condomanager.ec');
  const [contrasena, setContrasena] = useState('admin123');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = login(email, contrasena);
    if (!result.ok) {
      setError(result.error || 'Error al iniciar sesión.');
      return;
    }
    if (email.trim().toLowerCase().includes('dueno')) {
      navigate('/dueno/dashboard');
    } else {
      navigate('/admin/dashboard');
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setContrasena(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen flex bg-background">
      <section className="hidden lg:flex lg:w-7/12 bg-primary-container text-on-primary relative flex-col justify-between p-12 overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#316bf3 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-on-primary">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base font-bold text-on-primary block">CondoManager</span>
            <span className="text-xs text-on-primary-container uppercase tracking-wider">
              Gestión de Condominios
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-4xl font-bold text-on-primary leading-tight mb-4">
            Administración de condominios y unidades inmobiliarias
          </h1>
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/15 mt-6">
            <div>
              <span className="text-[11px] text-on-primary-container uppercase block">Roles</span>
              <span className="text-base font-semibold text-on-primary mt-1 block">
                Admin / Dueño
              </span>
            </div>
            <div>
              <span className="text-[11px] text-on-primary-container uppercase block">Inmuebles</span>
              <span className="text-base font-semibold text-on-primary mt-1 block">
                Edificio / Conjunto
              </span>
            </div>
            <div>
              <span className="text-[11px] text-on-primary-container uppercase block">Respaldo</span>
              <span className="text-base font-semibold text-on-primary mt-1 block">
                Comprobantes
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-on-primary-container pt-6 border-t border-white/15">
          CondoManager · Plataforma Administrativa
        </div>
      </section>

      <section className="w-full lg:w-5/12 bg-surface-container-lowest flex flex-col justify-center p-6 sm:p-12 lg:p-16">
        <div className="max-w-md w-full mx-auto">
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-on-primary">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-on-surface">CondoManager</span>
          </div>

          <h2 className="text-2xl font-bold text-on-surface mb-1">Iniciar sesión</h2>
          <p className="text-sm text-on-surface-variant mb-6">
            Ingresa tus credenciales de acceso
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-error-container text-on-error-container text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-email" className="text-xs font-semibold text-on-surface">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-xs font-semibold text-on-surface">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold transition-colors"
            >
              Ingresar
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-outline-variant/50">
            <p className="text-xs font-medium text-on-surface-variant mb-2.5">
              Accesos de demostración:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin@condomanager.ec', 'admin123')}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-outline-variant hover:bg-surface-container-low text-on-surface transition-colors"
              >
                Administrador
              </button>
              <button
                type="button"
                onClick={() => fillDemo('dueno@condomanager.ec', 'dueno123')}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-outline-variant hover:bg-surface-container-low text-on-surface transition-colors"
              >
                Dueño
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
