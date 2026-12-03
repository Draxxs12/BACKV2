// HU-S4-07 · Resistencia (soak): tasa de ventas estable durante 8 h.
// RATE es obligatorio: debe equivaler al 40 % de las iteraciones/segundo máximas medidas en estrés.
const rate = Number(__ENV.RATE);
const rateConfigurada = Number.isFinite(rate) && rate > 0 ? rate : 1;

import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL, cabeceras, ventaDeUnaUnidad } from './comun.js';

export const options = {
  scenarios: {
    resistencia: {
      executor: 'constant-arrival-rate',
      rate: rateConfigurada,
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

export function setup() {
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Define RATE como el 40 % de las iteraciones/s máximas observadas en estrés.');
  }
}
