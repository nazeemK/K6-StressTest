/**
 * WooNuxt stress test. Routes: home + popular category pages only.
 * Categories: microwave, washing-machine-dryer, tv, dehumidifier, built-in-appliance, menu-aircon.
 * Run: k6 run stress.js  (set BASE_URL first, or use: .\run.ps1 stress.js)
 */
import http from 'k6/http';
import { check, sleep, group } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const AUTH_USER = __ENV.AUTH_USER || '';
const AUTH_PASS = __ENV.AUTH_PASS || '';
const REQUEST_OPTS = (AUTH_USER && AUTH_PASS)
  ? { auth: 'basic', user: AUTH_USER, pass: AUTH_PASS }
  : {};

const POPULAR_PATHS = [
  '/microwave',
  '/washing-machine-dryer',
  '/tv',
  '/dehumidifier',
  '/built-in-appliance',
  '/menu-aircon',
];

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 10 },
    { duration: '30s', target: 30 },
    { duration: '1m', target: 30 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    'http_req_duration{name:home}': ['p(95)<2000'],
    'http_req_duration{name:popular}': ['p(95)<2500'],
    http_req_failed: ['rate<0.05'],
  },
};

function pickRoute() {
  const r = Math.random();
  // 70% category pages (most visited), 30% home
  if (r < 0.70) {
    const path = POPULAR_PATHS[Math.floor(Math.random() * POPULAR_PATHS.length)];
    return { type: 'popular', path };
  }
  return { type: 'home', path: '/' };
}

export default function () {
  const { type, path } = pickRoute();
  const url = `${BASE_URL}${path}`;

  group(type, function () {
    const res = http.get(url, { ...REQUEST_OPTS, tags: { name: type } });
    check(res, { [`${type} status 2xx`]: (r) => r.status >= 200 && r.status < 400 });
  });

  sleep(0.5 + Math.random() * 0.5);
}
