import { loadConfig } from '../src/config.js';
import { openDatabase, seedMember } from '../src/database.js';

const config = loadConfig();
const db = openDatabase(config.databasePath);
try {
  await seedMember(db, { correo: process.env.LAB_EMAIL, nombre: process.env.LAB_NAME, password: process.env.LAB_PASSWORD });
  console.log('Integrante de laboratorio inicializado. Consulta la cuenta en backend/.env.');
} finally {
  db.close();
}
