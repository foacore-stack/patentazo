/**
 * Guarda el estado en localStorage bajo una sola clave por país. Si el navegador no deja guardar
 * (modo privado, sin espacio, bloqueado), sigue funcionando en memoria hasta cerrar la pestaña.
 * Nada de esto sale del dispositivo.
 */

import { parsearEstado, type EstadoGuardado } from './estado';

export interface AlmacenamientoSimple {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

export interface Almacen {
  leer(): EstadoGuardado;
  guardar(estado: EstadoGuardado): void;
  /** false si se está usando solo la memoria. */
  readonly persistente: boolean;
}

export const claveEstado = (paisId: string) => `patentazo:v1:${paisId}`;

export function crearAlmacen(almacenamiento: AlmacenamientoSimple | null, paisId: string): Almacen {
  const clave = claveEstado(paisId);
  let persistente = almacenamiento !== null;
  let enMemoria: EstadoGuardado | null = null;

  return {
    get persistente() {
      return persistente;
    },
    leer() {
      if (enMemoria) return enMemoria;
      let json: string | null = null;
      if (almacenamiento && persistente) {
        try {
          json = almacenamiento.getItem(clave);
        } catch {
          persistente = false;
        }
      }
      enMemoria = parsearEstado(json);
      return enMemoria;
    },
    guardar(estado) {
      enMemoria = estado;
      if (!almacenamiento || !persistente) return;
      try {
        almacenamiento.setItem(clave, JSON.stringify(estado));
      } catch {
        persistente = false;
      }
    },
  };
}

/** localStorage si existe y deja escribir; si no, null. */
export function almacenamientoDelNavegador(): AlmacenamientoSimple | null {
  try {
    const s = window.localStorage;
    const prueba = '__patentazo_prueba__';
    s.setItem(prueba, prueba);
    s.removeItem(prueba);
    return s;
  } catch {
    return null;
  }
}
