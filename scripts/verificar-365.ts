/**
 * Verifica N días de puzzles (365 por defecto) desde una fecha (hoy por defecto).
 * Uso: npx tsx scripts/verificar-365.ts [--desde AAAA-MM-DD] [--dias N] [--mostrar]
 * --mostrar lista cada día (incluye patentes futuras: úsalo solo para revisar).
 */

import { fechaLocal } from '../src/core/fecha';
import { verificarPeriodo } from '../src/core/verificacion';
import { paqueteChile } from '../src/paises/cl';

function argumento(nombre: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const desde = argumento('desde') ?? fechaLocal();
const dias = Number(argumento('dias') ?? 365);
if (!Number.isInteger(dias) || dias <= 0) {
  console.error('--dias debe ser un entero positivo');
  process.exit(2);
}

const informe = verificarPeriodo(paqueteChile, desde, dias);

if (process.argv.includes('--mostrar')) {
  for (const d of informe.dias) {
    console.log(`${d.fecha}  ${d.formatoId.padEnd(8)} ${d.patente.padEnd(7)} comodín: ${d.comodines.join(',') || '—'}  ${d.consignaId}`);
  }
}

console.log(`Paquete: ${paqueteChile.nombre} · desde ${desde} · ${dias} días`);
console.log('Formatos:', Object.entries(informe.conteoFormatos).map(([f, n]) => `${f}=${n}`).join(', '));
const sinComodin = informe.dias.filter((d) => d.comodines.length === 0).length;
const dosComodines = informe.dias.filter((d) => d.comodines.length === 2).length;
console.log(`Comodines: ${sinComodin} días sin comodín, ${dosComodines} días con dos`);
console.log(
  informe.distanciaMinimaRepeticion === null
    ? 'Consignas: ninguna se repite en el período'
    : `Consignas: la repetición más cercana es a los ${informe.distanciaMinimaRepeticion} días`,
);

if (informe.errores.length > 0) {
  console.error(`\n${informe.errores.length} error(es):`);
  for (const e of informe.errores) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('✓ Sin errores');
