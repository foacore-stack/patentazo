import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLOR } from '../src/compartir/dibujo';
import { ajustarTexto, partirEnLineas } from '../src/compartir/lineas';
import { formatearFechaCorta, linkDelJuego, textoParaCompartir } from '../src/compartir/texto';

describe('textoParaCompartir', () => {
  const base = {
    juego: 'Patentazo',
    fecha: '2026-12-14',
    patente: 'KD·CX·32',
    comodines: ['E'],
    consigna: 'Qué le dirías al carabinero que te detuvo',
    frase: 'Kilometraje defectuoso, el carabinero xequee',
  };

  it('incluye juego, fecha, patente, comodín, consigna y frase', () => {
    expect(textoParaCompartir(base)).toBe(
      [
        'Patentazo · 14-12-2026',
        '🚗 KD·CX·32 · comodín: E',
        'Qué le dirías al carabinero que te detuvo',
        '«Kilometraje defectuoso, el carabinero xequee»',
      ].join('\n'),
    );
  });

  it('agrega el enlace si se entrega', () => {
    expect(textoParaCompartir({ ...base, url: 'https://ejemplo.cl/' }).split('\n').at(-1)).toBe('https://ejemplo.cl/');
  });

  it('con puntaje, al pie de la letra y link: el formato completo', () => {
    const texto = textoParaCompartir({
      ...base,
      fecha: '2026-12-13',
      patente: 'NG·80·54',
      comodines: ['Y', 'Z'],
      frase: 'nunca ganas, yegua zafada',
      puntaje: { total: 52, medalla: '💨 Turbo', alPieDeLaLetra: true },
      url: 'https://foacore-stack.github.io/patentazo/',
    });
    expect(texto).toBe(
      [
        'Patentazo · 13-12-2026',
        '🚗 NG·80·54 · comodines: Y, Z',
        'Qué le dirías al carabinero que te detuvo',
        '«nunca ganas, yegua zafada»',
        '⭐ 52 puntos · 💨 Turbo',
        '🎯 Al pie de la letra',
        'https://foacore-stack.github.io/patentazo/',
      ].join('\n'),
    );
  });

  it('sin el logro no lo menciona, y sin puntaje no hay línea de puntos', () => {
    const puntaje = { total: 30, medalla: '🛣️ En carretera', alPieDeLaLetra: false };
    expect(textoParaCompartir({ ...base, puntaje })).not.toContain('🎯');
    expect(textoParaCompartir({ ...base, puntaje: null })).not.toContain('⭐');
  });

  it('dos comodines y sin comodín', () => {
    expect(textoParaCompartir({ ...base, comodines: ['S', 'G'] })).toContain('comodines: S, G');
    expect(textoParaCompartir({ ...base, comodines: [] }).split('\n')[1]).toBe('🚗 KD·CX·32');
  });

  it('limpia espacios y saltos de línea de la frase', () => {
    expect(textoParaCompartir({ ...base, frase: '  hola \n  mundo  ' })).toContain('«hola mundo»');
  });
});

describe('formatearFechaCorta', () => {
  it('usa día-mes-año', () => {
    expect(formatearFechaCorta('2026-01-05')).toBe('05-01-2026');
  });
});

describe('linkDelJuego', () => {
  it('deja solo el sitio, sin la partida, parámetros ni index.html', () => {
    expect(linkDelJuego('https://a.cl/patentazo/#f=abc')).toBe('https://a.cl/patentazo/');
    expect(linkDelJuego('https://a.cl/patentazo/index.html?x=1')).toBe('https://a.cl/patentazo/');
  });
});

describe('ajustarTexto', () => {
  // Cada carácter mide el tamaño de letra: el ancho es largo × tamaño.
  const medir = (s: string, t: number) => s.length * t;
  const caja = { ancho: 100, alto: 60, tamanos: [30, 20, 10, 5], interlineado: 1 };

  it('elige la letra más grande que cabe', () => {
    expect(ajustarTexto('hola', medir, caja)).toEqual({ tamano: 20, lineas: ['hola'] });
    expect(ajustarTexto('uno dos tres', medir, caja)).toEqual({ tamano: 20, lineas: ['uno', 'dos', 'tres'] });
  });

  it('prefiere achicar la letra antes que partir una palabra', () => {
    expect(ajustarTexto('abcdefghij', medir, caja)).toEqual({ tamano: 10, lineas: ['abcdefghij'] });
  });

  it('si ni la más chica evita partir la palabra, la parte', () => {
    expect(ajustarTexto('a'.repeat(30), medir, caja)).toEqual({ tamano: 5, lineas: ['a'.repeat(20), 'a'.repeat(10)] });
  });

  it('reparte las líneas para no dejar una palabra sola al final', () => {
    expect(ajustarTexto('aaaa bbbb cc', medir, { ...caja, tamanos: [10] }).lineas).toEqual(['aaaa', 'bbbb cc']);
  });
});

describe('colores de la imagen', () => {
  it('son los mismos del juego en tema claro', () => {
    const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
    for (const [nombre, color] of Object.entries(COLOR)) {
      const variable = nombre.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      expect(css, variable).toContain(`  --${variable}: ${color};`);
    }
  });
});

describe('partirEnLineas', () => {
  // Cada carácter mide 1: el ancho es el largo del texto.
  const medir = (s: string) => s.length;

  it('respeta el ancho máximo cortando entre palabras', () => {
    expect(partirEnLineas('uno dos tres cuatro', medir, 8)).toEqual(['uno dos', 'tres', 'cuatro']);
  });

  it('una palabra más larga que el ancho se corta por letras', () => {
    expect(partirEnLineas('abcdefghij', medir, 4)).toEqual(['abcd', 'efgh', 'ij']);
  });

  it('texto vacío da cero líneas y colapsa espacios', () => {
    expect(partirEnLineas('   ', medir, 10)).toEqual([]);
    expect(partirEnLineas('a    b', medir, 10)).toEqual(['a b']);
  });
});
