/** Pantalla principal: placa, comodín, consigna, entrada con casillas, compartir, historial y ajustes. */

import type { DiaGuardado, Preferencias, Tema } from '../almacenamiento/estado';
import { compartirImagen, generarImagen } from '../compartir/imagen';
import { compartirTexto, copiarTexto, puedeCompartir } from '../compartir/portapapeles';
import { formatearFechaCorta, textoParaCompartir } from '../compartir/texto';
import { formatearPatente } from '../core/patente';
import type { Modo, PaquetePais, Puzzle } from '../core/tipos';
import { validarFrase } from '../core/validador';
import { crearComoJugar } from './comoJugar';
import { el } from './dom';
import { crearPlaca } from './placa';
import { construirVista, LIMITE_CARACTERES, type Casilla, type FichaComodin } from './vista';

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
  /** Enlace con la frase codificada, que se agrega al texto compartido. */
  enlace?: (frase: string) => string;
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

const DESCRIPCION_CASILLA: Record<Casilla['estado'], string> = {
  cumple: 'cumple',
  siguiente: 'va ahora',
  vacia: 'falta',
  libre: '',
};

export function aplicarTema(tema: Tema): void {
  if (tema === 'sistema') delete document.documentElement.dataset['tema'];
  else document.documentElement.dataset['tema'] = tema;
}

function crearCasilla(c: Casilla): HTMLLIElement {
  const icono = c.estado === 'cumple' ? '✓' : c.estado === 'siguiente' ? '→' : '';
  return el(
    'li',
    { class: `casilla ${c.estado}` },
    el('span', { class: 'casilla-letra' }, c.letra),
    el('span', { class: 'casilla-palabra' }, c.palabra ?? (c.estado === 'siguiente' ? 'sigue' : '—')),
    icono ? el('span', { class: 'casilla-icono', 'aria-hidden': 'true' }, icono) : null,
    el('span', { class: 'sr' }, `: ${DESCRIPCION_CASILLA[c.estado]}`),
  );
}

function crearFicha(f: FichaComodin): HTMLLIElement {
  return el(
    'li',
    { class: f.usada ? 'ficha usada' : 'ficha' },
    el('span', { class: 'sr' }, 'Comodín '),
    el('span', { class: 'ficha-letra' }, f.letra),
    el('span', { 'aria-hidden': 'true' }, '★'),
    f.usada ? el('span', { class: 'ficha-palabra' }, f.palabra ?? '') : el('span', { class: 'sr' }, ', sin usar'),
  );
}

function textoAyudaComodin(comodines: readonly string[]): string {
  if (comodines.length === 1) return `Opcional: una palabra extra que empiece con ${comodines[0]}, en cualquier parte de la frase.`;
  return `Opcional: hasta ${comodines.length} palabras extra, una con cada letra (${comodines.join(' y ')}), en cualquier parte.`;
}

function textoRacha(dias: number): string {
  if (dias === 0) return '';
  return dias === 1 ? 'Racha: 1 día jugado' : `Racha: ${dias} días seguidos`;
}

