import { describe, expect, it } from 'vitest';
import { cumpleLetra, prepararEquivalencias, validarFrase, type Rol } from '../src/core/validador';
import type { Modo } from '../src/core/tipos';

const EQUIV = prepararEquivalencias({
  B: ['v'],
  V: ['b'],
  C: ['k', 'q', 's'],
  K: ['c', 'q'],
  S: ['z', 'c'],
  G: ['j'],
  J: ['g'],
  Y: ['LL', 'í'], // se normaliza al preparar
  X: ['ch', 's'],
  W: ['gu', 'hu', 'u', 'b'],
});

function v(texto: string, letras: string, comodines: string[] = [], modo: Modo = 'flexible') {
  return validarFrase(texto, { letras: [...letras], comodines, modo, equivalencias: EQUIV });
}

/** Resume los roles: L0 = letra 0 de la patente, C1 = comodín 1, X = no cumple, - = ignorada. */
function roles(r: ReturnType<typeof v>): string[] {
  return r.palabras.map(({ rol }: { rol: Rol }) => {
    switch (rol.tipo) {
      case 'letra':
        return `L${rol.indice}`;
      case 'comodin':
        return `C${rol.indice}`;
      case 'no-cumple':
        return 'X';
      case 'ignorada':
        return '-';
    }
  });
}

describe('prepararEquivalencias', () => {
  it('normaliza claves a mayúsculas y prefijos a minúsculas sin tildes, sin duplicados ni vacíos', () => {
    const e = prepararEquivalencias({ y: ['LL', 'Í', 'll', ''], 'ñ': ['N'] });
    expect(e).toEqual({ Y: ['ll', 'i'], Ñ: ['n'] });
  });
});

describe('cumpleLetra', () => {
  it('estricto: solo la letra exacta', () => {
    expect(cumpleLetra('casa', 'C', 'estricto', EQUIV)).toBe(true);
    expect(cumpleLetra('kasa', 'C', 'estricto', EQUIV)).toBe(false);
    expect(cumpleLetra('chancho', 'C', 'estricto', EQUIV)).toBe(true);
    expect(cumpleLetra('llave', 'L', 'estricto', EQUIV)).toBe(true);
  });

  it('flexible: acepta las equivalencias de esa letra', () => {
    expect(cumpleLetra('kasa', 'C', 'flexible', EQUIV)).toBe(true);
    expect(cumpleLetra('chancho', 'X', 'flexible', EQUIV)).toBe(true);
    expect(cumpleLetra('llave', 'Y', 'flexible', EQUIV)).toBe(true);
    expect(cumpleLetra('guaton', 'W', 'flexible', EQUIV)).toBe(true);
    expect(cumpleLetra('perro', 'C', 'flexible', EQUIV)).toBe(false);
  });

  it('flexible: la Ñ de la patente acepta n y la palabra con ñ ya llega normalizada', () => {
    expect(cumpleLetra('nandu', 'N', 'estricto', EQUIV)).toBe(true);
  });

  it('libre: todo cumple', () => {
    expect(cumpleLetra('perro', 'C', 'libre', EQUIV)).toBe(true);
  });

  it('acepta la letra en minúscula', () => {
    expect(cumpleLetra('casa', 'c', 'estricto', EQUIV)).toBe(true);
  });
});

