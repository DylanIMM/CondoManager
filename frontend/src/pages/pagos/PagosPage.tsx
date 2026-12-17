import { Eye, FileText, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FileUpload, FormField, SelectField, TextareaField } from '../../components/forms/FormField';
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
import type { PagoAlicuota } from '../../types/domain';

export function PagosPage() {
  const { user, selectedCondominioId } = useAuth();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  useEffect(() => {
    return scheduleOverdueRecurringAlicuotas(() =>
      setVersion((version) => version + 1),
    );
  }, []);

  const [modalOpen, setModalOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<PagoAlicuota | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PagoAlicuota | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    idUnidad: '',
    idValorAlicuota: '',
    concepto: '',
    descripcion: '',
    fecha: new Date().toISOString().slice(0, 10),
  });

  const isDueno = user?.rol === 'DUENO';
  const unidadesDisponibles = isDueno
    ? db.unidades.filter((u) => u.idDueno === user?.id)
    : db.unidades.filter((u) => u.idCondominio === selectedCondominioId);

  const unidadIds = new Set(unidadesDisponibles.map((u) => u.idUnidad));
  const pagos = db.pagos.filter((p) =>
    isDueno ? p.idDueno === user?.id : unidadIds.has(p.idUnidad),
  );

  const valoresParaUnidad = form.idUnidad
    ? db.valoresAlicuota.filter(
        (v) =>
          v.idUnidad === Number(form.idUnidad) &&
          !db.pagos.some((p) => p.idValorAlicuota === v.idValorAlicuota),
      )
    : [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const unidad = db.unidades.find((u) => u.idUnidad === Number(form.idUnidad));
    const valorPagado = db.valoresAlicuota.find(
      (valor) => valor.idValorAlicuota === Number(form.idValorAlicuota),
    );
    const compId = nextId(
      db.comprobantes as unknown as Array<Record<string, unknown>>,
      'idComprobante',
    );
    db.comprobantes.push({
      idComprobante: compId,
      nombre: selectedFile?.name || `Comprobante_Pago_${Date.now()}.pdf`,
      rutaArchivo: `/uploads/comprobantes/${selectedFile?.name || 'comprobante.pdf'}`,
      tipoArchivo: selectedFile?.type || 'application/pdf',
      fechaSubida: new Date().toISOString(),
    });

    db.pagos.push({
      idPago: nextId(db.pagos as unknown as Array<Record<string, unknown>>, 'idPago'),
      idDueno: isDueno ? (user?.id ?? 3) : (unidad?.idDueno ?? 3),
      idUnidad: Number(form.idUnidad),
      idValorAlicuota: Number(form.idValorAlicuota),
      idComprobante: compId,
      concepto: form.concepto,
      descripcion: form.descripcion,
      fecha: form.fecha,
    });

    if (valorPagado) ensureNextRecurringAlicuota(valorPagado);
    setModalOpen(false);
    setSelectedFile(null);
    refresh();
  };

  const columns: Column<PagoAlicuota>[] = [
    {
      key: 'concepto',
      header: 'Concepto',
      render: (p) => <span className="font-medium">{p.concepto}</span>,
    },
    {
      key: 'unidad',
      header: 'Unidad',
      render: (p) => {
        const u = db.unidades.find((item) => item.idUnidad === p.idUnidad);
        return u?.numero ?? '-';
      },
    },
    {
      key: 'monto',
      header: 'Monto (Valor alícuota)',
      render: (p) => {
        const val = db.valoresAlicuota.find(
          (v) => v.idValorAlicuota === p.idValorAlicuota,
        );
        return <span className="font-semibold">{formatCurrency(val?.monto ?? 0)}</span>;
      },
    },
    { key: 'fecha', header: 'Fecha', render: (p) => formatDate(p.fecha) },
    {
      key: 'comprobante',
      header: 'Comprobante',
      render: (p) => {
        const comp = db.comprobantes.find((c) => c.idComprobante === p.idComprobante);
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-primary font-medium">
            <FileText className="w-3.5 h-3.5" />
            {comp?.nombre ?? '-'}
          </span>
        );
      },
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (p) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDetailTarget(p)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Ver detalle"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(p)}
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
        title={isDueno ? 'Pagos Alícuotas' : 'Pagos de Alícuotas'}
        subtitle={
          isDueno
            ? 'Registra y consulta tus pagos de alícuotas y comprobantes'
            : 'Pagos realizados por los dueños (ingresos del condominio)'
        }
        actions={
          isDueno ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Registrar pago
            </button>
          ) : undefined
        }
      />

      <DataTable
        data={pagos}
        columns={columns}
        keyExtractor={(p) => p.idPago}
        searchPlaceholder="Buscar por concepto..."
        searchFilter={(p, q) => p.concepto.toLowerCase().includes(q)}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar pago de alícuota"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <SelectField
            label="Unidad inmobiliaria"
            required
            placeholder="Seleccionar unidad"
            value={form.idUnidad}
            onChange={(e) =>
              setForm({ ...form, idUnidad: e.target.value, idValorAlicuota: '' })
            }
            options={unidadesDisponibles.map((u) => ({
              value: u.idUnidad,
              label: `Unidad ${u.numero}`,
            }))}
          />
          <SelectField
            label="Valor de alícuota"
            required
            placeholder="Seleccionar valor"
            value={form.idValorAlicuota}
            onChange={(e) => setForm({ ...form, idValorAlicuota: e.target.value })}
            options={valoresParaUnidad.map((v) => {
              const tipo = db.tiposAlicuota.find(
                (t) => t.idTipoAlicuota === v.idTipoAlicuota,
              );
              return {
                value: v.idValorAlicuota,
                label: `${tipo?.nombre ?? 'Alícuota'} - ${formatCurrency(v.monto)} (Límite: ${formatDate(v.fechaLimite)})`,
              };
            })}
          />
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
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Registrar pago
            </button>
            <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar pago"
        message={`¿Estás seguro de eliminar el pago "${deleteTarget?.concepto}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.pagos.findIndex((p) => p.idPago === deleteTarget.idPago);
            if (idx >= 0) db.pagos.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="Detalle de pago"
      >
        {detailTarget && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">Concepto</dt>
              <dd className="font-semibold">{detailTarget.concepto}</dd>
              <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar pago"
        message={`¿Estás seguro de eliminar el pago "${deleteTarget?.concepto}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.pagos.findIndex((p) => p.idPago === deleteTarget.idPago);
            if (idx >= 0) db.pagos.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Descripción</dt>
              <dd className="text-on-surface-variant">{detailTarget.descripcion || '-'}</dd>
              <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar pago"
        message={`¿Estás seguro de eliminar el pago "${deleteTarget?.concepto}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.pagos.findIndex((p) => p.idPago === deleteTarget.idPago);
            if (idx >= 0) db.pagos.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-on-surface-variant">Fecha</dt>
                <dd className="font-medium">{formatDate(detailTarget.fecha)}</dd>
                <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar pago"
        message={`¿Estás seguro de eliminar el pago "${deleteTarget?.concepto}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.pagos.findIndex((p) => p.idPago === deleteTarget.idPago);
            if (idx >= 0) db.pagos.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Monto</dt>
                <dd className="font-semibold">
                  {formatCurrency(
                    db.valoresAlicuota.find(
                      (v) => v.idValorAlicuota === detailTarget.idValorAlicuota,
                    )?.monto ?? 0,
                  )}
                </dd>
                <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar pago"
        message={`¿Estás seguro de eliminar el pago "${deleteTarget?.concepto}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.pagos.findIndex((p) => p.idPago === deleteTarget.idPago);
            if (idx >= 0) db.pagos.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
              <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar pago"
        message={`¿Estás seguro de eliminar el pago "${deleteTarget?.concepto}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.pagos.findIndex((p) => p.idPago === deleteTarget.idPago);
            if (idx >= 0) db.pagos.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
          </dl>
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar pago"
        message={`¿Estás seguro de eliminar el pago "${deleteTarget?.concepto}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.pagos.findIndex((p) => p.idPago === deleteTarget.idPago);
            if (idx >= 0) db.pagos.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
  );
}
