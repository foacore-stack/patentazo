import { describe, expect, it } from 'vitest';
import { lecturaCompleta } from '../src/core/lectura';
import { BONUS, calcularPuntaje, EXTRA_POR_LETRA, MEDALLAS, medallaPara, puntosPalabra } from '../src/core/puntaje';
import type { Modo } from '../src/core/tipos';
import { validarFrase } from '../src/core/validador';
import { paqueteChile } from '../src/paises/cl';

/** Puntaje de una frase con las equivalencias reales de Chile. */
function p(frase: string, letras: string, comodines: string[] = [], modo: Modo = 'flexible') {
  const reglas = { letras: [...letras], comodines, modo, equivalencias: paqueteChile.equivalencias };
  return calcularPuntaje(validarFrase(frase, reglas), reglas);
}

describe('lecturaCompleta', () => {
  it('pone las letras y después los comodines, en el orden de la placa', () => {
    expect(lecturaCompleta(['P', 'F', 'G', 'G'], ['O'])).toEqual([
      { letra: 'P', esComodin: false },
      { letra: 'F', esComodin: false },
      { letra: 'G', esComodin: false },
      { letra: 'G', esComodin: false },
      { letra: 'O', esComodin: true },
    ]);
  });

  it('formato clásico: dos letras y dos comodines', () => {
    expect(lecturaCompleta(['N', 'G'], ['Y', 'Z']).map((l) => l.letra + (l.esComodin ? '*' : ''))).toEqual(['N', 'G', 'Y*', 'Z*']);
  });
});

describe('puntosPalabra', () => {
  it('da un punto por letra, con tope de 8', () => {
    expect(puntosPalabra('pan', 'P')).toBe(3);
    expect(puntosPalabra('paradero', 'P')).toBe(8);
    expect(puntosPalabra('parachoques', 'P')).toBe(8);
  });

  it('suma el extra de la letra inicial difícil', () => {
    expect(puntosPalabra('kilo', 'K')).toBe(4 + 4);
    expect(puntosPalabra('xilofono', 'X')).toBe(8 + 5);
  });

  it('no da el extra si se usó un sonido parecido', () => {
    expect(puntosPalabra('sapo', 'X')).toBe(4);
    expect(puntosPalabra('casa', 'K')).toBe(4);
  });

  it.each([
    ['una sola letra', 'y'],
    ['sin vocal', 'pst'],
    ['tres letras iguales seguidas', 'holaaa'],
    ['más de 14 letras', 'suficientemente'],
  ])('no puntúa: %s', (_caso, palabra) => {
    expect(puntosPalabra(palabra, palabra[0]!.toUpperCase())).toBe(0);
  });

  it('acepta justo 14 letras y dos letras iguales seguidas', () => {
    expect(puntosPalabra('abcdefghijklmn', 'A')).toBe(8);
    expect(puntosPalabra('carro', 'C')).toBe(5);
  });
});

describe('calcularPuntaje: ganar', () => {
  it.each([
    ['vacía', ''],
    ['solo espacios', '   '],
    ['incompleta', 'yo soy'],
    ['con una palabra que no calza', 'yo soy muy feo'],
    ['completa pero con palabra extra que no es comodín', 'yo soy muy precioso hoy'],
  ])('frase %s: no gana y no tiene puntos, bonus ni medalla', (_caso, frase) => {
    expect(p(frase, 'YSMP', ['C'])).toEqual({
      gano: false,
      alPieDeLaLetra: false,
      escalon: null,
      puntosPalabras: 0,
      bonus: 0,
      total: 0,
      medalla: null,
    });
  });

  it('gana sin usar el comodín', () => {
    expect(p('yo soy muy precioso', 'YSMP', ['C'])).toMatchObject({
      gano: true,
      escalon: 'sin-comodin',
      alPieDeLaLetra: false,
      puntosPalabras: 2 + 3 + 3 + 3 + 8,
      bonus: BONUS['sin-comodin'],
    });
  });

  it('el total es la suma de palabras y bonus', () => {
    const r = p('yo soy muy precioso, cierto', 'YSMP', ['C']);
    expect(r.total).toBe(r.puntosPalabras + r.bonus);
  });

  it('gana aunque todas las palabras valgan cero: ganar y puntuar son cosas distintas', () => {
    expect(p('p p', 'PP', ['O'])).toMatchObject({ gano: true, puntosPalabras: 0, total: BONUS['sin-comodin'] });
  });

  it('en «Sin validación» no hay puntos ni logro', () => {
    expect(p('yo soy muy precioso, cierto', 'YSMP', ['C'], 'libre')).toMatchObject({ gano: false, alPieDeLaLetra: false, total: 0, medalla: null });
  });

  it('en modo estricto no valen los sonidos parecidos', () => {
    expect(p('casa', 'K', [], 'flexible').gano).toBe(true);
    expect(p('casa', 'K', [], 'estricto').gano).toBe(false);
  });
});

