import { readFileSync } from 'node:fs';

function indexResults(results, label) {
  if (!Array.isArray(results)) {
    throw new Error(results?.error ?? `Expected ${label} Size Limit results.`);
  }
  return new Map(results.map(result => [result.name, result]));
}

function formatBytes(bytes) {
  return bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(2)} kB`;
}

function formatChange(currentSize, baseSize) {
  if (baseSize === undefined || baseSize === 0) return 'new';
  const difference = currentSize - baseSize;
  if (difference === 0) return '0%';
  const percent = Math.ceil(Math.abs(difference) * 10000 / baseSize) / 100;
  return difference > 0 ? `+${percent}% 🔺` : `-${percent}% 🔽`;
}

function formatCell(current, base) {
  if (!current) return base ? 'Removed' : '—';
  if (current.size === undefined) return 'Unavailable';

  const size = formatBytes(current.size);
  const change = formatChange(current.size, base?.size);
  if (current.passed === false) {
    return `❌ **${size}** (${change}, limit ${formatBytes(current.sizeLimit)})`;
  }
  return `${size} (${change})`;
}

const input = JSON.parse(readFileSync(0, 'utf8'));
const base = indexResults(input.base, 'base');
const current = indexResults(input.current, 'current');
const entries = new Set(
  [...current.keys(), ...base.keys()].map(name => name.replace(/ \[(raw|brotli|gzip)\]$/, ''))
);
const rows = [...entries].map(entry => {
  const cells = ['raw', 'brotli', 'gzip'].map(compression => {
    const name = `${entry} [${compression}]`;
    return formatCell(current.get(name), base.get(name));
  });
  return `| ${entry.replaceAll('|', '\\|')} | ${cells.join(' | ')} |`;
});

console.log([
  '## size-limit report 📦',
  '',
  'Each row measures a minified JavaScript bundle with its dependencies. The npm tarball includes additional files and is measured separately.',
  '',
  '| Package entry | Uncompressed | Brotli | gzip |',
  '| :--- | ---: | ---: | ---: |',
  ...rows
].join('\n'));
