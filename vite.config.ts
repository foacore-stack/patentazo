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
  "font-src 'self'",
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

/**
 * Las vistas previas de los chats exigen URLs absolutas. Con VITE_URL_SITIO (ej.
 * "https://usuario.github.io/patentazo/") se agregan og:url y og:image; sin ella se omiten.
 */
function vistaPrevia(url: string | undefined): Plugin {
  return {
    name: 'vista-previa',
    apply: 'build',
    transformIndexHtml: () => {
      if (!url) return [];
      const base = url.endsWith('/') ? url : `${url}/`;
      const meta = (property: string, content: string) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const });
      return [
        meta('og:url', base),
        meta('og:image', `${base}vista-previa.png`),
        meta('og:image:width', '1200'),
        meta('og:image:height', '630'),
        meta('og:image:alt', 'Cartel de carretera verde con el nombre Patentazo y un auto rojo con la patente ficticia KD·CX·32'),
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' },
      ];
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [politicaSeguridad(), vistaPrevia(process.env['VITE_URL_SITIO'])],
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
        'src/compartir/enlace.ts',
        'src/ui/vista.ts',
      ],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
