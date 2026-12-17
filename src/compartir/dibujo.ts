/**
 * Dibuja en canvas la imagen para compartir: el cartel con la consigna, la calcomanía con la frase
 * pegada encima y, abajo, el auto con la patente. Siempre en tema claro, cuadrada de 1080 px.
 * Sin emojis propios: cada teléfono los dibuja distinto.
 */

import { piezasPlaca } from '../ui/vista';
import { ajustarTexto } from './lineas';
import { formatearFechaCorta, limpiarFrase } from './texto';

export interface DatosImagen {
  juego: string;
  /** "AAAA-MM-DD" */
  fecha: string;
  consigna: string;
  frase: string;
  placa: {
    letras: readonly string[];
    digitos: string;
    comodines: readonly string[];
    /** Plantilla del formato, ej. "LL·LL·NN". */
    mostrar: string;
    /** Letras con su palabra y comodines usados, en el orden de la placa. */
    letrasListas: readonly boolean[];
    comodinesUsados: readonly boolean[];
  };
  /** Solo si la frase completó la patente. */
  puntaje: { total: number; medalla: string; alPieDeLaLetra: boolean } | null;
}

export const LADO = 1080;
export const FUENTE_IMAGEN = 'Overpass';
/** Tamaño del auto: mantiene la proporción de arte/auto.svg (320 × 236). */
export const AUTO = { ancho: 560, alto: 413 };

/** Los mismos colores de styles.css (hay una prueba que lo revisa). */
export const COLOR = {
  cielo: '#cfe3ee',
  tierra: '#d9c3a0',
  pista: '#a5a7ab',
  poste: '#777b80',
  cartel: '#0b6b3a',
  cartelTexto: '#ffffff',
  calco: '#b51f2b',
  calcoTexto: '#ffffff',
  placaFondo: '#fbfbf8',
  placaTexto: '#111111',
  placaLista: '#1d7a3b',
  placaListaTexto: '#ffffff',
  oro: '#f2c230',
  oroTexto: '#3b2600',
  oroLista: '#7a4b00',
  oroListaTexto: '#ffffff',
  superficie: '#ffffff',
  texto: '#1c1b19',
  textoSuave: '#57544d',
} as const;

type Ctx = CanvasRenderingContext2D;

const fuente = (tamano: number) => `700 ${tamano}px ${FUENTE_IMAGEN}, system-ui, "Segoe UI", Roboto, Arial, sans-serif`;

