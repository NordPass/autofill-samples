import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import QRCode from 'qrcode';
import { defineConfig, type Plugin } from 'vite';

// Serves an authenticator QR as a PNG for the TOTP setup sample's cross-origin variant (dev server only).
const qrImagePlugin = (): Plugin => ({
  name: 'qr-image',
  configureServer(server) {
    server.middlewares.use('/autofill-samples/__qr.png', (request, response) => {
      const text =
        new URL(request.originalUrl ?? '', 'http://localhost').searchParams.get('text') ?? '';

      QRCode.toBuffer(text, { margin: 2, width: 200 }).then(png => {
        response.setHeader('Content-Type', 'image/png');
        response.end(png);
      });
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss(), qrImagePlugin()],
  base: '/autofill-samples/',
});