describe('validarFrase: casos básicos', () => {
  it('el ejemplo del juego: KDCX32 con comodín E', () => {
    const r = v('Kilometraje defectuoso, el carabinero xequee', 'KDCX', ['E']);
    expect(r.valida).toBe(true);
    expect(roles(r)).toEqual(['L0', 'L1', 'C0', 'L2', 'L3']);
    expect(r.problema).toBeNull();
    expect(r.letrasCubiertas).toBe(4);
    expect(r.siguienteLetra).toBeNull();
  });

  it('el comodín es opcional', () => {
    const r = v('Kilo dedo casa xilo', 'KDCX', ['E']);
    expect(r.valida).toBe(true);
    expect(roles(r)).toEqual(['L0', 'L1', 'L2', 'L3']);
  });

  it('el comodín puede ir al principio o al final', () => {
    expect(roles(v('el kilo dedo casa xilo', 'KDCX', ['E']))).toEqual(['C0', 'L0', 'L1', 'L2', 'L3']);
    expect(roles(v('kilo dedo casa xilo eso', 'KDCX', ['E']))).toEqual(['L0', 'L1', 'L2', 'L3', 'C0']);
  });

  it('tildes, mayúsculas y signos no rompen la validación', () => {
    expect(v('¡KÍLO!  DÉDO... ¿CASA? «XÍLO»', 'KDCX').valida).toBe(true);
  });

  it('Ñ se trata como N', () => {
    expect(v('ñandú', 'N', [], 'estricto').valida).toBe(true);
  });

  it('las palabras sin letras se ignoran', () => {
    const r = v('kilo 100 dedo casa xilo', 'KDCX');
    expect(r.valida).toBe(true);
    expect(roles(r)).toEqual(['L0', '-', 'L1', 'L2', 'L3']);
  });
});

describe('validarFrase: modos', () => {
  it('estricto rechaza equivalencias que flexible acepta', () => {
    expect(v('kilo dedo kasa xilo', 'KDCX', [], 'estricto').valida).toBe(false);
    expect(v('kilo dedo kasa xilo', 'KDCX', [], 'flexible').valida).toBe(true);
  });

  it('X = CH solo en flexible', () => {
    expect(v('kilo dedo casa chancho', 'KDCX', [], 'flexible').valida).toBe(true);
    expect(v('kilo dedo casa chancho', 'KDCX', [], 'estricto').valida).toBe(false);
  });

  it('LL vale para L siempre y para Y en flexible', () => {
    expect(v('llave', 'L', [], 'estricto').valida).toBe(true);
    expect(v('llave', 'Y', [], 'estricto').valida).toBe(false);
    expect(v('llave', 'Y', [], 'flexible').valida).toBe(true);
  });

  it('el comodín también usa equivalencias en flexible', () => {
    expect(v('vamos kilo', 'K', ['B'], 'flexible').valida).toBe(true);
    expect(v('vamos kilo', 'K', ['B'], 'estricto').valida).toBe(false);
  });

  it('libre: siempre es válida, pero igual asigna palabras a letras', () => {
    const r = v('hola chao', 'KDCX', [], 'libre');
    expect(r.valida).toBe(true);
    expect(roles(r)).toEqual(['L0', 'L1']);
    expect(r.problema).toBeNull();
  });
});

