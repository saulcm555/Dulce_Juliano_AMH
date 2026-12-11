// HTTP local únicamente para el APK de práctica; un build de distribución usa HTTPS.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    ['expo-build-properties', {
      android: { usesCleartextTraffic: process.env.ALLOW_LOCAL_HTTP === '1' },
    }],
  ],
});
