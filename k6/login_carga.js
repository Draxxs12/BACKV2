// HU-S4-01 · 30 intentos de login por minuto con correo MFA simulado (perfil test).
import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from './comun.js';

export const options = {
  scenarios: {
    apertura_de_tienda: {
      executor: 'constant-arrival-rate',
      rate: 30,
      timeUnit: '1m',
      duration: '1m',
      preAllocatedVUs: 10,
      maxVUs: 30,
    },
  },
  thresholds: {
    'http_req_duration{endpoint:login}': ['p(95)<1000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  if (!__ENV.EMAIL || !__ENV.PASSWORD) {
    throw new Error('Define EMAIL y PASSWORD para el usuario de pruebas; no uses credenciales reales.');
  }

  const r = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: __ENV.EMAIL, password: __ENV.PASSWORD }),
    { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'login' } },
  );

  check(r, {
    'login responde HTTP 200': (x) => x.status === 200,
    'login devuelve challengeToken': (x) => {
      try { return typeof x.json('challengeToken') === 'string' && x.json('challengeToken').length > 0; }
      catch (_) { return false; }
    },
  });
}
