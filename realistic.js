/**
 * Realistic traffic simulation - mix of cached and uncached requests.
 * Simulates: browsing, product views, some cache misses.
 * Run: .\run.ps1 realistic.js
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const AUTH_USER = __ENV.AUTH_USER || '';
const AUTH_PASS = __ENV.AUTH_PASS || '';
const REQUEST_OPTS = (AUTH_USER && AUTH_PASS)
  ? { auth: 'basic', user: AUTH_USER, pass: AUTH_PASS }
  : {};

// Category pages (cached)
const CATEGORIES = [
  '/microwave',
  '/washing-machine-dryer',
  '/tv',
  '/dehumidifier',
  '/built-in-appliance',
  '/menu-aircon',
];

// Real product pages
const PRODUCTS = [
  '/microwave/lg-30l-microwave-only',
  '/tv/4k-uhd/lg-50-uhd-ai-4k-smart-tv',
  '/refrigerator-freezer/top-mount-461l-net-capacity-refrigerator',
  '/washing-machine-dryer/top-loader/lg-13kg-top-loader-washer-2',
];

export const options = {
  scenarios: {
    // Simulate promo campaign peak - stay under crash threshold
    promo_peak: {
      executor: 'ramping-vus',
      startVUs: 20,
      stages: [
        { duration: '30s', target: 100 },
        { duration: '1m', target: 300 },
        { duration: '2m', target: 500 },  // peak load (safe)
        { duration: '1m', target: 300 },
        { duration: '30s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<5000'],
    http_req_failed: ['rate<0.05'],
  },
};

export default function () {
  const rand = Math.random();
  let url;
  let pageType;

  if (rand < 0.25) {
    // 25% - Home page
    url = `${BASE_URL}/`;
    pageType = 'home';
  } else if (rand < 0.55) {
    // 30% - Category pages
    const cat = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    url = `${BASE_URL}${cat}`;
    pageType = 'category';
  } else {
    // 45% - Product pages (most common in e-commerce)
    const prod = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
    url = `${BASE_URL}${prod}`;
    pageType = 'product';
  }

  const res = http.get(url, { 
    ...REQUEST_OPTS, 
    tags: { page: pageType } 
  });
  
  check(res, { 'status 2xx': (r) => r.status >= 200 && r.status < 400 });

  // Simulate user reading page (longer for products)
  sleep(pageType === 'product' ? 5 + Math.random() * 5 : 2 + Math.random() * 3);
}
