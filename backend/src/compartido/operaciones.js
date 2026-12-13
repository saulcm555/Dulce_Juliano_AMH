import { createHash } from 'node:crypto';
import { transaccion } from '../database.js';
import { conflicto, datosInvalidos } from '../http/errores.js';

// Los datos ya validados tienen el orden y los tipos de su esquema.
export function crearUnaVez(db, { integrante, ruta, clave, datos }, insertar) {
  if (clave === undefined) return transaccion(db, insertar);
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(clave)) {
    throw datosInvalidos({ clave: 'Idempotency-Key requiere de 8 a 128 caracteres alfanuméricos, guion o guion bajo.' });
  }
  const huella = createHash('sha256').update(JSON.stringify(datos)).digest('hex');
  return transaccion(db, () => {
    const previa = db.prepare('SELECT huella, resultado FROM operaciones WHERE integrante=? AND ruta=? AND clave=?')
      .get(integrante.id, ruta, clave);
    if (previa) {
      if (previa.huella !== huella) throw conflicto('La clave ya corresponde a otra solicitud. Comprueba el historial.');
      return previa.resultado;
    }
    const id = insertar();
    db.prepare('INSERT INTO operaciones (integrante,ruta,clave,huella,resultado) VALUES (?,?,?,?,?)')
      .run(integrante.id, ruta, clave, huella, id);
    return id;
  });
}
