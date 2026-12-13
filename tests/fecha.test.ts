import { describe, expect, it } from 'vitest';
import { diaSemana, fechaLocal, indiceDia, msHastaMedianoche, sumarDias } from '../src/core/fecha';

describe('fechaLocal', () => {
  it('usa la fecha local con ceros a la izquierda', () => {
    expect(fechaLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(fechaLocal(new Date(2026, 11, 13, 0, 0))).toBe('2026-12-13');
  });
});

describe('indiceDia', () => {
  it('cuenta días desde la fecha de inicio', () => {
    expect(indiceDia('2026-01-01', '2026-01-01')).toBe(0);
    expect(indiceDia('2026-01-02', '2026-01-01')).toBe(1);
    expect(indiceDia('2027-01-01', '2026-01-01')).toBe(365);
    expect(indiceDia('2025-12-31', '2026-01-01')).toBe(-1);
  });

  it('no se ve afectado por cambios de horario', () => {
    // Chile cambia de horario en abril y septiembre.
    expect(indiceDia('2026-04-06', '2026-04-04')).toBe(2);
    expect(indiceDia('2026-09-07', '2026-09-05')).toBe(2);
  });

  it('rechaza fechas mal escritas o inexistentes', () => {
    expect(() => indiceDia('2026-13-01', '2026-01-01')).toThrow();
    expect(() => indiceDia('2026-02-30', '2026-01-01')).toThrow();
    expect(() => indiceDia('13/12/2026', '2026-01-01')).toThrow();
  });
});

describe('diaSemana', () => {
  it('0 es domingo', () => {
    expect(diaSemana('2026-12-13')).toBe(0);
    expect(diaSemana('2026-12-14')).toBe(1);
    expect(diaSemana('2026-12-19')).toBe(6);
  });
});

describe('sumarDias', () => {
  it('cruza meses y años', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('msHastaMedianoche', () => {
  it('mide hasta la medianoche local siguiente', () => {
    expect(msHastaMedianoche(new Date(2026, 11, 13, 23, 59, 0))).toBe(60_000);
    expect(msHastaMedianoche(new Date(2026, 11, 13, 0, 0, 0))).toBe(24 * 3_600_000);
  });
});
