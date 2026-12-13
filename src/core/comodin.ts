/**
 * Comodín: cada par de dígitos de la patente se convierte en una letra.
 * Posición n → letra ((n - 1) mod largo) + 1 del alfabeto. El 0 (o par 00) no genera comodín.
 */

export function letraComodin(
  n: number,
  alfabeto: string,
  escritura: Readonly<Record<string, string>>,
): string | null {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`Número de comodín inválido: ${n}`);
  if (n === 0) return null;
  const letras = [...alfabeto];
  if (letras.length === 0) throw new Error('El alfabeto del comodín está vacío');
  const letra = letras[(n - 1) % letras.length] as string;
  return escritura[letra] ?? letra;
}

/** Separa los dígitos en pares de izquierda a derecha; un dígito final suelto se usa solo. */
export function comodinesDeDigitos(
  digitos: string,
  alfabeto: string,
  escritura: Readonly<Record<string, string>>,
): string[] {
  if (!/^\d*$/.test(digitos)) throw new Error(`Se esperaban solo dígitos: "${digitos}"`);
  const resultado: string[] = [];
  for (let i = 0; i < digitos.length; i += 2) {
    const letra = letraComodin(Number(digitos.slice(i, i + 2)), alfabeto, escritura);
    if (letra !== null) resultado.push(letra);
  }
  return resultado;
}
