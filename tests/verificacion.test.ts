import { describe, expect, it } from 'vitest';
import { verificarPeriodo } from '../src/core/verificacion';
import { paqueteChile } from '../src/paises/cl';

describe('verificarPeriodo (365 días)', () => {
  const informe = verificarPeriodo(paqueteChile, '2027-01-01', 365);

  it('no encuentra errores en un año completo', () => {
    expect(informe.errores).toEqual([]);
    expect(informe.dias).toHaveLength(365);
  });

  it('reparte los formatos según el calendario: domingos clásico, resto actual', () => {
    // 2027 tiene 52 domingos.
    expect(informe.conteoFormatos).toEqual({ clasico: 52, actual: 313 });
  });

  it('las consignas no se repiten antes de recorrer el banco completo', () => {
    expect(informe.distanciaMinimaRepeticion).toBe(40);
  });

  it('reporta errores si se rompe una regla', () => {
    const roto = { ...paqueteChile, bloqueo: ['B'] };
    const malo = verificarPeriodo(
      { ...roto, formatos: roto.formatos.map((f) => ({ ...f, letras: 'B' })) },
      '2027-01-01',
      3,
    );
    expect(malo.errores.length).toBeGreaterThan(0);
  });
});
