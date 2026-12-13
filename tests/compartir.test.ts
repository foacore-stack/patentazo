import { describe, expect, it } from 'vitest';
import { formatearFechaCorta, textoParaCompartir } from '../src/compartir/texto';
import { partirEnLineas } from '../src/compartir/lineas';

describe('textoParaCompartir', () => {
  const base = {
    juego: 'Patentazo',
    fecha: '2026-12-14',
    patente: 'KD·CX·32',
    comodines: ['E'],
    consigna: 'Qué le dirías al carabinero que te detuvo',
    frase: 'Kilometraje defectuoso, el carabinero xequee',
  };

  it('incluye juego, fecha, patente, comodín, consigna y frase', () => {
    expect(textoParaCompartir(base)).toBe(
      [
        'Patentazo · 14-12-2026',
        '🚗 KD·CX·32 · comodín: E',
        'Qué le dirías al carabinero que te detuvo',
        '«Kilometraje defectuoso, el carabinero xequee»',
      ].join('\n'),
    );
  });

  it('agrega el enlace si se entrega', () => {
    expect(textoParaCompartir({ ...base, url: 'https://ejemplo.cl/' }).split('\n').at(-1)).toBe('https://ejemplo.cl/');
  });

  it('dos comodines y sin comodín', () => {
    expect(textoParaCompartir({ ...base, comodines: ['S', 'G'] })).toContain('comodines: S y G');
    expect(textoParaCompartir({ ...base, comodines: [] }).split('\n')[1]).toBe('🚗 KD·CX·32');
  });

  it('limpia espacios y saltos de línea de la frase', () => {
    expect(textoParaCompartir({ ...base, frase: '  hola \n  mundo  ' })).toContain('«hola mundo»');
  });
});

describe('formatearFechaCorta', () => {
  it('usa día-mes-año', () => {
    expect(formatearFechaCorta('2026-01-05')).toBe('05-01-2026');
  });
});

describe('partirEnLineas', () => {
  // Cada carácter mide 1: el ancho es el largo del texto.
  const medir = (s: string) => s.length;

  it('respeta el ancho máximo cortando entre palabras', () => {
    expect(partirEnLineas('uno dos tres cuatro', medir, 8)).toEqual(['uno dos', 'tres', 'cuatro']);
  });

  it('una palabra más larga que el ancho se corta por letras', () => {
    expect(partirEnLineas('abcdefghij', medir, 4)).toEqual(['abcd', 'efgh', 'ij']);
  });

  it('texto vacío da cero líneas y colapsa espacios', () => {
    expect(partirEnLineas('   ', medir, 10)).toEqual([]);
    expect(partirEnLineas('a    b', medir, 10)).toEqual(['a b']);
  });
});
