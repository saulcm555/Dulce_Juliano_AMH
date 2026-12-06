const { readFileSync, writeFileSync, existsSync } = require('node:fs');
const path = require('node:path');
const { networkInterfaces } = require('node:os');

const destino = process.argv[2] || 'telefono';
let url;
if (destino === 'android') url = 'http://10.0.2.2:3000';
else if (destino === 'web' || destino === 'ios') url = 'http://localhost:3000';
else if (destino === 'telefono') {
  const interfaces = Object.entries(networkInterfaces()).flatMap(([name, values]) =>
    (values || []).filter((item) => item.family === 'IPv4' && !item.internal)
      .map((item) => ({ name, address: item.address })));
  const wifi = interfaces.filter((item) => /wi-?fi|wireless|wlan/i.test(item.name));
  const ethernet = interfaces.filter((item) => /^(ethernet|eth\d+|en\d+)$/i.test(item.name));
  const candidatas = wifi.length ? wifi : ethernet.length ? ethernet : interfaces;
  const direcciones = candidatas.map((item) => item.address);
  if (direcciones.length !== 1) {
    console.log('Elige la IP de la red compartida con el teléfono y ejecuta:');
    for (const item of candidatas) console.log(`${item.name}: npm run configurar:api -- http://${item.address}:3000`);
    if (!direcciones.length) console.log('Conecta el equipo a Wi-Fi o Ethernet primero.');
    process.exit(1);
  }
  url = `http://${direcciones[0]}:3000`;
} else url = destino;

try {
  const parsed = new URL(url);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password ||
      parsed.pathname !== '/' || parsed.search || parsed.hash || /[\r\n]/.test(url)) throw new Error();
  url = parsed.origin;
} catch {
  console.error('Usa telefono, android, web, ios o una URL como http://192.168.1.10:3000 (sin /auth).');
  process.exit(1);
}

const filename = path.join(__dirname, '..', '.env');
const previo = existsSync(filename) ? readFileSync(filename, 'utf8') : '';
const linea = `EXPO_PUBLIC_API_URL=${url}`;
const siguiente = /^EXPO_PUBLIC_API_URL=.*$/m.test(previo)
  ? previo.replace(/^EXPO_PUBLIC_API_URL=.*$/m, linea)
  : `${previo}${previo && !previo.endsWith('\n') ? '\n' : ''}${linea}\n`;
writeFileSync(filename, siguiente);
console.log(`API configurada: ${url}. Reinicia Expo: npm start -- --clear`);
console.log(`Prueba primero ${url}/health desde el dispositivo y abre ${url}/docs para Swagger.`);
