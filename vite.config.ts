/// <reference types="vitest" />
import { defineConfig, type Plugin } from 'vite';

/**
 * Política de seguridad solo en el sitio publicado (el servidor de desarrollo necesita más permisos).
 * connect-src queda en 'none' por default-src: la página no puede enviar nada a ningún servidor.
 */
const POLITICA_SEGURIDAD = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function politicaSeguridad(): Plugin {
  return {
    name: 'politica-seguridad',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLITICA_SEGURIDAD }, injectTo: 'head-prepend' },
    ],
  };
}

export default defineConfig({
  base: './',
  plugins: [politicaSeguridad()],
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: [
        'src/core/**/*.ts',
        'src/paises/**/*.ts',
        'src/almacenamiento/**/*.ts',
        'src/compartir/texto.ts',
        'src/compartir/lineas.ts',
        'src/ui/vista.ts',
      ],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
