export type TipoIdentificacion = 'CEDULA' | 'PASAPORTE';
export type TipoCondominio = 'EDIFICIO' | 'CONJUNTO_HABITACIONAL';
export type EstadoUnidad = 'OCUPADA' | 'ARRENDADA' | 'DESOCUPADA';
export type TipoIdentificacionProveedor = 'CEDULA' | 'RUC';
export type TipoCategoria = 'RECURRENTE' | 'NO_RECURRENTE';

export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  identificacion: TipoIdentificacion;
  numeroIdentificacion: string;
  email: string;
  contrasena: string;
  telefono: string;
}

export interface Admin extends Usuario {
  fechaInicio: string;
  fechaFin?: string | null;
  activo: boolean;
}

export interface Dueno extends Usuario {
  fechaCompra: string;
  fechaVenta?: string | null;
  activo: boolean;
}

export type RolUsuario = 'ADMIN' | 'DUENO';

export interface Condominio {
  idCondominio: number;
  idAdmin: number;
  nombre: string;
  tipo: TipoCondominio;
  direccion: string;
  ciudad: string;
  provincia: string;
  pais: string;
  telefono: string;
  email: string;
  descripcion: string;
}

export interface UnidadInmobiliaria {
  idUnidad: number;
  idCondominio: number;
  idDueno: number | null;
  numero: string;
  piso: number;
  metraje: number;
  estado: EstadoUnidad;
}

export interface TipoAlicuota {
  idTipoAlicuota: number;
  nombre: string;
  descripcion: string;
  esRecurrente: boolean;
}

export interface ValorAlicuota {
  idValorAlicuota: number;
  idUnidad: number;
  idTipoAlicuota: number;
  monto: number;
  fechaInicio: string;
  fechaLimite: string;
}

export interface Comprobante {
  idComprobante: number;
  nombre: string;
  rutaArchivo: string;
  tipoArchivo: string;
  fechaSubida: string;
}

export interface PagoAlicuota {
  idPago: number;
  idDueno: number;
  idUnidad: number;
  idValorAlicuota: number;
  idComprobante: number;
  concepto: string;
  descripcion: string;
  fecha: string;
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  tipo: TipoCategoria;
}

export interface Proveedor {
  idProveedor: number;
  identificacion: TipoIdentificacionProveedor;
  numeroIdentificacion: string;
  nombre: string;
  telefono: string;
  email: string;
  direccion: string;
  detalleServicio: string;
}

export interface Gasto {
  idGasto: number;
  idCondominio: number;
  idCategoria: number;
  idProveedor: number;
  idComprobante: number;
  concepto: string;
  descripcion: string;
  monto: number;
  fecha: string;
}
