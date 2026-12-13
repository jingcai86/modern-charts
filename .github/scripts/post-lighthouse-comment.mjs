#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { upsertPrComment } from './upsert-pr-comment.mjs';

const MARKER = '<!-- modern-charts-lighthouse-bot-report -->';

function scoreBadge(score) {
  if (score === null || score === undefined || Number.isNaN(score)) return '⚪ N/A';
  const pct = Math.round(Number(score) * 100);
  const icon = pct >= 90 ? '🟢' : pct >= 50 ? '🟠' : '🔴';
  return `${icon} **${pct}** / 100`;
}

function extractSummary(entry) {
  if (entry?.summary) return entry.summary;
  if (entry?.jsonPath && existsSync(entry.jsonPath)) {
    try {
      const lhr = JSON.parse(readFileSync(entry.jsonPath, 'utf8'));
      return {
        performance: lhr.categories?.performance?.score,
        accessibility: lhr.categories?.accessibility?.score,
        'best-practices': lhr.categories?.['best-practices']?.score,
        seo: lhr.categories?.seo?.score
      };
    } catch {
      return null;
    }
  }
  return null;
}

function formatRouteLabel(rawUrl) {
  if (!rawUrl) return 'Studio (`/`)';
  try {
    const pathname = new URL(rawUrl).pathname;
    if (pathname === '/' || pathname === '/index.html') return 'Studio (`/`)';
    if (pathname.startsWith('/html')) return 'HTML (`/html/`)';
    if (pathname.startsWith('/angular')) return 'Angular (`/angular/`)';
    if (pathname.startsWith('/next')) return 'Next.js (`/next/`)';
    return `\`${pathname}\``;
  } catch {
    return `\`${rawUrl}\``;
  }
}

export function buildLighthouseMarkdown(env = process.env) {
  const rawManifestEnv = (env.LHCI_MANIFEST_PATH || '').trim();
  const manifestPath = '.lighthouseci/manifest.json';
  let linksObj = {};

  if (env.LHCI_LINKS) {
    try {
      linksObj = JSON.parse(env.LHCI_LINKS) || {};
    } catch {
      linksObj = {};
    }
  }

  let manifest = null;
  if (rawManifestEnv.startsWith('[')) {
    try {
      manifest = JSON.parse(rawManifestEnv);
    } catch {
      manifest = null;
    }
  } else if (existsSync(rawManifestEnv || manifestPath)) {
    try {
      manifest = JSON.parse(
        readFileSync(rawManifestEnv || manifestPath, 'utf8')
      );
    } catch {
      manifest = null;
    }
  } else if (existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch {
      manifest = null;
    }
  }

  const entries = Array.isArray(manifest)
    ? manifest.filter((item) => item && item.isRepresentativeRun !== false)
    : [];

  if (entries.length > 1) {
    const lines = [
      MARKER,
      '## 🔦 Lighthouse CI Audit Report',
      '',
      '| Route | Performance | Accessibility (`>= 85 · error`) | Best Practices (`>= 85 · error`) | SEO | Report |',
      '| :--- | :--- | :--- | :--- | :--- | :--- |'
    ];
    for (const entry of entries) {
      const summary = extractSummary(entry);
      const reportUrl = (entry.url && linksObj[entry.url]) || '';
      const reportCell = reportUrl ? `[View](${reportUrl})` : '—';
      lines.push(
        `| ${formatRouteLabel(entry.url)} | ${scoreBadge(summary?.performance)} | ${scoreBadge(summary?.accessibility)} | ${scoreBadge(summary?.['best-practices'])} | ${scoreBadge(summary?.seo)} | ${reportCell} |`
      );
    }
    return lines.join('\n');
  }

  const entry = entries[0] ?? (Array.isArray(manifest) ? manifest[0] : null);
  const summary = extractSummary(entry);
  const reportUrl =
    (entry?.url && linksObj[entry.url]) || Object.values(linksObj)[0] || '';

  const lines = [
    MARKER,
    '## 🔦 Lighthouse CI Audit Report',
    '',
    '| Category | Score | Threshold |',
    '| :--- | :--- | :--- |',
    `| **Performance** | ${scoreBadge(summary?.performance)} | Informational |`,
    `| **Accessibility** | ${scoreBadge(summary?.accessibility)} | \`>= 85 · error\` |`,
    `| **Best Practices** | ${scoreBadge(summary?.['best-practices'])} | \`>= 85 · error\` |`,
    `| **SEO** | ${scoreBadge(summary?.seo)} | Informational |`
  ];

  if (reportUrl) {
    lines.push('', `🔗 [View Full Lighthouse HTML Report](${reportUrl})`);
  }

  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  upsertPrComment(MARKER, buildLighthouseMarkdown()).catch(() => {
    console.error('Failed to post Lighthouse comment.');
  });
}
