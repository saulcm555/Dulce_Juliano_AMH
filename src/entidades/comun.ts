export type ID = string;

/** Fecha en formato ISO 8601, p. ej. "2026-10-14T15:30:00.000Z" */
export type FechaISO = string;

export interface CamposAuditoria {
  creadoEn: FechaISO;
  actualizadoEn: FechaISO;
  creadoPor: ID;
}
