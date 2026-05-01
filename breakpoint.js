/**
 * Breakpoint test - ramps up VUs until server breaks.
 * Finds maximum concurrent user capacity.
 * Run: .\run.ps1 breakpoint.js
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const AUTH_USER = __ENV.AUTH_USER || '';
const AUTH_PASS = __ENV.AUTH_PASS || '';
const REQUEST_OPTS = (AUTH_USER && AUTH_PASS)
  ? { auth: 'basic', user: AUTH_USER, pass: AUTH_PASS }
  : {};

const CATEGORIES = [
  '/',
  '/microwave',
  '/washing-machine-dryer',
  '/tv',
  '/dehumidifier',
  '/built-in-appliance',
  '/menu-aircon',
];

const PRODUCTS = [
  '/microwave/lg-30l-microwave-only',
  '/tv/4k-uhd/lg-50-uhd-ai-4k-smart-tv',
  '/refrigerator-freezer/top-mount-461l-net-capacity-refrigerator',
  '/washing-machine-dryer/top-loader/lg-13kg-top-loader-washer-2',
];

export const options = {
  scenarios: {
    breakpoint: {
      executor: 'ramping-vus',
      startVUs: 10,
      stages: [
        { duration: '20s', target: 500 },
        { duration: '20s', target: 1000 },
        { duration: '20s', target: 1500 },
        { duration: '20s', target: 2000 },
        { duration: '20s', target: 2500 },
        { duration: '20s', target: 3000 },
        { duration: '20s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.10'],           // abort if >10% failures
    http_req_duration: ['p(95)<5000'],        // abort if p95 >5s
  },
  // Stop test early if thresholds are breached
  abortOnFail: true,
};

export default function () {
  const rand = Math.random();
  let url;

  if (rand < 0.30) {
    // 30% - Categories
    const cat = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    url = `${BASE_URL}${cat}`;
  } else {
    // 70% - Products (most traffic in e-commerce)
    const prod = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
    url = `${BASE_URL}${prod}`;
  }

  const res = http.get(url, REQUEST_OPTS);
  check(res, { 'status 2xx': (r) => r.status >= 200 && r.status < 400 });

  sleep(0.5 + Math.random() * 0.5);
}
