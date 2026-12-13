/**
 * Fechas como texto "AAAA-MM-DD" en la zona horaria local del jugador.
 * Los cálculos entre fechas se hacen en UTC para que los cambios de horario no muevan los días.
 */

const DIA_MS = 86_400_000;
const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

function aUtc(fecha: string): number {
  const m = FORMATO.exec(fecha);
  if (!m) throw new Error(`Fecha inválida: "${fecha}" (se espera AAAA-MM-DD)`);
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  const t = new Date(Date.UTC(anio, mes - 1, dia));
  if (t.getUTCFullYear() !== anio || t.getUTCMonth() !== mes - 1 || t.getUTCDate() !== dia) {
    throw new Error(`Fecha inexistente: "${fecha}"`);
  }
  return t.getTime();
}

const dosDigitos = (n: number) => String(n).padStart(2, '0');

function desdeUtc(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${dosDigitos(d.getUTCMonth() + 1)}-${dosDigitos(d.getUTCDate())}`;
}

/** Lanza un error si la fecha no es válida. */
export function validarFecha(fecha: string): void {
  aUtc(fecha);
}

/** Fecha local del dispositivo. */
export function fechaLocal(ahora: Date = new Date()): string {
  return `${ahora.getFullYear()}-${dosDigitos(ahora.getMonth() + 1)}-${dosDigitos(ahora.getDate())}`;
}

/** Días transcurridos desde `inicio` (negativo si `fecha` es anterior). */
export function indiceDia(fecha: string, inicio: string): number {
  return Math.round((aUtc(fecha) - aUtc(inicio)) / DIA_MS);
}

/** 0 = domingo … 6 = sábado. */
export function diaSemana(fecha: string): number {
  return new Date(aUtc(fecha)).getUTCDay();
}

export function sumarDias(fecha: string, dias: number): string {
  return desdeUtc(aUtc(fecha) + dias * DIA_MS);
}

/** Milisegundos hasta la próxima medianoche local. */
export function msHastaMedianoche(ahora: Date = new Date()): number {
  const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
  return manana.getTime() - ahora.getTime();
}
