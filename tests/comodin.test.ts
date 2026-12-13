import { describe, expect, it } from 'vitest';
import { comodinesDeDigitos, letraComodin } from '../src/core/comodin';

const ALFABETO = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
const ESCRITURA = { Ñ: 'N' };
const letra = (n: number) => letraComodin(n, ALFABETO, ESCRITURA);

describe('letraComodin', () => {
  it.each([
    [1, 'A'],
    [2, 'B'],
    [10, 'J'],
    [13, 'M'],
    [14, 'N'],
    [15, 'N'], // Ñ se escribe N
    [16, 'O'],
    [26, 'Y'],
    [27, 'Z'],
    [28, 'A'],
    [32, 'E'],
    [41, 'N'], // 41 → 14
    [42, 'N'], // 42 → 15 (Ñ)
    [54, 'Z'],
    [55, 'A'],
    [81, 'Z'],
    [99, 'Q'],
  ])('%i → %s', (n, esperado) => {
    expect(letra(n)).toBe(esperado);
  });

  it('el 0 no genera comodín', () => {
    expect(letra(0)).toBeNull();
  });

  it('rechaza negativos y decimales', () => {
    expect(() => letra(-1)).toThrow();
    expect(() => letra(2.5)).toThrow();
  });

  it('funciona con alfabetos de otro tamaño', () => {
    expect(letraComodin(27, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', {})).toBe('A');
  });
});

describe('comodinesDeDigitos', () => {
  const c = (d: string) => comodinesDeDigitos(d, ALFABETO, ESCRITURA);

  it('formato actual: un par, un comodín', () => {
    expect(c('32')).toEqual(['E']);
    expect(c('10')).toEqual(['J']);
  });

  it('formato clásico: dos pares, hasta dos comodines', () => {
    expect(c('3254')).toEqual(['E', 'Z']);
    expect(c('1010')).toEqual(['J', 'J']);
  });

  it('un par 00 no genera comodín', () => {
    expect(c('1000')).toEqual(['J']);
    expect(c('0000')).toEqual([]);
    expect(c('0032')).toEqual(['E']);
  });

  it('un dígito suelto se usa solo (formato futuro)', () => {
    expect(c('5')).toEqual(['E']);
    expect(c('0')).toEqual([]);
    expect(c('123')).toEqual(['L', 'C']);
  });

  it('rechaza texto que no son dígitos', () => {
    expect(() => c('3a')).toThrow();
  });
});
