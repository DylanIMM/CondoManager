import { Edit2, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FormField, SelectField, TextareaField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { db, nextId } from '../../services/mockService';
import type { Categoria, TipoCategoria } from '../../types/domain';

export function CategoriasPage() {
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Categoria | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Categoria | null>(null);
  const [form, setForm] = useState({
    nombre: '',
    descripcion: '',
    tipo: 'RECURRENTE' as TipoCategoria,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ nombre: '', descripcion: '', tipo: 'RECURRENTE' });
    setModalOpen(true);
  };

  const openEdit = (c: Categoria) => {
    setEditing(c);
    setForm({ nombre: c.nombre, descripcion: c.descripcion, tipo: c.tipo });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      const idx = db.categorias.findIndex((c) => c.id === editing.id);
      if (idx >= 0) db.categorias[idx] = { ...db.categorias[idx], ...form };
    } else {
      db.categorias.push({
        id: nextId(db.categorias as unknown as Array<Record<string, unknown>>, 'id'),
        ...form,
      });
    }
    setModalOpen(false);
    refresh();
  };

  const columns: Column<Categoria>[] = [
    { key: 'nombre', header: 'Categoría', render: (c) => <span className="font-medium">{c.nombre}</span> },
    { key: 'descripcion', header: 'Descripción', render: (c) => c.descripcion },
    {
      key: 'tipo',
      header: 'Tipo',
      render: (c) => (
        <StatusBadge
          label={c.tipo === 'RECURRENTE' ? 'Recurrente' : 'No recurrente'}
          variant={c.tipo === 'RECURRENTE' ? 'info' : 'neutral'}
        />
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (c) => (
        <div className="flex items-center gap-1">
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
        title="Categorías de gastos"
        subtitle="Clasificación de egresos recurrentes y no recurrentes"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Nueva categoría
          </button>
        }
      />

      <DataTable
        data={[...db.categorias]}
        columns={columns}
        keyExtractor={(c) => c.id}
        searchPlaceholder="Buscar categoría..."
        searchFilter={(c, q) =>
          `${c.nombre} ${c.descripcion}`.toLowerCase().includes(q)
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Actualizar categoría' : 'Registrar categoría'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
            onChange={(e) => setForm({ ...form, tipo: e.target.value as TipoCategoria })}
            options={[
              { value: 'RECURRENTE', label: 'Recurrente' },
              { value: 'NO_RECURRENTE', label: 'No recurrente' },
            ]}
          />
          <TextareaField
            label="Descripción"
            required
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar categoría"
        message={`¿Estás seguro de eliminar la categoría "${deleteTarget?.nombre}"?`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.categorias.findIndex((c) => c.id === deleteTarget.id);
            if (idx >= 0) db.categorias.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
  );
}
