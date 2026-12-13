import { describe, expect, it } from 'vitest';
import { puzzleDelDia } from '../src/core/puzzle';
import { comodinesDeDigitos } from '../src/core/comodin';
import { paqueteChile } from '../src/paises/cl';

describe('puzzleDelDia', () => {
  it('es igual para todos el mismo día', () => {
    expect(puzzleDelDia('2026-12-14', paqueteChile)).toEqual(puzzleDelDia('2026-12-14', paqueteChile));
  });

  it('cambia de un día a otro', () => {
    const a = puzzleDelDia('2026-12-14', paqueteChile);
    const b = puzzleDelDia('2026-12-15', paqueteChile);
    expect(a.patente.texto).not.toBe(b.patente.texto);
    expect(a.consigna.id).not.toBe(b.consigna.id);
  });

  it('usa el formato que toca según el día de la semana', () => {
    expect(puzzleDelDia('2026-12-13', paqueteChile).formato.id).toBe('clasico'); // domingo
    expect(puzzleDelDia('2026-12-14', paqueteChile).formato.id).toBe('actual'); // lunes
    expect(puzzleDelDia('2026-12-19', paqueteChile).formato.id).toBe('actual'); // sábado
  });

  it('los comodines salen de los dígitos de la patente', () => {
    for (const fecha of ['2026-12-13', '2026-12-14', '2027-03-07']) {
      const p = puzzleDelDia(fecha, paqueteChile);
      expect(p.comodines).toEqual(comodinesDeDigitos(p.patente.digitos, paqueteChile.alfabeto, paqueteChile.escrituraComodin));
    }
  });

  it('guarda la fecha y el índice del día', () => {
    const p = puzzleDelDia('2026-01-03', paqueteChile);
    expect(p.fecha).toBe('2026-01-03');
    expect(p.indiceDia).toBe(2);
  });

  it('cambiar la sal cambia la patente', () => {
    const otra = { ...paqueteChile, sal: 'otra-sal' };
    expect(puzzleDelDia('2026-12-14', otra).patente.texto).not.toBe(puzzleDelDia('2026-12-14', paqueteChile).patente.texto);
  });
});
