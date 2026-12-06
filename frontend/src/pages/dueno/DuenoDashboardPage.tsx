import { CreditCard, FileCheck, Home, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SummaryCard } from '../../components/common/SummaryCard';
import { useAuth } from '../../context/AuthContext';
import { db, formatCurrency, formatDate } from '../../services/mockService';

export function DuenoDashboardPage() {
  const { user } = useAuth();

  const misUnidades = db.unidades.filter((u) => u.idDueno === user?.id);
  const unidadIds = new Set(misUnidades.map((u) => u.idUnidad));
  const misValores = db.valoresAlicuota.filter((v) => unidadIds.has(v.idUnidad));
  const misPagos = db.pagos.filter((p) => p.idDueno === user?.id);

  return (
    <div>
      <PageHeader
        title="Dashboard personal"
        subtitle={`Bienvenido, ${user?.nombre} ${user?.apellido}`}
        actions={
          <Link
            to="/dueno/registrar-pago"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold"
          >
            <CreditCard className="w-4 h-4" />
            Registrar pago
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryCard
          label="Mis unidades"
          value={misUnidades.length}
          icon={<Home className="w-5 h-5" />}
        />
        <SummaryCard
          label="Alícuotas asignadas"
          value={misValores.length}
          icon={<Wallet className="w-5 h-5" />}
        />
        <SummaryCard
          label="Pagos realizados"
          value={misPagos.length}
          icon={<CreditCard className="w-5 h-5" />}
        />
        <SummaryCard
          label="Comprobantes"
          value={misPagos.length}
          icon={<FileCheck className="w-5 h-5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/60 p-5">
          <h2 className="text-base font-semibold text-on-surface mb-4">Mis unidades</h2>
          {misUnidades.length === 0 ? (
            <p className="text-sm text-on-surface-variant">No tienes unidades asignadas.</p>
          ) : (
            <div className="divide-y divide-outline-variant/40">
              {misUnidades.map((u) => {
                const condo = db.condominios.find(
                  (c) => c.idCondominio === u.idCondominio,
                );
                return (
                  <div key={u.idUnidad} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-on-surface">
                        Unidad {u.numero} · Piso {u.piso}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {condo?.nombre ?? '-'} · {u.metraje} m²
                      </p>
                    </div>
                    <StatusBadge label={u.estado} variant="info" />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/60 p-5">
          <h2 className="text-base font-semibold text-on-surface mb-4">Últimos pagos</h2>
          {misPagos.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Sin pagos registrados.</p>
          ) : (
            <div className="divide-y divide-outline-variant/40">
              {misPagos.slice(0, 5).map((p) => {
                const val = db.valoresAlicuota.find(
                  (v) => v.idValorAlicuota === p.idValorAlicuota,
                );
                return (
                  <div key={p.idPago} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">
                        {p.concepto}
                      </p>
                      <p className="text-xs text-on-surface-variant">{formatDate(p.fecha)}</p>
                    </div>
                    <span className="text-sm font-semibold shrink-0">
                      {formatCurrency(val?.monto ?? 0)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
