// HU-S4-04 · Carga y volumen: endpoints de lectura usados por el dashboard.
// Requiere preparar 50 000 ventas y 5 000 productos en una BD efímera de pruebas.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, cabeceras } from './comun.js';

export const options = {
  vus: 10,
  duration: '2m',
  thresholds: {
    'http_req_duration{endpoint:ventas}': ['p(95)<1500'],
    'http_req_duration{endpoint:productos}': ['p(95)<1500'],
    'http_req_duration{endpoint:compras}': ['p(95)<1500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const respuestas = http.batch([
    ['GET', `${BASE_URL}/api/ventas/dashboard`, null, { ...cabeceras(), tags: { endpoint: 'ventas' } }],
    ['GET', `${BASE_URL}/api/productos`, null, { ...cabeceras(), tags: { endpoint: 'productos' } }],
    ['GET', `${BASE_URL}/api/compras`, null, { ...cabeceras(), tags: { endpoint: 'compras' } }],
  ]);

  check(respuestas[0], {
    'resumen de ventas responde HTTP 200': (r) => r.status === 200,
    'resumen contiene ventasHoy numérico': (r) => { try { return typeof r.json('ventasHoy') === 'number'; } catch (_) { return false; } },
    'resumen contiene siete días': (r) => { try { return Array.isArray(r.json('ventasUltimos7Dias')) && r.json('ventasUltimos7Dias').length === 7; } catch (_) { return false; } },
  });
  check(respuestas[1], {
    'productos responde HTTP 200': (r) => r.status === 200,
    'productos devuelve una lista JSON': (r) => { try { return Array.isArray(r.json()); } catch (_) { return false; } },
  });
  check(respuestas[2], {
    'compras responde HTTP 200': (r) => r.status === 200,
    'compras devuelve una lista JSON': (r) => { try { return Array.isArray(r.json()); } catch (_) { return false; } },
  });

  sleep(2);
}
