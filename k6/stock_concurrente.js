// HU-S4-03 · 100 solicitudes concurrentes contra stock 50.
import http from 'k6/http';
import { Counter } from 'k6/metrics';
import { BASE_URL, cabeceras, ventaDeUnaUnidad } from './comun.js';

const ventasOk = new Counter('ventas_confirmadas');
const rechazos400 = new Counter('ventas_rechazadas_400');
const errores5xx = new Counter('errores_5xx');
const erroresInesperados = new Counter('errores_inesperados');

export const options = {
  scenarios: {
    simultaneas: { executor: 'shared-iterations', vus: 100, iterations: 100, maxDuration: '1m' },
  },
  thresholds: {
    ventas_confirmadas: ['count==50'],
    ventas_rechazadas_400: ['count==50'],
    errores_5xx: ['count==0'],
    errores_inesperados: ['count==0'],
  },
};

export default function () {
  const r = http.post(`${BASE_URL}/api/ventas`, ventaDeUnaUnidad(), cabeceras());

  if (r.status === 200) {
    ventasOk.add(1);
  } else if (r.status === 400) {
    rechazos400.add(1);
    console.error(`VENTA_RECHAZADA_400 body=${String(r.body).slice(0, 400)}`);
  } else if (r.status >= 500) {
    errores5xx.add(1);
    console.error(`VENTA_ERROR_5XX status=${r.status} body=${String(r.body).slice(0, 400)}`);
  } else {
    erroresInesperados.add(1);
    console.error(`VENTA_ERROR_INESPERADO status=${r.status} body=${String(r.body).slice(0, 400)}`);
  }
}
