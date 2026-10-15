import type { CamposAuditoria, ID } from './comun';

export interface Cliente extends CamposAuditoria {
  id: ID;
  nombreCompleto: string;
  telefono: string;
  notas?: string;
}
