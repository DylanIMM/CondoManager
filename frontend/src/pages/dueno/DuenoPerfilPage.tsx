import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../services/mockService';

export function DuenoPerfilPage() {
  const { user } = useAuth();
  const dueno = user?.duenoData;

  if (!dueno) return null;

  return (
    <div>
      <PageHeader title="Mi perfil" subtitle="Información personal del propietario" />

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/60 p-6 max-w-2xl">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-outline-variant/40">
          <div>
            <h2 className="text-lg font-bold text-on-surface">
              {dueno.nombre} {dueno.apellido}
            </h2>
            <p className="text-sm text-on-surface-variant">{dueno.email}</p>
          </div>
          <StatusBadge
            label={dueno.activo ? 'Activo' : 'Inactivo'}
            variant={dueno.activo ? 'success' : 'error'}
          />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs text-on-surface-variant">Tipo de identificación</dt>
            <dd className="font-medium mt-0.5">{dueno.identificacion}</dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">Número de identificación</dt>
            <dd className="font-medium mt-0.5">{dueno.numeroIdentificacion}</dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">Teléfono</dt>
            <dd className="font-medium mt-0.5">{dueno.telefono}</dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">Fecha de compra</dt>
            <dd className="font-medium mt-0.5">{formatDate(dueno.fechaCompra)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
