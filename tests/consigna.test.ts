import { describe, expect, it } from 'vitest';
import { consignaDelDia, verificarBanco } from '../src/core/consigna';
import type { Consigna } from '../src/core/tipos';

const banco = (n: number, activas = true): Consigna[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `q${String(i + 1).padStart(3, '0')}`,
    tipo: 'que-le-dirias',
    texto: `Consigna número ${i + 1}`,
    activa: activas,
  }));

describe('consignaDelDia', () => {
  it('es determinista', () => {
    const b = banco(40);
    expect(consignaDelDia(b, 17, 'sal')).toEqual(consignaDelDia(b, 17, 'sal'));
  });

  it('no repite dentro de un ciclo y el ciclo vuelve a empezar igual', () => {
    const b = banco(40);
    const ciclo = Array.from({ length: 40 }, (_, d) => consignaDelDia(b, d, 'sal').id);
    expect(new Set(ciclo).size).toBe(40);
    for (let d = 0; d < 40; d++) expect(consignaDelDia(b, d + 40, 'sal').id).toBe(ciclo[d]);
  });

  it('cualquier ventana de N días seguidos no repite (también en el cruce de ciclos)', () => {
    const b = banco(30);
    const ids = Array.from({ length: 120 }, (_, d) => consignaDelDia(b, d - 45, 'sal').id);
    for (let i = 0; i + 30 <= ids.length; i++) expect(new Set(ids.slice(i, i + 30)).size).toBe(30);
  });

  it('funciona con días anteriores a la fecha de inicio', () => {
    const b = banco(10);
    expect(consignaDelDia(b, -1, 'sal').id).toBe(consignaDelDia(b, 9, 'sal').id);
  });

  it('solo usa consignas activas', () => {
    const b = [...banco(5), ...banco(5, false).map((c) => ({ ...c, id: `x${c.id}` }))];
    for (let d = 0; d < 50; d++) expect(consignaDelDia(b, d, 'sal').activa).toBe(true);
  });

  it('el orden no es simplemente el del archivo', () => {
    const b = banco(40);
    const ids = Array.from({ length: 40 }, (_, d) => consignaDelDia(b, d, 'sal').id);
    expect(ids).not.toEqual(b.map((c) => c.id));
  });

  it('falla de forma clara si no hay consignas activas', () => {
    expect(() => consignaDelDia(banco(3, false), 0, 'sal')).toThrow(/consigna/i);
  });
});

describe('verificarBanco', () => {
  const tipos = { 'que-le-dirias': 'Qué le dirías a…' };

  it('avisa si el banco tiene menos de 365 consignas activas', () => {
    const r = verificarBanco(banco(40), tipos);
    expect(r.errores).toEqual([]);
    expect(r.avisos.join(' ')).toMatch(/40.*365/);
  });

  it('no avisa con 365 o más', () => {
    expect(verificarBanco(banco(365), tipos).avisos).toEqual([]);
  });

  it('detecta ids repetidos, textos repetidos (ignorando tildes y mayúsculas) y textos vacíos', () => {
    const b: Consigna[] = [
      { id: 'a', tipo: 'que-le-dirias', texto: 'Qué le dirías al carabinero', activa: true },
      { id: 'a', tipo: 'que-le-dirias', texto: 'Otra', activa: true },
      { id: 'b', tipo: 'que-le-dirias', texto: 'que le DIRIAS al carabinero', activa: true },
      { id: 'c', tipo: 'que-le-dirias', texto: '   ', activa: true },
    ];
    const r = verificarBanco(b, tipos);
    expect(r.errores.some((e) => /id repetido.*a/i.test(e))).toBe(true);
    expect(r.errores.some((e) => /texto repetido/i.test(e))).toBe(true);
    expect(r.errores.some((e) => /vac/i.test(e))).toBe(true);
  });

  it('detecta tipos desconocidos', () => {
    const b: Consigna[] = [{ id: 'a', tipo: 'inventado', texto: 'Hola', activa: true }];
    expect(verificarBanco(b, tipos).errores.some((e) => /tipo/i.test(e))).toBe(true);
  });
});
