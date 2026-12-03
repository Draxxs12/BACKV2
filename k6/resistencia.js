// HU-S4-07 · Resistencia (soak): tasa de ventas estable durante 8 h.
 // RATE debe ser el 40 % de las iteraciones/segundo máximas medidas en estrés.
import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL, cabeceras, ventaDeUnaUnidad } from './comun.js';

export const options = {
  scenarios: {
    resistencia: {
      executor: 'constant-arrival-rate',
      rate: Number(__ENV.RATE || 10),
      timeUnit: '1s',
      duration: __ENV.DURACION || '8h',
      preAllocatedVUs: Number(__ENV.VUS || 20),
      maxVUs: Number(__ENV.MAX_VUS || 100),
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.005'],
    checks: ['rate>0.995'],
    http_req_duration: ['p(95)<' + (__ENV.P95_MS || 2000)],
  },
};

export default function () {
  const venta = http.post(
    `${BASE_URL}/api/ventas`,
    ventaDeUnaUnidad(),
    { ...cabeceras(), tags: { endpoint: 'venta' } },
  );
  check(venta, { 'venta responde HTTP 200': (r) => r.status === 200 });

  const productos = http.get(`${BASE_URL}/api/productos`, cabeceras());
  check(productos, { 'productos responde HTTP 200': (r) => r.status === 200 });
}
