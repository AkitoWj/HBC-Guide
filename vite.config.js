import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    watch: {
      ignored: ['**/HBC參考/**']
    }
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096
  }
});
