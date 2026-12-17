/**
 * Pantalla principal. La escena va arriba: cartel con la consigna, calcomanía donde se escribe la
 * frase y auto con la patente. Debajo, historial y ajustes.
 */

import type { DiaGuardado, Preferencias, Tema } from '../almacenamiento/estado';
import type { DatosImagen } from '../compartir/dibujo';
import { compartirImagen, generarImagen } from '../compartir/imagen';
import { compartirTexto, copiarTexto, puedeCompartir } from '../compartir/portapapeles';
import { formatearFechaCorta, textoParaCompartir } from '../compartir/texto';
import { formatearPatente } from '../core/patente';
import { calcularPuntaje, type Puntaje } from '../core/puntaje';
import type { Modo, PaquetePais, Puzzle } from '../core/tipos';
import { validarFrase } from '../core/validador';
import { crearComoJugar } from './comoJugar';
import { el } from './dom';
import { crearAuto, crearCartel } from './escena';
import { insertarLetra } from './insertar';
import { crearPlaca } from './placa';
import { vigilarTeclado } from './teclado';
import { crearTip, textoLectura, tocaTip } from './tip';
import { construirVista, frasePausada, LIMITE_CARACTERES } from './vista';

const JUEGO = 'Patentazo';

export interface OpcionesApp {
  raiz: HTMLElement;
  puzzle: Puzzle;
  paquete: PaquetePais;
  /** Texto bajo el título, p. ej. la fecha. */
  subtitulo: string;
  fraseInicial: string;
  preferencias: Preferencias;
  /** false si el navegador no deja guardar (se avisa al jugador). */
  persistente: boolean;
  /** Link del juego, que se agrega al texto compartido. */
  url: string;
  /** Aviso arriba de la patente (p. ej. un enlace que no se pudo leer). */
  aviso?: string;
  alCambiarFrase: (frase: string) => void;
  alCambiarPreferencias: (cambios: Partial<Preferencias>) => void;
  racha: () => number;
  historial: () => DiaGuardado[];
}

const TEMAS: Tema[] = ['sistema', 'claro', 'oscuro'];
const NOMBRE_TEMA: Record<Tema, string> = { sistema: 'Tema: el del sistema', claro: 'Tema: claro', oscuro: 'Tema: oscuro' };
const ICONO_TEMA: Record<Tema, string> = { sistema: '◐', claro: '☀', oscuro: '☾' };

const modos = (paquete: PaquetePais): { valor: Modo; nombre: string; ayuda: string }[] => [
  {
    valor: 'flexible',
    nombre: 'Flexible',
    ayuda: paquete.ayudaEquivalencias ? `Acepta sonidos parecidos: ${paquete.ayudaEquivalencias}…` : 'Acepta sonidos parecidos.',
  },
  { valor: 'estricto', nombre: 'Estricta', ayuda: 'La palabra debe empezar exactamente con la letra.' },
  { valor: 'libre', nombre: 'Sin validación', ayuda: 'No revisa nada: tu grupo decide.' },
];

export function aplicarTema(tema: Tema): void {
  if (tema === 'sistema') delete document.documentElement.dataset['tema'];
  else document.documentElement.dataset['tema'] = tema;
}

function textoRacha(dias: number): string {
  if (dias === 0) return '';
  return dias === 1 ? ' · racha: 1 día' : ` · racha: ${dias} días`;
}

