import type { FechaISO, ID } from './comun';

export type RolUsuario = 'gerente' | 'usuario';

/** Familiar con acceso al sistema */
export interface Usuario {
  id: ID;
  nombre: string;
  correo: string;
  telefono?: string;
  rol: RolUsuario;
  activo: boolean;
  creadoEn: FechaISO;
}
