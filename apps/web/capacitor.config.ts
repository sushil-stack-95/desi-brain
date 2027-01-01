import type { CapacitorConfig } from '@capacitor/cli';

const isLocalDev = process.env.CAP_DEV === 'true';

const config: CapacitorConfig = {
  appId: 'in.desibrain.arena',
  appName: 'Desi Brain Arena',
  webDir: 'out',
  server: {
    androidScheme: 'https',
    ...(isLocalDev ? { cleartext: true } : {}),
  },
  android: {
    allowMixedContent: isLocalDev,
    backgroundColor: '#17130d',
  },
};

export default config;
