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
import { crearEnlace, leerFragmento, puzzleDeEnlace } from './compartir/enlace';
import { fechaLocal, msHastaMedianoche } from './core/fecha';
import { puzzleDelDia } from './core/puzzle';
import type { Puzzle } from './core/tipos';
import { elegirPaquete } from './paises';
import { aplicarTema, montarApp } from './ui/app';
import { montarCompartida } from './ui/compartida';
import { puzzleDePrueba } from './ui/prueba';

const raiz = document.getElementById('app');
if (!raiz) throw new Error('Falta el elemento #app');

const paquete = elegirPaquete(import.meta.env.VITE_PAIS);

// Solo en desarrollo: ?patente=AB1234 prueba otra patente sin tocar lo guardado.
const patenteDePrueba = import.meta.env.DEV ? new URLSearchParams(location.search).get('patente') : null;
const almacen = crearAlmacen(patenteDePrueba ? null : almacenamientoDelNavegador(), paquete.id);
const baseEnlace = () => `${location.origin}${location.pathname}`;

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

const formatoFecha = new Intl.DateTimeFormat(paquete.idioma, { weekday: 'long', day: 'numeric', month: 'long' });
function fechaLarga(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  const texto = formatoFecha.format(new Date(a ?? 2000, (m ?? 1) - 1, d ?? 1));
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;
}

const quitarFragmento = () => history.replaceState(null, '', `${location.pathname}${location.search}`);

let hoy = '';
let temporizador: ReturnType<typeof setTimeout> | undefined;

function iniciar(): void {
  hoy = fechaLocal();
  clearTimeout(temporizador);
  const preferencias = almacen.leer().preferencias;

  // ¿Llegó una frase por enlace? Se muestra sin guardarla.
  let aviso: string | undefined;
  if (location.hash.startsWith('#f=')) {
    const compartida = leerFragmento(location.hash);
    const puzzle = compartida ? puzzleDeEnlace(compartida, paquete) : null;
    if (compartida && puzzle) {
      aplicarTema(preferencias.tema);
      montarCompartida({
        raiz: raiz as HTMLElement,
        puzzle,
        paquete,
        frase: compartida.frase,
        modo: preferencias.modo,
        subtitulo: `Frase compartida · ${fechaLarga(puzzle.fecha)}`,
        alJugar: () => {
          quitarFragmento();
          iniciar();
        },
      });
      return;
    }
    quitarFragmento();
    aviso = 'No se pudo leer el enlace que abriste. Aquí tienes la patente de hoy.';
  }

  const { puzzle, estado } = prepararDia(hoy);
  aplicarTema(estado.preferencias.tema);

  montarApp({
    raiz: raiz as HTMLElement,
    puzzle,
    paquete,
    subtitulo: patenteDePrueba
      ? 'Patente de prueba (desarrollo)'
      : `${fechaLarga(puzzle.fecha)} · formato ${puzzle.formato.nombre.toLowerCase()}`,
    fraseInicial: estado.dias[puzzle.fecha]?.frase ?? '',
    preferencias: estado.preferencias,
    persistente: almacen.persistente,
    aviso,
    enlace: (frase) =>
      crearEnlace(baseEnlace(), { pais: paquete.id, fecha: puzzle.fecha, patente: puzzle.patente.texto, consignaId: puzzle.consigna.id, frase }),
    alCambiarFrase: (frase) => almacen.guardar(guardarFrase(almacen.leer(), puzzle.fecha, frase, Date.now())),
    alCambiarPreferencias: (cambios) => almacen.guardar(cambiarPreferencias(almacen.leer(), cambios)),
    racha: () => calcularRacha(almacen.leer(), hoy),
    historial: () => historial(almacen.leer()),
  });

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
// Pegar otro enlace en la misma pestaña cambia solo el #: se vuelve a armar la vista.
window.addEventListener('hashchange', iniciar);

iniciar();
