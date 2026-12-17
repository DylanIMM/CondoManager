  import { Edit2, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/feedback/Modal';
import { FormField, SelectField, TextareaField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { db, nextId } from '../../services/mockService';
import type { TipoAlicuota } from '../../types/domain';

export function TiposAlicuotaPage() {
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TipoAlicuota | null>(null);
  const [form, setForm] = useState({
    nombre: '',
    descripcion: '',
    esRecurrente: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ nombre: '', descripcion: '', esRecurrente: true });
    setModalOpen(true);
  };

  const openEdit = (t: TipoAlicuota) => {
    setEditing(t);
    setForm({
      nombre: t.nombre,
      descripcion: t.descripcion,
      esRecurrente: t.esRecurrente,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      const idx = db.tiposAlicuota.findIndex(
        (t) => t.idTipoAlicuota === editing.idTipoAlicuota,
      );
      if (idx >= 0) db.tiposAlicuota[idx] = { ...db.tiposAlicuota[idx], ...form };
    } else {
      db.tiposAlicuota.push({
        idTipoAlicuota: nextId(
          db.tiposAlicuota as unknown as Array<Record<string, unknown>>,
          'idTipoAlicuota',
        ),
        ...form,
      });
    }
    setModalOpen(false);
    refresh();
  };

  const columns: Column<TipoAlicuota>[] = [
    {
      key: 'nombre',
      header: 'Tipo de alícuota',
      render: (t) => <span className="font-medium">{t.nombre}</span>,
    },
    { key: 'descripcion', header: 'Descripción', render: (t) => t.descripcion },
    {
      key: 'esRecurrente',
      header: 'Recurrencia',
      render: (t) => (
        <StatusBadge
          label={t.esRecurrente ? 'Recurrente' : 'No recurrente'}
          variant={t.esRecurrente ? 'info' : 'neutral'}
        />
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (t) => (
        <button
          type="button"
          onClick={() => openEdit(t)}
          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
          title="Editar"
        >
          <Edit2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Tipos de alícuotas"
        subtitle="Catálogo de conceptos de alícuota"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Nuevo tipo
          </button>
        }
      />

      <DataTable
        data={[...db.tiposAlicuota]}
        columns={columns}
        keyExtractor={(t) => t.idTipoAlicuota}
        searchPlaceholder="Buscar tipo de alícuota..."
        searchFilter={(t, q) =>
          `${t.nombre} ${t.descripcion}`.toLowerCase().includes(q)
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Actualizar tipo de alícuota' : 'Registrar tipo de alícuota'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Nombre"
            required
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
          />
          <SelectField
            label="Recurrencia"
            required
            value={form.esRecurrente ? 'true' : 'false'}
            onChange={(e) =>
              setForm({ ...form, esRecurrente: e.target.value === 'true' })
            }
            options={[
              { value: 'true', label: 'Recurrente' },
              { value: 'false', label: 'No recurrente' },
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
    </div>
  );
}
