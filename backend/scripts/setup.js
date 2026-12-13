import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadEnvFile } from 'node:process';
import { backendRoot, loadConfig } from '../src/config.js';
import { openDatabase, seedMember } from '../src/database.js';

const filename = path.join(backendRoot, '.env');
if (!existsSync(filename)) {
  const template = readFileSync(path.join(backendRoot, '.env.example'), 'utf8')
    .replace(/^CODIGO_INVITACION=.*$/m, `CODIGO_INVITACION=${randomBytes(12).toString('hex')}`)
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`)
    .replace(/^LAB_PASSWORD=.*$/m, `LAB_PASSWORD=${randomBytes(18).toString('base64url')}`);
  writeFileSync(filename, template, { flag: 'wx', mode: 0o600 });
}
loadEnvFile(filename);
const config = loadConfig();
const db = openDatabase(config.databasePath);
try {
  const creada = await seedMember(db, { correo: process.env.LAB_EMAIL, nombre: process.env.LAB_NAME, password: process.env.LAB_PASSWORD });
  console.log(creada ? 'Cuenta inicial creada. Consulta backend/.env en privado.' : 'Se conservaron las cuentas existentes.');
  console.log('Siguiente paso: npm start. Swagger estará en http://localhost:3000/docs (o el PORT configurado).');
} finally {
  db.close();
}
