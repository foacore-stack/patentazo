/// <reference types="vitest" />
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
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
