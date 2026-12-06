import { Eye, FileText, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { db, formatDate } from '../../services/mockService';
import type { Comprobante } from '../../types/domain';

export function ComprobantesPage() {
  const { user } = useAuth();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  const [viewerTarget, setViewerTarget] = useState<Comprobante | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Comprobante | null>(null);

  const isDueno = user?.rol === 'DUENO';
  const duenoPagoCompIds = new Set(
    db.pagos.filter((p) => p.idDueno === user?.id).map((p) => p.idComprobante),
  );

  const comprobantes = isDueno
    ? db.comprobantes.filter((c) => duenoPagoCompIds.has(c.idComprobante))
    : [...db.comprobantes];

  const getOrigen = (idComprobante: number) => {
    const pago = db.pagos.find((p) => p.idComprobante === idComprobante);
    if (pago) return { tipo: 'Pago de alícuota', detalle: pago.concepto };
    const gasto = db.gastos.find((g) => g.idComprobante === idComprobante);
    if (gasto) return { tipo: 'Gasto', detalle: gasto.concepto };
    return { tipo: 'Otro', detalle: '-' };
  };

  const columns: Column<Comprobante>[] = [
    {
      key: 'nombre',
      header: 'Archivo',
      render: (c) => (
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary shrink-0" />
          <span className="font-medium">{c.nombre}</span>
        </div>
      ),
    },
    {
      key: 'origen',
      header: 'Asociado a',
      render: (c) => {
        const origen = getOrigen(c.idComprobante);
        return (
          <div>
            <StatusBadge
              label={origen.tipo}
              variant={origen.tipo === 'Pago de alícuota' ? 'success' : 'info'}
            />
            <p className="text-xs text-on-surface-variant mt-1">{origen.detalle}</p>
          </div>
        );
      },
    },
    { key: 'tipoArchivo', header: 'Tipo', render: (c) => c.tipoArchivo },
    { key: 'fechaSubida', header: 'Fecha de subida', render: (c) => formatDate(c.fechaSubida) },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (c) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewerTarget(c)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-primary hover:bg-surface-container-low"
          >
            <Eye className="w-4 h-4" />
            Visualizar
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(c)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error"
            title="Eliminar"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Comprobantes"
        subtitle="Archivos de respaldo asociados a pagos y gastos"
      />

      <DataTable
        data={comprobantes}
        columns={columns}
        keyExtractor={(c) => c.idComprobante}
        searchPlaceholder="Buscar por nombre de archivo..."
        searchFilter={(c, q) => c.nombre.toLowerCase().includes(q)}
      />

      <Modal
        open={Boolean(viewerTarget)}
        onClose={() => setViewerTarget(null)}
        title={viewerTarget?.nombre ?? 'Comprobante'}
        size="lg"
      >
        {viewerTarget && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm bg-surface-container-low/50 p-4 rounded-lg">
              <div>
                <span className="text-xs text-on-surface-variant block">Tipo de archivo</span>
                <span className="font-medium">{viewerTarget.tipoArchivo}</span>
              </div>
              <div>
                <span className="text-xs text-on-surface-variant block">Fecha de subida</span>
                <span className="font-medium">{formatDate(viewerTarget.fechaSubida)}</span>
              </div>
              <div className="col-span-2">
                <span className="text-xs text-on-surface-variant block">Ruta</span>
                <span className="font-mono text-xs">{viewerTarget.rutaArchivo}</span>
              </div>
            </div>
            <div className="border border-outline-variant/60 rounded-lg p-8 text-center bg-surface-container-lowest">
              <FileText className="w-12 h-12 text-primary mx-auto mb-2" />
              <p className="text-sm font-medium text-on-surface">{viewerTarget.nombre}</p>
              <p className="text-xs text-on-surface-variant mt-1">
                Vista previa simulada del archivo de respaldo.
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar comprobante"
        message={`¿Estás seguro de eliminar el comprobante "${deleteTarget?.nombre}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.comprobantes.findIndex(
              (c) => c.idComprobante === deleteTarget.idComprobante,
            );
            if (idx >= 0) db.comprobantes.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
  );
}
