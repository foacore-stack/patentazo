import { describe, expect, it } from 'vitest';
import { formatearPatente, generarPatente, regexFormato, validarFormato } from '../src/core/patente';
import type { FormatoPatente } from '../src/core/tipos';

const ACTUAL: FormatoPatente = {
  id: 'actual',
  nombre: 'Actual',
  patron: 'LLLLNN',
  mostrar: 'LL·LL·NN',
  letras: 'BCDFGHJKLPRSTVWXYZ',
  numeroMin: 10,
  numeroMax: 99,
  activo: true,
};

const CLASICO: FormatoPatente = {
  id: 'clasico',
  nombre: 'Clásico',
  patron: 'LLNNNN',
  mostrar: 'LL·NN·NN',
  letras: 'ABCDEFGHJKLMNPRSTUVWXYZ',
  numeroMin: 1000,
  numeroMax: 9999,
  activo: true,
};

const FUTURO: FormatoPatente = { ...ACTUAL, id: 'futuro', patron: 'LLLLLN', mostrar: 'LLLLL·N', numeroMin: 0, numeroMax: 9 };

describe('generarPatente', () => {
  it('es determinista para la misma semilla', () => {
    expect(generarPatente(ACTUAL, 'cl|2026-12-14', [])).toEqual(generarPatente(ACTUAL, 'cl|2026-12-14', []));
  });

  it('semillas distintas dan patentes distintas (casi siempre)', () => {
    const textos = new Set<string>();
    for (let d = 0; d < 200; d++) textos.add(generarPatente(ACTUAL, `s${d}`, []).texto);
    expect(textos.size).toBeGreaterThan(195);
  });

  it.each([
    [ACTUAL, /^[BCDFGHJKLPRSTVWXYZ]{4}\d{2}$/],
    [CLASICO, /^[ABCDEFGHJKLMNPRSTUVWXYZ]{2}\d{4}$/],
    [FUTURO, /^[BCDFGHJKLPRSTVWXYZ]{5}\d$/],
  ])('respeta el patrón del formato %#', (formato, regex) => {
    for (let i = 0; i < 500; i++) {
      const p = generarPatente(formato, `semilla-${i}`, []);
      expect(p.texto).toMatch(regex);
      expect(p.formatoId).toBe(formato.id);
      expect(p.letras.join('') + p.digitos).toBe(p.texto);
      const n = Number(p.digitos);
      expect(n).toBeGreaterThanOrEqual(formato.numeroMin);
      expect(n).toBeLessThanOrEqual(formato.numeroMax);
    }
  });

  it('rellena con ceros a la izquierda', () => {
    const f: FormatoPatente = { ...ACTUAL, patron: 'LNN', mostrar: 'L·NN', numeroMin: 0, numeroMax: 5 };
    for (let i = 0; i < 50; i++) expect(generarPatente(f, `z${i}`, []).digitos).toMatch(/^0[1-5]$/);
  });

  it('nunca deja un par de dígitos en 00: siempre hay comodín', () => {
    for (let i = 0; i < 3000; i++) expect(generarPatente(CLASICO, `c${i}`, []).digitos).toMatch(/^(?!00)\d\d(?!00)\d\d$/);
    for (let i = 0; i < 200; i++) expect(generarPatente(FUTURO, `f${i}`, []).digitos).toMatch(/^[1-9]$/);
  });

  it('las semillas sin 00 siguen dando la misma patente (las ya publicadas no cambian)', () => {
    const semilla = (fecha: string) => `patentazo-cl-v1|${fecha}|patente`;
    expect(generarPatente(CLASICO, semilla('2026-12-13'), []).texto).toBe('NG8054');
    expect(generarPatente(ACTUAL, semilla('2026-12-16'), []).texto).toBe('ZPHD25');
    // Este domingo salía UW4200: se vuelve a sortear.
    expect(generarPatente(CLASICO, semilla('2031-07-13'), []).texto).not.toBe('UW4200');
  });

  it('falla de forma clara si el formato solo puede dar 00', () => {
    const f: FormatoPatente = { ...ACTUAL, patron: 'LNN', mostrar: 'L·NN', numeroMin: 0, numeroMax: 0 };
    expect(() => generarPatente(f, 'x', [])).toThrow(/00/);
  });

  it('evita las combinaciones bloqueadas, sin perder el determinismo', () => {
    const f: FormatoPatente = { ...ACTUAL, patron: 'LLN', mostrar: 'LL·N', letras: 'AB', numeroMin: 1, numeroMax: 9 };
    for (let i = 0; i < 50; i++) {
      const p = generarPatente(f, `b${i}`, ['AA', 'AB', 'BA']);
      expect(p.letras.join('')).toBe('BB');
      expect(p).toEqual(generarPatente(f, `b${i}`, ['AA', 'AB', 'BA']));
    }
  });

  it('el bloqueo no distingue mayúsculas', () => {
    const f: FormatoPatente = { ...ACTUAL, patron: 'LLN', mostrar: 'LL·N', letras: 'AB', numeroMin: 1, numeroMax: 9 };
    expect(generarPatente(f, 'x', ['aa', 'ab', 'ba']).letras.join('')).toBe('BB');
  });

  it('falla de forma clara si todo está bloqueado', () => {
    const f: FormatoPatente = { ...ACTUAL, patron: 'LN', mostrar: 'L·N', letras: 'A', numeroMin: 1, numeroMax: 9 };
    expect(() => generarPatente(f, 'x', ['A'])).toThrow(/bloque/i);
  });
});

describe('validarFormato', () => {
  it('acepta los formatos del juego', () => {
    expect(() => validarFormato(ACTUAL)).not.toThrow();
    expect(() => validarFormato(CLASICO)).not.toThrow();
    expect(() => validarFormato(FUTURO)).not.toThrow();
  });

  it('rechaza formatos mal definidos', () => {
    expect(() => validarFormato({ ...ACTUAL, patron: 'LLXN' })).toThrow();
    expect(() => validarFormato({ ...ACTUAL, letras: '' })).toThrow();
    expect(() => validarFormato({ ...ACTUAL, letras: 'BB' })).toThrow();
    expect(() => validarFormato({ ...ACTUAL, letras: 'B1' })).toThrow();
    expect(() => validarFormato({ ...ACTUAL, numeroMax: 100 })).toThrow();
    expect(() => validarFormato({ ...ACTUAL, numeroMin: 50, numeroMax: 40 })).toThrow();
    expect(() => validarFormato({ ...ACTUAL, mostrar: 'LL·NN' })).toThrow();
  });
});

describe('regexFormato', () => {
  it('reconoce las patentes del formato y rechaza las demás', () => {
    expect(regexFormato(ACTUAL).test('KDCX32')).toBe(true);
    expect(regexFormato(ACTUAL).test('KDCA32')).toBe(false); // A no está en el formato actual
    expect(regexFormato(ACTUAL).test('KDCX321')).toBe(false);
    expect(regexFormato(CLASICO).test('AB1234')).toBe(true);
    expect(regexFormato(CLASICO).test('KDCX32')).toBe(false);
  });
});

describe('formatearPatente', () => {
  it('aplica la plantilla de presentación', () => {
    expect(formatearPatente('KDCX32', 'LL·LL·NN')).toBe('KD·CX·32');
    expect(formatearPatente('AB1234', 'LL·NN·NN')).toBe('AB·12·34');
    expect(formatearPatente('BBBBB0', 'LLLLL·N')).toBe('BBBBB·0');
  });
});
