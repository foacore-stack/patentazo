/**
 * Estado guardado del jugador (solo en su dispositivo): preferencias y una entrada por día con
 * la foto del puzzle y la última frase. Todas las funciones son puras: devuelven un estado nuevo.
 */

import { indiceDia, sumarDias, validarFecha } from '../core/fecha';
import type { Consigna, Modo, PaquetePais, Puzzle } from '../core/tipos';

export type Tema = 'sistema' | 'claro' | 'oscuro';

export interface Preferencias {
  modo: Modo;
  tema: Tema;
  vioAyuda: boolean;
  /** ¿Logró "al pie de la letra" alguna vez? Desde entonces no se muestra más el tip. */
  logroAlPie: boolean;
  /** Último día en que se mostró el tip, "AAAA-MM-DD". */
  ultimoTip: string | null;
}

export interface DiaGuardado {
  fecha: string;
  formatoId: string;
  patente: string;
  letras: string[];
  digitos: string;
  comodines: string[];
  consigna: Consigna;
  frase: string;
  /** Marca de tiempo (ms) de la última edición. */
  actualizado: number;
}

export interface EstadoGuardado {
  version: 1;
  preferencias: Preferencias;
  dias: Record<string, DiaGuardado>;
}

const MODOS: readonly Modo[] = ['flexible', 'estricto', 'libre'];
const TEMAS: readonly Tema[] = ['sistema', 'claro', 'oscuro'];

export function estadoInicial(): EstadoGuardado {
  return {
    version: 1,
    preferencias: { modo: 'flexible', tema: 'sistema', vioAyuda: false, logroAlPie: false, ultimoTip: null },
    dias: {},
  };
}

// ---------- Lectura defensiva ----------

type Objeto = Record<string, unknown>;
const esObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const esTexto = (v: unknown): v is string => typeof v === 'string';
const sonTextos = (v: unknown): v is string[] => Array.isArray(v) && v.every(esTexto);

function leerConsigna(v: unknown): Consigna | null {
  if (!esObjeto(v) || !esTexto(v['id']) || !esTexto(v['tipo']) || !esTexto(v['texto']) || typeof v['activa'] !== 'boolean') {
    return null;
  }
  return { id: v['id'], tipo: v['tipo'], texto: v['texto'], activa: v['activa'] };
}

function esFecha(v: unknown): v is string {
  if (!esTexto(v)) return false;
  try {
    validarFecha(v);
    return true;
  } catch {
    return false;
  }
}

function leerDia(fecha: string, v: unknown): DiaGuardado | null {
  if (!esFecha(fecha)) return null;
  if (!esObjeto(v) || v['fecha'] !== fecha) return null;
  const consigna = leerConsigna(v['consigna']);
  const { formatoId, patente, letras, digitos, comodines, frase, actualizado } = v;
  if (
    !consigna ||
    !esTexto(formatoId) ||
    !esTexto(patente) ||
    !sonTextos(letras) ||
    !esTexto(digitos) ||
    !sonTextos(comodines) ||
    !esTexto(frase) ||
    typeof actualizado !== 'number'
  ) {
    return null;
  }
  return { fecha, formatoId, patente, letras: [...letras], digitos, comodines: [...comodines], consigna, frase, actualizado };
}

/** Lee el JSON guardado. Lo que no se entienda se descarta: nunca lanza. */
export function parsearEstado(json: string | null): EstadoGuardado {
  const inicial = estadoInicial();
  if (json === null) return inicial;
  let datos: unknown;
  try {
    datos = JSON.parse(json);
  } catch {
    return inicial;
  }
  if (!esObjeto(datos) || datos['version'] !== 1) return inicial;

  const p = esObjeto(datos['preferencias']) ? datos['preferencias'] : {};
  const preferencias: Preferencias = {
    modo: MODOS.includes(p['modo'] as Modo) ? (p['modo'] as Modo) : inicial.preferencias.modo,
    tema: TEMAS.includes(p['tema'] as Tema) ? (p['tema'] as Tema) : inicial.preferencias.tema,
    vioAyuda: typeof p['vioAyuda'] === 'boolean' ? p['vioAyuda'] : inicial.preferencias.vioAyuda,
    logroAlPie: p['logroAlPie'] === true,
    ultimoTip: esFecha(p['ultimoTip']) ? p['ultimoTip'] : null,
  };

  const dias: Record<string, DiaGuardado> = {};
  if (esObjeto(datos['dias'])) {
    for (const [fecha, valor] of Object.entries(datos['dias'])) {
      const dia = leerDia(fecha, valor);
      if (dia) dias[fecha] = dia;
    }
  }
  return { version: 1, preferencias, dias };
}

// ---------- Cambios ----------

export function cambiarPreferencias(estado: EstadoGuardado, cambios: Partial<Preferencias>): EstadoGuardado {
  return { ...estado, preferencias: { ...estado.preferencias, ...cambios } };
}

/**
 * Asegura que el día del puzzle tenga su foto guardada. Si ya existía, se conserva tal cual:
 * así un cambio en el banco de consignas a mitad del día no le cambia el puzzle al jugador.
 */
export function asegurarDia(estado: EstadoGuardado, puzzle: Puzzle): { estado: EstadoGuardado; dia: DiaGuardado } {
  const existente = estado.dias[puzzle.fecha];
  if (existente) return { estado, dia: existente };
  const dia: DiaGuardado = {
    fecha: puzzle.fecha,
    formatoId: puzzle.formato.id,
    patente: puzzle.patente.texto,
    letras: [...puzzle.patente.letras],
    digitos: puzzle.patente.digitos,
    comodines: [...puzzle.comodines],
    consigna: { ...puzzle.consigna },
    frase: '',
    actualizado: 0,
  };
  return { estado: { ...estado, dias: { ...estado.dias, [dia.fecha]: dia } }, dia };
}

/** Reconstruye el puzzle desde la foto guardada; null si su formato ya no existe en el paquete. */
export function puzzleDesdeDia(dia: DiaGuardado, paquete: PaquetePais): Puzzle | null {
  const formato = paquete.formatos.find((f) => f.id === dia.formatoId);
  if (!formato) return null;
  return {
    fecha: dia.fecha,
    indiceDia: indiceDia(dia.fecha, paquete.fechaInicio),
    formato,
    patente: { formatoId: dia.formatoId, texto: dia.patente, letras: [...dia.letras], digitos: dia.digitos },
    comodines: [...dia.comodines],
    consigna: { ...dia.consigna },
  };
}

export function guardarFrase(estado: EstadoGuardado, fecha: string, frase: string, ahora: number): EstadoGuardado {
  const dia = estado.dias[fecha];
  if (!dia) return estado;
  return { ...estado, dias: { ...estado.dias, [fecha]: { ...dia, frase, actualizado: ahora } } };
}

// ---------- Consultas ----------

const jugado = (estado: EstadoGuardado, fecha: string) => (estado.dias[fecha]?.frase.trim() ?? '') !== '';

/** Días seguidos con frase. Si hoy aún no hay frase, la racha se cuenta hasta ayer. */
export function calcularRacha(estado: EstadoGuardado, hoy: string): number {
  let fecha = jugado(estado, hoy) ? hoy : sumarDias(hoy, -1);
  let racha = 0;
  while (jugado(estado, fecha)) {
    racha++;
    fecha = sumarDias(fecha, -1);
  }
  return racha;
}

/** Días con frase, del más reciente al más antiguo. */
export function historial(estado: EstadoGuardado): DiaGuardado[] {
  return Object.values(estado.dias)
    .filter((d) => d.frase.trim() !== '')
    .sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
}
