import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'ir.bargiri.app',
  appName: 'بارگیری',
  webDir: 'dist',
  android: {
    backgroundColor: '#f1f5f9',
  },
  server: {
    androidScheme: 'https',
  },
}

export default config
