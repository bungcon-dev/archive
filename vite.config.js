import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { pagesContentSecurityPolicy, pagesRecordsEndpoint } from './scripts/pages-policy.mjs';

export default defineConfig(({mode}) => {
  const pages = mode === 'pages';
  const endpoint = pages ? pagesRecordsEndpoint(loadEnv(mode, process.cwd(), 'VITE_PAGES_API_ORIGIN').VITE_PAGES_API_ORIGIN) : '';
  return {
    base: pages ? '/archive/' : '/',
    define: {'import.meta.env.PAGES_RECORDS_ENDPOINT': JSON.stringify(endpoint)},
    plugins: [react(), ...(pages ? [{
      name: 'archive-pages-policy',
      transformIndexHtml: {
        order: 'pre',
        handler: () => [{tag: 'meta', attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: pagesContentSecurityPolicy(endpoint),
        }, injectTo: 'head-prepend'}],
      },
    }] : [])],
    server: {port: 5173, proxy: {'/api': {target: 'http://127.0.0.1:8080', changeOrigin: true}}},
  };
});
