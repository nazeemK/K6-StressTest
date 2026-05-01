/**
 * One-off debug: log HTTP status (and redirect Location) for each stress-test URL.
 * Run: k6 run debug.js  (uses BASE_URL from env)
 */
import http from 'k6/http';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const AUTH_USER = __ENV.AUTH_USER || '';
const AUTH_PASS = __ENV.AUTH_PASS || '';
const REQUEST_OPTS = (AUTH_USER && AUTH_PASS)
  ? { auth: 'basic', user: AUTH_USER, pass: AUTH_PASS }
  : {};

const PATHS = ['/', '/products', '/microwave', '/washing-machine-dryer', '/tv', '/dehumidifier', '/built-in-appliance', '/menu-aircon'];

export const options = { vus: 1, iterations: 1 };

export default function () {
  console.log(`BASE_URL=${BASE_URL}`);
  console.log(`Auth: ${AUTH_USER ? 'Basic (user set)' : 'none'}`);
  for (const path of PATHS) {
    const url = `${BASE_URL}${path}`;
    const res = http.get(url, REQUEST_OPTS);
    const loc = res.headers['Location'];
    console.log(`${path || '/'} → ${res.status}${loc ? ` (redirect: ${loc})` : ''}`);
  }
}
