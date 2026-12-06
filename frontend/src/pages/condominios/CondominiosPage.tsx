import { Building2, Edit2, Eye, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FormField, SelectField, TextareaField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { db, nextId } from '../../services/mockService';
import type { Condominio, TipoCondominio } from '../../types/domain';

export function CondominiosPage() {
  const { user } = useAuth();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [modalOpen, setModalOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<Condominio | null>(null);
  const [editing, setEditing] = useState<Condominio | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Condominio | null>(null);

  const [form, setForm] = useState({
    nombre: '',
    tipo: 'EDIFICIO' as TipoCondominio,
    direccion: '',
    ciudad: '',
    provincia: '',
    pais: 'Ecuador',
    telefono: '',
    email: '',
    descripcion: '',
  });

  const condominios = db.condominios.filter((c) => c.idAdmin === user?.id);

  const openCreate = () => {
    setEditing(null);
    setForm({
      nombre: '',
      tipo: 'EDIFICIO',
      direccion: '',
      ciudad: '',
      provincia: '',
      pais: 'Ecuador',
      telefono: '',
      email: '',
      descripcion: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Condominio) => {
    setEditing(c);
    setForm({
      nombre: c.nombre,
      tipo: c.tipo,
      direccion: c.direccion,
      ciudad: c.ciudad,
      provincia: c.provincia,
      pais: c.pais,
      telefono: c.telefono,
      email: c.email,
      descripcion: c.descripcion,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      const idx = db.condominios.findIndex((c) => c.idCondominio === editing.idCondominio);
      if (idx >= 0) {
        db.condominios[idx] = { ...db.condominios[idx], ...form };
      }
    } else {
      db.condominios.push({
        idCondominio: nextId(
          db.condominios as unknown as Array<Record<string, unknown>>,
          'idCondominio',
        ),
        idAdmin: user?.id ?? 1,
        ...form,
      });
    }
    setModalOpen(false);
    refresh();
  };

  const columns: Column<Condominio>[] = [
    {
      key: 'nombre',
      header: 'Condominio',
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-surface-container-low text-primary flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <p className="font-medium text-on-surface">{c.nombre}</p>
            <p className="text-xs text-on-surface-variant">{c.direccion}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'tipo',
      header: 'Tipo',
      render: (c) => (
        <StatusBadge
          label={c.tipo === 'EDIFICIO' ? 'Edificio' : 'Conjunto habitacional'}
          variant="info"
        />
      ),
    },
    {
      key: 'ubicacion',
      header: 'Ciudad / Provincia',
      render: (c) => `${c.ciudad}, ${c.provincia}`,
    },
    { key: 'telefono', header: 'Teléfono', render: (c) => c.telefono },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (c) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDetailTarget(c)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Consultar"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(c)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Editar"
          >
            <Edit2 className="w-4 h-4" />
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
        title="Condominios"
        subtitle="Edificios y conjuntos habitacionales"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Registrar condominio
          </button>
        }
      />

      <DataTable
        data={condominios}
        columns={columns}
        keyExtractor={(c) => c.idCondominio}
        searchPlaceholder="Buscar condominio o ciudad..."
        searchFilter={(c, q) =>
          `${c.nombre} ${c.ciudad} ${c.direccion}`.toLowerCase().includes(q)
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Actualizar condominio' : 'Registrar condominio'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Nombre"
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />
            <SelectField
              label="Tipo"
              required
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoCondominio })}
              options={[
                { value: 'EDIFICIO', label: 'Edificio' },
                { value: 'CONJUNTO_HABITACIONAL', label: 'Conjunto habitacional' },
              ]}
            />
            <FormField
              label="Dirección"
              required
              value={form.direccion}
              onChange={(e) => setForm({ ...form, direccion: e.target.value })}
            />
            <FormField
              label="Ciudad"
              required
              value={form.ciudad}
              onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
            />
            <FormField
              label="Provincia"
              required
              value={form.provincia}
              onChange={(e) => setForm({ ...form, provincia: e.target.value })}
            />
            <FormField
              label="País"
              required
              value={form.pais}
              onChange={(e) => setForm({ ...form, pais: e.target.value })}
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
          </div>
          <TextareaField
            label="Descripción"
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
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
        title={detailTarget?.nombre ?? 'Detalle'}
        size="md"
      >
        {detailTarget && (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">Tipo</dt>
              <dd className="font-medium mt-0.5">
                {detailTarget.tipo === 'EDIFICIO' ? 'Edificio' : 'Conjunto habitacional'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Teléfono</dt>
              <dd className="font-medium mt-0.5">{detailTarget.telefono}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-on-surface-variant">Dirección</dt>
              <dd className="font-medium mt-0.5">
                {detailTarget.direccion}, {detailTarget.ciudad}, {detailTarget.provincia},{' '}
                {detailTarget.pais}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-on-surface-variant">Correo</dt>
              <dd className="font-medium mt-0.5">{detailTarget.email}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-on-surface-variant">Descripción</dt>
              <dd className="mt-0.5 text-on-surface-variant">{detailTarget.descripcion || '-'}</dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar condominio"
        message={`¿Estás seguro de eliminar el condominio "${deleteTarget?.nombre}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.condominios.findIndex(
              (c) => c.idCondominio === deleteTarget.idCondominio,
            );
            if (idx >= 0) db.condominios.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
  );
}
