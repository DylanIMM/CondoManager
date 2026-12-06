import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../services/mockService';
import type { UnidadInmobiliaria } from '../../types/domain';

export function DuenoUnidadesPage() {
  const { user } = useAuth();
  const misUnidades = db.unidades.filter((u) => u.idDueno === user?.id);

  const columns: Column<UnidadInmobiliaria>[] = [
    { key: 'numero', header: 'Unidad', render: (u) => <span className="font-semibold">{u.numero}</span> },
    {
      key: 'condominio',
      header: 'Condominio',
      render: (u) =>
        db.condominios.find((c) => c.idCondominio === u.idCondominio)?.nombre ?? '-',
    },
    { key: 'piso', header: 'Piso', render: (u) => u.piso },
    { key: 'metraje', header: 'Metraje', render: (u) => `${u.metraje} m²` },
    {
      key: 'estado',
      header: 'Estado',
      render: (u) => <StatusBadge label={u.estado} variant="info" />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Mis unidades inmobiliarias"
        subtitle="Propiedades asociadas a tu cuenta"
      />
      <DataTable
        data={misUnidades}
        columns={columns}
        keyExtractor={(u) => u.idUnidad}
      />
    </div>
  );
}
