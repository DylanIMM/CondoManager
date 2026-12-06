import { Building2, CreditCard, Home, Receipt, Users } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SummaryCard } from '../../components/common/SummaryCard';
import { useAuth } from '../../context/AuthContext';
import { db, formatCurrency, formatDate } from '../../services/mockService';

export function AdminDashboardPage() {
  const { selectedCondominioId } = useAuth();

  const condominio = db.condominios.find((c) => c.idCondominio === selectedCondominioId);
  const unidades = db.unidades.filter((u) => u.idCondominio === selectedCondominioId);
  const unidadIds = new Set(unidades.map((u) => u.idUnidad));

  const gastos = db.gastos.filter((g) => g.idCondominio === selectedCondominioId);
  const totalGastos = gastos.reduce((acc, g) => acc + g.monto, 0);

  const pagos = db.pagos.filter((p) => unidadIds.has(p.idUnidad));
  const totalRecaudado = pagos.reduce((acc, p) => {
    const val = db.valoresAlicuota.find((v) => v.idValorAlicuota === p.idValorAlicuota);
    return acc + (val?.monto ?? 0);
  }, 0);

  const duenosActivos = db.duenos.filter((d) => d.activo).length;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={condominio ? `${condominio.nombre} · ${condominio.ciudad}` : 'Resumen general'}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryCard
          label="Unidades"
          value={unidades.length}
          icon={<Home className="w-5 h-5" />}
          helper={`${unidades.filter((u) => u.estado === 'OCUPADA').length} ocupadas`}
        />
        <SummaryCard
          label="Dueños activos"
          value={duenosActivos}
          icon={<Users className="w-5 h-5" />}
        />
        <SummaryCard
          label="Pagos recaudados"
          value={formatCurrency(totalRecaudado)}
          icon={<CreditCard className="w-5 h-5" />}
          helper={`${pagos.length} pagos registrados`}
        />
        <SummaryCard
          label="Gastos del condominio"
          value={formatCurrency(totalGastos)}
          icon={<Receipt className="w-5 h-5" />}
          helper={`${gastos.length} gastos registrados`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/60 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-on-surface">Últimos pagos</h2>
            <Building2 className="w-4 h-4 text-on-surface-variant" />
          </div>
          {pagos.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Sin pagos registrados.</p>
          ) : (
            <div className="divide-y divide-outline-variant/40">
              {pagos.slice(0, 5).map((p) => {
                const unidad = db.unidades.find((u) => u.idUnidad === p.idUnidad);
                const val = db.valoresAlicuota.find(
                  (v) => v.idValorAlicuota === p.idValorAlicuota,
                );
                return (
                  <div key={p.idPago} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{p.concepto}</p>
                      <p className="text-xs text-on-surface-variant">
                        Unidad {unidad?.numero ?? '-'} · {formatDate(p.fecha)}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-on-surface shrink-0">
                      {formatCurrency(val?.monto ?? 0)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant/60 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-on-surface">Últimos gastos</h2>
            <Receipt className="w-4 h-4 text-on-surface-variant" />
          </div>
          {gastos.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Sin gastos registrados.</p>
          ) : (
            <div className="divide-y divide-outline-variant/40">
              {gastos.slice(0, 5).map((g) => {
                const cat = db.categorias.find((c) => c.id === g.idCategoria);
                return (
                  <div key={g.idGasto} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{g.concepto}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StatusBadge
                          label={cat?.nombre ?? 'Categoría'}
                          variant={cat?.tipo === 'RECURRENTE' ? 'info' : 'neutral'}
                        />
                        <span className="text-xs text-on-surface-variant">
                          {formatDate(g.fecha)}
                        </span>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-on-surface shrink-0">
                      {formatCurrency(g.monto)}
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
