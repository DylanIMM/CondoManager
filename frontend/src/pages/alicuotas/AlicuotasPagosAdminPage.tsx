import { CheckCircle2, Edit2, Eye, FileText, Info, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SummaryCard } from '../../components/common/SummaryCard';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FormField, SelectField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import {
  db,
  formatCurrency,
  formatDate,
  nextId,
  scheduleOverdueRecurringAlicuotas,
} from '../../services/mockService';
import type { PagoAlicuota, ValorAlicuota } from '../../types/domain';

interface AlicuotaPagoRow {
  valor: ValorAlicuota;
  unidadNumero: string;
  propietarioNombre: string;
  propietarioCedula: string;
  tipoNombre: string;
  esRecurrente: boolean;
  pago: PagoAlicuota | null;
  estado: 'PAGADO' | 'PENDIENTE';
}

export function AlicuotasPagosAdminPage() {
  const { selectedCondominioId } = useAuth();
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  useEffect(() => {
    return scheduleOverdueRecurringAlicuotas(() =>
      setVersion((version) => version + 1),
    );
  }, []);

  const [estadoFilter, setEstadoFilter] = useState<'TODOS' | 'PAGADO' | 'PENDIENTE'>('TODOS');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [dateError, setDateError] = useState('');
  const [editDateError, setEditDateError] = useState('');
  const [detailTarget, setDetailTarget] = useState<AlicuotaPagoRow | null>(null);
  const [editTarget, setEditTarget] = useState<ValorAlicuota | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AlicuotaPagoRow | null>(null);
  const [editForm, setEditForm] = useState({
    idTipoAlicuota: '',
    monto: '',
    fechaInicio: '',
    fechaLimite: '',
  });

  // Estado del formulario de asignación masiva
  const [idTipoAlicuota, setIdTipoAlicuota] = useState('');
  const [monto, setMonto] = useState('');
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().slice(0, 10));
  const [fechaLimite, setFechaLimite] = useState(new Date().toISOString().slice(0, 10));
  const [minMetraje, setMinMetraje] = useState('');
  const [maxMetraje, setMaxMetraje] = useState('');
  const [selectedUnidades, setSelectedUnidades] = useState<number[]>([]);

  const unidadesCondominio = db.unidades.filter(
    (u) => u.idCondominio === selectedCondominioId,
  );
  const unidadIds = new Set(unidadesCondominio.map((u) => u.idUnidad));

  const rows: AlicuotaPagoRow[] = useMemo(() => {
    return db.valoresAlicuota
      .filter((v) => unidadIds.has(v.idUnidad))
      .map((v) => {
        const unidad = unidadesCondominio.find((u) => u.idUnidad === v.idUnidad);
        const dueno = unidad?.idDueno
          ? db.duenos.find((d) => d.id === unidad.idDueno)
          : null;
        const tipo = db.tiposAlicuota.find(
          (t) => t.idTipoAlicuota === v.idTipoAlicuota,
        );
        const pago =
          db.pagos.find((p) => p.idValorAlicuota === v.idValorAlicuota) ?? null;

        return {
          valor: v,
          unidadNumero: unidad?.numero ?? '-',
          propietarioNombre: dueno ? `${dueno.nombre} ${dueno.apellido}` : 'Sin asignar',
          propietarioCedula: dueno?.numeroIdentificacion ?? '',
          tipoNombre: tipo?.nombre ?? '-',
          esRecurrente: Boolean(tipo?.esRecurrente),
          pago,
          estado: pago ? ('PAGADO' as const) : ('PENDIENTE' as const),
        };
      })
      .filter((r) => (estadoFilter === 'TODOS' ? true : r.estado === estadoFilter))
      .filter((r) => (fechaDesde ? r.valor.fechaLimite >= fechaDesde : true))
      .filter((r) => (fechaHasta ? r.valor.fechaLimite <= fechaHasta : true));
  }, [estadoFilter, fechaDesde, fechaHasta, unidadesCondominio, unidadIds]);

  const totalPagadas = rows.filter((r) => r.estado === 'PAGADO').length;
  const totalPendientes = rows.filter((r) => r.estado === 'PENDIENTE').length;

  const unidadesFiltradasModal = unidadesCondominio
    .filter((u) => (minMetraje !== '' ? u.metraje >= Number(minMetraje) : true))
    .filter((u) => (maxMetraje !== '' ? u.metraje <= Number(maxMetraje) : true));

  const duplicados = useMemo(() => {
    if (!idTipoAlicuota || !fechaInicio) return [];
    return selectedUnidades.filter((uid) =>
      db.valoresAlicuota.some(
        (v) =>
          v.idUnidad === uid &&
          v.idTipoAlicuota === Number(idTipoAlicuota) &&
          v.fechaInicio === fechaInicio,
      ),
    );
  }, [selectedUnidades, idTipoAlicuota, fechaInicio]);

  const toggleUnidad = (id: number) => {
    setSelectedUnidades((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectAllFiltered = () => {
    setSelectedUnidades(unidadesFiltradasModal.map((u) => u.idUnidad));
  };

  const clearSelection = () => setSelectedUnidades([]);

  const openModal = () => {
    setIdTipoAlicuota('');
    setMonto('');
    setDateError('');
    setMinMetraje('');
    setMaxMetraje('');
    setSelectedUnidades([]);
    setModalOpen(true);
  };

  const handleAssign = (e: FormEvent) => {
    e.preventDefault();
    if (fechaInicio > fechaLimite) {
      setDateError('La fecha de inicio no puede ser mayor a la fecha límite.');
      return;
    }
    setDateError('');
    const unidadesAAsignar = selectedUnidades.filter((uid) => !duplicados.includes(uid));
    if (unidadesAAsignar.length === 0) return;

    for (const uid of unidadesAAsignar) {
      db.valoresAlicuota.push({
        idValorAlicuota: nextId(
          db.valoresAlicuota as unknown as Array<Record<string, unknown>>,
          'idValorAlicuota',
        ),
        idUnidad: uid,
        idTipoAlicuota: Number(idTipoAlicuota),
        monto: Number(monto),
        fechaInicio,
        fechaLimite,
      });
    }

    setModalOpen(false);
    refresh();
  };

  const openEdit = (valor: ValorAlicuota) => {
    if (db.pagos.some((pago) => pago.idValorAlicuota === valor.idValorAlicuota)) {
      return;
    }
    setEditTarget(valor);
    setEditDateError('');
    setEditForm({
      idTipoAlicuota: String(valor.idTipoAlicuota),
      monto: String(valor.monto),
      fechaInicio: valor.fechaInicio,
      fechaLimite: valor.fechaLimite,
    });
  };

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (
      db.pagos.some(
        (pago) => pago.idValorAlicuota === editTarget.idValorAlicuota,
      )
    ) {
      setEditDateError('No se puede editar una asignación pagada.');
      return;
    }
    if (editForm.fechaInicio > editForm.fechaLimite) {
      setEditDateError('La fecha de inicio no puede ser mayor a la fecha límite.');
      return;
    }
    setEditDateError('');
    const idx = db.valoresAlicuota.findIndex(
      (v) => v.idValorAlicuota === editTarget.idValorAlicuota,
    );
    if (idx >= 0) {
      db.valoresAlicuota[idx] = {
        ...db.valoresAlicuota[idx],
        idTipoAlicuota: Number(editForm.idTipoAlicuota),
        monto: Number(editForm.monto),
        fechaInicio: editForm.fechaInicio,
        fechaLimite: editForm.fechaLimite,
      };
    }
    setEditTarget(null);
    refresh();
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const idx = db.valoresAlicuota.findIndex(
      (v) => v.idValorAlicuota === deleteTarget.valor.idValorAlicuota,
    );
    if (idx >= 0) {
      db.valoresAlicuota.splice(idx, 1);
    }
    setDeleteTarget(null);
    refresh();
  };

  const columns: Column<AlicuotaPagoRow>[] = [
    {
      key: 'unidad',
      header: 'Unidad',
      sortValue: (r) => r.unidadNumero,
      render: (r) => <span className="font-semibold">{r.unidadNumero}</span>,
    },
    {
      key: 'propietario',
      header: 'Propietario',
      sortValue: (r) => r.propietarioNombre,
      render: (r) => r.propietarioNombre,
    },
    {
      key: 'tipo',
      header: 'Tipo de alícuota',
      sortValue: (r) => r.tipoNombre,
      render: (r) => r.tipoNombre,
    },
    {
      key: 'recurrente',
      header: 'Recurrencia',
      sortValue: (r) => (r.esRecurrente ? 'Recurrente' : 'No recurrente'),
      render: (r) => (
        <StatusBadge
          label={r.esRecurrente ? 'Recurrente' : 'No recurrente'}
          variant={r.esRecurrente ? 'info' : 'neutral'}
        />
      ),
    },
    {
      key: 'monto',
      header: 'Importe',
      sortValue: (r) => r.valor.monto,
      render: (r) => <span className="font-semibold">{formatCurrency(r.valor.monto)}</span>,
    },
    {
      key: 'fechaLimite',
      header: 'Fecha límite',
      sortValue: (r) => r.valor.fechaLimite,
      render: (r) => formatDate(r.valor.fechaLimite),
    },
    {
      key: 'estado',
      header: 'Estado',
      sortValue: (r) => r.estado,
      render: (r) => (
        <StatusBadge
          label={r.estado === 'PAGADO' ? 'Pagado' : 'Pendiente'}
          variant={r.estado === 'PAGADO' ? 'success' : 'warning'}
        />
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.pago && (
            <button
              type="button"
              onClick={() => setDetailTarget(r)}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
              title="Ver pago"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => openEdit(r.valor)}
            disabled={Boolean(r.pago)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-on-surface-variant"
            title={r.pago ? 'No se puede editar una asignación pagada' : 'Editar asignación'}
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
            title="Eliminar asignación"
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
        title="Alícuotas y pagos"
        subtitle="Asignación de alícuotas y control de pagos realizados y pendientes"
        actions={
          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Asignar alícuotas
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <SummaryCard label="Total asignadas" value={rows.length} />
        <SummaryCard label="Pagadas" value={totalPagadas} />
        <SummaryCard label="Pendientes" value={totalPendientes} />
        <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>

      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => r.valor.idValorAlicuota}
        searchPlaceholder="Buscar por unidad, propietario, cédula o tipo..."
        searchFilter={(r, q) =>
          `${r.unidadNumero} ${r.propietarioNombre} ${r.propietarioCedula} ${r.tipoNombre}`
            .toLowerCase()
            .includes(q)
        }
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              title="Fecha límite desde"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="text-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-2 text-on-surface"
            />
            <input
              type="date"
              title="Fecha límite hasta"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="text-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-2 text-on-surface"
            />
            <select
              value={estadoFilter}
              onChange={(e) =>
                setEstadoFilter(e.target.value as 'TODOS' | 'PAGADO' | 'PENDIENTE')
              }
              className="text-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface"
            >
              <option value="TODOS">Todos los estados</option>
              <option value="PAGADO">Pagado</option>
              <option value="PENDIENTE">Pendiente</option>
            </select>
          </div>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Asignación masiva de alícuotas"
        size="lg"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectField
              label="Tipo de alícuota"
              required
              placeholder="Seleccionar tipo"
              value={idTipoAlicuota}
              onChange={(e) => {
                const val = e.target.value;
                setIdTipoAlicuota(val);
              }}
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
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
            />
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={fechaInicio}
              value={fechaLimite}
              onChange={(e) => {
                setFechaLimite(e.target.value);
                setDateError('');
              }}
            />
            {dateError && (
              <p className="text-xs text-error font-medium col-span-2">{dateError}</p>
            )}
            <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2.5 text-sm text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(
                  db.tiposAlicuota.find(
                    (tipo) => tipo.idTipoAlicuota === Number(idTipoAlicuota),
                  )?.esRecurrente,
                )}
                disabled
                className="rounded border-outline-variant text-primary focus:ring-primary disabled:cursor-not-allowed"
              />
              <span>Recurrente (según tipo)</span>
            </label>
            <span
              className="inline-flex items-center text-on-surface-variant hover:text-primary cursor-help"
              title="La recurrencia se define en el tipo. El siguiente período conserva la duración entre la fecha de inicio y la fecha límite."
            >
              <Info className="w-4 h-4" />
            </span>
          </div>

          <div className="pt-2 border-t border-outline-variant/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-on-surface">
                Seleccionar unidades ({selectedUnidades.length} seleccionadas)
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Metraje mín"
                  value={minMetraje}
                  onChange={(e) => setMinMetraje(e.target.value)}
                  className="w-24 text-xs rounded-lg border border-outline-variant px-2 py-1.5"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Metraje máx"
                  value={maxMetraje}
                  onChange={(e) => setMaxMetraje(e.target.value)}
                  className="w-24 text-xs rounded-lg border border-outline-variant px-2 py-1.5"
                />
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-xs font-medium text-on-surface-variant hover:underline"
                >
                  Ninguna
                </button>
                <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
              <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>

            <div className="max-h-44 overflow-y-auto border border-outline-variant/60 rounded-lg divide-y divide-outline-variant/40">
              {unidadesFiltradasModal.map((u) => {
                const isSelected = selectedUnidades.includes(u.idUnidad);
                const isDup = duplicados.includes(u.idUnidad);
                return (
                  <label
                    key={u.idUnidad}
                    className="flex items-center justify-between px-3 py-2 text-sm hover:bg-surface-container-low/40 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleUnidad(u.idUnidad)}
                        className="rounded border-outline-variant text-primary focus:ring-primary"
                      />
                      <span className="font-medium">Unidad {u.numero}</span>
                      <span className="text-xs text-on-surface-variant">
                        ({u.metraje} m²)
                      </span>
                      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
                    {isDup && (
                      <span className="text-xs text-error font-medium">
                        Duplicado en esta fecha
                      </span>
                    )}
                  </label>
                );
              })}
              <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>

            {selectedUnidades.length > 0 && (
              <div className="p-3 rounded-lg bg-surface-container-low/60 text-xs text-on-surface flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>
                  Vista previa: se crearán{' '}
                  <strong>{selectedUnidades.length - duplicados.length}</strong> asignaciones
                  {duplicados.length > 0 && ` (${duplicados.length} omitidas por duplicado)`}.
                </span>
                <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
            )}
            <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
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
              disabled={selectedUnidades.length - duplicados.length <= 0}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary disabled:opacity-40"
            >
              Confirmar asignación
            </button>
            <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="Detalle de pago"
      >
        {detailTarget?.pago && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-on-surface-variant">Concepto</dt>
              <dd className="font-semibold">{detailTarget.pago.concepto}</dd>
              <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Descripción</dt>
              <dd className="text-on-surface-variant">
                {detailTarget.pago.descripcion || '-'}
              </dd>
              <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-on-surface-variant">Fecha de pago</dt>
                <dd className="font-medium">{formatDate(detailTarget.pago.fecha)}</dd>
                <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Importe</dt>
                <dd className="font-semibold">
                  {formatCurrency(detailTarget.valor.monto)}
                </dd>
                <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
              <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
            <div>
              <dt className="text-xs text-on-surface-variant">Comprobante</dt>
              <dd className="inline-flex items-center gap-1.5 text-primary font-medium mt-0.5">
                <FileText className="w-4 h-4" />
                {db.comprobantes.find(
                  (c) => c.idComprobante === detailTarget.pago?.idComprobante,
                )?.nombre ?? '-'}
              </dd>
              <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
          </dl>
        )}
      </Modal>
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Actualizar asignación de alícuota"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <SelectField
            label="Tipo de alícuota"
            required
            value={editForm.idTipoAlicuota}
            onChange={(e) => setEditForm({ ...editForm, idTipoAlicuota: e.target.value })}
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
            value={editForm.monto}
            onChange={(e) => setEditForm({ ...editForm, monto: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Fecha inicio"
              type="date"
              required
              value={editForm.fechaInicio}
              onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })}
            />
            <FormField
              label="Fecha límite"
              type="date"
              required
              min={editForm.fechaInicio}
              value={editForm.fechaLimite}
              onChange={(e) => {
                setEditForm({ ...editForm, fechaLimite: e.target.value });
                setEditDateError('');
              }}
            />
          </div>
          {editDateError && (
            <p className="text-xs text-error font-medium">{editDateError}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-low"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary hover:bg-secondary-container text-on-primary"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Eliminar asignación"
        message={`¿Deseas eliminar la asignación de ${deleteTarget?.tipoNombre} para la unidad ${deleteTarget?.unidadNumero}?`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
