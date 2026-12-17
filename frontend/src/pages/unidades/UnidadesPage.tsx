import { Edit2, Plus, Search, UserMinus } from 'lucide-react';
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
  const [minMetraje, setMinMetraje] = useState('');
  const [maxMetraje, setMaxMetraje] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UnidadInmobiliaria | null>(null);
  const [unlinkTarget, setUnlinkTarget] = useState<UnidadInmobiliaria | null>(null);
  const [cedulaSearch, setCedulaSearch] = useState('');
  const [duenoDropdownOpen, setDuenoDropdownOpen] = useState(false);
  const [estadoError, setEstadoError] = useState('');

  const [form, setForm] = useState({
    numero: '',
    piso: '1',
    metraje: '',
    estado: 'DESOCUPADA' as EstadoUnidad | '',
    idDueno: '',
  });

  const unidades = db.unidades
    .filter((u) => u.idCondominio === selectedCondominioId)
    .filter((u) => (estadoFilter === 'TODOS' ? true : u.estado === estadoFilter))
    .filter((u) => (minMetraje !== '' ? u.metraje >= Number(minMetraje) : true))
    .filter((u) => (maxMetraje !== '' ? u.metraje <= Number(maxMetraje) : true));

  const duenosActivos = db.duenos.filter((d) => d.activo);
  const duenosFiltrados = cedulaSearch.trim()
    ? duenosActivos.filter(
        (d) =>
          d.numeroIdentificacion.toLowerCase().includes(cedulaSearch.trim().toLowerCase()) ||
          `${d.nombre} ${d.apellido}`.toLowerCase().includes(cedulaSearch.trim().toLowerCase()),
      )
    : duenosActivos;

  const openCreate = () => {
    setEditing(null);
    setCedulaSearch('');
    setDuenoDropdownOpen(false);
    setEstadoError('');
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
    const duenoActual = db.duenos.find((d) => d.id === u.idDueno);
    setCedulaSearch(
      duenoActual
        ? `${duenoActual.nombre} ${duenoActual.apellido} (${duenoActual.numeroIdentificacion})`
        : '',
    );
    setDuenoDropdownOpen(false);
    setForm({
      numero: u.numero,
      piso: String(u.piso),
      metraje: String(u.metraje),
      estado: u.idDueno && u.estado === 'DESOCUPADA' ? '' : u.estado,
      idDueno: u.idDueno ? String(u.idDueno) : '',
    });
    setEstadoError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.estado) {
      setEstadoError('Selecciona el estado del inmueble.');
      return;
    }
    if (form.idDueno && form.estado === 'DESOCUPADA') {
      setEstadoError('Al asignar un dueño, el inmueble debe estar ocupado o arrendado.');
      return;
    }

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
      db.unidades[idx].estado = 'DESOCUPADA';
    }
    refresh();
  };

  const estadoVariant = (estado: EstadoUnidad) => {
    if (estado === 'OCUPADA') return 'success';
    if (estado === 'ARRENDADA') return 'info';
    return 'neutral';
  };

  const columns: Column<UnidadInmobiliaria>[] = [
    {
      key: 'numero',
      header: 'Unidad',
      sortValue: (u) => u.numero,
      render: (u) => <span className="font-semibold">{u.numero}</span>,
    },
    {
      key: 'piso',
      header: 'Piso',
      sortValue: (u) => u.piso,
      render: (u) => u.piso,
    },
    {
      key: 'metraje',
      header: 'Metraje',
      sortValue: (u) => u.metraje,
      render: (u) => `${u.metraje} m²`,
    },
    {
      key: 'estado',
      header: 'Estado',
      sortValue: (u) => u.estado,
      render: (u) => <StatusBadge label={u.estado} variant={estadoVariant(u.estado)} />,
    },
    {
      key: 'dueno',
      header: 'Dueño asociado',
      sortValue: (u) => {
        const dueno = db.duenos.find((d) => d.id === u.idDueno);
        return dueno ? `${dueno.nombre} ${dueno.apellido}` : 'Sin asignar';
      },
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
            Registrar inmueble
          </button>
        }
      />

      <DataTable
        data={unidades}
        columns={columns}
        keyExtractor={(u) => u.idUnidad}
        searchPlaceholder="Buscar por número de unidad o dueño..."
        searchFilter={(u, q) => {
          const dueno = db.duenos.find((d) => d.id === u.idDueno);
          const ownerText = dueno ? `${dueno.nombre} ${dueno.apellido} ${dueno.numeroIdentificacion}` : '';
          return `${u.numero} ${ownerText}`.toLowerCase().includes(q);
        }}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min="0"
              placeholder="Metraje mín"
              value={minMetraje}
              onChange={(e) => setMinMetraje(e.target.value)}
              className="w-28 text-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-2 text-on-surface"
            />
            <input
              type="number"
              min="0"
              placeholder="Metraje máx"
              value={maxMetraje}
              onChange={(e) => setMaxMetraje(e.target.value)}
              className="w-28 text-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-2 text-on-surface"
            />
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
          </div>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Actualizar inmueble' : 'Registrar inmueble'}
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
              onChange={(e) => {
                setForm({ ...form, estado: e.target.value as EstadoUnidad | '' });
                setEstadoError('');
              }}
              placeholder={
                form.idDueno ? 'Selecciona Ocupada o Arrendada' : 'Selecciona un estado'
              }
              error={estadoError}
              options={[
                { value: 'OCUPADA', label: 'Ocupada' },
                { value: 'ARRENDADA', label: 'Arrendada' },
                ...(!form.idDueno
                  ? [{ value: 'DESOCUPADA', label: 'Desocupada' }]
                  : []),
              ]}
            />
          </div>

          <div className="space-y-1.5 pt-1 border-t border-outline-variant/40 relative">
            <label htmlFor="buscar-dueno-combo" className="text-xs font-semibold text-on-surface">
              Dueño asociado
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="buscar-dueno-combo"
                type="text"
                placeholder="Buscar por nombre o cédula (o dejar sin asignar)..."
                value={cedulaSearch}
                onFocus={() => setDuenoDropdownOpen(true)}
                onChange={(e) => {
                  setCedulaSearch(e.target.value);
                  setForm({ ...form, idDueno: '' });
                  setDuenoDropdownOpen(true);
                }}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {duenoDropdownOpen && (
              <div className="max-h-40 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest shadow-md divide-y divide-outline-variant/40">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      ...form,
                      idDueno: '',
                      estado: form.estado || 'DESOCUPADA',
                    });
                    setCedulaSearch('');
                    setDuenoDropdownOpen(false);
                    setEstadoError('');
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-on-surface-variant hover:bg-surface-container-low"
                >
                  Sin asignar
                </button>
                {duenosFiltrados.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        idDueno: String(d.id),
                        estado: form.estado === 'DESOCUPADA' ? '' : form.estado,
                      });
                      setCedulaSearch(
                        `${d.nombre} ${d.apellido} (${d.numeroIdentificacion})`,
                      );
                      setDuenoDropdownOpen(false);
                      setEstadoError('');
                    }}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-surface-container-low flex items-center justify-between ${
                      form.idDueno === String(d.id)
                        ? 'bg-surface-container-low font-semibold text-primary'
                        : 'text-on-surface'
                    }`}
                  >
                    <span>
                      {d.nombre} {d.apellido}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      {d.numeroIdentificacion}
                    </span>
                  </button>
                ))}
                {duenosFiltrados.length === 0 && (
                  <div className="px-3 py-2 text-xs text-on-surface-variant">
                    No se encontraron propietarios.
                  </div>
                )}
              </div>
            )}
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
        message={`¿Deseas desvincular al dueño actual de la unidad ${unlinkTarget?.numero}? El estado cambiará a Desocupada.`}
        confirmLabel="Desvincular"
      />
    </div>
  );
}
