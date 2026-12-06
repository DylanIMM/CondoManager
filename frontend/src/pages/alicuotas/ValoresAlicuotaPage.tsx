import { Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FormField, SelectField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { db, formatCurrency, formatDate, nextId } from '../../services/mockService';
import type { ValorAlicuota } from '../../types/domain';

export function ValoresAlicuotaPage() {
  const { selectedCondominioId } = useAuth();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ValorAlicuota | null>(null);
  const [form, setForm] = useState({
    idUnidad: '',
    idTipoAlicuota: '',
    monto: '',
    fechaInicio: new Date().toISOString().slice(0, 10),
    fechaLimite: new Date().toISOString().slice(0, 10),
  });

  const unidadesCondominio = db.unidades.filter(
    (u) => u.idCondominio === selectedCondominioId,
  );
  const unidadIds = new Set(unidadesCondominio.map((u) => u.idUnidad));
  const valores = db.valoresAlicuota.filter((v) => unidadIds.has(v.idUnidad));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    db.valoresAlicuota.push({
      idValorAlicuota: nextId(
        db.valoresAlicuota as unknown as Array<Record<string, unknown>>,
        'idValorAlicuota',
      ),
      idUnidad: Number(form.idUnidad),
      idTipoAlicuota: Number(form.idTipoAlicuota),
      monto: Number(form.monto),
      fechaInicio: form.fechaInicio,
      fechaLimite: form.fechaLimite,
    });
    setModalOpen(false);
    refresh();
  };

  const columns: Column<ValorAlicuota>[] = [
    {
      key: 'unidad',
      header: 'Unidad',
      render: (v) => {
        const u = db.unidades.find((item) => item.idUnidad === v.idUnidad);
        return <span className="font-semibold">{u?.numero ?? '-'}</span>;
      },
    },
    {
      key: 'tipo',
      header: 'Tipo de alícuota',
      render: (v) => {
        const t = db.tiposAlicuota.find((item) => item.idTipoAlicuota === v.idTipoAlicuota);
        return t?.nombre ?? '-';
      },
    },
    {
      key: 'monto',
      header: 'Monto',
      render: (v) => <span className="font-semibold">{formatCurrency(v.monto)}</span>,
    },
    { key: 'fechaInicio', header: 'Fecha inicio', render: (v) => formatDate(v.fechaInicio) },
    { key: 'fechaLimite', header: 'Fecha límite', render: (v) => formatDate(v.fechaLimite) },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (v) => (
        <button
          type="button"
          onClick={() => setDeleteTarget(v)}
          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error"
          title="Eliminar"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Asignar alícuotas"
        subtitle="Configuración de valores por unidad inmobiliaria"
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Asignar valor
          </button>
        }
      />

      <DataTable
        data={valores}
        columns={columns}
        keyExtractor={(v) => v.idValorAlicuota}
        searchPlaceholder="Buscar por unidad..."
        searchFilter={(v, q) => {
          const u = db.unidades.find((item) => item.idUnidad === v.idUnidad);
          return (u?.numero ?? '').toLowerCase().includes(q);
        }}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Asignar valor de alícuota"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <SelectField
            label="Unidad inmobiliaria"
            required
            placeholder="Seleccionar unidad"
            value={form.idUnidad}
            onChange={(e) => setForm({ ...form, idUnidad: e.target.value })}
            options={unidadesCondominio.map((u) => ({
              value: u.idUnidad,
              label: `Unidad ${u.numero} (Piso ${u.piso})`,
            }))}
          />
          <SelectField
            label="Tipo de alícuota"
            required
            placeholder="Seleccionar tipo"
            value={form.idTipoAlicuota}
            onChange={(e) => setForm({ ...form, idTipoAlicuota: e.target.value })}
            options={db.tiposAlicuota.map((t) => ({
              value: t.idTipoAlicuota,
              label: t.nombre,
            }))}
          />
          <FormField
            label="Monto (USD)"
            type="number"
            step="0.01"
            required
            value={form.monto}
            onChange={(e) => setForm({ ...form, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={form.fechaInicio}
              onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              value={form.fechaLimite}
              onChange={(e) => setForm({ ...form, fechaLimite: e.target.value })}
            />
          </div>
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
              Guardar
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar alícuota asignada"
        message="¿Estás seguro de eliminar esta alícuota asignada?"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const idx = db.valoresAlicuota.findIndex(
              (v) => v.idValorAlicuota === deleteTarget.idValorAlicuota,
            );
            if (idx >= 0) db.valoresAlicuota.splice(idx, 1);
            setDeleteTarget(null);
            refresh();
          }
        }}
      />
    </div>
  );
}
