import Boton from './Boton';
import MensajeError from './MensajeError';

export default function PieLista({ paginas }) {
  if (!paginas.hayMas) return null;
  return (
    <>
      <MensajeError texto={paginas.error} />
      <Boton texto={paginas.error ? 'Reintentar página' : 'Cargar más'} variante="secundario"
        alPresionar={paginas.cargar} cargando={paginas.cargando} />
    </>
  );
}
