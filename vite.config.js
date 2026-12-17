import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({mode}) => ({
  base: mode === 'pages' ? '/archive/' : '/',
  plugins: [react(), ...(mode === 'pages' ? [{
    name: 'archive-static-preview-policy',
    transformIndexHtml: {
      order: 'pre',
      handler: () => [{tag: 'meta', attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'",
      }, injectTo: 'head-prepend'}],
    },
  }] : [])],
  server: {port: 5173, proxy: {'/api': {target: 'http://127.0.0.1:8080', changeOrigin: true}}},
}));
