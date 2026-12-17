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

/** Números de cada par de dígitos, de izquierda a derecha; un dígito final suelto se usa solo. */
export function paresDeDigitos(digitos: string): number[] {
  if (!/^\d*$/.test(digitos)) throw new Error(`Se esperaban solo dígitos: "${digitos}"`);
  return (digitos.match(/\d{1,2}/g) ?? []).map(Number);
}

/** Letra comodín de cada par de dígitos (los pares 00 no dan ninguna). */
export function comodinesDeDigitos(
  digitos: string,
  alfabeto: string,
  escritura: Readonly<Record<string, string>>,
): string[] {
  return paresDeDigitos(digitos)
    .map((n) => letraComodin(n, alfabeto, escritura))
    .filter((letra) => letra !== null);
}
