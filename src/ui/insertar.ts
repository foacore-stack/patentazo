/** Inserta la letra del comodín donde está el cursor, lista para seguir escribiendo la palabra. */

export interface TextoInsertado {
  texto: string;
  cursor: number;
}

const EN_PALABRA = /[\p{L}\p{N}\p{M}'’-]/u;

/**
 * Empieza una palabra nueva con la letra: agrega los espacios que falten y no parte la palabra
 * donde esté el cursor. Devuelve null si no cabe.
 */
export function insertarLetra(texto: string, inicio: number, fin: number, letra: string, limite: number): TextoInsertado | null {
  // Cursor en medio de una palabra: se salta hasta su final.
  if (inicio === fin && inicio > 0 && EN_PALABRA.test(texto[inicio - 1] ?? '')) {
    while (EN_PALABRA.test(texto[fin] ?? '')) fin++;
    inicio = fin;
  }
  const antes = texto.slice(0, inicio);
  const despues = texto.slice(fin);

  const iniciaFrase = /(^|[.!?…]|[¿¡])\s*$/u.test(antes);
  const espacioAntes = antes === '' || /[\s¿¡«"(]$/u.test(antes) ? '' : ' ';
  const espacioDespues = /^[\p{L}\p{N}¿¡«"(]/u.test(despues) ? ' ' : '';
  const previo = `${antes}${espacioAntes}${iniciaFrase ? letra.toUpperCase() : letra.toLowerCase()}`;
  const nuevo = `${previo}${espacioDespues}${despues}`;
  return nuevo.length > limite ? null : { texto: nuevo, cursor: previo.length };
}
