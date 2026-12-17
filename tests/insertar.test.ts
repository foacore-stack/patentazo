import { describe, expect, it } from 'vitest';
import { insertarLetra } from '../src/ui/insertar';

/** "|" marca el cursor (dos marcas = selección) tanto en la entrada como en el resultado. */
function probar(marcado: string, letra = 'X', limite = 120): string | null {
  const inicio = marcado.indexOf('|');
  const resto = marcado.replace('|', '');
  const segunda = resto.indexOf('|');
  const texto = resto.replace('|', '');
  const r = insertarLetra(texto, inicio, segunda < 0 ? inicio : segunda, letra, limite);
  return r && `${r.texto.slice(0, r.cursor)}|${r.texto.slice(r.cursor)}`;
}

describe('insertarLetra', () => {
  it.each([
    ['al inicio de una frase vacía va en mayúscula', '|', 'X|'],
    ['al final, tras un espacio', 'hola |', 'hola x|'],
    ['al final, sin espacio, lo agrega', 'hola|', 'hola x|'],
    ['tras una coma', 'hola,|', 'hola, x|'],
    ['entre dos palabras, separa la siguiente', 'hola |mundo', 'hola x| mundo'],
    ['entre dos palabras con el cursor antes del espacio', 'hola| mundo', 'hola x| mundo'],
    ['en medio de una palabra, no la parte', 'ho|la mundo', 'hola x| mundo'],
    ['al inicio de una frase ya escrita', '|hola', 'X| hola'],
    ['después de un punto va en mayúscula', 'Hola. |', 'Hola. X|'],
    ['tras abrir pregunta, sin espacio', 'Hola ¿|', 'Hola ¿X|'],
    ['antes de una pregunta, separa', 'hola |¿qué tal?', 'hola x| ¿qué tal?'],
    ['antes de una coma, no separa', 'hola |, mundo', 'hola x|, mundo'],
    ['reemplaza lo seleccionado', 'hola |feo| mundo', 'hola x| mundo'],
  ])('%s', (_caso, entrada, salida) => {
    expect(probar(entrada)).toBe(salida);
  });

  it('con tildes y Ñ no corta la palabra', () => {
    expect(probar('ma|ñana', 'C')).toBe('mañana c|');
  });

  it('si no cabe, no cambia nada', () => {
    expect(probar('hola|', 'X', 5)).toBeNull();
    expect(probar('hola|', 'X', 6)).toBe('hola x|');
  });
});
