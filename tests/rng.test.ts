import { describe, expect, it } from 'vitest';
import { barajar, crearRng, enteroEntre, hashTexto } from '../src/core/rng';

describe('hashTexto', () => {
  it('es determinista y devuelve un entero de 32 bits sin signo', () => {
    const h = hashTexto('2026-12-13');
    expect(h).toBe(hashTexto('2026-12-13'));
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });

  it('cambia con textos distintos', () => {
    expect(hashTexto('2026-12-13')).not.toBe(hashTexto('2026-12-14'));
  });
});

describe('crearRng', () => {
  it('la misma semilla da la misma secuencia', () => {
    const a = crearRng('semilla');
    const b = crearRng('semilla');
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it('semillas distintas dan secuencias distintas', () => {
    const a = crearRng('uno');
    const b = crearRng('dos');
    const sa = Array.from({ length: 5 }, a);
    const sb = Array.from({ length: 5 }, b);
    expect(sa).not.toEqual(sb);
  });

  it('entrega valores en [0, 1)', () => {
    const r = crearRng('rango');
    for (let i = 0; i < 10_000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('enteroEntre', () => {
  it('incluye ambos extremos y no se sale del rango', () => {
    const r = crearRng('enteros');
    const vistos = new Set<number>();
    for (let i = 0; i < 5_000; i++) {
      const v = enteroEntre(r, 3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
      vistos.add(v);
    }
    expect([...vistos].sort()).toEqual([3, 4, 5, 6, 7]);
  });

  it('se reparte de forma aproximadamente uniforme', () => {
    const r = crearRng('uniforme');
    const cubetas = new Array<number>(10).fill(0);
    const n = 100_000;
    for (let i = 0; i < n; i++) cubetas[enteroEntre(r, 0, 9)]! += 1;
    for (const c of cubetas) expect(Math.abs(c - n / 10)).toBeLessThan((n / 10) * 0.05);
  });

  it('rechaza rangos inválidos', () => {
    const r = crearRng('x');
    expect(() => enteroEntre(r, 5, 4)).toThrow();
    expect(() => enteroEntre(r, 1.5, 4)).toThrow();
  });
});

describe('barajar', () => {
  it('devuelve una permutación nueva sin tocar el original', () => {
    const original = [1, 2, 3, 4, 5, 6, 7, 8];
    const copia = [...original];
    const b = barajar(crearRng('mezcla'), original);
    expect(original).toEqual(copia);
    expect([...b].sort((x, y) => x - y)).toEqual(original);
  });

  it('es determinista', () => {
    const arr = ['a', 'b', 'c', 'd', 'e'];
    expect(barajar(crearRng('s'), arr)).toEqual(barajar(crearRng('s'), arr));
  });
});
