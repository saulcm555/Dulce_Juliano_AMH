const { URL } = require('node:url');

module.exports = ({ config }) => {
  if (process.env.EAS_BUILD_PROFILE === 'preview') {
    const { EXPO_PUBLIC_API_URL } = process.env;
    const destino = new URL(EXPO_PUBLIC_API_URL || 'about:blank');
    if (destino.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(destino.hostname)) {
      throw new Error('Configura EXPO_PUBLIC_API_URL con la URL HTTPS del backend en el entorno preview.');
    }
  }
  return {
    ...config,
    android: {
      ...config.android,
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON || config.android.googleServicesFile,
    },
  };
};
