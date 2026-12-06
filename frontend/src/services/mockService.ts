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
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('es-EC', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}
