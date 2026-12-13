import { describe, expect, it } from 'vitest';
import { crearPaquete, type DatosPaquete } from '../src/core/paquete';
import { paqueteChile } from '../src/paises/cl';

const base = (): DatosPaquete => ({
  pais: {
    id: 'xx',
    nombre: 'Prueba',
    idioma: 'es',
    sal: 'sal',
    fechaInicio: '2026-01-01',
    alfabeto: 'ABCDE',
    escrituraComodin: {},
    formatos: [
      { id: 'f', nombre: 'F', patron: 'LLN', mostrar: 'LL·N', letras: 'ABC', numeroMin: 1, numeroMax: 9, activo: true },
      { id: 'g', nombre: 'G', patron: 'LN', mostrar: 'L·N', letras: 'AB', numeroMin: 1, numeroMax: 9, activo: false },
    ],
    calendario: { porDiaSemana: ['f', 'f', 'f', 'f', 'f', 'f', 'f'] },
    ejemplo: { patente: 'AB2', consigna: 'Hola', frase: 'Ana, bebe' },
  },
  equivalencias: { letras: { a: ['E'] } },
  bloqueo: { patrones: ['ab'] },
  consignas: {
    tipos: { t: 'Tipo' },
    consignas: [{ id: 'q1', tipo: 't', texto: 'Hola', activa: true }],
  },
});

describe('crearPaquete', () => {
  it('normaliza equivalencias y bloqueo', () => {
    const p = crearPaquete(base());
    expect(p.equivalencias).toEqual({ A: ['e'] });
    expect(p.bloqueo).toEqual(['AB']);
    expect(p.formatoPorDiaSemana).toHaveLength(7);
  });

  it('prepara el ejemplo de "Cómo jugar"', () => {
    const p = crearPaquete(base());
    expect(p.ejemplo).toMatchObject({ patente: 'AB2', formatoId: 'f', letras: ['A', 'B'], comodines: ['B'], frase: 'Ana, bebe' });
  });

  it('rechaza un ejemplo cuya patente no calza con ningún formato', () => {
    const d = base();
    d.pais.ejemplo.patente = 'ZZ1';
    expect(() => crearPaquete(d)).toThrow(/ejemplo/);
  });

  it('rechaza un ejemplo cuya frase no cumple las reglas', () => {
    const d = base();
    d.pais.ejemplo.frase = 'Hola chao';
    expect(() => crearPaquete(d)).toThrow(/ejemplo/);
  });

  it('rechaza un calendario que no tenga 7 días', () => {
    const d = base();
    d.pais.calendario.porDiaSemana = ['f'];
    expect(() => crearPaquete(d)).toThrow(/7/);
  });

  it('rechaza un calendario que apunte a un formato inexistente o inactivo', () => {
    const d = base();
    d.pais.calendario.porDiaSemana[3] = 'nope';
    expect(() => crearPaquete(d)).toThrow(/nope/);
    const d2 = base();
    d2.pais.calendario.porDiaSemana[3] = 'g';
    expect(() => crearPaquete(d2)).toThrow(/activo/);
  });

  it('rechaza ids de formato repetidos', () => {
    const d = base();
    d.pais.formatos.push({ ...d.pais.formatos[0]! });
    expect(() => crearPaquete(d)).toThrow(/repetido/);
  });

  it('rechaza un alfabeto vacío o con letras repetidas', () => {
    const d = base();
    d.pais.alfabeto = '';
    expect(() => crearPaquete(d)).toThrow(/alfabeto/i);
    const d2 = base();
    d2.pais.alfabeto = 'AAB';
    expect(() => crearPaquete(d2)).toThrow(/alfabeto/i);
  });

  it('rechaza una escritura de comodín para una letra que no está en el alfabeto', () => {
    const d = base();
    d.pais.escrituraComodin = { Ñ: 'N' };
    expect(() => crearPaquete(d)).toThrow(/Ñ/);
  });

  it('rechaza una fecha de inicio inválida', () => {
    const d = base();
    d.pais.fechaInicio = '2026-02-30';
    expect(() => crearPaquete(d)).toThrow();
  });

  it('rechaza un banco de consignas con errores', () => {
    const d = base();
    d.consignas.consignas.push({ id: 'q1', tipo: 't', texto: 'Chao', activa: true });
    expect(() => crearPaquete(d)).toThrow(/repetido/);
  });

  it('ignora las claves de comentario que empiezan con _', () => {
    const d = base() as DatosPaquete & { pais: { _nota?: string } };
    d.pais._nota = 'comentario';
    expect(() => crearPaquete(d)).not.toThrow();
  });
});

describe('paqueteChile', () => {
  it('carga sin errores', () => {
    expect(paqueteChile.id).toBe('cl');
  });

  it('usa el alfabeto de 27 posiciones con Ñ en la 15', () => {
    expect([...paqueteChile.alfabeto]).toHaveLength(27);
    expect([...paqueteChile.alfabeto][14]).toBe('Ñ');
    expect(paqueteChile.escrituraComodin['Ñ']).toBe('N');
  });

  it('el formato actual no tiene vocales ni M, N, Ñ, Q', () => {
    const actual = paqueteChile.formatos.find((f) => f.id === 'actual')!;
    expect(actual.letras).not.toMatch(/[AEIOUMNÑQ]/);
    expect(actual.letras).toHaveLength(18);
  });

  it('el domingo es clásico y el resto actual', () => {
    expect(paqueteChile.formatoPorDiaSemana).toEqual(['clasico', 'actual', 'actual', 'actual', 'actual', 'actual', 'actual']);
  });

  it('tiene las 40 consignas de ejemplo', () => {
    expect(paqueteChile.consignas.filter((c) => c.activa)).toHaveLength(40);
  });

  it('las equivalencias incluyen X = CH y la H muda está apagada', () => {
    expect(paqueteChile.equivalencias['X']).toContain('ch');
    expect(paqueteChile.equivalencias['H']).toBeUndefined();
  });
});
