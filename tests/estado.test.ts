import { describe, expect, it } from 'vitest';
import {
  asegurarDia,
  calcularRacha,
  cambiarPreferencias,
  estadoInicial,
  guardarFrase,
  historial,
  parsearEstado,
  puzzleDesdeDia,
  type EstadoGuardado,
} from '../src/almacenamiento/estado';
import { almacenamientoDelNavegador, crearAlmacen } from '../src/almacenamiento/almacen';
import { puzzleDelDia } from '../src/core/puzzle';
import { paqueteChile } from '../src/paises/cl';

const conFrases = (frases: Record<string, string>): EstadoGuardado => {
  let e = estadoInicial();
  for (const [fecha, frase] of Object.entries(frases)) {
    e = asegurarDia(e, puzzleDelDia(fecha, paqueteChile)).estado;
    e = guardarFrase(e, fecha, frase, 1);
  }
  return e;
};

describe('estadoInicial y parsearEstado', () => {
  it('el estado inicial usa modo flexible, tema del sistema y no ha visto la ayuda', () => {
    expect(estadoInicial()).toEqual({
      version: 1,
      preferencias: { modo: 'flexible', tema: 'sistema', vioAyuda: false, logroAlPie: false, ultimoTip: null },
      dias: {},
    });
  });

  it('lee lo guardado por la versión anterior, que no traía el logro ni el tip', () => {
    const e = conFrases({ '2026-12-14': 'kilo dedo' });
    const json = JSON.stringify({ ...e, preferencias: { modo: 'estricto', tema: 'oscuro', vioAyuda: true } });
    const p = parsearEstado(json);
    expect(p.preferencias).toEqual({ modo: 'estricto', tema: 'oscuro', vioAyuda: true, logroAlPie: false, ultimoTip: null });
    expect(p.dias['2026-12-14']?.frase).toBe('kilo dedo');
  });

  it('conserva el logro y la fecha del tip, y descarta una fecha inválida', () => {
    const e = cambiarPreferencias(estadoInicial(), { logroAlPie: true, ultimoTip: '2026-12-16' });
    expect(parsearEstado(JSON.stringify(e))).toEqual(e);
    const malo = { ...e, preferencias: { ...e.preferencias, logroAlPie: 'si', ultimoTip: 'ayer' } };
    expect(parsearEstado(JSON.stringify(malo)).preferencias).toMatchObject({ logroAlPie: false, ultimoTip: null });
  });

  it('JSON vacío, roto o de otra versión vuelve al estado inicial', () => {
    expect(parsearEstado(null)).toEqual(estadoInicial());
    expect(parsearEstado('{roto')).toEqual(estadoInicial());
    expect(parsearEstado('{"version":99}')).toEqual(estadoInicial());
    expect(parsearEstado('"texto"')).toEqual(estadoInicial());
  });

  it('corrige preferencias inválidas sin perder los días', () => {
    const e = conFrases({ '2026-12-14': 'kilo dedo' });
    const json = JSON.stringify({ ...e, preferencias: { modo: 'raro', tema: 7, vioAyuda: 'si' } });
    const p = parsearEstado(json);
    expect(p.preferencias).toEqual(estadoInicial().preferencias);
    expect(p.dias['2026-12-14']?.frase).toBe('kilo dedo');
  });

  it('descarta días mal formados', () => {
    const e = conFrases({ '2026-12-14': 'hola' });
    const json = JSON.stringify({ ...e, dias: { ...e.dias, 'no-es-fecha': { frase: 1 }, '2026-12-15': { frase: 'x' } } });
    expect(Object.keys(parsearEstado(json).dias)).toEqual(['2026-12-14']);
  });

  it('ida y vuelta por JSON conserva todo', () => {
    const e = cambiarPreferencias(conFrases({ '2026-12-14': 'kilo' }), { modo: 'estricto', vioAyuda: true });
    expect(parsearEstado(JSON.stringify(e))).toEqual(e);
  });
});

describe('asegurarDia y puzzleDesdeDia', () => {
  it('guarda una foto del puzzle la primera vez y la reutiliza después', () => {
    const puzzle = puzzleDelDia('2026-12-14', paqueteChile);
    const { estado, dia } = asegurarDia(estadoInicial(), puzzle);
    expect(dia.patente).toBe(puzzle.patente.texto);
    expect(dia.consigna).toEqual(puzzle.consigna);
    expect(dia.frase).toBe('');

    const otro = { ...puzzle, consigna: { ...puzzle.consigna, texto: 'Otra consigna' } };
    const segunda = asegurarDia(estado, otro);
    expect(segunda.dia.consigna.texto).toBe(puzzle.consigna.texto);
    expect(segunda.estado).toBe(estado);
  });

  it('reconstruye el puzzle guardado aunque el banco haya cambiado', () => {
    const puzzle = puzzleDelDia('2026-12-14', paqueteChile);
    const { dia } = asegurarDia(estadoInicial(), puzzle);
    const sinConsignas = { ...paqueteChile, consignas: [] };
    expect(puzzleDesdeDia(dia, sinConsignas)).toEqual(puzzle);
  });

  it('devuelve null si el formato guardado ya no existe', () => {
    const { dia } = asegurarDia(estadoInicial(), puzzleDelDia('2026-12-14', paqueteChile));
    expect(puzzleDesdeDia({ ...dia, formatoId: 'inexistente' }, paqueteChile)).toBeNull();
  });
});

