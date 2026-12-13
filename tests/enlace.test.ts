import { describe, expect, it } from 'vitest';
import { crearEnlace, leerFragmento, puzzleDeEnlace, type FraseCompartida } from '../src/compartir/enlace';
import { puzzleDelDia } from '../src/core/puzzle';
import { paqueteChile } from '../src/paises/cl';

const datos = (cambios: Partial<FraseCompartida> = {}): FraseCompartida => ({
  pais: 'cl',
  fecha: '2026-12-14',
  patente: 'KDCX32',
  consignaId: 'q001',
  frase: 'Kilometraje defectuoso, el carabinero xequee',
  ...cambios,
});

const fragmento = (enlace: string) => enlace.slice(enlace.indexOf('#'));

describe('crearEnlace y leerFragmento', () => {
  it('ida y vuelta, con tildes, ñ y emojis', () => {
    const d = datos({ frase: 'Ñandú dijo “sí” 🚗 a la señora' });
    const enlace = crearEnlace('https://ejemplo.cl/patentazo/', d);
    expect(enlace.startsWith('https://ejemplo.cl/patentazo/#f=')).toBe(true);
    expect(leerFragmento(fragmento(enlace))).toEqual(d);
  });

  it('la frase no se lee a simple vista en el enlace', () => {
    const enlace = crearEnlace('https://ejemplo.cl/', datos());
    expect(enlace).not.toMatch(/carabinero/i);
    expect(enlace).toMatch(/^[\w:/.#=-]+$/); // solo caracteres seguros para URL
  });

  it('acepta el fragmento con o sin #', () => {
    const f = fragmento(crearEnlace('https://x/', datos()));
    expect(leerFragmento(f.slice(1))).toEqual(datos());
  });

  it('limpia espacios de la frase', () => {
    const enlace = crearEnlace('https://x/', datos({ frase: '  Kilo   dedo  ' }));
    expect(leerFragmento(fragmento(enlace))?.frase).toBe('Kilo dedo');
  });

  it.each([
    ['vacío', ''],
    ['solo #', '#'],
    ['otra cosa', '#seccion'],
    ['base64 roto', '#f=%%%'],
    ['no es JSON', `#f=${btoa('hola')}`],
  ])('devuelve null si el fragmento es %s', (_caso, hash) => {
    expect(leerFragmento(hash)).toBeNull();
  });

  it.each<[string, Partial<FraseCompartida>]>([
    ['frase vacía', { frase: '   ' }],
    ['frase demasiado larga', { frase: 'a'.repeat(121) }],
    ['fecha inválida', { fecha: '2026-02-30' }],
    ['patente con caracteres raros', { patente: 'KD<b>' }],
    ['patente en minúsculas', { patente: 'kdcx32' }],
    ['país inválido', { pais: 'Chile!' }],
    ['id de consigna inválido', { consignaId: 'q 1' }],
  ])('rechaza un enlace con %s', (_caso, cambios) => {
    const enlace = crearEnlace('https://x/', datos(cambios));
    expect(leerFragmento(fragmento(enlace))).toBeNull();
  });

  const aFragmento = (datos: unknown[]) =>
    `#f=${btoa(JSON.stringify(datos)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;

  it('rechaza otra versión del formato', () => {
    expect(leerFragmento(aFragmento([2, 'cl', '2026-12-14', 'KDCX32', 'q001', 'hola']))).toBeNull();
  });

  it('rechaza campos que no son texto o que faltan', () => {
    expect(leerFragmento(aFragmento([1, 'cl', 20261214, 'KDCX32', 'q001', 'hola']))).toBeNull();
    expect(leerFragmento(aFragmento([1, 'cl', '2026-12-14', 'KDCX32', 'hola']))).toBeNull();
    expect(leerFragmento(aFragmento([1, 'cl', '2026-12-14', 'KDCX32', 'q001', { frase: 'hola' }]))).toBeNull();
  });
});

describe('puzzleDeEnlace', () => {
  it('reconstruye la patente, el comodín y la consigna', () => {
    const p = puzzleDeEnlace(datos(), paqueteChile);
    expect(p).not.toBeNull();
    expect(p!.fecha).toBe('2026-12-14');
    expect(p!.formato.id).toBe('actual');
    expect(p!.patente.letras).toEqual(['K', 'D', 'C', 'X']);
    expect(p!.comodines).toEqual(['E']);
    expect(p!.consigna.id).toBe('q001');
  });

  it('coincide con el puzzle del día cuando el enlace es de ese día', () => {
    const dia = puzzleDelDia('2026-12-20', paqueteChile);
    const d = datos({ fecha: dia.fecha, patente: dia.patente.texto, consignaId: dia.consigna.id });
    expect(puzzleDeEnlace(d, paqueteChile)).toEqual(dia);
  });

  it('devuelve null si es de otro país, la patente no calza o la consigna no existe', () => {
    expect(puzzleDeEnlace(datos({ pais: 'ar' }), paqueteChile)).toBeNull();
    expect(puzzleDeEnlace(datos({ patente: 'AAAAAAA' }), paqueteChile)).toBeNull();
    expect(puzzleDeEnlace(datos({ consignaId: 'q999' }), paqueteChile)).toBeNull();
  });
});
