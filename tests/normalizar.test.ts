import { describe, expect, it } from 'vitest';
import { normalizarTexto, separarPalabras } from '../src/core/normalizar';

const claves = (t: string) => separarPalabras(t).filter((p) => p.cuenta).map((p) => p.clave);

describe('normalizarTexto', () => {
  it('quita tildes, pasa a minúsculas y convierte ñ en n', () => {
    expect(normalizarTexto('ÁÉÍÓÚ Ü Ñandú')).toBe('aeiou u nandu');
  });
});

describe('separarPalabras', () => {
  it('ignora espacios y signos extra', () => {
    expect(claves('  ¡Hola,   mundo!!  ¿qué tal?  ')).toEqual(['hola', 'mundo', 'que', 'tal']);
  });

  it('el apóstrofo y el guion unen la palabra', () => {
    expect(claves("vamos pa'l centro")).toEqual(['vamos', 'pal', 'centro']);
    expect(claves('x-ray buena-onda')).toEqual(['xray', 'buenaonda']);
    expect(claves('po’ weón')).toEqual(['po', 'weon']);
  });

  it('mantiene ch y ll al inicio', () => {
    expect(claves('Chancho LLAVE')).toEqual(['chancho', 'llave']);
  });

  it('los grupos sin letras o que parten con número no cuentan', () => {
    const ps = separarPalabras('kilo 100 dedo 4x4 🚗 casa');
    expect(ps.filter((p) => p.cuenta).map((p) => p.clave)).toEqual(['kilo', 'dedo', 'casa']);
    expect(ps.filter((p) => !p.cuenta).map((p) => p.original)).toEqual(['100', '4x4']);
  });

  it('guarda la posición en el texto original', () => {
    const texto = 'Árbol, ñandú';
    const ps = separarPalabras(texto);
    expect(ps.map((p) => texto.slice(p.inicio, p.fin))).toEqual(['Árbol', 'ñandú']);
    expect(ps.map((p) => p.original)).toEqual(['Árbol', 'ñandú']);
  });

  it('texto vacío o solo signos no da palabras', () => {
    expect(separarPalabras('')).toEqual([]);
    expect(claves(' ¡¿...?! ')).toEqual([]);
  });
});
