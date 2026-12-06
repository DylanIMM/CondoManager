import { Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FileUpload, FormField, SelectField, TextareaField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { db, formatCurrency, formatDate, nextId } from '../../services/mockService';
import type { Gasto } from '../../types/domain';

export function GastosPage() {
  const { selectedCondominioId } = useAuth();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Gasto | null>(null);
  const [detailTarget, setDetailTarget] = useState<Gasto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Gasto | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    idCategoria: '',
    idProveedor: '',
    concepto: '',
    descripcion: '',
    monto: '',
    fecha: new Date().toISOString().slice(0, 10),
  });

  const gastos = db.gastos.filter((g) => g.idCondominio === selectedCondominioId);

  const openCreate = () => {
    setEditing(null);
    setSelectedFile(null);
    setForm({
      idCategoria: '',
      idProveedor: '',
      concepto: '',
      descripcion: '',
      monto: '',
      fecha: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEdit = (g: Gasto) => {
    setEditing(g);
    setSelectedFile(null);
    setForm({
      idCategoria: String(g.idCategoria),
      idProveedor: String(g.idProveedor),
      concepto: g.concepto,
      descripcion: g.descripcion,
      monto: String(g.monto),
      fecha: g.fecha.slice(0, 10),
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      const idx = db.gastos.findIndex((g) => g.idGasto === editing.idGasto);
      if (idx >= 0) {
        db.gastos[idx] = {
          ...db.gastos[idx],
          idCategoria: Number(form.idCategoria),
          idProveedor: Number(form.idProveedor),
          concepto: form.concepto,
          descripcion: form.descripcion,
          monto: Number(form.monto),
          fecha: form.fecha,
        };
      }
    } else {
      const compId = nextId(
        db.comprobantes as unknown as Array<Record<string, unknown>>,
        'idComprobante',
      );
      db.comprobantes.push({
        idComprobante: compId,
        nombre: selectedFile?.name || `Factura_Gasto_${Date.now()}.pdf`,
        rutaArchivo: `/uploads/comprobantes/${selectedFile?.name || 'factura.pdf'}`,
        tipoArchivo: selectedFile?.type || 'application/pdf',
        fechaSubida: new Date().toISOString(),
      });

      db.gastos.push({
        idGasto: nextId(db.gastos as unknown as Array<Record<string, unknown>>, 'idGasto'),
        idCondominio: selectedCondominioId ?? 1,
        idCategoria: Number(form.idCategoria),
        idProveedor: Number(form.idProveedor),
        idComprobante: compId,
        concepto: form.concepto,
        descripcion: form.descripcion,
        monto: Number(form.monto),
        fecha: form.fecha,
      });
    }
    setModalOpen(false);
    refresh();
  };

  const columns: Column<Gasto>[] = [
    {
      key: 'concepto',
      header: 'Concepto',
      render: (g) => <span className="font-medium">{g.concepto}</span>,
    },
    {
      key: 'categoria',
      header: 'Categoría',
      render: (g) => {
        const cat = db.categorias.find((c) => c.id === g.idCategoria);
        return (
          <StatusBadge
            label={cat?.nombre ?? '-'}
            variant={cat?.tipo === 'RECURRENTE' ? 'info' : 'neutral'}
          />
        );
      },
    },
    {
      key: 'proveedor',
      header: 'Proveedor',
      render: (g) => {
        const prov = db.proveedores.find((p) => p.idProveedor === g.idProveedor);
        return prov?.nombre ?? '-';
      },
    },
    {
      key: 'monto',
      header: 'Monto',
      render: (g) => <span className="font-semibold">{formatCurrency(g.monto)}</span>,
    },
    { key: 'fecha', header: 'Fecha', render: (g) => formatDate(g.fecha) },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (g) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDetailTarget(g)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Ver detalle"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(g)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Editar"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(g)}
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
        title="Gastos"
        subtitle="Registro y control de egresos del condominio"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Registrar gasto
          </button>
        }
      />

      <DataTable
        data={gastos}
        columns={columns}
        keyExtractor={(g) => g.idGasto}
        searchPlaceholder="Buscar por concepto..."
        searchFilter={(g, q) => g.concepto.toLowerCase().includes(q)}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Actualizar gasto' : 'Registrar gasto'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Categoría"
              required
              placeholder="Seleccionar categoría"
              value={form.idCategoria}
              onChange={(e) => setForm({ ...form, idCategoria: e.target.value })}
              options={db.categorias.map((c) => ({ value: c.id, label: c.nombre }))}
            />
            <SelectField
              label="Proveedor"
              required
              placeholder="Seleccionar proveedor"
              value={form.idProveedor}
              onChange={(e) => setForm({ ...form, idProveedor: e.target.value })}
              options={db.proveedores.map((p) => ({
                value: p.idProveedor,
                label: p.nombre,
              }))}
            />
            <FormField
              label="Concepto"
              required
              value={form.concepto}
              onChange={(e) => setForm({ ...form, concepto: e.target.value })}
            />
            <FormField
              label="Monto (USD)"
              type="number"
              step="0.01"
              required
              value={form.monto}
              onChange={(e) => setForm({ ...form, monto: e.target.value })}
            />
            <FormField
              label="Fecha"
              type="date"
              required
              value={form.fecha}
              onChange={(e) => setForm({ ...form, fecha: e.target.value })}
            />
          </div>
          <TextareaField
            label="Descripción"
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          />
          {!editing && (
            <FileUpload
              label="Comprobante de respaldo"
              required
              fileName={selectedFile?.name}
              onFileSelect={setSelectedFile}
            />
          )}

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
              {editing ? 'Guardar cambios' : 'Registrar'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="Detalle de gasto"
      >
        {detailTarget && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">Concepto</dt>
              <dd className="font-semibold">{detailTarget.concepto}</dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Descripción</dt>
              <dd className="text-on-surface-variant">{detailTarget.descripcion || '-'}</dd>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-on-surface-variant">Monto</dt>
                <dd className="font-semibold">{formatCurrency(detailTarget.monto)}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Fecha</dt>
                <dd className="font-medium">{formatDate(detailTarget.fecha)}</dd>
              </div>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar gasto"
        message={`¿Estás seguro de eliminar el gasto "${deleteTarget?.concepto}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.gastos.findIndex((g) => g.idGasto === deleteTarget.idGasto);
            if (idx >= 0) db.gastos.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
  );
}
