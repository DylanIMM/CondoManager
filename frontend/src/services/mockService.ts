import {
  mockAdmins,
  mockCategorias,
  mockComprobantes,
  mockCondominios,
  mockDuenos,
  mockGastos,
  mockPagos,
  mockProveedores,
  mockTiposAlicuota,
  mockUnidades,
  mockValoresAlicuota,
} from '../mocks/data';
import type {
  Admin,
  Categoria,
  Comprobante,
  Condominio,
  Dueno,
  Gasto,
  PagoAlicuota,
  Proveedor,
  TipoAlicuota,
  UnidadInmobiliaria,
  ValorAlicuota,
} from '../types/domain';

// Almacén en memoria para simular persistencia durante la sesión
export const db = {
  admins: [...mockAdmins] as Admin[],
  duenos: [...mockDuenos] as Dueno[],
  condominios: [...mockCondominios] as Condominio[],
  unidades: [...mockUnidades] as UnidadInmobiliaria[],
  tiposAlicuota: [...mockTiposAlicuota] as TipoAlicuota[],
  valoresAlicuota: [...mockValoresAlicuota] as ValorAlicuota[],
  comprobantes: [...mockComprobantes] as Comprobante[],
  pagos: [...mockPagos] as PagoAlicuota[],
  categorias: [...mockCategorias] as Categoria[],
  proveedores: [...mockProveedores] as Proveedor[],
  gastos: [...mockGastos] as Gasto[],
};

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function getUtcDay(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;

  const timestamp = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (new Date(timestamp).toISOString().slice(0, 10) !== date) return null;
  return Math.floor(timestamp / MILLISECONDS_PER_DAY);
}

function formatUtcDay(day: number): string {
  return new Date(day * MILLISECONDS_PER_DAY).toISOString().slice(0, 10);
}

function getLocalDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function ensureNextRecurringAlicuota(valor: ValorAlicuota): boolean {
  const tipo = db.tiposAlicuota.find(
    (item) => item.idTipoAlicuota === valor.idTipoAlicuota,
  );
  if (!tipo?.esRecurrente) return false;

  const startDay = getUtcDay(valor.fechaInicio);
  const dueDay = getUtcDay(valor.fechaLimite);
  if (startDay === null || dueDay === null || dueDay < startDay) {
    console.error(
      `No se puede generar la siguiente alícuota recurrente para la asignación ${valor.idValorAlicuota}: fechas inválidas.`,
    );
    return false;
  }

  const periodDuration = dueDay - startDay + 1;
  const nextStartDay = dueDay + 1;
  const fechaInicio = formatUtcDay(nextStartDay);
  if (
    db.valoresAlicuota.some(
      (item) =>
        item.idUnidad === valor.idUnidad &&
        item.idTipoAlicuota === valor.idTipoAlicuota &&
        item.fechaInicio === fechaInicio,
    )
  ) {
    return false;
  }

  db.valoresAlicuota.push({
    ...valor,
    idValorAlicuota: nextId(
      db.valoresAlicuota as unknown as Array<Record<string, unknown>>,
      'idValorAlicuota',
    ),
    fechaInicio,
    fechaLimite: formatUtcDay(nextStartDay + periodDuration - 1),
  });
  return true;
}

export function generateOverdueRecurringAlicuotas(
  today = getLocalDate(),
): boolean {
  let generated = false;
  for (let index = 0; index < db.valoresAlicuota.length; index += 1) {
    const valor = db.valoresAlicuota[index];
    const tipo = db.tiposAlicuota.find(
      (item) => item.idTipoAlicuota === valor.idTipoAlicuota,
    );
    if (tipo?.esRecurrente && valor.fechaLimite < today) {
      if (ensureNextRecurringAlicuota(valor)) generated = true;
    }
  }
  return generated;
}

export function scheduleOverdueRecurringAlicuotas(
  onGenerated: () => void,
): () => void {
  let timeoutId: number;
  const checkOverdue = () => {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    ).getTime();
    timeoutId = window.setTimeout(
      checkOverdue,
      Math.max(1, nextMidnight - now.getTime()),
    );

    if (generateOverdueRecurringAlicuotas()) onGenerated();
  };

  timeoutId = window.setTimeout(checkOverdue, 0);
  return () => window.clearTimeout(timeoutId);
}

export function nextId(items: Array<Record<string, unknown>>, key: string): number {
  if (items.length === 0) return 1;
  return Math.max(...items.map((item) => Number(item[key]) || 0)) + 1;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-EC', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  // Si viene solo YYYY-MM-DD, parsear en hora local para evitar desfase de zona horaria (-1 día)
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const date = dateOnlyMatch
    ? new Date(
        Number(dateOnlyMatch[1]),
        Number(dateOnlyMatch[2]) - 1,
        Number(dateOnlyMatch[3]),
      )
    : new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('es-EC', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}
