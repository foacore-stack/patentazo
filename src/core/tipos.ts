/** Tipos compartidos del núcleo. No dependen del DOM ni de ningún país. */

export type Modo = 'estricto' | 'flexible' | 'libre';

export interface FormatoPatente {
  id: string;
  nombre: string;
  /** L = letra, N = dígito. Ej.: "LLLLNN". */
  patron: string;
  /** Plantilla de presentación con el mismo número de L y N. Ej.: "LL·LL·NN". */
  mostrar: string;
  /** Letras permitidas, en mayúsculas. */
  letras: string;
  numeroMin: number;
  numeroMax: number;
  activo: boolean;
}

/** Letra de la patente (mayúscula) → prefijos aceptados en modo flexible (minúsculas, sin tildes). */
export type Equivalencias = Readonly<Record<string, readonly string[]>>;

export interface Consigna {
  id: string;
  tipo: string;
  texto: string;
  activa: boolean;
}

export interface PaquetePais {
  id: string;
  nombre: string;
  idioma: string;
  sal: string;
  /** Día 0 del calendario de consignas, "AAAA-MM-DD". */
  fechaInicio: string;
  /** Alfabeto para el comodín: la posición 1 es el primer carácter. */
  alfabeto: string;
  /** Cómo se escribe una letra del alfabeto al usarla como comodín (Ñ → N). */
  escrituraComodin: Readonly<Record<string, string>>;
  formatos: readonly FormatoPatente[];
  /** Id de formato por día de la semana, 0 = domingo. */
  formatoPorDiaSemana: readonly string[];
  equivalencias: Equivalencias;
  bloqueo: readonly string[];
  tiposConsigna: Readonly<Record<string, string>>;
  consignas: readonly Consigna[];
  /** Ejemplo resuelto para "Cómo jugar"; el paquete comprueba que cumpla las reglas. */
  ejemplo: EjemploPaquete;
  /** Equivalencias de muestra para los textos de ayuda, ej. "K = C, X = CH, B = V". */
  ayudaEquivalencias: string;
}

export interface EjemploPaquete {
  patente: string;
  formatoId: string;
  letras: string[];
  comodines: string[];
  consigna: string;
  frase: string;
}

export interface Patente {
  formatoId: string;
  /** Texto plano, ej. "KDCX32". */
  texto: string;
  letras: string[];
  digitos: string;
}

export interface Puzzle {
  fecha: string;
  indiceDia: number;
  formato: FormatoPatente;
  patente: Patente;
  comodines: string[];
  consigna: Consigna;
}
