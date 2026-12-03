// Estrés: incrementa la carga hasta el punto de quiebre y mide una fase explícita de recuperación.
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';
import { BASE_URL, cabeceras, ventaDeUnaUnidad } from './comun.js';

const DURACION_TOTAL_SEG = 13 * 60;
const INICIO_RECUPERACION = 10 * 60;

export const options = {
  stages: [
    { duration: '2m', target: 25 },
    { duration: '2m', target: 50 },
    { duration: '2m', target: 100 },
    { duration: '2m', target: 150 },
    { duration: '2m', target: 200 },
    { duration: '3m', target: 5 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.10'],
    checks: ['rate>0.90'],
    'http_req_duration{phase:recovery}': ['p(95)<2000'],
  },
};

export default function () {
  const elapsed = exec.instance.currentTestRunDuration / 1000;
  const phase = elapsed >= INICIO_RECUPERACION && elapsed <= DURACION_TOTAL_SEG
    ? 'recovery'
    : 'load';

  const r = http.post(
    `${BASE_URL}/api/ventas`,
    ventaDeUnaUnidad(),
    { ...cabeceras(), tags: { phase } },
  );

  check(r, {
    'venta responde HTTP 200': (x) => x.status === 200,
    'venta no devuelve 5xx': (x) => x.status < 500,
  });
}
