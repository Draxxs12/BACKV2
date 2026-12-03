// HU-S4-02 · Pico: línea base, subida rápida a 100 VUs, meseta, retorno y recuperación.
import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL, cabeceras, ventaDeUnaUnidad } from './comun.js';

export const options = {
  stages: [
    { duration: '30s', target: 5 },
    { duration: '10s', target: 100 },
    { duration: '2m', target: 100 },
    { duration: '10s', target: 5 },
    { duration: '60s', target: 5 },
  ],
  thresholds: {
    'http_req_duration{endpoint:venta}': ['p(95)<2000'],
    'http_req_failed': ['rate<0.02'],
    checks: ['rate>0.98'],
  },
};

export default function () {
  const r = http.post(
    `${BASE_URL}/api/ventas`,
    ventaDeUnaUnidad(),
    { ...cabeceras(), tags: { endpoint: 'venta' } },
  );
  check(r, {
    'venta responde HTTP 200': (x) => x.status === 200,
  });
}
