import './styles.css';
import { paqueteChile } from './paises/cl';
import { montarApp } from './ui/app';
import { puzzleDePrueba } from './ui/prueba';

const raiz = document.getElementById('app');
if (!raiz) throw new Error('Falta el elemento #app');

// Fase 3: patente de prueba. ?patente=AB1234 permite probar otros formatos.
const pedida = new URLSearchParams(location.search).get('patente');
let puzzle = puzzleDePrueba(paqueteChile);
if (pedida) {
  try {
    puzzle = puzzleDePrueba(paqueteChile, pedida);
  } catch (error) {
    console.warn(error);
  }
}

montarApp({ raiz, puzzle, paquete: paqueteChile, subtitulo: 'Patente de prueba' });
