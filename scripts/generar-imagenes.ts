/**
 * Genera las imágenes PNG de public/ a partir de recursos/*.html con un navegador sin ventana
 * (Chrome o Edge). Solo hace falta correrlo al cambiar el diseño: los PNG van en el repositorio.
 *
 *   npm run imagenes
 *   NAVEGADOR="/ruta/a/chrome" npm run imagenes
 */

import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const IMAGENES = [
  { fuente: 'recursos/vista-previa.html', destino: 'public/vista-previa.png', ancho: 1200, alto: 630 },
  { fuente: 'recursos/icono-apple.html', destino: 'public/icono-apple.png', ancho: 180, alto: 180 },
];

const CANDIDATOS = [
  process.env['NAVEGADOR'],
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

const navegador = CANDIDATOS.find((c): c is string => !!c && existsSync(c));
if (!navegador) {
  console.error('No encontré Chrome ni Edge. Indica la ruta con la variable NAVEGADOR.');
  process.exit(1);
}

for (const { fuente, destino, ancho, alto } of IMAGENES) {
  const salida = resolve(destino);
  execFileSync(navegador, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${ancho},${alto}`,
    `--screenshot=${salida}`,
    pathToFileURL(resolve(fuente)).href,
  ], { stdio: 'ignore' });
  console.log(`${destino}: ${Math.round(statSync(salida).size / 1024)} KB`);
}