describe('guardarFrase', () => {
  it('guarda la última versión de la frase del día', () => {
    let e = conFrases({ '2026-12-14': 'primera' });
    e = guardarFrase(e, '2026-12-14', 'segunda', 2);
    expect(e.dias['2026-12-14']).toMatchObject({ frase: 'segunda', actualizado: 2 });
  });

  it('no hace nada si el día no existe', () => {
    const e = estadoInicial();
    expect(guardarFrase(e, '2026-12-14', 'hola', 1)).toBe(e);
  });

  it('no modifica el estado original', () => {
    const e = conFrases({ '2026-12-14': 'a' });
    guardarFrase(e, '2026-12-14', 'b', 2);
    expect(e.dias['2026-12-14']?.frase).toBe('a');
  });
});

describe('calcularRacha', () => {
  it('cuenta días seguidos con frase hasta hoy', () => {
    const e = conFrases({ '2026-12-12': 'a', '2026-12-13': 'b', '2026-12-14': 'c' });
    expect(calcularRacha(e, '2026-12-14')).toBe(3);
  });

  it('si hoy aún no juegas, la racha sigue viva desde ayer', () => {
    const e = conFrases({ '2026-12-12': 'a', '2026-12-13': 'b' });
    expect(calcularRacha(e, '2026-12-14')).toBe(2);
  });

  it('un día sin jugar corta la racha', () => {
    const e = conFrases({ '2026-12-10': 'a', '2026-12-12': 'b', '2026-12-13': 'c' });
    expect(calcularRacha(e, '2026-12-13')).toBe(2);
    expect(calcularRacha(e, '2026-12-15')).toBe(0);
  });

  it('una frase vacía o solo con espacios no cuenta', () => {
    const e = conFrases({ '2026-12-13': '   ', '2026-12-14': 'hola' });
    expect(calcularRacha(e, '2026-12-14')).toBe(1);
  });

  it('cruza meses y años', () => {
    const e = conFrases({ '2026-12-31': 'a', '2027-01-01': 'b' });
    expect(calcularRacha(e, '2027-01-01')).toBe(2);
  });
});

describe('historial', () => {
  it('lista los días con frase, del más reciente al más antiguo', () => {
    const e = conFrases({ '2026-12-12': 'a', '2026-12-13': '', '2026-12-14': 'c' });
    expect(historial(e).map((d) => d.fecha)).toEqual(['2026-12-14', '2026-12-12']);
  });
});

describe('crearAlmacen', () => {
  const memoria = () => {
    const datos = new Map<string, string>();
    return {
      datos,
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
      removeItem: (k: string) => void datos.delete(k),
    };
  };

  it('guarda y lee bajo una clave con versión y país', () => {
    const s = memoria();
    const a = crearAlmacen(s, 'cl');
    const e = cambiarPreferencias(estadoInicial(), { modo: 'libre' });
    a.guardar(e);
    expect([...s.datos.keys()]).toEqual(['patentazo:v1:cl']);
    expect(crearAlmacen(s, 'cl').leer()).toEqual(e);
  });

  it('sigue funcionando en memoria si el almacenamiento falla', () => {
    const roto = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('sin espacio');
      },
      removeItem: () => undefined,
    };
    const a = crearAlmacen(roto, 'cl');
    expect(a.leer()).toEqual(estadoInicial());
    const e = cambiarPreferencias(estadoInicial(), { tema: 'oscuro' });
    expect(() => a.guardar(e)).not.toThrow();
    expect(a.leer()).toEqual(e);
    expect(a.persistente).toBe(false);
  });

  it('si se llena el espacio al guardar, sigue en memoria y lo informa', () => {
    const s = memoria();
    const lleno = { ...s, setItem: () => { throw new Error('QuotaExceededError'); } };
    const a = crearAlmacen(lleno, 'cl');
    expect(a.persistente).toBe(true);
    const e = cambiarPreferencias(estadoInicial(), { modo: 'estricto' });
    a.guardar(e);
    expect(a.persistente).toBe(false);
    expect(a.leer()).toEqual(e);
  });

  it('almacenamientoDelNavegador devuelve null si no hay localStorage', () => {
    expect(almacenamientoDelNavegador()).toBeNull(); // las pruebas corren sin navegador
  });

  it('sin almacenamiento disponible usa memoria', () => {
    const a = crearAlmacen(null, 'cl');
    expect(a.persistente).toBe(false);
    a.guardar(cambiarPreferencias(estadoInicial(), { vioAyuda: true }));
    expect(a.leer().preferencias.vioAyuda).toBe(true);
  });
});
