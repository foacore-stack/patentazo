/**
 * Revisa el banco de consignas: errores (ids o textos repetidos, tipos desconocidos, vacías)
 * y avisos (menos de 365 activas). Uso: npx tsx scripts/verificar-consignas.ts
 */

import { verificarBanco } from '../src/core/consigna';
import banco from '../src/paises/cl/consignas.json';

const { errores, avisos } = verificarBanco(banco.consignas, banco.tipos);
const activas = banco.consignas.filter((c) => c.activa);

console.log(`Consignas: ${banco.consignas.length} en total, ${activas.length} activas`);
for (const [tipo, nombre] of Object.entries(banco.tipos)) {
  console.log(`  ${nombre.padEnd(34)} ${activas.filter((c) => c.tipo === tipo).length}`);
}
for (const a of avisos) console.warn(`⚠ ${a}`);
if (errores.length > 0) {
  for (const e of errores) console.error(`✗ ${e}`);
  process.exit(1);
}
console.log('✓ Sin errores');
