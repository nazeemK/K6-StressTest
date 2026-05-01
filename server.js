/**
 * Simple server: serves the UI and runs k6 on POST /run, streaming output.
 * Start: npm start   then open http://localhost:3456
 */
const http = require('http');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const PORT = process.env.PORT || 3456;
const ROOT = __dirname;

let currentK6Process = null;

/** On Windows, Node may not see k6 in PATH (e.g. when started from IDE). Resolve k6.exe from common install paths. */
function getK6Command() {
  if (process.platform !== 'win32') return 'k6';
  const candidates = [
    path.join(process.env['ProgramFiles'] || 'C:\\Program Files', 'k6', 'k6.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'k6', 'k6.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'k6', 'k6.exe'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return 'k6';
}

function serveFile(res, filePath, contentType) {
  const full = path.join(ROOT, filePath);
  if (!full.startsWith(ROOT) || !fs.existsSync(full)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  res.setHeader('Content-Type', contentType);
  fs.createReadStream(full).pipe(res);
}

function runK6(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end('Method not allowed');
    return;
  }
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    let baseUrl = '';
    let script = 'stress.js';
    let productSlugs = '';
    try {
      const data = JSON.parse(body || '{}');
      baseUrl = data.baseUrl || '';
      if (data.script === 'smoke') script = 'smoke.js';
      else if (data.script === 'warmup') script = 'warmup.js';
      else if (data.script === 'breakpoint') script = 'breakpoint.js';
      else if (data.script === 'realistic') script = 'realistic.js';
      else script = 'stress.js';
      productSlugs = data.productSlugs || '';
    } catch (_) {}

    if (!baseUrl.trim()) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'baseUrl is required' }));
      return;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.flushHeaders();

    const args = ['run', '-e', `BASE_URL=${baseUrl}`];
    if (productSlugs.trim()) args.push('-e', `PRODUCT_SLUGS=${productSlugs.trim()}`);
    args.push(script);

    const k6Cmd = getK6Command();
    const k6 = spawn(k6Cmd, args, {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    currentK6Process = k6;

    const write = (chunk) => {
      if (res.writableFinished) return;
      res.write(chunk);
    };

    k6.stdout.on('data', write);
    k6.stderr.on('data', write);
    k6.on('error', (err) => {
      write(`\nFailed to run k6: ${err.message}\n`);
      write('Install k6: winget install k6   or   choco install k6\n');
    });
    k6.on('close', (code) => {
      currentK6Process = null;
      write(`\n[Exit code: ${code}]\n`);
      res.end();
    });
  });
}

function stopK6(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end('Method not allowed');
    return;
  }
  if (currentK6Process) {
    currentK6Process.kill('SIGTERM');
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true, message: 'Test stopped' }));
  } else {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, message: 'No test running' }));
  }
}

const server = http.createServer((req, res) => {
  if (req.url === '/run' && req.method === 'POST') {
    runK6(req, res);
    return;
  }
  if (req.url === '/stop' && req.method === 'POST') {
    stopK6(req, res);
    return;
  }
  if (req.url === '/' || req.url === '/index.html') {
    serveFile(res, 'public/index.html', 'text/html');
    return;
  }
  res.statusCode = 404;
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`K6 Stress UI: http://localhost:${PORT}`);
});