describe('calcularPuntaje: escalones', () => {
  it.each([
    ['al inicio', 'cuantas yucas son mitad porfa'],
    ['en el medio', 'yo soy cabro muy precioso'],
  ])('comodín %s: escalón del comodín libre', (_caso, frase) => {
    expect(p(frase, 'YSMP', ['C'])).toMatchObject({ gano: true, escalon: 'comodin', alPieDeLaLetra: false, bonus: BONUS.comodin });
  });

  it('comodín al final: al pie de la letra', () => {
    expect(p('yo soy muy precioso, cierto?', 'YSMP', ['C'])).toMatchObject({
      gano: true,
      escalon: 'al-pie',
      alPieDeLaLetra: true,
      bonus: BONUS['al-pie'],
      total: 50,
    });
  });

  it('ejemplo del juego: «cuantas yucas son? mitad porfa» vale, pero no es fiel', () => {
    expect(p('cuantas yucas son? mitad porfa', 'YSMP', ['C'])).toMatchObject({ gano: true, alPieDeLaLetra: false, total: 38 });
  });

  it('los bonus suben con la dificultad y el más alto supera con claridad al comodín libre', () => {
    expect(BONUS['sin-comodin']).toBeLessThan(BONUS.comodin);
    expect(BONUS['al-pie']).toBeGreaterThanOrEqual(BONUS.comodin * 2);
  });
});

describe('calcularPuntaje: al pie de la letra', () => {
  it('formato clásico: los dos comodines al final y en orden', () => {
    expect(p('no, gordo: ya zafaste', 'NG', ['Y', 'Z']).escalon).toBe('al-pie');
  });

  it.each([
    ['falta un comodín', 'no, gordo: ya'],
    ['los comodines van al revés', 'no, gordo: zafaste ya'],
    ['un comodín va en el medio', 'no, ya gordo zafaste'],
  ])('formato clásico: no es fiel si %s', (_caso, frase) => {
    expect(p(frase, 'NG', ['Y', 'Z'])).toMatchObject({ gano: true, escalon: 'comodin', alPieDeLaLetra: false });
  });

  it('una palabra extra rompe la jugada', () => {
    expect(p('yo soy muy precioso, cierto? jamás', 'YSMP', ['C'])).toMatchObject({ gano: false, alPieDeLaLetra: false });
  });

  it('un número escrito no impide ganar, pero cuenta como palabra extra', () => {
    expect(p('yo soy muy precioso 18 cierto', 'YSMP', ['C'])).toMatchObject({ gano: true, escalon: 'comodin', alPieDeLaLetra: false });
  });

  it('acepta las equivalencias de sonido del validador', () => {
    expect(p('choque, casa, vaca, llave', 'XKB', ['Y']).alPieDeLaLetra).toBe(true);
  });

  it('en modo estricto exige las letras exactas', () => {
    expect(p('kilo rico choque', 'KR', ['X'], 'estricto').alPieDeLaLetra).toBe(false);
    expect(p('kilo rico xenofobo', 'KR', ['X'], 'estricto').alPieDeLaLetra).toBe(true);
  });

  it('acepta letras repetidas, también cuando el comodín repite una letra', () => {
    expect(p('por favor gallo gana oro', 'PFGG', ['O']).alPieDeLaLetra).toBe(true);
    expect(p('pan pena pino', 'PP', ['P']).alPieDeLaLetra).toBe(true);
  });

  it('sin comodín en la patente no existe el logro', () => {
    expect(p('pan pena', 'PP')).toMatchObject({ gano: true, escalon: 'sin-comodin', alPieDeLaLetra: false });
  });
});

