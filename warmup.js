/**
 * Cache warmup script - hits each page once to populate cache before stress test.
 * Run: .\run.ps1 warmup.js
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const AUTH_USER = __ENV.AUTH_USER || '';
const AUTH_PASS = __ENV.AUTH_PASS || '';
const REQUEST_OPTS = (AUTH_USER && AUTH_PASS)
  ? { auth: 'basic', user: AUTH_USER, pass: AUTH_PASS }
  : {};

const ALL_PATHS = [
  '/',
  '/microwave',
  '/washing-machine-dryer',
  '/tv',
  '/dehumidifier',
  '/built-in-appliance',
  '/menu-aircon',
  '/microwave/lg-30l-microwave-only',
  '/tv/4k-uhd/lg-50-uhd-ai-4k-smart-tv',
  '/refrigerator-freezer/top-mount-461l-net-capacity-refrigerator',
  '/washing-machine-dryer/top-loader/lg-13kg-top-loader-washer-2',
];

export const options = {
  vus: 1,
  iterations: 1,
};

export default function () {
  console.log('🔥 Warming up cache...');
  
  for (const path of ALL_PATHS) {
    const url = `${BASE_URL}${path}`;
    console.log(`  → ${path}`);
    const res = http.get(url, REQUEST_OPTS);
    check(res, { [`${path} ok`]: (r) => r.status >= 200 && r.status < 400 });
    sleep(2); // give server time to cache
  }
  
  console.log('✅ Warmup complete! Now run: .\\run.ps1 stress.js');
}
