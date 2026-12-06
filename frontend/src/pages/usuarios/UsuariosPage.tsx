import { Edit2, Plus, UserX } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { Modal } from '../../components/feedback/Modal';
import { FormField, SelectField } from '../../components/forms/FormField';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { db, formatDate, nextId } from '../../services/mockService';
import type { Admin, Dueno, RolUsuario, TipoIdentificacion } from '../../types/domain';

interface UsuarioRow {
  id: number;
  nombre: string;
  apellido: string;
  identificacion: TipoIdentificacion;
  numeroIdentificacion: string;
  email: string;
  telefono: string;
  rol: RolUsuario;
  activo: boolean;
  fechaRol: string;
}

export function UsuariosPage() {
  const [, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [rolFilter, setRolFilter] = useState<'TODOS' | RolUsuario>('TODOS');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UsuarioRow | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<UsuarioRow | null>(null);

  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    identificacion: 'CEDULA' as TipoIdentificacion,
    numeroIdentificacion: '',
    email: '',
    contrasena: '',
    telefono: '',
    rol: 'DUENO' as RolUsuario,
    fechaRol: new Date().toISOString().slice(0, 10),
  });

  const rows: UsuarioRow[] = [
    ...db.admins.map((a) => ({
      id: a.id,
      nombre: a.nombre,
      apellido: a.apellido,
      identificacion: a.identificacion,
      numeroIdentificacion: a.numeroIdentificacion,
      email: a.email,
      telefono: a.telefono,
      rol: 'ADMIN' as RolUsuario,
      activo: a.activo,
      fechaRol: a.fechaInicio,
    })),
    ...db.duenos.map((d) => ({
      id: d.id,
      nombre: d.nombre,
      apellido: d.apellido,
      identificacion: d.identificacion,
      numeroIdentificacion: d.numeroIdentificacion,
      email: d.email,
      telefono: d.telefono,
      rol: 'DUENO' as RolUsuario,
      activo: d.activo,
      fechaRol: d.fechaCompra,
    })),
  ].filter((r) => (rolFilter === 'TODOS' ? true : r.rol === rolFilter));

  const openCreate = () => {
    setEditing(null);
    setForm({
      nombre: '',
      apellido: '',
      identificacion: 'CEDULA',
      numeroIdentificacion: '',
      email: '',
      contrasena: '',
      telefono: '',
      rol: 'DUENO',
      fechaRol: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEdit = (row: UsuarioRow) => {
    setEditing(row);
    setForm({
      nombre: row.nombre,
      apellido: row.apellido,
      identificacion: row.identificacion,
      numeroIdentificacion: row.numeroIdentificacion,
      email: row.email,
      contrasena: '',
      telefono: row.telefono,
      rol: row.rol,
      fechaRol: row.fechaRol,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      if (editing.rol === 'ADMIN') {
        const idx = db.admins.findIndex((a) => a.id === editing.id);
        if (idx >= 0) {
          db.admins[idx] = {
            ...db.admins[idx],
            nombre: form.nombre,
            apellido: form.apellido,
            identificacion: form.identificacion,
            numeroIdentificacion: form.numeroIdentificacion,
            email: form.email,
            telefono: form.telefono,
            fechaInicio: form.fechaRol,
          };
        }
      } else {
        const idx = db.duenos.findIndex((d) => d.id === editing.id);
        if (idx >= 0) {
          db.duenos[idx] = {
            ...db.duenos[idx],
            nombre: form.nombre,
            apellido: form.apellido,
            identificacion: form.identificacion,
            numeroIdentificacion: form.numeroIdentificacion,
            email: form.email,
            telefono: form.telefono,
            fechaCompra: form.fechaRol,
          };
        }
      }
    } else {
      const allIds = [...db.admins, ...db.duenos];
      const newId = nextId(allIds as unknown as Array<Record<string, unknown>>, 'id');
      if (form.rol === 'ADMIN') {
        const newAdmin: Admin = {
          id: newId,
          nombre: form.nombre,
          apellido: form.apellido,
          identificacion: form.identificacion,
          numeroIdentificacion: form.numeroIdentificacion,
          email: form.email,
          contrasena: form.contrasena || 'admin123',
          telefono: form.telefono,
          fechaInicio: form.fechaRol,
          fechaFin: null,
          activo: true,
        };
        db.admins.push(newAdmin);
      } else {
        const newDueno: Dueno = {
          id: newId,
          nombre: form.nombre,
          apellido: form.apellido,
          identificacion: form.identificacion,
          numeroIdentificacion: form.numeroIdentificacion,
          email: form.email,
          contrasena: form.contrasena || 'dueno123',
          telefono: form.telefono,
          fechaCompra: form.fechaRol,
          fechaVenta: null,
          activo: true,
        };
        db.duenos.push(newDueno);
      }
    }
    setModalOpen(false);
    refresh();
  };

  const handleDeactivate = () => {
    if (!deactivateTarget) return;
    if (deactivateTarget.rol === 'ADMIN') {
      const idx = db.admins.findIndex((a) => a.id === deactivateTarget.id);
      if (idx >= 0) db.admins[idx].activo = false;
    } else {
      const idx = db.duenos.findIndex((d) => d.id === deactivateTarget.id);
      if (idx >= 0) db.duenos[idx].activo = false;
    }
    refresh();
  };

  const columns: Column<UsuarioRow>[] = [
    {
      key: 'nombre',
      header: 'Usuario',
      render: (r) => (
        <div>
          <p className="font-medium text-on-surface">
            {r.nombre} {r.apellido}
          </p>
          <p className="text-xs text-on-surface-variant">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'identificacion',
      header: 'Identificación',
      render: (r) => (
        <span>
          {r.identificacion}: {r.numeroIdentificacion}
        </span>
      ),
    },
    { key: 'telefono', header: 'Teléfono', render: (r) => r.telefono },
    {
      key: 'rol',
      header: 'Rol',
      render: (r) => (
        <StatusBadge
          label={r.rol === 'ADMIN' ? 'Admin' : 'Dueño'}
          variant={r.rol === 'ADMIN' ? 'info' : 'neutral'}
        />
      ),
    },
    {
      key: 'fechaRol',
      header: 'Fecha inicio / compra',
      render: (r) => formatDate(r.fechaRol),
    },
    {
      key: 'activo',
      header: 'Estado',
      render: (r) => (
        <StatusBadge
          label={r.activo ? 'Activo' : 'Inactivo'}
          variant={r.activo ? 'success' : 'error'}
        />
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
            title="Editar"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {r.activo && (
            <button
              type="button"
              onClick={() => setDeactivateTarget(r)}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
              title="Desactivar"
            >
              <UserX className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Usuarios y roles"
        subtitle="Gestión de administradores y dueños"
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-secondary-container text-on-primary text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Registrar usuario
          </button>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => `${r.rol}-${r.id}`}
        searchPlaceholder="Buscar por nombre, correo o cédula..."
        searchFilter={(r, q) =>
          `${r.nombre} ${r.apellido} ${r.email} ${r.numeroIdentificacion}`
            .toLowerCase()
            .includes(q)
        }
        toolbar={
          <select
            value={rolFilter}
            onChange={(e) => setRolFilter(e.target.value as 'TODOS' | RolUsuario)}
            className="text-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface"
          >
            <option value="TODOS">Todos los roles</option>
            <option value="ADMIN">Administradores</option>
            <option value="DUENO">Dueños</option>
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Actualizar usuario' : 'Registrar usuario'}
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
            <FormField
              label="Apellido"
              required
              value={form.apellido}
              onChange={(e) => setForm({ ...form, apellido: e.target.value })}
            />
            <SelectField
              label="Tipo de identificación"
              required
              value={form.identificacion}
              onChange={(e) =>
                setForm({ ...form, identificacion: e.target.value as TipoIdentificacion })
              }
              options={[
                { value: 'CEDULA', label: 'Cédula' },
                { value: 'PASAPORTE', label: 'Pasaporte' },
              ]}
            />
            <FormField
              label="Número de identificación"
              required
              value={form.numeroIdentificacion}
              onChange={(e) => setForm({ ...form, numeroIdentificacion: e.target.value })}
            />
            <FormField
              label="Correo electrónico"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <FormField
              label="Teléfono"
              required
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
            />
            {!editing && (
              <FormField
                label="Contraseña"
                type="password"
                required
                value={form.contrasena}
                onChange={(e) => setForm({ ...form, contrasena: e.target.value })}
              />
            )}
            <SelectField
              label="Rol"
              required
              disabled={Boolean(editing)}
              value={form.rol}
              onChange={(e) => setForm({ ...form, rol: e.target.value as RolUsuario })}
              options={[
                { value: 'DUENO', label: 'Dueño' },
                { value: 'ADMIN', label: 'Administrador' },
              ]}
            />
            <FormField
              label={form.rol === 'ADMIN' ? 'Fecha de inicio' : 'Fecha de compra'}
              type="date"
              required
              value={form.fechaRol}
              onChange={(e) => setForm({ ...form, fechaRol: e.target.value })}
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
              {editing ? 'Guardar cambios' : 'Registrar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivate}
        title="Confirmar desactivación"
        message={`¿Deseas desactivar a ${deactivateTarget?.nombre} ${deactivateTarget?.apellido}?`}
        confirmLabel="Desactivar"
      />
    </div>
  );
}
