// HU-S4-05 · Carga y volumen: búsqueda por nombre con 50 usuarios y dataset preparado de 20 000 productos.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, cabeceras } from './comun.js';

export const options = {
  vus: 50,
  duration: '2m',
  thresholds: {
    'http_req_duration{endpoint:buscar}': ['p(95)<500'],
    'http_req_failed': ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

const TEXTOS = ['mar', 'tal', 'cem', 'cla', 'pin', 'tub'];

export default function () {
  const texto = TEXTOS[Math.floor(Math.random() * TEXTOS.length)];
  const url = `${BASE_URL}/api/productos/buscar?nombre=${encodeURIComponent(texto)}`;
  const r = http.get(url, { ...cabeceras(), tags: { endpoint: 'buscar' } });

  check(r, {
    'buscar responde HTTP 200': (x) => x.status === 200,
    'buscar devuelve una lista JSON': (x) => {
      try { return Array.isArray(x.json()); }
      catch (_) { return false; }
    },
  });
  sleep(0.5);
}
