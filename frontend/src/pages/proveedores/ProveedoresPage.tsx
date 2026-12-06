import { Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FormField, SelectField, TextareaField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { db, nextId } from '../../services/mockService';
import type { Proveedor, TipoIdentificacionProveedor } from '../../types/domain';

export function ProveedoresPage() {
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Proveedor | null>(null);
  const [detailTarget, setDetailTarget] = useState<Proveedor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Proveedor | null>(null);

  const [form, setForm] = useState({
    identificacion: 'RUC' as TipoIdentificacionProveedor,
    numeroIdentificacion: '',
    nombre: '',
    telefono: '',
    email: '',
    direccion: '',
    detalleServicio: '',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      identificacion: 'RUC',
      numeroIdentificacion: '',
      nombre: '',
      telefono: '',
      email: '',
      direccion: '',
      detalleServicio: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Proveedor) => {
    setEditing(p);
    setForm({
      identificacion: p.identificacion,
      numeroIdentificacion: p.numeroIdentificacion,
      nombre: p.nombre,
      telefono: p.telefono,
      email: p.email,
      direccion: p.direccion,
      detalleServicio: p.detalleServicio,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      const idx = db.proveedores.findIndex(
        (p) => p.idProveedor === editing.idProveedor,
      );
      if (idx >= 0) db.proveedores[idx] = { ...db.proveedores[idx], ...form };
    } else {
      db.proveedores.push({
        idProveedor: nextId(
          db.proveedores as unknown as Array<Record<string, unknown>>,
          'idProveedor',
        ),
        ...form,
      });
    }
    setModalOpen(false);
    refresh();
  };

  const columns: Column<Proveedor>[] = [
    { key: 'nombre', header: 'Proveedor', render: (p) => <span className="font-medium">{p.nombre}</span> },
    {
      key: 'identificacion',
      header: 'Identificación',
      render: (p) => `${p.identificacion}: ${p.numeroIdentificacion}`,
    },
    { key: 'telefono', header: 'Teléfono', render: (p) => p.telefono },
    { key: 'detalleServicio', header: 'Servicio', render: (p) => p.detalleServicio },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (p) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDetailTarget(p)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Consultar"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(p)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Editar"
          >
            <Edit2 className="w-4 h-4" />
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
        title="Proveedores"
        subtitle="Registro y directorio de proveedores de servicios"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Registrar proveedor
          </button>
        }
      />

      <DataTable
        data={[...db.proveedores]}
        columns={columns}
        keyExtractor={(p) => p.idProveedor}
        searchPlaceholder="Buscar proveedor o RUC/Cédula..."
        searchFilter={(p, q) =>
          `${p.nombre} ${p.numeroIdentificacion} ${p.detalleServicio}`
            .toLowerCase()
            .includes(q)
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Actualizar proveedor' : 'Registrar proveedor'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Tipo de identificación"
              required
              value={form.identificacion}
              onChange={(e) =>
                setForm({
                  ...form,
                  identificacion: e.target.value as TipoIdentificacionProveedor,
                })
              }
              options={[
                { value: 'RUC', label: 'RUC' },
                { value: 'CEDULA', label: 'Cédula' },
              ]}
            />
            <FormField
              label="Número de identificación"
              required
              value={form.numeroIdentificacion}
              onChange={(e) => setForm({ ...form, numeroIdentificacion: e.target.value })}
            />
            <FormField
              label="Nombre / Razón social"
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />
            <FormField
              label="Teléfono"
              required
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
            />
            <FormField
              label="Correo electrónico"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <FormField
              label="Dirección"
              required
              value={form.direccion}
              onChange={(e) => setForm({ ...form, direccion: e.target.value })}
            />
          </div>
          <TextareaField
            label="Detalle del servicio"
            required
            value={form.detalleServicio}
            onChange={(e) => setForm({ ...form, detalleServicio: e.target.value })}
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
              {editing ? 'Guardar cambios' : 'Registrar'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.nombre ?? 'Proveedor'}
      >
        {detailTarget && (
          <dl className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-on-surface-variant">Identificación</dt>
                <dd className="font-medium">
                  {detailTarget.identificacion}: {detailTarget.numeroIdentificacion}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Teléfono</dt>
                <dd className="font-medium">{detailTarget.telefono}</dd>
              </div>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Correo</dt>
              <dd className="font-medium">{detailTarget.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Dirección</dt>
              <dd className="font-medium">{detailTarget.direccion}</dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Detalle del servicio</dt>
              <dd className="text-on-surface-variant">{detailTarget.detalleServicio}</dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar proveedor"
        message={`¿Estás seguro de eliminar al proveedor "${deleteTarget?.nombre}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.proveedores.findIndex(
              (p) => p.idProveedor === deleteTarget.idProveedor,
            );
            if (idx >= 0) db.proveedores.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
  );
}
