/** Generación de patentes a partir de un formato del paquete de país. */

import { paresDeDigitos } from './comodin';
import { crearRng, enteroEntre } from './rng';
import type { FormatoPatente, Patente } from './tipos';

const MAX_INTENTOS = 1000;

const contar = (texto: string, caracter: string) => [...texto].filter((c) => c === caracter).length;

/** Lanza un error descriptivo si el formato está mal definido. */
export function validarFormato(formato: FormatoPatente): void {
  const id = `Formato "${formato.id}"`;
  if (!/^[LN]+$/.test(formato.patron)) throw new Error(`${id}: el patrón solo puede tener L y N`);
  const letras = [...formato.letras];
  if (letras.length === 0) throw new Error(`${id}: no tiene letras`);
  if (new Set(letras).size !== letras.length) throw new Error(`${id}: tiene letras repetidas`);
  if (!letras.every((l) => /^\p{Lu}$/u.test(l))) throw new Error(`${id}: las letras deben ser mayúsculas`);
  const { numeroMin: min, numeroMax: max } = formato;
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || min > max) {
    throw new Error(`${id}: rango de números inválido [${min}, ${max}]`);
  }
  const digitos = contar(formato.patron, 'N');
  if (max >= 10 ** digitos) throw new Error(`${id}: ${max} no cabe en ${digitos} dígito(s)`);
  if (contar(formato.mostrar, 'L') !== contar(formato.patron, 'L') || contar(formato.mostrar, 'N') !== digitos) {
    throw new Error(`${id}: "mostrar" no tiene las mismas L y N que el patrón`);
  }
}

/**
 * Genera una patente determinista para la semilla. Si las letras contienen una combinación
 * bloqueada, o un par de dígitos es 00 (no daría comodín), vuelve a sortear con la semilla más un
 * contador (también determinista).
 */
export function generarPatente(formato: FormatoPatente, semilla: string, bloqueo: readonly string[]): Patente {
  validarFormato(formato);
  const disponibles = [...formato.letras];
  const digitos = contar(formato.patron, 'N');
  const bloqueadas = bloqueo.map((b) => b.trim().toUpperCase()).filter((b) => b !== '');

  for (let intento = 0; intento < MAX_INTENTOS; intento++) {
    const rng = crearRng(intento === 0 ? semilla : `${semilla}#${intento}`);
    const letras: string[] = [];
    for (const c of formato.patron) {
      if (c === 'L') letras.push(disponibles[enteroEntre(rng, 0, disponibles.length - 1)] as string);
    }
    const soloLetras = letras.join('');
    if (bloqueadas.some((b) => soloLetras.includes(b))) continue;

    const numero = enteroEntre(rng, formato.numeroMin, formato.numeroMax);
    const textoDigitos = digitos > 0 ? String(numero).padStart(digitos, '0') : '';
    if (paresDeDigitos(textoDigitos).includes(0)) continue;
    let li = 0;
    let di = 0;
    let texto = '';
    for (const c of formato.patron) texto += c === 'L' ? letras[li++] : textoDigitos[di++];
    return { formatoId: formato.id, texto, letras, digitos: textoDigitos };
  }
  throw new Error(`${formato.id}: no se pudo generar una patente sin combinaciones bloqueadas ni pares 00 en ${MAX_INTENTOS} intentos`);
}

/** Expresión regular que reconoce las patentes de un formato (texto plano, sin separadores). */
export function regexFormato(formato: FormatoPatente): RegExp {
  const letras = [...formato.letras].map((l) => l.replace(/[\\\]^-]/g, '\\$&')).join('');
  const partes = [...formato.patron].map((c) => (c === 'L' ? `[${letras}]` : '\\d'));
  return new RegExp(`^${partes.join('')}$`, 'u');
}

/** Aplica la plantilla de presentación: "KDCX32" + "LL·LL·NN" → "KD·CX·32". */
export function formatearPatente(texto: string, mostrar: string): string {
  const caracteres = [...texto];
  let i = 0;
  let resultado = '';
  for (const c of mostrar) resultado += c === 'L' || c === 'N' ? (caracteres[i++] ?? '') : c;
  return resultado;
}