describe('calcularPuntaje: la letra comodín suelta', () => {
  it('una consonante suelta no da bonus: falta escribir la palabra', () => {
    expect(p('pan pena x', 'PP', ['X'])).toMatchObject({ gano: true, escalon: 'sin-comodin', alPieDeLaLetra: false });
    expect(p('pan pena xilofon', 'PP', ['X'])).toMatchObject({ escalon: 'al-pie', alPieDeLaLetra: true });
  });

  it('«y», «o», «a» y otras palabras reales de una letra sí valen', () => {
    expect(p('pan y pena', 'PP', ['Y'])).toMatchObject({ escalon: 'comodin' });
    expect(p('pan o pena', 'PP', ['O'])).toMatchObject({ escalon: 'comodin' });
  });
});

describe('calcularPuntaje: filtro de palabras', () => {
  it('una palabra repetida puntúa una sola vez, sin importar tildes ni mayúsculas', () => {
    expect(p('papá PAPA', 'PP').puntosPalabras).toBe(4);
  });

  it('una palabra de una letra sirve para ganar pero no puntúa', () => {
    expect(p('y pan', 'YP')).toMatchObject({ gano: true, puntosPalabras: 3 });
  });

  it('una palabra sin vocal no puntúa; la vocal con tilde o diéresis sí cuenta', () => {
    expect(p('pst', 'P').puntosPalabras).toBe(0);
    expect(p('más', 'M').puntosPalabras).toBe(3);
    expect(p('bü', 'B').puntosPalabras).toBe(2 + 1);
  });

  it('la Ñ se lee como N', () => {
    expect(p('ñandú', 'N').puntosPalabras).toBe(5 + 2);
  });

  it('los guiones y apóstrofos no cuentan como letras', () => {
    expect(p("pa-ta p'alla", 'PP').puntosPalabras).toBe(4 + 5);
  });

  it('en una frase muy larga cada palabra da como máximo el tope', () => {
    const r = p('desafortunadamente parachoques deshidratados pavimentados', 'DPDP');
    expect(r).toMatchObject({ gano: true, puntosPalabras: 0 + 8 + 8 + 8 });
  });
});

describe('medallas', () => {
  it.each([
    [0, 'En marcha'],
    [24, 'En marcha'],
    [25, 'En carretera'],
    [39, 'En carretera'],
    [40, 'Turbo'],
    [54, 'Turbo'],
    [55, 'Pole position'],
    [999, 'Pole position'],
  ])('%i puntos → %s', (puntos, nombre) => {
    expect(medallaPara(puntos).nombre).toBe(nombre);
  });

  it('van de menor a mayor y la primera parte en cero', () => {
    const desde = MEDALLAS.map((m) => m.desde);
    expect(desde[0]).toBe(0);
    expect(desde).toEqual([...desde].sort((a, b) => a - b));
  });

  it('se calcula con el total', () => {
    expect(p('yo soy muy precioso, cierto?', 'YSMP', ['C']).medalla?.nombre).toBe('Turbo');
  });
});

describe('tabla de letras', () => {
  it('cubre las 26 letras que pueden salir en una patente', () => {
    expect(Object.keys(EXTRA_POR_LETRA).sort().join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  });

  it('las letras difíciles valen más que S y C', () => {
    for (const l of 'XZKQW') expect(EXTRA_POR_LETRA[l]).toBeGreaterThan(Math.max(EXTRA_POR_LETRA['S']!, EXTRA_POR_LETRA['C']!));
  });
});