function rectangulo(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function conSombra(ctx: Ctx, difusa: number, baja: number, dibujar: () => void): void {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = difusa;
  ctx.shadowOffsetY = baja;
  dibujar();
  ctx.restore();
}

/** Escribe con las mayúsculas centradas en y, sin depender de cómo asiente las letras cada fuente. */
function escribir(ctx: Ctx, texto: string, x: number, y: number, tamano: number, color: string): void {
  ctx.font = fuente(tamano);
  ctx.fillStyle = color;
  ctx.fillText(texto, x, y + ctx.measureText('H').actualBoundingBoxAscent / 2);
}

function estrella(ctx: Ctx, x: number, y: number, radio: number, color: string): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radio : radio * 0.42;
    const angulo = (Math.PI / 5) * i - Math.PI / 2;
    ctx.lineTo(x + r * Math.cos(angulo), y + r * Math.sin(angulo));
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function dibujarFondo(ctx: Ctx): void {
  const horizonte = 700;
  ctx.fillStyle = COLOR.cielo;
  ctx.fillRect(0, 0, LADO, horizonte);
  ctx.fillStyle = COLOR.tierra;
  ctx.fillRect(0, horizonte, LADO, LADO - horizonte);
  ctx.fillStyle = COLOR.pista;
  ctx.beginPath();
  ctx.moveTo(345, horizonte);
  ctx.lineTo(735, horizonte);
  ctx.lineTo(1350, LADO);
  ctx.lineTo(-270, LADO);
  ctx.fill();
  ctx.fillStyle = COLOR.poste;
  ctx.fillRect(170, 560, 24, 240);
  ctx.fillRect(LADO - 194, 560, 24, 240);
}

/** Cartel con la consigna arriba y, pegada en su mitad de abajo, la calcomanía con la frase. */
function dibujarCartel(ctx: Ctx, d: DatosImagen): void {
  const medir = (s: string, tamano: number) => {
    ctx.font = fuente(tamano);
    return ctx.measureText(s).width;
  };
  const cartel = { x: 40, y: 36, ancho: 1000, alto: 580 };
  conSombra(ctx, 18, 6, () => {
    rectangulo(ctx, cartel.x, cartel.y, cartel.ancho, cartel.alto, 40);
    ctx.fillStyle = COLOR.cartel;
    ctx.fill();
  });
  rectangulo(ctx, cartel.x + 12, cartel.y + 12, cartel.ancho - 24, cartel.alto - 24, 30);
  ctx.lineWidth = 6;
  ctx.strokeStyle = COLOR.cartelTexto;
  ctx.stroke();

  const consigna = ajustarTexto(d.consigna, medir, { ancho: 900, alto: 153, tamanos: [66, 60, 54, 48, 42, 36], interlineado: 1.15 });
  const altoConsigna = consigna.lineas.length * consigna.tamano * 1.15;
  let y = cartel.y + 44;
  for (const linea of consigna.lineas) {
    escribir(ctx, linea, LADO / 2, y + (consigna.tamano * 1.15) / 2, consigna.tamano, COLOR.cartelTexto);
    y += consigna.tamano * 1.15;
  }

  // Calcomanía: ocupa lo que pide la frase, centrada en lo que queda de cartel.
  const arriba = cartel.y + 44 + altoConsigna + 26;
  const abajo = cartel.y + cartel.alto - 34;
  const relleno = 46;
  const giro = -0.026;
  const disponible = abajo - arriba - 26; // el giro sube y baja las esquinas
  const frase = ajustarTexto(`«${limpiarFrase(d.frase)}»`, medir, {
    ancho: 900 - relleno * 2,
    alto: disponible - relleno * 1.3,
    tamanos: [120, 108, 96, 86, 78, 70, 64, 58, 52, 47, 42, 38, 34, 30],
    interlineado: 1.18,
  });
  const altoLinea = frase.tamano * 1.18;
  const alto = frase.lineas.length * altoLinea + relleno * 1.3;
  const ancho = Math.max(440, ...frase.lineas.map((l) => medir(l, frase.tamano) + relleno * 2));
  const dorada = d.puntaje?.alPieDeLaLetra ?? false;

  ctx.save();
  ctx.translate(LADO / 2, (arriba + abajo) / 2);
  ctx.rotate(giro);
  conSombra(ctx, 22, 10, () => {
    rectangulo(ctx, -ancho / 2, -alto / 2, ancho, alto, 26);
    ctx.fillStyle = dorada ? COLOR.oro : COLOR.calcoTexto;
    ctx.fill();
  });
  const borde = dorada ? 15 : 7;
  rectangulo(ctx, -ancho / 2 + borde, -alto / 2 + borde, ancho - borde * 2, alto - borde * 2, 26 - borde);
  ctx.fillStyle = COLOR.calco;
  ctx.fill();
  frase.lineas.forEach((linea, i) => {
    escribir(ctx, linea, 0, (i - (frase.lineas.length - 1) / 2) * altoLinea, frase.tamano, COLOR.calcoTexto);
  });
  ctx.restore();
}

function dibujarPlaca(ctx: Ctx, d: DatosImagen['placa'], centroX: number, centroY: number): void {
  const ANCHO = { letra: 58, comodin: 92, separador: 18 };
  const alto = 76;
  const espacio = 5;
  const piezas = piezasPlaca(d.mostrar, d.digitos);
  const anchoPieza = (p: (typeof piezas)[number]) =>
    p.tipo === 'digitos' ? ANCHO.comodin : p.tipo === 'separador' ? ANCHO.separador : ANCHO.letra;
  const total = piezas.reduce((suma, p) => suma + anchoPieza(p), 0) + espacio * (piezas.length - 1);

  rectangulo(ctx, centroX - total / 2 - 11, centroY - alto / 2 - 10, total + 22, alto + 20, 14);
  ctx.fillStyle = COLOR.placaFondo;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLOR.placaTexto;
  ctx.stroke();

  let x = centroX - total / 2;
  for (const p of piezas) {
    const ancho = anchoPieza(p);
    const medio = x + ancho / 2;
    const ficha = (color: string) => {
      rectangulo(ctx, medio - ancho / 2, centroY - alto / 2, ancho, alto, 9);
      ctx.fillStyle = color;
      ctx.fill();
    };
    if (p.tipo === 'separador') {
      ctx.beginPath();
      ctx.arc(medio, centroY, 5, 0, Math.PI * 2);
      ctx.fillStyle = COLOR.placaTexto;
      ctx.fill();
    } else if (p.tipo === 'letra') {
      const lista = d.letrasListas[p.indice] ?? false;
      if (lista) ficha(COLOR.placaLista);
      escribir(ctx, d.letras[p.indice] ?? '', medio, centroY, 52, lista ? COLOR.placaListaTexto : COLOR.placaTexto);
    } else if (p.indice === null) {
      escribir(ctx, p.digitos, medio, centroY, 48, COLOR.placaTexto);
    } else {
      const usado = d.comodinesUsados[p.indice] ?? false;
      ficha(usado ? COLOR.oroLista : COLOR.oro);
      const color = usado ? COLOR.oroListaTexto : COLOR.oroTexto;
      escribir(ctx, p.digitos, medio, centroY - 24, 20, color);
      escribir(ctx, d.comodines[p.indice] ?? '', medio - 15, centroY + 12, 42, color);
      estrella(ctx, medio + 22, centroY + 12, 15, color);
    }
    x += ancho + espacio;
  }
}

/** Tarjeta en una esquina de abajo. La primera línea va más grande. */
function dibujarTarjeta(ctx: Ctx, lineas: readonly string[], lado: 'izquierda' | 'derecha', dorada: boolean): void {
  const ancho = 236;
  const medidas = lineas.map((texto, i) => {
    let tamano = i === 0 ? 46 : 27;
    ctx.font = fuente(tamano);
    while (ctx.measureText(texto).width > ancho - 30 && tamano > 16) ctx.font = fuente(--tamano);
    return { texto, tamano, alto: i === 0 ? 54 : 36 };
  });
  const alto = medidas.reduce((suma, m) => suma + m.alto, 0) + 28;
  const x = lado === 'izquierda' ? 22 : LADO - 22 - ancho;
  let y = LADO - 22 - alto;
  conSombra(ctx, 12, 4, () => {
    rectangulo(ctx, x, y, ancho, alto, 20);
    ctx.fillStyle = dorada ? COLOR.oro : COLOR.superficie;
    ctx.fill();
  });
  y += 14;
  medidas.forEach(({ texto, tamano, alto: altoLinea }, i) => {
    const color = dorada ? COLOR.oroTexto : i === 0 ? COLOR.texto : COLOR.textoSuave;
    escribir(ctx, texto, x + ancho / 2, y + altoLinea / 2, tamano, color);
    y += altoLinea;
  });
}

export function dibujarImagen(ctx: Ctx, auto: CanvasImageSource, d: DatosImagen): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  dibujarFondo(ctx);
  dibujarCartel(ctx, d);

  const x = (LADO - AUTO.ancho) / 2;
  const y = LADO - AUTO.alto - 14;
  ctx.drawImage(auto, x, y, AUTO.ancho, AUTO.alto);
  dibujarPlaca(ctx, d.placa, LADO / 2, y + AUTO.alto * (176 / 236)); // el lugar de la patente en auto.svg

  dibujarTarjeta(ctx, [d.juego, formatearFechaCorta(d.fecha), 'Patente ficticia'], 'izquierda', false);
  if (d.puntaje) {
    const { total, medalla, alPieDeLaLetra } = d.puntaje;
    dibujarTarjeta(ctx, [`${total} puntos`, medalla, ...(alPieDeLaLetra ? ['Al pie de la letra'] : [])], 'derecha', alPieDeLaLetra);
  }
}
