#!/usr/bin/env node
// Deploy-shape smoke test (Issue #342).
//
// Expects the assembled Pages `site/` tree to ALREADY be served under a
// GitHub-Pages-style project prefix (e.g. http://127.0.0.1:8099/modern-charts/),
// which is the shape deploy-pages.yml produces on the live site. For every demo
// route it verifies:
//
//   1. every local script/style/asset referenced by the HTML resolves with
//      HTTP 200 — the exact check that would have caught the
//      domain-root-absolute chunk bug (blank /angular/, unhydrated /next/)
//   2. a headless-Chrome page actually renders: a modern-charts custom element
//      with an SVG inside its shadow root
//   3. no console errors and no uncaught exceptions during load
//
// Chrome is driven over the DevTools Protocol using Node's built-in WebSocket,
// so this adds no Puppeteer/Playwright dependency (Node >= 22 required).
//
// Usage:
//   node scripts/smoke-demo-site.mjs --base http://127.0.0.1:8099/modern-charts \
//     [--chrome /usr/bin/google-chrome] [--cdp-port 9222] [--timeout-ms 30000]

import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

// Linear trailing-slash trim — a /\/+$/ regex would be super-linear (Sonar S8786).
function trimTrailingSlashes(value) {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') end -= 1;
  return value.slice(0, end);
}

const BASE = trimTrailingSlashes(String(arg('base', '')));
const CHROME = arg('chrome', process.env.CHROME_PATH || 'google-chrome');
const CDP_PORT = Number(arg('cdp-port', '9222'));
const TIMEOUT_MS = Number(arg('timeout-ms', '30000'));

const RENDERED_CHART = 'el.tagName.startsWith("MC-") && el.shadowRoot && el.shadowRoot.querySelector("svg")';
const ROUTES = [
  {
    name: 'studio',
    path: '/',
    // The overview page is rendered entirely by main.ts after boot; any custom
    // element with a shadow SVG proves the app booted AND rendered a chart.
    probe: `[...document.querySelectorAll('*')].some((el) => ${RENDERED_CHART})`
  },
  {
    name: 'html',
    path: '/html/',
    probe: `!!document.querySelector('mc-scatter-chart')?.shadowRoot?.querySelector('svg')`
  },
  {
    name: 'angular',
    path: '/angular/',
    // CSR app: app-root stays empty until Angular bootstraps and the chart
    // element renders its layer SVG inside the shadow root.
    probe: `!!document.querySelector('app-root mc-treemap-chart')?.shadowRoot?.querySelector('svg')`
  },
  {
    name: 'next',
    path: '/next/',
    probe: `!!document.querySelector('mc-sankey-chart')?.shadowRoot?.querySelector('svg')`
  }
];

if (!BASE) {
  console.error('usage: node scripts/smoke-demo-site.mjs --base <url-with-project-prefix>');
  process.exit(2);
}
if (typeof WebSocket !== 'function') {
  console.error('this script drives Chrome over CDP with the built-in WebSocket global — re-run with Node >= 22');
  process.exit(2);
}

