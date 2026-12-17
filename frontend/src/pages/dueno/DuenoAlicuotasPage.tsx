import { CreditCard, Eye, FileText } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/feedback/Modal';
import { FileUpload, FormField, TextareaField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import {
  db,
  ensureNextRecurringAlicuota,
  formatCurrency,
  formatDate,
  nextId,
  scheduleOverdueRecurringAlicuotas,
} from '../../services/mockService';
import type { PagoAlicuota, ValorAlicuota } from '../../types/domain';

interface DuenoAlicuotaRow {
  valor: ValorAlicuota;
  unidadNumero: string;
  tipoNombre: string;
  pago: PagoAlicuota | null;
  estado: 'PAGADA' | 'PENDIENTE';
}

export function DuenoAlicuotasPage() {
  const { user } = useAuth();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  useEffect(() => {
    return scheduleOverdueRecurringAlicuotas(() =>
      setVersion((version) => version + 1),
    );
  }, []);

  const [estadoFilter, setEstadoFilter] = useState<'TODOS' | 'PAGADA' | 'PENDIENTE'>('TODOS');
  const [payTarget, setPayTarget] = useState<DuenoAlicuotaRow | null>(null);
  const [detailTarget, setDetailTarget] = useState<DuenoAlicuotaRow | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    concepto: '',
    descripcion: '',
    fecha: new Date().toISOString().slice(0, 10),
  });

  const misUnidades = db.unidades.filter((u) => u.idDueno === user?.id);
  const unidadIds = new Set(misUnidades.map((u) => u.idUnidad));

  const rows: DuenoAlicuotaRow[] = db.valoresAlicuota
    .filter((v) => unidadIds.has(v.idUnidad))
    .map((v) => {
      const unidad = misUnidades.find((u) => u.idUnidad === v.idUnidad);
      const tipo = db.tiposAlicuota.find(
        (t) => t.idTipoAlicuota === v.idTipoAlicuota,
      );
      const pago =
        db.pagos.find((p) => p.idValorAlicuota === v.idValorAlicuota) ?? null;

      return {
        valor: v,
        unidadNumero: unidad?.numero ?? '-',
        tipoNombre: tipo?.nombre ?? '-',
        pago,
        estado: pago ? ('PAGADA' as const) : ('PENDIENTE' as const),
      };
    })
    .filter((r) => (estadoFilter === 'TODOS' ? true : r.estado === estadoFilter));

  const openPayModal = (row: DuenoAlicuotaRow) => {
    setPayTarget(row);
    setSelectedFile(null);
    setForm({
      concepto: `${row.tipoNombre} - Unidad ${row.unidadNumero}`,
      descripcion: '',
      fecha: new Date().toISOString().slice(0, 10),
    });
  };

  const handlePaySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;

    const compId = nextId(
      db.comprobantes as unknown as Array<Record<string, unknown>>,
      'idComprobante',
    );
    db.comprobantes.push({
      idComprobante: compId,
      nombre: selectedFile?.name || `Comprobante_${payTarget.unidadNumero}_${Date.now()}.pdf`,
      rutaArchivo: `/uploads/comprobantes/${selectedFile?.name || 'comprobante.pdf'}`,
      tipoArchivo: selectedFile?.type || 'application/pdf',
      fechaSubida: new Date().toISOString(),
    });

    db.pagos.push({
      idPago: nextId(db.pagos as unknown as Array<Record<string, unknown>>, 'idPago'),
      idDueno: user?.id ?? 3,
      idUnidad: payTarget.valor.idUnidad,
      idValorAlicuota: payTarget.valor.idValorAlicuota,
      idComprobante: compId,
      concepto: form.concepto,
      descripcion: form.descripcion,
      fecha: form.fecha,
    });

    ensureNextRecurringAlicuota(payTarget.valor);
    setPayTarget(null);
    setSelectedFile(null);
    refresh();
  };

  const columns: Column<DuenoAlicuotaRow>[] = [
    {
      key: 'unidad',
      header: 'Unidad',
      render: (r) => <span className="font-semibold">{r.unidadNumero}</span>,
    },
    { key: 'tipo', header: 'Tipo de alícuota', render: (r) => r.tipoNombre },
    {
      key: 'monto',
      header: 'Monto',
      render: (r) => <span className="font-semibold">{formatCurrency(r.valor.monto)}</span>,
    },
    {
      key: 'fechaInicio',
      header: 'Fecha inicio',
      render: (r) => formatDate(r.valor.fechaInicio),
    },
    {
      key: 'fechaLimite',
      header: 'Fecha límite',
      render: (r) => formatDate(r.valor.fechaLimite),
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (r) => (
        <StatusBadge
          label={r.estado === 'PAGADA' ? 'Pagada' : 'Pendiente'}
          variant={r.estado === 'PAGADA' ? 'success' : 'warning'}
        />
      ),
    },
    {
      key: 'acciones',
      header: 'Acción',
      render: (r) =>
        r.estado === 'PAGADA' ? (
          <button
            type="button"
            onClick={() => setDetailTarget(r)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <Eye className="w-3.5 h-3.5" />
            Ver pago
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openPayModal(r)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-xs font-semibold transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5" />
            Registrar pago
          </button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Mis alícuotas y pagos"
        subtitle="Consulta tus obligaciones y registra tus pagos"
      />

      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => r.valor.idValorAlicuota}
        searchPlaceholder="Buscar por unidad o tipo..."
        searchFilter={(r, q) =>
          `${r.unidadNumero} ${r.tipoNombre}`.toLowerCase().includes(q)
        }
        toolbar={
          <select
            value={estadoFilter}
            onChange={(e) =>
              setEstadoFilter(e.target.value as 'TODOS' | 'PAGADA' | 'PENDIENTE')
            }
            className="text-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="PAGADA">Pagadas</option>
            <option value="PENDIENTE">Pendientes</option>
          </select>
        }
      />

      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Registrar pago de alícuota"
      >
        {payTarget && (
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <div className="p-3 rounded-lg bg-surface-container-low/60 text-sm flex items-center justify-between">
              <span>
                Unidad <strong>{payTarget.unidadNumero}</strong> · {payTarget.tipoNombre}
              </span>
              <span className="font-bold text-primary">
                {formatCurrency(payTarget.valor.monto)}
              </span>
            </div>

            <FormField
              label="Concepto"
              required
              value={form.concepto}
              onChange={(e) => setForm({ ...form, concepto: e.target.value })}
            />
            <FormField
              label="Fecha de pago"
              type="date"
              required
              value={form.fecha}
              onChange={(e) => setForm({ ...form, fecha: e.target.value })}
            />
            <TextareaField
              label="Descripción"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            />
            <FileUpload
              label="Comprobante de pago"
              required
              fileName={selectedFile?.name}
              onFileSelect={setSelectedFile}
            />

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
              >
                Confirmar pago
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="Detalle del pago"
      >
        {detailTarget?.pago && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">Concepto</dt>
              <dd className="font-semibold">{detailTarget.pago.concepto}</dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Descripción</dt>
              <dd className="text-on-surface-variant">
                {detailTarget.pago.descripcion || '-'}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-on-surface-variant">Fecha de pago</dt>
                <dd className="font-medium">{formatDate(detailTarget.pago.fecha)}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Monto</dt>
                <dd className="font-semibold">
                  {formatCurrency(detailTarget.valor.monto)}
                </dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Comprobante</dt>
              <dd className="inline-flex items-center gap-1.5 text-primary font-medium mt-0.5">
                <FileText className="w-4 h-4" />
                {db.comprobantes.find(
                  (c) => c.idComprobante === detailTarget.pago?.idComprobante,
                )?.nombre ?? '-'}
              </dd>
            </div>
          </dl>
        )}
      </Modal>
    </div>
  );
}