export function montarApp(op: OpcionesApp): void {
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
  const racha = el('p', { class: 'racha' });

  // --- Patente, comodín y consigna ---
  const patenteFormateada = formatearPatente(puzzle.patente.texto, puzzle.formato.mostrar);
  const placa = crearPlaca(puzzle.patente.texto, puzzle.formato.mostrar);
  const fichas = el('ul', { class: 'fichas', 'aria-label': 'Fichas de comodín' });
  const comodin = el('section', { class: 'comodin', 'aria-label': 'Comodín' });
  if (puzzle.comodines.length > 0) {
    comodin.append(
      el('p', { class: 'comodin-titulo', 'aria-hidden': 'true' }, 'Comodín'),
      fichas,
      el('p', { class: 'comodin-ayuda' }, textoAyudaComodin(puzzle.comodines)),
    );
  } else {
    comodin.append(el('p', { class: 'comodin-ayuda' }, 'Hoy no hay comodín.'));
  }

  const consigna = el(
    'p',
    { class: 'consigna' },
    el('span', { class: 'consigna-etiqueta' }, 'Consigna'),
    el('span', { class: 'consigna-texto' }, puzzle.consigna.texto),
  );

  // --- Entrada ---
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
  const casillas = el('ol', { class: 'casillas', 'aria-label': 'Tus palabras, letra por letra' });
  const sobrantes = el('p', { class: 'sobrantes' });
  const estado = el('p', { id: 'estado', class: 'estado', role: 'status' });

  const entrada = el('section', { class: 'entrada' }, el('label', { for: 'frase' }, 'Tu frase'), campo, contador, casillas, sobrantes, estado);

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

  const datosCompartir = () => ({
    juego: JUEGO,
    fecha: puzzle.fecha,
    patente: patenteFormateada,
    comodines: puzzle.comodines,
    consigna: puzzle.consigna.texto,
    frase: campo.value,
  });
  const avisar = (texto: string) => {
    avisoCompartir.textContent = texto;
  };

  botonCopiar.addEventListener('click', async () => {
    const ok = await copiarTexto(textoParaCompartir({ ...datosCompartir(), url: op.enlace?.(campo.value) }));
    avisar(ok ? 'Copiado. Pégalo en tu grupo.' : 'No se pudo copiar: selecciona y copia la frase a mano.');
  });
  botonCompartir?.addEventListener('click', async () => {
    const r = await compartirTexto(textoParaCompartir({ ...datosCompartir(), url: op.enlace?.(campo.value) }));
    avisar(r === 'error' ? 'No se pudo abrir el menú de compartir. Usa «Copiar texto».' : '');
  });
  botonImagen.addEventListener('click', async () => {
    botonImagen.disabled = true;
    avisar('Creando imagen…');
    try {
      const blob = await generarImagen({ ...datosCompartir(), pie: 'Patente ficticia · lo decide tu grupo' });
      const r = await compartirImagen(blob, `${JUEGO.toLowerCase()}-${puzzle.fecha}.png`);
      avisar(r === 'descargada' ? 'Imagen descargada. Adjúntala en tu chat.' : r === 'compartida' ? '' : 'Cancelado.');
    } catch {
      avisar('No se pudo crear la imagen en este navegador. Usa «Copiar texto».');
    } finally {
      botonImagen.disabled = campo.value.trim() === '';
    }
  });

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
      cabecera,
      el('p', { class: 'subtitulo' }, op.subtitulo),
      op.aviso ? el('p', { class: 'estado', 'data-tono': 'aviso', role: 'status' }, op.aviso) : null,
      racha,
      placa,
      comodin,
      consigna,
      entrada,
      compartir,
      historialSeccion,
      ajustes,
      pie,
    ),
    comoJugar.dialogo,
  );

  // --- Comportamiento ---
  function actualizar(): void {
    const texto = campo.value;
    const resultado = validarFrase(texto, {
      letras: puzzle.patente.letras,
      comodines: puzzle.comodines,
      modo,
      equivalencias: paquete.equivalencias,
    });
    const vista = construirVista(texto, resultado, { letras: puzzle.patente.letras, comodines: puzzle.comodines, modo });

    casillas.replaceChildren(...vista.casillas.map(crearCasilla));
    fichas.replaceChildren(...vista.comodines.map(crearFicha));
    sobrantes.textContent = !resultado.valida && vista.sobrantes.length > 0 ? `No calzan: ${vista.sobrantes.join(', ')}` : '';
    if (estado.textContent !== vista.mensaje) estado.textContent = vista.mensaje;
    estado.dataset['tono'] = vista.tono;
    contador.textContent = `${vista.caracteres}/${vista.limite}`;
    contador.classList.toggle('cerca', vista.caracteres >= vista.limite - 10);

    const vacia = texto.trim() === '';
    for (const b of botonesCompartir) b.disabled = vacia;
    racha.textContent = textoRacha(op.racha());
  }

  campo.addEventListener('input', () => {
    // La frase es una sola línea: los saltos pegados se vuelven espacios.
    if (/[\r\n]/.test(campo.value)) {
      const cursor = campo.selectionStart;
      campo.value = campo.value.replace(/\r\n?|\n/g, ' ');
      campo.setSelectionRange(cursor, cursor);
    }
    avisar('');
    op.alCambiarFrase(campo.value);
    actualizar();
  });
  campo.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter' && !evento.isComposing) evento.preventDefault();
  });

  actualizar();
  pintarHistorial();
  if (!op.preferencias.vioAyuda) comoJugar.abrir();
}
