/**
 * Puzzle de prueba para la fase 3 (antes del puzzle diario).
 * Acepta cualquier patente que calce con un formato del paquete, p. ej. ?patente=AB1234.
 */

import { comodinesDeDigitos } from '../core/comodin';
import { fechaLocal } from '../core/fecha';
import { regexFormato } from '../core/patente';
import type { PaquetePais, Puzzle } from '../core/tipos';

export function puzzleDePrueba(paquete: PaquetePais, texto = 'KDCX32', consignaId = 'q001'): Puzzle {
  const limpio = texto.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
  const formato = paquete.formatos.find((f) => regexFormato(f).test(limpio));
  if (!formato) throw new Error(`La patente "${texto}" no calza con ningún formato del paquete`);
  const caracteres = [...limpio];
  const letras = caracteres.filter((_, i) => formato.patron[i] === 'L');
  const digitos = caracteres.filter((_, i) => formato.patron[i] === 'N').join('');
  const consigna = paquete.consignas.find((c) => c.id === consignaId) ?? paquete.consignas[0];
  if (!consigna) throw new Error('El paquete no tiene consignas');
  return {
    fecha: fechaLocal(),
    indiceDia: 0,
    formato,
    patente: { formatoId: formato.id, texto: limpio, letras, digitos },
    comodines: comodinesDeDigitos(digitos, paquete.alfabeto, paquete.escrituraComodin),
    consigna,
  };
}
