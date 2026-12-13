import { spawnSync } from 'node:child_process';

function evaluar(url) {
  return spawnSync(process.execPath, ['-e', `
    const config = require('./app.config')({config: require('./app.json').expo});
    console.log(config.android.googleServicesFile);
  `], {
    encoding: 'utf8',
    env: { ...process.env, EAS_BUILD_PROFILE: 'preview', EXPO_PUBLIC_API_URL: url,
      GOOGLE_SERVICES_JSON: '/temporal/firebase.json' },
  });
}

test.each(['', 'http://api.example.test', 'https://localhost'])('preview rechaza el destino %s', (url) => {
  expect(evaluar(url).stderr).toContain('Configura EXPO_PUBLIC_API_URL');
});

test('preview incorpora el archivo Firebase del entorno', () => {
  const resultado = evaluar('https://api.example.test');
  expect(resultado.status).toBe(0);
  expect(resultado.stdout.trim()).toBe('/temporal/firebase.json');
});
test('el perfil interno permite avisos locales sin exigir un archivo de Firebase', () => {
  const resultado = spawnSync(process.execPath, ['-e', `
    const config = require('./app.config')({ config: require('./app.json').expo });
    const plugin = config.plugins.find((p) => p[0] === 'expo-build-properties');
    if (!plugin[1].android.usesCleartextTraffic || config.android.versionCode < 4) process.exit(1);
  `], { env: { ...process.env, EAS_BUILD_PROFILE: 'preview-local', ALLOW_LOCAL_HTTP: '1' } });
  expect(resultado.status).toBe(0);
});
