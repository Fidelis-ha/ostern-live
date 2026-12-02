import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [],
    server: {
      host: '0.0.0.0',
      port: 3000,
      strictPort: false,
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
    build: {
      target: 'es2022',
      sourcemap: false,
    },
  };
});
