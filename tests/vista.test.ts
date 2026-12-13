import { describe, expect, it } from 'vitest';
import { validarFrase } from '../src/core/validador';
import type { Modo } from '../src/core/tipos';
import { construirVista, LIMITE_CARACTERES } from '../src/ui/vista';

const LETRAS = ['K', 'D', 'C', 'X'];
const COMODINES = ['E'];
const EQUIV = { X: ['ch'] };

function vista(texto: string, modo: Modo = 'flexible', comodines = COMODINES) {
  const r = validarFrase(texto, { letras: LETRAS, comodines, modo, equivalencias: EQUIV });
  return construirVista(texto, r, { letras: LETRAS, comodines, modo });
}

describe('construirVista', () => {
  it('frase vacía: casillas vacías, la primera marcada como siguiente', () => {
    const v = vista('');
    expect(v.casillas.map((c) => c.estado)).toEqual(['siguiente', 'vacia', 'vacia', 'vacia']);
    expect(v.casillas.map((c) => c.palabra)).toEqual([null, null, null, null]);
    expect(v.tono).toBe('neutro');
    expect(v.mensaje).toMatch(/K/);
    expect(v.caracteres).toBe(0);
    expect(v.limite).toBe(LIMITE_CARACTERES);
  });

  it('frase completa con comodín', () => {
    const v = vista('Kilometraje defectuoso, el carabinero xequee');
    expect(v.casillas.map((c) => [c.letra, c.palabra, c.estado])).toEqual([
      ['K', 'Kilometraje', 'cumple'],
      ['D', 'defectuoso', 'cumple'],
      ['C', 'carabinero', 'cumple'],
      ['X', 'xequee', 'cumple'],
    ]);
    expect(v.comodines).toEqual([{ letra: 'E', palabra: 'el', usada: true }]);
    expect(v.tono).toBe('ok');
    expect(v.mensaje).toMatch(/cumple/i);
    expect(v.sobrantes).toEqual([]);
  });

  it('a medio escribir: dice qué letra sigue', () => {
    const v = vista('kilo dedo');
    expect(v.casillas.map((c) => c.estado)).toEqual(['cumple', 'cumple', 'siguiente', 'vacia']);
    expect(v.tono).toBe('neutro');
    expect(v.mensaje).toMatch(/C/);
    expect(v.comodines[0]!.usada).toBe(false);
  });

  it('palabra que no cumple: la nombra y avisa que igual se puede compartir', () => {
    const v = vista('kilo perro casa');
    expect(v.tono).toBe('aviso');
    expect(v.mensaje).toContain('perro');
    expect(v.mensaje).toMatch(/D/);
    expect(v.mensaje).toMatch(/compartir/i);
    expect(v.sobrantes).toEqual(['perro', 'casa']);
  });

  it('palabra de más cuando ya están todas las letras', () => {
    const v = vista('kilo dedo casa xilo el eso', 'flexible');
    expect(v.tono).toBe('aviso');
    expect(v.mensaje).toContain('eso');
    expect(v.mensaje).toMatch(/sobra/i);
  });

  it('modo libre: no juzga', () => {
    const v = vista('hola chao', 'libre');
    expect(v.tono).toBe('neutro');
    expect(v.mensaje).toMatch(/sin validación/i);
    expect(v.casillas.map((c) => c.palabra)).toEqual(['hola', 'chao', null, null]);
    expect(v.casillas.map((c) => c.estado)).toEqual(['libre', 'libre', 'vacia', 'vacia']);
  });

  it('sin comodines no hay fichas', () => {
    expect(vista('kilo', 'flexible', []).comodines).toEqual([]);
  });

  it('dos comodines iguales se muestran por separado', () => {
    const r = validarFrase('el kilo eso', { letras: LETRAS, comodines: ['E', 'E'], modo: 'flexible', equivalencias: EQUIV });
    const v = construirVista('el kilo eso', r, { letras: LETRAS, comodines: ['E', 'E'], modo: 'flexible' });
    expect(v.comodines).toEqual([
      { letra: 'E', palabra: 'el', usada: true },
      { letra: 'E', palabra: 'eso', usada: true },
    ]);
  });

  it('cuenta caracteres', () => {
    expect(vista('hola').caracteres).toBe(4);
  });
});
