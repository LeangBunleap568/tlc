import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// HTTPS + host: true so a phone on the same Wi-Fi can open
// https://<PC-IP>:5173 and use GPS (browsers block GPS on plain http).
export default defineConfig({
  plugins: [react(), basicSsl()],
  server: {
    port: 5173,
    host: true,
    open: true,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
