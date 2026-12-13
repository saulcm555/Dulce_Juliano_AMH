import { loadConfig } from '../src/config.js';
import { openDatabase, seedMember } from '../src/database.js';

const config = loadConfig();
const db = openDatabase(config.databasePath);
try {
  const creada = await seedMember(db, { correo: process.env.LAB_EMAIL, nombre: process.env.LAB_NAME, password: process.env.LAB_PASSWORD });
  console.log(creada ? 'Cuenta inicial creada. Consulta backend/.env en privado.' : 'Se conservaron las cuentas existentes.');
} finally {
  db.close();
}
