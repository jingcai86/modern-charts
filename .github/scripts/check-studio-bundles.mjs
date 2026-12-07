import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { access, appendFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { delimiter, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROUTE_TIMEOUT_MS = 20000;
const OBSERVATION_MS = 1800;
const QUIET_MS = 500;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2'
};

async function findChrome() {
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ...(process.env.PATH ?? '').split(delimiter).flatMap(dir => names.map(name => join(dir, name)))
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      await access(candidate, constants.X_OK);
      return candidate;
    } catch {
      // Try another installed browser.
    }
  }
  throw new Error('Chrome or Chromium is required. Set CHROME_PATH to its executable.');
}

async function waitFor(condition, description, timeout = ROUTE_TIMEOUT_MS) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const result = await condition();
    if (result) return result;
    if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${description}`);
    await delay(100);
  }
}

// Per-route directory prefixes attribute requests even when a worker loads a
// script. Vite emits relative asset URLs so the same production build works
// under each prefix, just as it does under the GitHub Pages repository path.
async function serveBuild(directory, captures) {
  const assets = new Map();
  const server = createServer(async (request, response) => {
    const [, routeId, ...parts] = new URL(request.url, 'http://localhost').pathname.split('/');
    const capture = captures.get(routeId);
    try {
      if (!capture) {
        response.writeHead(404).end();
        return;
      }
      const asset = resolve(directory, decodeURIComponent(parts.join('/') || 'index.html'));
      const filename = relative(directory, asset);
      if (filename === '..' || filename.startsWith(`..${sep}`) || isAbsolute(filename)) {
        response.writeHead(403).end();
        return;
      }
      const extension = extname(filename);
      if (extension === '.js' || extension === '.mjs') {
        capture.assets.add(filename);
        capture.lastScript = Date.now();
      }
      if (!assets.has(filename)) assets.set(filename, readFile(asset));
      const contents = await assets.get(filename);
      response.writeHead(200, {
        'Content-Type': MIME[extension] ?? 'application/octet-stream',
        'Cache-Control': 'no-store'
      }).end(contents);
    } catch {
      if (!response.headersSent) response.writeHead(404);
      response.end();
    }
  });

  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    assets,
    close: () => new Promise(resolveClose => {
      server.close(resolveClose);
      server.closeAllConnections();
    })
  };
}

async function connectDevTools(url) {
  const socket = new WebSocket(url);
  await new Promise((resolveOpen, rejectOpen) => {
    socket.addEventListener('open', resolveOpen, { once: true });
    socket.addEventListener('error', () => rejectOpen(new Error('Could not open Chrome DevTools')), { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const command = pending.get(id);
    if (!command) return;
    pending.delete(id);
    clearTimeout(command.timeout);
    if (error) command.reject(new Error(error.message));
    else command.resolve(result);
  });
  socket.addEventListener('close', () => {
    for (const command of pending.values()) {
      clearTimeout(command.timeout);
      command.reject(new Error('Chrome DevTools connection closed'));
    }
    pending.clear();
  });
  return {
    close: () => socket.close(),
    call(method, params = {}, sessionId) {
      if (socket.readyState !== WebSocket.OPEN) {
        return Promise.reject(new Error('Chrome DevTools connection is not open'));
      }
      return new Promise((resolveCall, rejectCall) => {
        const id = ++sequence;
        const timeout = setTimeout(() => {
          pending.delete(id);
          rejectCall(new Error(`Chrome did not respond to ${method}`));
        }, ROUTE_TIMEOUT_MS);
        pending.set(id, { resolve: resolveCall, reject: rejectCall, timeout });
        socket.send(JSON.stringify({ id, method, params, sessionId }));
      });
    }
  };
}

async function startChrome(profile, executable) {
  const chrome = spawn(executable, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    ...(process.platform === 'linux' && process.env.CI ? ['--no-sandbox'] : []),
    'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let diagnostic = '';
  let failure;
  chrome.stderr.on('data', chunk => diagnostic = (diagnostic + chunk).slice(-3000));
  chrome.on('error', error => { failure = error; });
  try {
    const endpoint = await waitFor(() => {
      if (failure) throw failure;
      if (chrome.exitCode !== null) throw new Error(`Chrome exited with ${chrome.exitCode}`);
      return readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    }, 'Chrome DevTools startup');
    const [port, path] = endpoint.trim().split('\n');
    return { chrome, connection: await connectDevTools(`ws://127.0.0.1:${port}${path}`) };
  } catch (error) {
    chrome.kill();
    throw new Error(`${error.message}\n${diagnostic}`);
  }
}

