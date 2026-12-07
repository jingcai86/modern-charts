import { readFileSync } from 'node:fs';

const budgets = JSON.parse(
  readFileSync(new URL('./.size-limit.json', import.meta.url), 'utf8')
);
const brotliSuffix = ' [brotli]';

// Use the same bundle settings as the compressed checks, without a raw size budget.
const uncompressed = budgets
  .filter(({ name }) => name.endsWith(brotliSuffix))
  .map(({ name, limit, ...check }) => ({
    ...check,
    name: `${name.slice(0, -brotliSuffix.length)} [raw]`,
    brotli: false,
    gzip: false
  }));

export default [...budgets, ...uncompressed];
