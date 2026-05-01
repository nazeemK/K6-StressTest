/**
 * WooNuxt smoke test. Run: k6 run smoke.js  (or .\run.ps1 smoke.js)
 */
import http from 'k6/http';
import { check, group } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  vus: 3,
  duration: '10s',
  thresholds: {
    http_req_failed: ['rate<0.1'],
  },
};

export default function () {
  group('home', function () {
    const res = http.get(BASE_URL + '/');
    check(res, { 'home 2xx': (r) => r.status >= 200 && r.status < 400 });
  });
  group('category', function () {
    const res = http.get(BASE_URL + '/microwave');
    check(res, { 'category 2xx': (r) => r.status >= 200 && r.status < 400 });
  });
}