async function measureRoute(connection, server, capture, scenario, routeId) {
  const { browserContextId } = await connection.call('Target.createBrowserContext');
  try {
    const { targetId } = await connection.call('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await connection.call('Target.attachToTarget', { targetId, flatten: true });
    const page = (method, params) => connection.call(method, params, sessionId);
    const evaluate = async expression => {
      try {
        const { result } = await page('Runtime.evaluate', { expression, returnByValue: true });
        return result.value;
      } catch (error) {
        // Chrome may report no execution context while switching documents.
        if (/execution context|context with specified id/i.test(error.message)) return false;
        throw error;
      }
    };
    await page('Emulation.setDeviceMetricsOverride', { ...scenario.viewport, deviceScaleFactor: 1 });
    await page('Emulation.setTouchEmulationEnabled', { enabled: scenario.viewport.mobile });
    await page('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-reduced-motion', value: 'reduce' },
        { name: 'prefers-color-scheme', value: 'light' }
      ]
    });
    const hash = `#${scenario.route}`;
    const url = `${server.origin}/${routeId}/${hash}`;
    const navigation = await page('Page.navigate', { url });
    if (navigation.errorText) throw new Error(navigation.errorText);
    const ready = scenario.route === '/'
      ? "document.querySelector('#app-root mc-bar-chart')?.shadowRoot?.querySelector('.mc-chart-svg')"
      : "document.querySelector('#app-root .guide-body-stack .guide-section')";
    await waitFor(() => evaluate(`location.href === ${JSON.stringify(url)} && Boolean(${ready})`), scenario.name);

    // Include automatic route work for a bounded period after the UI appears,
    // then allow a short quiet window for the last import chain to complete.
    const readyAt = Date.now();
    await waitFor(() => {
      const now = Date.now();
      return now - readyAt >= OBSERVATION_MS && now - capture.lastScript >= QUIET_MS;
    }, `${scenario.name} JavaScript requests to settle`);

    const files = await Promise.all([...capture.assets].map(async filename => ({
      filename,
      bytes: gzipSync(await server.assets.get(filename), { level: 9 }).length
    })));
    if (files.length === 0) throw new Error('No first-party JavaScript was requested.');
    const bytes = files.reduce((total, file) => total + file.bytes, 0);
    return { ...scenario, files, bytes, passed: bytes <= scenario.gzipBudgetBytes };
  } finally {
    await connection.call('Target.disposeBrowserContext', { browserContextId });
  }
}

function formatTable(results, browserVersion) {
  const kb = bytes => `${(bytes / 1000).toFixed(1)} kB`;
  const rows = results.map(result => {
    const { name, viewport, gzipBudgetBytes, files, bytes, passed, error } = result;
    const size = error ? '—' : kb(bytes);
    const status = error ? `Failed — ${error.replaceAll('|', '/').replaceAll('\n', ' ')}` : passed ? 'Pass' : 'Over budget';
    return `| ${name} | ${viewport.width} × ${viewport.height} | ${files?.length ?? '—'} | ${size} | ${kb(gzipBudgetBytes)} | ${status} |`;
  });
  return [
    '## Cold Studio JavaScript budgets',
    '',
    `Unique first-party JavaScript requests from a fresh ${browserVersion} context, compressed at gzip level 9. Measured from navigation through ${OBSERVATION_MS / 1000} s after route readiness, and at least ${QUIET_MS} ms since the last JavaScript request.`,
    '',
    '| Route | Viewport | JS files | Gzip | Budget | Result |',
    '| --- | ---: | ---: | ---: | ---: | --- |',
    ...rows,
    ''
  ].join('\n');
}

const directory = fileURLToPath(new URL('../../dist-examples/', import.meta.url));
await access(join(directory, 'index.html')).catch(() => {
  throw new Error(`Missing Studio build at ${directory}. Run npm run build:examples first.`);
});
const scenarios = JSON.parse(await readFile(new URL('./studio-budgets.json', import.meta.url), 'utf8'));
const executable = await findChrome();
const profile = await mkdtemp(join(tmpdir(), 'modern-charts-studio-budget-'));
const captures = new Map();
let server;
let browser;
try {
  server = await serveBuild(directory, captures);
  browser = await startChrome(profile, executable);
  const { product } = await browser.connection.call('Browser.getVersion');
  const results = [];
  for (const [index, scenario] of scenarios.entries()) {
    const routeId = `scenario-${index + 1}`;
    const capture = { assets: new Set(), lastScript: 0 };
    captures.set(routeId, capture);
    try {
      const result = await measureRoute(browser.connection, server, capture, scenario, routeId);
      results.push(result);
      result.files.sort((a, b) => b.bytes - a.bytes);
      console.log(`${scenario.name}: ${result.files.length} JS assets, ${result.bytes} gzip bytes. Largest assets:`);
      for (const file of result.files.slice(0, 5)) console.log(`  ${file.bytes} B  ${file.filename}`);
    } catch (error) {
      results.push({ ...scenario, passed: false, error: error.message });
    }
  }
  const table = formatTable(results, product);
  console.log(table);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, table + '\n');
  if (results.some(result => !result.passed)) process.exitCode = 1;
} finally {
  browser?.connection.close();
  browser?.chrome.kill();
  await server?.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
