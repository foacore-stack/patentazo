/**
 * Enlaces antiguos: el juego ya comparte solo su link simple, pero los que se enviaron antes siguen
 * abriendo. crearEnlace queda como referencia del formato y para sus pruebas.
 *
 * Enlace con la frase en el fragmento de la URL (después de #). El navegador nunca envía el
 * fragmento al servidor, así que la frase solo viaja por el chat donde se pega el enlace.
 *
 * Formato: #f=<base64url de JSON [versión, país, fecha, patente, idConsigna, frase]>.
 * Va codificado para que la vista previa del chat no muestre la frase.
 */

import { indiceDia, validarFecha } from '../core/fecha';
import { analizarPatente } from '../core/puzzle';
import type { PaquetePais, Puzzle } from '../core/tipos';
import { LIMITE_CARACTERES } from '../ui/vista';
import { limpiarFrase } from './texto';

export interface FraseCompartida {
  pais: string;
  /** "AAAA-MM-DD" */
  fecha: string;
  /** Patente sin separadores, ej. "KDCX32". */
  patente: string;
  consignaId: string;
  frase: string;
}

const VERSION = 1;
const PREFIJO = 'f=';

function aBase64Url(texto: string): string {
  let binario = '';
  for (const byte of new TextEncoder().encode(texto)) binario += String.fromCharCode(byte);
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64Url(texto: string): string {
  const normal = texto.replace(/-/g, '+').replace(/_/g, '/');
  const binario = atob(normal + '='.repeat((4 - (normal.length % 4)) % 4));
  const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function crearEnlace(base: string, d: FraseCompartida): string {
  const datos = [VERSION, d.pais, d.fecha, d.patente, d.consignaId, limpiarFrase(d.frase)];
  return `${base.split('#')[0]}#${PREFIJO}${aBase64Url(JSON.stringify(datos))}`;
}

const esFecha = (f: string) => {
  try {
    validarFecha(f);
    return true;
  } catch {
    return false;
  }
};

/** Lee un fragmento (con o sin #). Devuelve null ante cualquier cosa que no sea un enlace válido. */
export function leerFragmento(hash: string): FraseCompartida | null {
  const fragmento = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!fragmento.startsWith(PREFIJO)) return null;
  let datos: unknown;
  try {
    datos = JSON.parse(deBase64Url(fragmento.slice(PREFIJO.length)));
  } catch {
    return null;
  }
  if (!Array.isArray(datos) || datos.length !== 6 || datos[0] !== VERSION) return null;
  const [, pais, fecha, patente, consignaId, fraseCruda] = datos as unknown[];
  if (
    typeof pais !== 'string' ||
    typeof fecha !== 'string' ||
    typeof patente !== 'string' ||
    typeof consignaId !== 'string' ||
    typeof fraseCruda !== 'string'
  ) {
    return null;
  }
  const frase = limpiarFrase(fraseCruda);
  if (
    !/^[a-z]{2,3}$/.test(pais) ||
    !esFecha(fecha) ||
    !/^[A-ZÑ0-9]{2,10}$/u.test(patente) ||
    !/^[\w-]{1,20}$/.test(consignaId) ||
    frase === '' ||
    frase.length > LIMITE_CARACTERES
  ) {
    return null;
  }
  return { pais, fecha, patente, consignaId, frase };
}

/** Puzzle de la frase compartida, o null si el enlace no corresponde a este paquete. */
export function puzzleDeEnlace(d: FraseCompartida, paquete: PaquetePais): Puzzle | null {
  if (d.pais !== paquete.id) return null;
  const analizada = analizarPatente(d.patente, paquete);
  const consigna = paquete.consignas.find((c) => c.id === d.consignaId);
  if (!analizada || analizada.patente.texto !== d.patente || !consigna) return null;
  return {
    fecha: d.fecha,
    indiceDia: indiceDia(d.fecha, paquete.fechaInicio),
    formato: analizada.formato,
    patente: analizada.patente,
    comodines: analizada.comodines,
    consigna: { ...consigna },
  };
}