/** Arma la pantalla. Devuelve la función que suelta lo que queda escuchando a la ventana. */
export function montarApp(op: OpcionesApp): () => void {
  const { raiz, puzzle, paquete } = op;
  let modo: Modo = op.preferencias.modo;
  let tema: Tema = op.preferencias.tema;
  aplicarTema(tema);

  // --- Cabecera ---
  const comoJugar = crearComoJugar(paquete);
  comoJugar.dialogo.addEventListener('close', () => op.alCambiarPreferencias({ vioAyuda: true }));
  const botonAyuda = el('button', { type: 'button', class: 'boton', 'aria-haspopup': 'dialog' }, 'Cómo jugar');
  botonAyuda.addEventListener('click', comoJugar.abrir);

  const botonTema = el('button', { type: 'button', class: 'boton boton-icono' });
  const pintarBotonTema = () => {
    botonTema.textContent = ICONO_TEMA[tema];
    botonTema.setAttribute('aria-label', `${NOMBRE_TEMA[tema]}. Cambiar tema`);
    botonTema.title = NOMBRE_TEMA[tema];
  };
  pintarBotonTema();
  botonTema.addEventListener('click', () => {
    tema = TEMAS[(TEMAS.indexOf(tema) + 1) % TEMAS.length] as Tema;
    aplicarTema(tema);
    pintarBotonTema();
    op.alCambiarPreferencias({ tema });
  });

  const cabecera = el('header', { class: 'cabecera' }, el('h1', {}, JUEGO), el('div', { class: 'cabecera-botones' }, botonAyuda, botonTema));
  const racha = el('span', {});

  // --- Patente ---
  const patenteFormateada = formatearPatente(puzzle.patente.texto, puzzle.formato.mostrar);
  const placa = crearPlaca({
    ...puzzle.patente,
    comodines: puzzle.comodines,
    mostrar: puzzle.formato.mostrar,
    alTocar: (letra, usada) => ponerComodin(letra, usada),
  });

  // --- Calcomanía donde se escribe la frase ---
  const campo = el('textarea', {
    id: 'frase',
    rows: '2',
    maxlength: String(LIMITE_CARACTERES),
    autocomplete: 'off',
    autocapitalize: 'sentences',
    spellcheck: 'true',
    enterkeyhint: 'done',
    placeholder: `Ej.: ${puzzle.patente.letras.join('… ')}…`,
    'aria-describedby': 'estado contador',
  });
  campo.value = op.fraseInicial.slice(0, LIMITE_CARACTERES);
  const contador = el('span', { id: 'contador', class: 'contador' });
  const calcomania = el(
    'div',
    { class: 'calcomania' },
    el('div', { class: 'calcomania-cabecera' }, el('label', { for: 'frase' }, 'Tu frase'), contador),
    campo,
  );

  // --- Resultado: ganar va aparte de los puntos ---
  const estado = el('p', { id: 'estado', class: 'estado', role: 'status' });
  const puntos = el('p', { class: 'puntos' });
  const resultadoSeccion = el('div', { class: 'resultado' }, estado, puntos);

  // --- Compartir ---
  const avisoCompartir = el('p', { class: 'aviso-compartir', role: 'status' });
  const botonCopiar = el('button', { type: 'button', class: 'boton boton-principal' }, 'Copiar texto');
  const botonImagen = el('button', { type: 'button', class: 'boton' }, 'Imagen');
  const botonCompartir = puedeCompartir() ? el('button', { type: 'button', class: 'boton' }, 'Compartir…') : null;
  const botonesCompartir = [botonCopiar, botonImagen, ...(botonCompartir ? [botonCompartir] : [])];
  const compartir = el(
    'section',
    { class: 'compartir', 'aria-label': 'Compartir' },
    el('div', { class: 'compartir-botones' }, ...botonesCompartir),
    avisoCompartir,
  );

  const comunes = () => ({ juego: JUEGO, fecha: puzzle.fecha, consigna: puzzle.consigna.texto, frase: campo.value });

  const textoActual = () => {
    const { total, medalla, alPieDeLaLetra } = puntajeActual();
    return textoParaCompartir({
      ...comunes(),
      patente: patenteFormateada,
      comodines: puzzle.comodines,
      puntaje: medalla && { total, medalla: `${medalla.icono} ${medalla.nombre}`, alPieDeLaLetra },
      url: op.url,
    });
  };

  const datosImagen = (): DatosImagen => {
    const reglas = reglasActuales();
    const { casillas, comodines } = construirVista(campo.value, validarFrase(campo.value, reglas), reglas);
    const { total, medalla, alPieDeLaLetra } = puntajeActual();
    return {
      ...comunes(),
      placa: {
        letras: puzzle.patente.letras,
        digitos: puzzle.patente.digitos,
        comodines: puzzle.comodines,
        mostrar: puzzle.formato.mostrar,
        letrasListas: casillas.map((c) => c.estado === 'cumple'),
        comodinesUsados: comodines.map((c) => c.usada),
      },
      puntaje: medalla && { total, medalla: medalla.nombre, alPieDeLaLetra },
    };
  };
  const avisar = (texto: string) => {
    avisoCompartir.textContent = texto;
  };

  // --- Tip antes de compartir ---
  let { logroAlPie, ultimoTip } = op.preferencias;
  const tip = crearTip(textoLectura(puzzle.patente.letras, puzzle.comodines), () => campo.focus());
  /** Comparte, pasando antes por el tip si corresponde. */
  const conTip = (compartirFrase: () => void) => () => {
    const { gano, alPieDeLaLetra } = puntajeActual();
    if (!tocaTip({ gano, alPieDeLaLetra, hayComodin: puzzle.comodines.length > 0, logroAlPie, ultimoTip, hoy: puzzle.fecha })) {
      compartirFrase();
      return;
    }
    ultimoTip = puzzle.fecha;
    op.alCambiarPreferencias({ ultimoTip });
    tip.abrir(compartirFrase);
  };

  botonCopiar.addEventListener('click', conTip(async () => {
    const ok = await copiarTexto(textoActual());
    avisar(ok ? 'Copiado. Pégalo en tu grupo.' : 'No se pudo copiar: selecciona y copia la frase a mano.');
  }));
  botonCompartir?.addEventListener('click', conTip(async () => {
    const r = await compartirTexto(textoActual());
    avisar(r === 'error' ? 'No se pudo abrir el menú de compartir. Usa «Copiar texto».' : '');
  }));
  botonImagen.addEventListener('click', conTip(async () => {
    botonImagen.disabled = true;
    avisar('Creando imagen…');
    try {
      const blob = await generarImagen(datosImagen());
      const r = await compartirImagen(blob, `${JUEGO.toLowerCase()}-${puzzle.fecha}.png`);
      avisar(r === 'descargada' ? 'Imagen descargada. Adjúntala en tu chat.' : r === 'compartida' ? '' : 'Cancelado.');
    } catch {
      avisar('No se pudo crear la imagen en este navegador. Usa «Copiar texto».');
    } finally {
      botonImagen.disabled = campo.value.trim() === '';
    }
  }));

  // --- Historial ---
  const listaHistorial = el('ol', { class: 'historial-lista' });
  const resumenHistorial = el('summary', {});
  const historialSeccion = el('details', { class: 'ajustes historial' }, resumenHistorial, listaHistorial);
  function pintarHistorial(): void {
    const dias = op.historial().filter((d) => d.fecha !== puzzle.fecha);
    resumenHistorial.textContent = `Tus frases anteriores (${dias.length})`;
    historialSeccion.hidden = dias.length === 0;
    listaHistorial.replaceChildren(
      ...dias.map((d) =>
        el(
          'li',
          {},
          el('span', { class: 'historial-meta' }, `${formatearFechaCorta(d.fecha)} · ${d.patente}`),
          el('span', { class: 'historial-consigna' }, d.consigna.texto),
          el('span', { class: 'historial-frase' }, `«${d.frase.trim()}»`),
        ),
      ),
    );
  }

  // --- Ajustes ---
  const grupo = el('fieldset', {}, el('legend', {}, 'Validación'));
  for (const m of modos(paquete)) {
    const radio = el('input', { type: 'radio', name: 'modo', value: m.valor, checked: m.valor === modo });
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      modo = m.valor;
      op.alCambiarPreferencias({ modo });
      actualizar();
    });
    grupo.append(el('label', { class: 'opcion' }, radio, el('span', {}, m.nombre), el('small', {}, m.ayuda)));
  }
  const ajustes = el('details', { class: 'ajustes' }, el('summary', {}, 'Ajustes'), grupo);

  const pie = el(
    'footer',
    { class: 'pie' },
    el('p', {}, 'Patente ficticia generada al azar; cualquier parecido con un vehículo real es casualidad.'),
    el(
      'p',
      {},
      op.persistente
        ? 'Tu frase se guarda solo en este dispositivo y no se envía a ningún servidor.'
        : 'Este navegador no deja guardar: tu frase se perderá al cerrar la página.',
    ),
  );

  raiz.replaceChildren(
    el(
      'main',
      { class: 'app' },
      el(
        'div',
        { class: 'escena' },
        cabecera,
        el('p', { class: 'subtitulo' }, op.subtitulo, racha),
        op.aviso ? el('p', { class: 'estado aviso-enlace', 'data-tono': 'aviso', role: 'status' }, op.aviso) : null,
        el('div', { class: 'letrero' }, crearCartel(puzzle.consigna.texto), calcomania),
        resultadoSeccion,
        crearAuto(placa.elemento),
        compartir,
      ),
      historialSeccion,
      ajustes,
      pie,
    ),
    comoJugar.dialogo,
    tip.dialogo,
  );

  // --- Comportamiento ---
  /** El campo crece con la frase; el tope lo pone la hoja de estilos. */
  function ajustarCampo(): void {
    campo.style.height = 'auto';
    campo.style.height = `${campo.scrollHeight}px`;
  }

  const reglasActuales = () => ({
    letras: puzzle.patente.letras,
    comodines: puzzle.comodines,
    modo,
    equivalencias: paquete.equivalencias,
  });

  function puntajeActual(): Puntaje {
    const reglas = reglasActuales();
    return calcularPuntaje(validarFrase(campo.value, reglas), reglas);
  }

  function actualizar(): void {
    const texto = campo.value;
    const reglas = reglasActuales();
    const resultado = validarFrase(texto, reglas);
    const escribiendo = document.activeElement === campo && !frasePausada(texto);
    const vista = construirVista(texto, resultado, { ...reglas, escribiendo });

    placa.pintar(vista.casillas, vista.comodines);
    const puntaje = calcularPuntaje(resultado, reglas);
    // Con la última palabra a medias el logro todavía puede ser casualidad: no se guarda.
    if (puntaje.alPieDeLaLetra && !escribiendo && !logroAlPie) {
      logroAlPie = true;
      op.alCambiarPreferencias({ logroAlPie });
    }
    puntos.hidden = !vista.gano;
    if (vista.gano && puntaje.medalla) {
      puntos.replaceChildren(
        el('strong', {}, `${puntaje.total} puntos · ${puntaje.medalla.icono} ${puntaje.medalla.nombre}`),
        puntaje.alPieDeLaLetra ? el('span', { class: 'puntos-logro' }, '🎯 Al pie de la letra') : '',
        el('small', {}, 'Los puntos miden esfuerzo, no gracia.'),
      );
    }
    if (estado.textContent !== vista.mensaje) estado.textContent = vista.mensaje;
    estado.dataset['tono'] = vista.tono;
    contador.textContent = `${vista.caracteres}/${vista.limite}`;
    contador.classList.toggle('cerca', vista.caracteres >= vista.limite - 10);

    const vacia = texto.trim() === '';
    for (const b of botonesCompartir) b.disabled = vacia;
    racha.textContent = textoRacha(op.racha());
  }

  /** Toque en la ficha dorada: pone su letra donde está el cursor. Si ya está usada, solo vuelve a la frase. */
  function ponerComodin(letra: string, usada: boolean): void {
    const puesto = usada ? null : insertarLetra(campo.value, campo.selectionStart, campo.selectionEnd, letra, LIMITE_CARACTERES);
    campo.focus();
    if (puesto) {
      campo.value = puesto.texto;
      campo.setSelectionRange(puesto.cursor, puesto.cursor);
      alEscribir();
    } else if (!usada) {
      estado.textContent = `No cabe otra palabra: acorta la frase para usar la ${letra}.`;
      estado.dataset['tono'] = 'aviso';
    }
  }

  function alEscribir(): void {
    // La frase es una sola línea: los saltos pegados se vuelven espacios.
    if (/[\r\n]/.test(campo.value)) {
      const cursor = campo.selectionStart;
      campo.value = campo.value.replace(/\r\n?|\n/g, ' ');
      campo.setSelectionRange(cursor, cursor);
    }
    avisar('');
    op.alCambiarFrase(campo.value);
    ajustarCampo();
    actualizar();
  }
  campo.addEventListener('input', alEscribir);
  campo.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Enter' || evento.isComposing) return;
    evento.preventDefault();
    campo.blur(); // «Listo»: cierra el teclado y muestra la escena completa.
  });
  // Al entrar o salir del campo, la última palabra pasa a estar en curso o terminada.
  campo.addEventListener('focus', actualizar);
  campo.addEventListener('blur', actualizar);

  actualizar();
  pintarHistorial();
  ajustarCampo();
  window.addEventListener('resize', ajustarCampo);
  // Al llegar la tipografía, la frase guardada puede ocupar otra cantidad de líneas.
  document.fonts?.addEventListener('loadingdone', ajustarCampo);
  const soltarTeclado = vigilarTeclado(campo);
  if (!op.preferencias.vioAyuda) comoJugar.abrir();

  return () => {
    window.removeEventListener('resize', ajustarCampo);
    document.fonts?.removeEventListener('loadingdone', ajustarCampo);
    soltarTeclado();
  };
}