async function checkAssets(route) {
  const url = BASE + route.path;
  const response = await fetch(url);
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw new Error(`GET ${url} -> HTTP ${response.status}`);
  }
  const html = await response.text();
  // Resolve against the document's <base href> when present — that is what the
  // browser (and Chrome in checkRender) uses, and a stale absolute base href
  // like "/angular/" is exactly the deploy-shape bug this script guards against.
  const baseTag = html.match(/<base\s+href="([^"]+)"/i)?.[1];
  const page = new URL(route.path.replace(/^\//, ''), BASE + '/');
  const baseUrl = baseTag ? new URL(baseTag, page) : page;
  const refs = [
    ...new Set(
      [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
        .map((match) => match[1])
        // Skip foreign origins (esm.sh CDN pin in the html demo) and non-file refs.
        .filter((ref) => !/^(?:https?:|data:|#|mailto:|javascript:)/i.test(ref))
        .map((ref) => new URL(ref, baseUrl).toString())
    )
  ];
  const failures = [];
  for (const ref of refs) {
    try {
      const asset = await fetch(ref);
      if (!asset.ok) {
        failures.push(`${ref} -> HTTP ${asset.status}`);
      }
      // Drain or cancel the body: leaving it paused trips an internal undici
      // parser assertion (assert(!this.paused)) when the server closes the
      // socket between fetches — python http.server does exactly that.
      await asset.body?.cancel().catch(() => {});
    } catch (error) {
      failures.push(`${ref} -> fetch failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (failures.length > 0) {
    throw new Error(`unresolved local assets:\n  ${failures.join('\n  ')}`);
  }
  return refs.length;
}

async function launchChrome() {
  // Fail fast if a stale Chrome from a previous run still holds the CDP port —
  // otherwise the poll below would "succeed" against that dying instance and
  // openSession would silently drive it, producing bogus route failures.
  const portTaken = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`).then(
    () => true,
    () => false
  );
  if (portTaken) {
    throw new Error(
      `CDP port ${CDP_PORT} is already in use by another Chrome — pass --cdp-port <port> to override`
    );
  }
  const userDataDir = mkdtempSync(join(tmpdir(), 'mc-smoke-'));
  const child = spawn(CHROME, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: 'ignore' });
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const version = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
      if (version.ok) return child;
    } catch {
      // Chrome not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  child.kill('SIGKILL');
  throw new Error(`Chrome did not open the DevTools endpoint on port ${CDP_PORT} (tried "${CHROME}")`);
}

async function openSession() {
  const targets = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`).then((r) => r.json());
  const page = targets.find((target) => target.type === 'page');
  if (!page) throw new Error('no page target in Chrome');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let nextId = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message.result);
      pending.delete(message.id);
      return;
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(message.params.args.map((a) => a.value ?? a.description ?? a.type).join(' '));
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      errors.push(details.exception?.description ?? details.text);
    }
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      errors.push(message.params.entry.text);
    }
  });
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const id = ++nextId;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  for (const domain of ['Runtime', 'Page', 'Log']) await send(`${domain}.enable`);
  return {
    errors,
    navigate: (url) => send('Page.navigate', { url }),
    evaluate: (expression) =>
      send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
        .then((result) => result?.result?.value),
    close: () => ws.close()
  };
}

async function checkRender(session, route) {
  const url = BASE + route.path;
  session.errors.length = 0;
  await session.navigate('about:blank');
  await new Promise((resolve) => setTimeout(resolve, 250));
  await session.navigate(url);
  const deadline = Date.now() + TIMEOUT_MS;
  let rendered = false;
  while (Date.now() < deadline) {
    rendered = Boolean(await session.evaluate(route.probe));
    if (rendered) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  // Give late console errors a brief window before judging the route.
  await new Promise((resolve) => setTimeout(resolve, 1000));
  if (!rendered) throw new Error(`no rendered chart within ${TIMEOUT_MS}ms (probe: ${route.probe})`);
  if (session.errors.length > 0) {
    throw new Error(`console errors during load:\n  ${session.errors.slice(0, 10).join('\n  ')}`);
  }
}

let chrome;
let session;
const failures = [];
try {
  chrome = await launchChrome();
  session = await openSession();
  for (const route of ROUTES) {
    try {
      const assetCount = await checkAssets(route);
      await checkRender(session, route);
      console.log(`PASS ${route.name.padEnd(8)} ${assetCount} local assets resolve, chart rendered, no console errors`);
    } catch (error) {
      failures.push(route.name);
      console.error(`FAIL ${route.name}\n${String(error.message ?? error).split('\n').map((l) => '  ' + l).join('\n')}`);
    }
  }
} finally {
  session?.close();
  chrome?.kill('SIGKILL');
}

if (failures.length > 0) {
  console.error(`\nSmoke FAILED for: ${failures.join(', ')}`);
  process.exit(1);
}
console.log(`\nSmoke PASSED for all ${ROUTES.length} routes under ${BASE}/`);