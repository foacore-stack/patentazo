import { describe, expect, it } from 'vitest';
import { crearPaquete, type DatosPaquete } from '../src/core/paquete';
import { puzzleDelDia } from '../src/core/puzzle';
import { validarFrase } from '../src/core/validador';
import { verificarPeriodo } from '../src/core/verificacion';
import { elegirPaquete, paquetes } from '../src/paises';
import { paqueteChile } from '../src/paises/cl';

/** Un país inventado: comprueba que otro paquete funciona sin tocar el código. */
const inventado: DatosPaquete = {
  pais: {
    id: 'zz',
    nombre: 'Zetalandia',
    idioma: 'es',
    sal: 'zetalandia-v1',
    fechaInicio: '2027-01-01',
    alfabeto: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    escrituraComodin: {},
    formatos: [
      { id: 'tres', nombre: 'Tres y tres', patron: 'LLLNNN', mostrar: 'LLL-NNN', letras: 'BCDFGHKLMNPRSTVZ', numeroMin: 100, numeroMax: 999, activo: true },
      { id: 'dos', nombre: 'Dos y dos', patron: 'LLNN', mostrar: 'LL NN', letras: 'ABCDEFGHJKLMNPRSTUVWXYZ', numeroMin: 1, numeroMax: 99, activo: true },
    ],
    calendario: { porDiaSemana: ['dos', 'tres', 'tres', 'tres', 'tres', 'tres', 'dos'] },
    ejemplo: { patente: 'BRT214', consigna: 'Lo que pienso cuando llueve', frase: 'Botas rojas, uf, tú' },
  },
  equivalencias: { letras: { B: ['v'], V: ['b'] } },
  bloqueo: { patrones: ['KK'] },
  consignas: {
    tipos: { pienso: 'Lo que pienso…' },
    consignas: Array.from({ length: 30 }, (_, i) => ({ id: `z${i + 1}`, tipo: 'pienso', texto: `Consigna ${i + 1}`, activa: true })),
  },
};

describe('otro paquete de país', () => {
  const paquete = crearPaquete(inventado);

  it('pasa la verificación de un año completo', () => {
    const r = verificarPeriodo(paquete, '2027-01-01', 365);
    expect(r.errores).toEqual([]);
    expect(Object.keys(r.conteoFormatos).sort()).toEqual(['dos', 'tres']);
  });

  it('genera patentes de su formato y es determinista', () => {
    const p = puzzleDelDia('2027-01-04', paquete); // lunes
    expect(p.formato.id).toBe('tres');
    expect(p.patente.texto).toMatch(/^[BCDFGHKLMNPRSTVZ]{3}\d{3}$/);
    expect(puzzleDelDia('2027-01-04', paquete)).toEqual(p);
  });

  it('su ejemplo queda listo para "Cómo jugar"', () => {
    expect(paquete.ejemplo.formatoId).toBe('tres');
    expect(paquete.ejemplo.comodines).toEqual(['U', 'D']); // 214 → 21 = U y el 4 suelto = D
    expect(paquete.ejemplo.letras).toEqual(['B', 'R', 'T']);
  });
});

describe('registro de paquetes', () => {
  it('incluye Chile', () => {
    expect(paquetes['cl']).toBe(paqueteChile);
    expect(elegirPaquete('cl')).toBe(paqueteChile);
  });

  it('sin id elige Chile', () => {
    expect(elegirPaquete(undefined)).toBe(paqueteChile);
  });

  it('un id desconocido falla nombrando los disponibles', () => {
    expect(() => elegirPaquete('xx')).toThrow(/cl/);
  });
});

describe('ejemplo de Chile', () => {
  it('cumple las reglas en modo estricto', () => {
    const e = paqueteChile.ejemplo;
    const r = validarFrase(e.frase, { letras: e.letras, comodines: e.comodines, modo: 'estricto', equivalencias: paqueteChile.equivalencias });
    expect(r.valida).toBe(true);
  });
});
