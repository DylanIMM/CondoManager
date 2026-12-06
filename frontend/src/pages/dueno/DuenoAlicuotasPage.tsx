import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { db, formatCurrency, formatDate } from '../../services/mockService';
import type { ValorAlicuota } from '../../types/domain';

export function DuenoAlicuotasPage() {
  const { user } = useAuth();
  const unidadIds = new Set(
    db.unidades.filter((u) => u.idDueno === user?.id).map((u) => u.idUnidad),
  );
  const valores = db.valoresAlicuota.filter((v) => unidadIds.has(v.idUnidad));

  const columns: Column<ValorAlicuota>[] = [
    {
      key: 'unidad',
      header: 'Unidad',
      render: (v) =>
        db.unidades.find((u) => u.idUnidad === v.idUnidad)?.numero ?? '-',
    },
    {
      key: 'tipo',
      header: 'Tipo de alícuota',
      render: (v) =>
        db.tiposAlicuota.find((t) => t.idTipoAlicuota === v.idTipoAlicuota)?.nombre ?? '-',
    },
    {
      key: 'monto',
      header: 'Monto',
      render: (v) => <span className="font-semibold">{formatCurrency(v.monto)}</span>,
    },
    { key: 'fechaInicio', header: 'Fecha inicio', render: (v) => formatDate(v.fechaInicio) },
    { key: 'fechaLimite', header: 'Fecha límite', render: (v) => formatDate(v.fechaLimite) },
    {
      key: 'estado',
      header: 'Estado',
      render: (v) => {
        const pagada = db.pagos.some((p) => p.idValorAlicuota === v.idValorAlicuota);
        return (
          <StatusBadge
            label={pagada ? 'Pagada' : 'Pendiente'}
            variant={pagada ? 'success' : 'warning'}
          />
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Mis alícuotas"
        subtitle="Valores de alícuota asignados a tus unidades"
      />
      <DataTable
        data={valores}
        columns={columns}
        keyExtractor={(v) => v.idValorAlicuota}
      />
    </div>
  );
}