describe('validarFrase: casos ambiguos', () => {
  it('si tomar la palabra como letra no lleva a una solución, la usa como comodín', () => {
    // Flexible: "kilo" cumple C (k) y el comodín K; "sopa" cumple C (s) pero no K.
    // Si "kilo" tomara la C, "sopa" no tendría dónde ir.
    const r = v('kilo sopa dedo', 'CD', ['K']);
    expect(r.valida).toBe(true);
    expect(roles(r)).toEqual(['C0', 'L0', 'L1']);
  });

  it('una palabra que cumple letra y comodín, sin otra opción posible, queda como letra', () => {
    expect(roles(v('casa cosa dedo', 'CD', ['C']))).toEqual(['L0', 'C0', 'L1']);
  });

  it('cuando ambas opciones sirven, prefiere la letra de la patente', () => {
    expect(roles(v('casa dedo cosa', 'CD', ['C']))).toEqual(['L0', 'L1', 'C0']);
    expect(roles(v('kilo dedo casa cosa xilo', 'KDCX', ['C']))).toEqual(['L0', 'L1', 'L2', 'C0', 'L3']);
  });

  it('el resultado es estable: la misma frase da siempre la misma asignación', () => {
    const a = roles(v('casa cosa coso dedo', 'CD', ['C', 'C']));
    const b = roles(v('casa cosa coso dedo', 'CD', ['C', 'C']));
    expect(a).toEqual(b);
    expect(a).toEqual(['L0', 'C0', 'C1', 'L1']);
  });

  it('dos comodines iguales permiten dos palabras extra con esa letra, no tres', () => {
    expect(v('juan ana jota bebe', 'AB', ['J', 'J']).valida).toBe(true);
    expect(roles(v('juan jose ana bebe', 'AB', ['J', 'J']))).toEqual(['C0', 'C1', 'L0', 'L1']);
    expect(v('juan jose jaime ana bebe', 'AB', ['J', 'J']).valida).toBe(false);
  });

  it('dos comodines distintos se usan como máximo una vez cada uno', () => {
    expect(roles(v('el ana zorro bebe', 'AB', ['E', 'Z']))).toEqual(['C0', 'L0', 'C1', 'L1']);
    expect(v('el ana eso bebe', 'AB', ['E', 'Z']).valida).toBe(false);
  });

  it('la misma palabra puede servir de letra o de comodín según la posición', () => {
    // Patente EE con comodín E: tres palabras con E son válidas, cuatro no.
    expect(v('eso era esto', 'EE', ['E']).valida).toBe(true);
    expect(v('eso era esto eh', 'EE', ['E']).valida).toBe(false);
  });

  it('sin comodines, cualquier palabra de más invalida la frase', () => {
    expect(v('kilo dedo el casa xilo', 'KDCX', []).valida).toBe(false);
  });
});

describe('validarFrase: frases incompletas o incorrectas', () => {
  it('frase vacía', () => {
    const r = v('', 'KDCX', ['E']);
    expect(r.valida).toBe(false);
    expect(r.problema).toBe('vacia');
    expect(r.siguienteLetra).toBe('K');
    expect(r.palabras).toEqual([]);
  });

  it('solo signos cuenta como vacía', () => {
    expect(v(' ¡¿...?! 123 ', 'KDCX').problema).toBe('vacia');
  });

  it('frase a medio escribir: marca lo que va bien y dice qué letra sigue', () => {
    const r = v('kilo dedo', 'KDCX', ['E']);
    expect(r.valida).toBe(false);
    expect(r.problema).toBe('faltan-letras');
    expect(roles(r)).toEqual(['L0', 'L1']);
    expect(r.letrasCubiertas).toBe(2);
    expect(r.siguienteLetra).toBe('C');
  });

  it('a medio escribir con comodín usado', () => {
    const r = v('kilo el dedo', 'KDCX', ['E']);
    expect(roles(r)).toEqual(['L0', 'C0', 'L1']);
    expect(r.siguienteLetra).toBe('C');
  });

  it('palabra que no cumple: se marca desde ahí en adelante', () => {
    const r = v('kilo perro casa xilo', 'KDCX', ['E']);
    expect(r.valida).toBe(false);
    expect(r.problema).toBe('palabra-no-cumple');
    expect(roles(r)).toEqual(['L0', 'X', 'X', 'X']);
    expect(r.letrasCubiertas).toBe(1);
    expect(r.siguienteLetra).toBe('D');
  });

  it('palabra de más al final', () => {
    const r = v('kilo dedo casa xilo extra', 'KDCX', []);
    expect(r.problema).toBe('palabra-no-cumple');
    expect(roles(r)).toEqual(['L0', 'L1', 'L2', 'L3', 'X']);
    expect(r.siguienteLetra).toBeNull();
  });

  it('las palabras ignoradas después del error siguen ignoradas', () => {
    expect(roles(v('kilo perro 100', 'KDCX'))).toEqual(['L0', 'X', '-']);
  });

  it('patente sin letras: cualquier palabra sobra', () => {
    expect(v('hola', '', []).valida).toBe(false);
  });
});
