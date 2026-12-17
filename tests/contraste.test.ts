import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Comprueba que los colores de styles.css cumplan el contraste WCAG 2.2 AA en ambos temas. */

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

function bloque(selector: string): Record<string, string> {
  const inicio = css.indexOf(selector);
  if (inicio < 0) throw new Error(`No se encontró ${selector}`);
  const abre = css.indexOf('{', inicio);
  const cierra = css.indexOf('}', abre);
  const variables: Record<string, string> = {};
  for (const m of css.slice(abre, cierra).matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) {
    variables[m[1]!] = m[2]!.toLowerCase();
  }
  return variables;
}

const claro = bloque(':root {');
const oscuroElegido = bloque(":root[data-tema='oscuro'] {");
const oscuroSistema = bloque(":root:not([data-tema='claro']) {");
const oscuro = { ...claro, ...oscuroElegido };

function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

/** [primer plano, fondo, mínimo]: 4.5 para texto, 3 para bordes e indicadores. */
const PARES: [string, string, number][] = [
  ['texto', 'fondo', 4.5],
  ['texto', 'superficie', 4.5],
  ['texto-suave', 'fondo', 4.5],
  ['texto-suave', 'superficie', 4.5],
  ['ok-texto', 'ok-fondo', 4.5],
  ['comodin-texto', 'comodin-fondo', 4.5],
  ['aviso-texto', 'aviso-fondo', 4.5],
  ['aviso-texto', 'fondo', 4.5],
  ['superficie', 'acento', 4.5], // texto del botón principal
  ['placa-texto', 'placa-fondo', 4.5],
  ['cartel-texto', 'cartel', 4.5],
  ['calco-texto', 'calco', 4.5],
  ['calco-suave', 'calco', 4.5],
  ['texto', 'cielo', 4.5],
  ['texto-suave', 'cielo', 4.5],
  ['placa-lista-texto', 'placa-lista', 4.5],
  ['oro-texto', 'oro', 4.5],
  ['oro-lista-texto', 'oro-lista', 4.5],
  ['placa-siguiente', 'placa-fondo', 3],
  ['placa-lista', 'placa-fondo', 3],
  ['oro-lista', 'oro', 3],
  ['calco-foco', 'calco', 3],
  ['acento', 'superficie', 3], // foco
  ['acento', 'fondo', 3],
  ['acento', 'cielo', 3],
  ['acento', 'pista', 3],
  ['acento', 'tierra', 3],
  ['ok-borde', 'superficie', 3],
  ['comodin-borde', 'comodin-fondo', 3],
  ['aviso-borde', 'aviso-fondo', 3],
];

describe.each([
  ['claro', claro],
  ['oscuro', oscuro],
])('tema %s', (_nombre, tema) => {
  it.each(PARES)('%s sobre %s ≥ %d:1', (frente, fondo, minimo) => {
    const a = tema[frente];
    const b = tema[fondo];
    expect(a, `falta --${frente}`).toBeDefined();
    expect(b, `falta --${fondo}`).toBeDefined();
    expect(contraste(a!, b!)).toBeGreaterThanOrEqual(minimo);
  });
});

describe('tema oscuro', () => {
  it('el elegido a mano y el del sistema usan los mismos colores', () => {
    expect(oscuroSistema).toEqual(oscuroElegido);
  });
});
