import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.soundsticker.app',
  appName: 'SoundSticker',
  webDir: 'dist',
  backgroundColor: '#15141b',
  android: { allowMixedContent: false }
};
export default config;
