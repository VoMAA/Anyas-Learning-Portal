import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bofurslearniverse.app',
  appName: "Bofur's Learniverse",
  webDir: 'dist',
  android: {
    backgroundColor: '#141B3D',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#141B3D',
    },
  },
};

export default config;
