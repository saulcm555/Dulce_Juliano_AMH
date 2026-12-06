import { networkInterfaces } from 'node:os';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './database.js';

const config = loadConfig();
const db = openDatabase(config.databasePath);
const app = await createApp({ db, config });
const server = app.listen(config.port, config.host, () => {
  console.log(`API: http://localhost:${config.port} · Swagger: http://localhost:${config.port}/docs`);
  if (config.host === '0.0.0.0') {
    for (const interfaces of Object.values(networkInterfaces())) {
      for (const address of interfaces || []) {
        if (address.family === 'IPv4' && !address.internal) {
          console.log(`Red local: http://${address.address}:${config.port} · prueba /health desde el teléfono`);
        }
      }
    }
  }
});
server.on('error', () => {
  console.error('No se pudo iniciar la API. Comprueba HOST y PORT; el puerto podría estar ocupado.');
  db.close();
  process.exitCode = 1;
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => { db.close(); process.exit(0); }));
}
