import './styles.css';
import { almacenamientoDelNavegador, crearAlmacen } from './almacenamiento/almacen';
import {
  asegurarDia,
  calcularRacha,
  cambiarPreferencias,
  guardarFrase,
  historial,
  puzzleDesdeDia,
  type EstadoGuardado,
} from './almacenamiento/estado';
import { fechaLocal, msHastaMedianoche } from './core/fecha';
import { puzzleDelDia } from './core/puzzle';
import type { Puzzle } from './core/tipos';
import { paqueteChile as paquete } from './paises/cl';
import { aplicarTema, montarApp } from './ui/app';
import { puzzleDePrueba } from './ui/prueba';

const raiz = document.getElementById('app');
if (!raiz) throw new Error('Falta el elemento #app');

// Solo en desarrollo: ?patente=AB1234 prueba otra patente sin tocar lo guardado.
const patenteDePrueba = import.meta.env.DEV ? new URLSearchParams(location.search).get('patente') : null;
const almacen = crearAlmacen(patenteDePrueba ? null : almacenamientoDelNavegador(), paquete.id);
const url = import.meta.env.PROD ? `${location.origin}${location.pathname}` : undefined;

/** Puzzle de hoy: el guardado si ya se abrió hoy (no cambia aunque cambie el banco), o uno nuevo. */
function prepararDia(hoy: string): { puzzle: Puzzle; estado: EstadoGuardado } {
  let estado = almacen.leer();
  if (patenteDePrueba) {
    try {
      const puzzle = puzzleDePrueba(paquete, patenteDePrueba);
      return { puzzle, estado: asegurarDia(estado, puzzle).estado };
    } catch (error) {
      console.warn(error);
    }
  }
  const nuevo = puzzleDelDia(hoy, paquete);
  const asegurado = asegurarDia(estado, nuevo);
  let puzzle = puzzleDesdeDia(asegurado.dia, paquete);
  estado = asegurado.estado;
  if (!puzzle) {
    // El formato guardado ya no existe: se reemplaza la foto conservando la frase.
    const frase = asegurado.dia.frase;
    const { [hoy]: _descartado, ...resto } = estado.dias;
    estado = guardarFrase(asegurarDia({ ...estado, dias: resto }, nuevo).estado, hoy, frase, Date.now());
    puzzle = nuevo;
  }
  almacen.guardar(estado);
  return { puzzle, estado };
}

const formatoFecha = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
function subtitulo(puzzle: Puzzle): string {
  const [a, m, d] = puzzle.fecha.split('-').map(Number);
  const fecha = formatoFecha.format(new Date(a ?? 2000, (m ?? 1) - 1, d ?? 1));
  return `${fecha.charAt(0).toUpperCase()}${fecha.slice(1)} · formato ${puzzle.formato.nombre.toLowerCase()}`;
}

let hoy = '';
let temporizador: ReturnType<typeof setTimeout> | undefined;

function iniciar(): void {
  hoy = fechaLocal();
  const { puzzle, estado } = prepararDia(hoy);
  aplicarTema(estado.preferencias.tema);

  montarApp({
    raiz: raiz as HTMLElement,
    puzzle,
    paquete,
    subtitulo: patenteDePrueba ? 'Patente de prueba (desarrollo)' : subtitulo(puzzle),
    fraseInicial: estado.dias[puzzle.fecha]?.frase ?? '',
    preferencias: estado.preferencias,
    persistente: almacen.persistente,
    url,
    alCambiarFrase: (frase) => almacen.guardar(guardarFrase(almacen.leer(), puzzle.fecha, frase, Date.now())),
    alCambiarPreferencias: (cambios) => almacen.guardar(cambiarPreferencias(almacen.leer(), cambios)),
    racha: () => calcularRacha(almacen.leer(), hoy),
    historial: () => historial(almacen.leer()),
  });

  clearTimeout(temporizador);
  temporizador = setTimeout(revisarCambioDeDia, msHastaMedianoche() + 1000);
}

/** A medianoche (o al volver a la pestaña al día siguiente) se carga el puzzle nuevo. */
function revisarCambioDeDia(): void {
  if (fechaLocal() !== hoy) iniciar();
  else {
    clearTimeout(temporizador);
    temporizador = setTimeout(revisarCambioDeDia, msHastaMedianoche() + 1000);
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) revisarCambioDeDia();
});

iniciar();
