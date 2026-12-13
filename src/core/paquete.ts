/** Carga y valida un paquete de país a partir de sus archivos JSON. */

import { verificarBanco } from './consigna';
import { validarFecha } from './fecha';
import { validarFormato } from './patente';
import { analizarPatente } from './puzzle';
import type { Consigna, FormatoPatente, PaquetePais } from './tipos';
import { prepararEquivalencias, validarFrase } from './validador';

/** Forma de los archivos JSON del paquete. Las claves que empiezan con "_" son comentarios. */
export interface DatosPaquete {
  pais: {
    id: string;
    nombre: string;
    idioma: string;
    sal: string;
    fechaInicio: string;
    alfabeto: string;
    escrituraComodin: Record<string, string>;
    formatos: FormatoPatente[];
    calendario: { porDiaSemana: string[] };
    ejemplo: { patente: string; consigna: string; frase: string };
    ayudaEquivalencias?: string;
  };
  equivalencias: { letras: Record<string, string[]> };
  bloqueo: { patrones: string[] };
  consignas: { tipos: Record<string, string>; consignas: Consigna[] };
}

export function crearPaquete(datos: DatosPaquete): PaquetePais {
  const { pais } = datos;
  const quien = `Paquete "${pais.id}"`;

  const alfabeto = [...pais.alfabeto];
  if (alfabeto.length === 0 || new Set(alfabeto).size !== alfabeto.length) {
    throw new Error(`${quien}: el alfabeto debe tener letras y sin repetir`);
  }
  for (const letra of Object.keys(pais.escrituraComodin)) {
    if (!alfabeto.includes(letra)) throw new Error(`${quien}: escrituraComodin usa "${letra}", que no está en el alfabeto`);
  }
  validarFecha(pais.fechaInicio);

  const ids = new Set<string>();
  for (const f of pais.formatos) {
    validarFormato(f);
    if (ids.has(f.id)) throw new Error(`${quien}: id de formato repetido "${f.id}"`);
    ids.add(f.id);
  }

  const calendario = pais.calendario.porDiaSemana;
  if (calendario.length !== 7) throw new Error(`${quien}: el calendario debe tener 7 días (tiene ${calendario.length})`);
  for (const id of calendario) {
    const f = pais.formatos.find((x) => x.id === id);
    if (!f) throw new Error(`${quien}: el calendario usa el formato "${id}", que no existe`);
    if (!f.activo) throw new Error(`${quien}: el calendario usa el formato "${id}", que no está activo`);
  }

  const banco = verificarBanco(datos.consignas.consignas, datos.consignas.tipos);
  if (banco.errores.length > 0) throw new Error(`${quien}: banco de consignas con errores: ${banco.errores.join('; ')}`);

  const equivalencias = prepararEquivalencias(datos.equivalencias.letras);

  // El ejemplo de "Cómo jugar" debe ser una jugada correcta: si no, la ayuda enseñaría mal.
  const { ejemplo } = pais;
  const analizada = analizarPatente(ejemplo.patente, pais);
  if (!analizada) throw new Error(`${quien}: la patente del ejemplo "${ejemplo.patente}" no calza con ningún formato`);
  const { valida } = validarFrase(ejemplo.frase, {
    letras: analizada.patente.letras,
    comodines: analizada.comodines,
    modo: 'flexible',
    equivalencias,
  });
  if (!valida) throw new Error(`${quien}: la frase del ejemplo "${ejemplo.frase}" no cumple las reglas`);

  return {
    id: pais.id,
    nombre: pais.nombre,
    idioma: pais.idioma,
    sal: pais.sal,
    fechaInicio: pais.fechaInicio,
    alfabeto: pais.alfabeto,
    escrituraComodin: { ...pais.escrituraComodin },
    formatos: pais.formatos.map((f) => ({ ...f })),
    formatoPorDiaSemana: [...calendario],
    equivalencias,
    bloqueo: datos.bloqueo.patrones.map((p) => p.trim().toUpperCase()).filter((p) => p !== ''),
    tiposConsigna: { ...datos.consignas.tipos },
    consignas: datos.consignas.consignas.map((c) => ({ ...c })),
    ejemplo: {
      patente: analizada.patente.texto,
      formatoId: analizada.formato.id,
      letras: analizada.patente.letras,
      comodines: analizada.comodines,
      consigna: ejemplo.consigna,
      frase: ejemplo.frase,
    },
    ayudaEquivalencias: pais.ayudaEquivalencias ?? '',
  };
}
