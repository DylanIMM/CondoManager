import { Edit2, Plus, UserMinus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FormField, SelectField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { db, nextId } from '../../services/mockService';
import type { EstadoUnidad, UnidadInmobiliaria } from '../../types/domain';

export function UnidadesPage() {
  const { selectedCondominioId } = useAuth();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [estadoFilter, setEstadoFilter] = useState<'TODOS' | EstadoUnidad>('TODOS');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UnidadInmobiliaria | null>(null);
  const [unlinkTarget, setUnlinkTarget] = useState<UnidadInmobiliaria | null>(null);

  const [form, setForm] = useState({
    numero: '',
    piso: '1',
    metraje: '',
    estado: 'DESOCUPADA' as EstadoUnidad,
    idDueno: '',
  });

  const unidades = db.unidades
    .filter((u) => u.idCondominio === selectedCondominioId)
    .filter((u) => (estadoFilter === 'TODOS' ? true : u.estado === estadoFilter));

  const duenosActivos = db.duenos.filter((d) => d.activo);

  const openCreate = () => {
    setEditing(null);
    setForm({
      numero: '',
      piso: '1',
      metraje: '',
      estado: 'DESOCUPADA',
      idDueno: '',
    });
    setModalOpen(true);
  };

  const openEdit = (u: UnidadInmobiliaria) => {
    setEditing(u);
    setForm({
      numero: u.numero,
      piso: String(u.piso),
      metraje: String(u.metraje),
      estado: u.estado,
      idDueno: u.idDueno ? String(u.idDueno) : '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      numero: form.numero,
      piso: Number(form.piso),
      metraje: Number(form.metraje),
      estado: form.estado,
      idDueno: form.idDueno ? Number(form.idDueno) : null,
    };

    if (editing) {
      const idx = db.unidades.findIndex((u) => u.idUnidad === editing.idUnidad);
      if (idx >= 0) {
        db.unidades[idx] = { ...db.unidades[idx], ...payload };
      }
    } else {
      db.unidades.push({
        idUnidad: nextId(
          db.unidades as unknown as Array<Record<string, unknown>>,
          'idUnidad',
        ),
        idCondominio: selectedCondominioId ?? 1,
        ...payload,
      });
    }
    setModalOpen(false);
    refresh();
  };

  const handleUnlink = () => {
    if (!unlinkTarget) return;
    const idx = db.unidades.findIndex((u) => u.idUnidad === unlinkTarget.idUnidad);
    if (idx >= 0) {
      db.unidades[idx].idDueno = null;
    }
    refresh();
  };

  const estadoVariant = (estado: EstadoUnidad) => {
    if (estado === 'OCUPADA') return 'success';
    if (estado === 'ARRENDADA') return 'info';
    return 'neutral';
  };

  const columns: Column<UnidadInmobiliaria>[] = [
    { key: 'numero', header: 'Unidad', render: (u) => <span className="font-semibold">{u.numero}</span> },
    { key: 'piso', header: 'Piso', render: (u) => u.piso },
    { key: 'metraje', header: 'Metraje', render: (u) => `${u.metraje} m²` },
    {
      key: 'estado',
      header: 'Estado',
      render: (u) => <StatusBadge label={u.estado} variant={estadoVariant(u.estado)} />,
    },
    {
      key: 'dueno',
      header: 'Dueño asociado',
      render: (u) => {
        const dueno = db.duenos.find((d) => d.id === u.idDueno);
        return dueno ? (
          <span>
            {dueno.nombre} {dueno.apellido}
          </span>
        ) : (
          <span className="text-on-surface-variant">Sin asignar</span>
        );
      },
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (u) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(u)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Editar"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {u.idDueno && (
            <button
              type="button"
              onClick={() => setUnlinkTarget(u)}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
              title="Desvincular dueño"
            >
              <UserMinus className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Unidades inmobiliarias"
        subtitle="Listado, registro y asignación de dueños"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Registrar unidad
          </button>
        }
      />

      <DataTable
        data={unidades}
        columns={columns}
        keyExtractor={(u) => u.idUnidad}
        searchPlaceholder="Buscar por número de unidad..."
        searchFilter={(u, q) => u.numero.toLowerCase().includes(q)}
        toolbar={
          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value as 'TODOS' | EstadoUnidad)}
            className="text-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="OCUPADA">Ocupada</option>
            <option value="ARRENDADA">Arrendada</option>
            <option value="DESOCUPADA">Desocupada</option>
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Actualizar unidad' : 'Registrar unidad'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Número"
              required
              value={form.numero}
              onChange={(e) => setForm({ ...form, numero: e.target.value })}
            />
            <FormField
              label="Piso"
              type="number"
              required
              value={form.piso}
              onChange={(e) => setForm({ ...form, piso: e.target.value })}
            />
            <FormField
              label="Metraje (m²)"
              type="number"
              step="0.01"
              required
              value={form.metraje}
              onChange={(e) => setForm({ ...form, metraje: e.target.value })}
            />
            <SelectField
              label="Estado"
              required
              value={form.estado}
              onChange={(e) => setForm({ ...form, estado: e.target.value as EstadoUnidad })}
              options={[
                { value: 'OCUPADA', label: 'Ocupada' },
                { value: 'ARRENDADA', label: 'Arrendada' },
                { value: 'DESOCUPADA', label: 'Desocupada' },
              ]}
            />
          </div>

          <SelectField
            label="Dueño asociado"
            value={form.idDueno}
            onChange={(e) => setForm({ ...form, idDueno: e.target.value })}
            placeholder="Sin asignar"
            options={duenosActivos.map((d) => ({
              value: d.id,
              label: `${d.nombre} ${d.apellido} (${d.numeroIdentificacion})`,
            }))}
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
        open={Boolean(unlinkTarget)}
        onClose={() => setUnlinkTarget(null)}
        onConfirm={handleUnlink}
        title="Desvincular dueño"
        message={`¿Deseas desvincular al dueño actual de la unidad ${unlinkTarget?.numero}?`}
        confirmLabel="Desvincular"
      />
    </div>
  );
}
