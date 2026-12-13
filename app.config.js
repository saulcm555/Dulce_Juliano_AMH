const { existsSync } = require('node:fs');
const { URL } = require('node:url');

module.exports = ({ config }) => {
  if (process.env.EAS_BUILD_PROFILE === 'preview') {
    const { EXPO_PUBLIC_API_URL } = process.env;
    const destino = new URL(EXPO_PUBLIC_API_URL || 'about:blank');
    if (destino.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(destino.hostname)) {
      throw new Error('Configura EXPO_PUBLIC_API_URL con la URL HTTPS del backend en el entorno preview.');
    }
  }
  const archivoGoogle = process.env.GOOGLE_SERVICES_JSON ||
    (existsSync('./google-services.json') ? './google-services.json' : undefined);
  return {
    ...config,
    plugins: [...(config.plugins ?? []), ['expo-build-properties', { android: { usesCleartextTraffic: process.env.EAS_BUILD_PROFILE === 'preview-local' && process.env.ALLOW_LOCAL_HTTP === '1' } }]],
    android: {
      ...config.android,
      ...(archivoGoogle ? { googleServicesFile: archivoGoogle } : {}),
    },
  };
};
