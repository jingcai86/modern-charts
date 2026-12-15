import type { GuideId } from '../guides/types';

export const GUIDE_PREVIEW_SVGS: Record<GuideId | 'ai-context', string> = {
  layers: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="24" y="58" width="172" height="22" rx="6" fill="#6366f1" fill-opacity="0.22" stroke="#818cf8" stroke-width="1.5"/>
      <rect x="38" y="38" width="144" height="22" rx="6" fill="#06b6d4" fill-opacity="0.22" stroke="#22d3ee" stroke-width="1.5"/>
      <rect x="52" y="18" width="116" height="22" rx="6" fill="#10b981" fill-opacity="0.24" stroke="#34d399" stroke-width="1.5"/>
    </svg>`,
  themes: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <circle cx="46" cy="48" r="16" fill="#6366f1"/>
      <circle cx="78" cy="48" r="16" fill="#06b6d4"/>
      <circle cx="110" cy="48" r="16" fill="#10b981"/>
      <circle cx="142" cy="48" r="16" fill="#f59e0b"/>
      <circle cx="174" cy="48" r="16" fill="#f43f5e"/>
    </svg>`,
  d3: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <path d="M24 74 L196 74 M24 18 L24 74" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"/>
      <path d="M30 66 C62 62, 78 24, 114 38 C146 50, 166 18, 192 24" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="70" cy="40" r="4.5" fill="#a855f7"/>
      <circle cx="114" cy="38" r="4.5" fill="#38bdf8"/>
      <circle cx="162" cy="27" r="4.5" fill="#10b981"/>
    </svg>`,
  labels: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="26" y="28" width="76" height="36" rx="10" fill="#6366f1" fill-opacity="0.24" stroke="#818cf8" stroke-width="1.5"/>
      <circle cx="44" cy="46" r="5" fill="#38bdf8"/>
      <rect x="56" y="42" width="34" height="8" rx="4" fill="currentColor" fill-opacity="0.65"/>
      <rect x="118" y="28" width="76" height="36" rx="10" fill="#10b981" fill-opacity="0.22" stroke="#34d399" stroke-width="1.5"/>
      <circle cx="136" cy="46" r="5" fill="#f59e0b"/>
      <rect x="148" y="42" width="34" height="8" rx="4" fill="currentColor" fill-opacity="0.65"/>
    </svg>`,
  tooltips: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="28" y="52" width="24" height="28" rx="4" fill="#6366f1" fill-opacity="0.45"/>
      <rect x="62" y="36" width="24" height="44" rx="4" fill="#06b6d4"/>
      <rect x="100" y="16" width="92" height="48" rx="10" fill="currentColor" fill-opacity="0.08" stroke="#38bdf8" stroke-width="1.6"/>
      <circle cx="116" cy="34" r="4.5" fill="#06b6d4"/>
      <rect x="128" y="30" width="52" height="7" rx="3.5" fill="currentColor" fill-opacity="0.72"/>
      <rect x="114" y="46" width="46" height="6" rx="3" fill="currentColor" fill-opacity="0.38"/>
    </svg>`,
  events: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <circle cx="66" cy="48" r="24" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="1.5"/>
      <circle cx="66" cy="48" r="14" stroke="#38bdf8" stroke-opacity="0.7" stroke-width="1.5"/>
      <circle cx="66" cy="48" r="5" fill="#f59e0b"/>
      <rect x="108" y="22" width="84" height="14" rx="5" fill="#6366f1" fill-opacity="0.24" stroke="#818cf8" stroke-width="1.2"/>
      <rect x="108" y="42" width="84" height="14" rx="5" fill="#06b6d4" fill-opacity="0.22" stroke="#22d3ee" stroke-width="1.2"/>
      <rect x="108" y="62" width="84" height="14" rx="5" fill="#10b981" fill-opacity="0.22" stroke="#34d399" stroke-width="1.2"/>
    </svg>`,
  accessibility: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="28" y="20" width="76" height="56" rx="10" fill="#10b981" fill-opacity="0.16" stroke="#34d399" stroke-width="1.6"/>
      <rect x="40" y="46" width="14" height="20" rx="3" fill="#34d399"/>
      <rect x="60" y="34" width="14" height="32" rx="3" fill="#06b6d4"/>
      <rect x="80" y="40" width="14" height="26" rx="3" fill="#818cf8"/>
      <rect x="118" y="20" width="74" height="56" rx="10" fill="currentColor" fill-opacity="0.06" stroke="#94a3b8" stroke-dasharray="4 3" stroke-width="1.5"/>
      <rect x="130" y="46" width="14" height="20" rx="3" fill="#94a3b8" fill-opacity="0.55"/>
      <rect x="150" y="34" width="14" height="32" rx="3" fill="#94a3b8" fill-opacity="0.55"/>
      <rect x="170" y="40" width="14" height="26" rx="3" fill="#94a3b8" fill-opacity="0.55"/>
    </svg>`,
  'auto-size': `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="40" y="18" width="140" height="60" rx="8" fill="#6366f1" fill-opacity="0.12" stroke="#818cf8" stroke-width="1.5"/>
      <rect x="58" y="29" width="104" height="38" rx="2" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 3"/>
      <path d="M68 58l25-12 25 4 32-13" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M23 48h11m-11 0 4-4m-4 4 4 4m170-4h-11m11 0-4-4m4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  ssr: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="24" y="25" width="64" height="47" rx="7" fill="#6366f1" fill-opacity="0.16" stroke="#818cf8" stroke-width="1.5"/>
      <path d="M36 39h40M36 49h40M36 59h40" stroke="#818cf8" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M97 48h25m-7-7 7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="132" y="25" width="64" height="47" rx="7" fill="#06b6d4" fill-opacity="0.12" stroke="#22d3ee" stroke-width="1.5"/>
      <path d="M145 60V49m12 11V40m12 20V45m12 15V35" stroke="#22d3ee" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  i18n: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <circle cx="62" cy="48" r="28" stroke="#38bdf8" stroke-width="1.8"/>
      <ellipse cx="62" cy="48" rx="13" ry="28" stroke="#38bdf8" stroke-width="1.4"/>
      <path d="M34 48 H90 M38 34 H86 M38 62 H86" stroke="#38bdf8" stroke-width="1.2"/>
      <rect x="110" y="18" width="84" height="25" rx="6" fill="#6366f1" fill-opacity="0.22"/>
      <text x="152" y="35" text-anchor="middle" fill="currentColor" font-size="13">1.234,56</text>
      <rect x="110" y="53" width="84" height="25" rx="6" fill="#10b981" fill-opacity="0.22"/>
      <text x="152" y="70" text-anchor="middle" fill="currentColor" font-size="13">١٬٢٣٤٫٥٦</text>
    </svg>`,
  'dynamic-updates': `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <path d="M24 72 L196 72" stroke="currentColor" stroke-opacity="0.25" stroke-width="1.4"/>
      <path d="M28 60 L60 44 L92 52 L124 28 L156 38 L188 20" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="188" cy="20" r="5" fill="#10b981"/>
      <circle cx="188" cy="20" r="10" stroke="#10b981" stroke-opacity="0.45" stroke-width="1.5"/>
      <path d="M28 66 L60 58 L92 60 L124 46 L156 50 L188 40" stroke="#a855f7" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/>
    </svg>`,
  'json-rendering': `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="24" y="16" width="86" height="64" rx="10" fill="#6366f1" fill-opacity="0.16" stroke="#818cf8" stroke-width="1.6"/>
      <text x="67" y="56" text-anchor="middle" fill="#818cf8" font-family="ui-monospace, Menlo, monospace" font-size="26" font-weight="700">{ }</text>
      <path d="M118 48 L142 48" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M136 42 L144 48 L136 54" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <rect x="152" y="58" width="14" height="22" rx="3" fill="#10b981" fill-opacity="0.7"/>
      <rect x="170" y="42" width="14" height="38" rx="3" fill="#10b981" fill-opacity="0.45"/>
      <rect x="188" y="30" width="14" height="50" rx="3" fill="#10b981" fill-opacity="0.7"/>
    </svg>`,
  'chart-state': `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="28" y="16" width="164" height="64" rx="10" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.4" stroke-dasharray="4 4"/>
      <circle cx="84" cy="48" r="14" stroke="#6366f1" stroke-opacity="0.25" stroke-width="3"/>
      <path d="M84 34 A14 14 0 0 1 98 48" stroke="#6366f1" stroke-width="3" stroke-linecap="round"/>
      <rect x="112" y="38" width="56" height="7" rx="3.5" fill="currentColor" fill-opacity="0.72"/>
      <rect x="112" y="51" width="40" height="6" rx="3" fill="currentColor" fill-opacity="0.38"/>
    </svg>`,
  patterns: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <defs>
        <pattern id="ov-pat-lines" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="6" height="6" fill="#6366f1"/>
          <line x1="0" y1="3" x2="6" y2="3" stroke="white" stroke-opacity="0.5" stroke-width="1.6"/>
        </pattern>
        <pattern id="ov-pat-dots" width="7" height="7" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" fill="#06b6d4"/>
          <circle cx="3.5" cy="3.5" r="1.4" fill="white" fill-opacity="0.65"/>
        </pattern>
        <linearGradient id="ov-pat-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#ec4899"/>
        </linearGradient>
      </defs>
      <rect x="34" y="26" width="38" height="52" rx="6" fill="url(#ov-pat-lines)"/>
      <rect x="90" y="18" width="38" height="60" rx="6" fill="url(#ov-pat-dots)"/>
      <rect x="146" y="34" width="38" height="44" rx="6" fill="url(#ov-pat-grad)"/>
    </svg>`,
  'view-zoom': `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="24" y="18" width="104" height="60" rx="8" fill="#0ea5e9" fill-opacity="0.14" stroke="#38bdf8" stroke-width="1.5"/>
      <path d="M40 58L64 38L88 46L112 28" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="164" cy="44" r="18" fill="#10b981" fill-opacity="0.18" stroke="#34d399" stroke-width="1.8"/>
      <path d="M158 44H170M164 38V50" stroke="#34d399" stroke-width="2" stroke-linecap="round"/>
      <path d="M177 57L190 70" stroke="#34d399" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,
  'csv-export': `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="24" y="18" width="104" height="60" rx="8" fill="#0ea5e9" fill-opacity="0.14" stroke="#38bdf8" stroke-width="1.5"/>
      <path d="M40 34H112M40 48H112M40 62H88" stroke="currentColor" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/>
      <rect x="142" y="24" width="54" height="48" rx="8" fill="#10b981" fill-opacity="0.16" stroke="#34d399" stroke-width="1.6"/>
      <path d="M169 36V56M161 48L169 56L177 48" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  'image-export': `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="24" y="18" width="104" height="60" rx="8" fill="#6366f1" fill-opacity="0.14" stroke="#818cf8" stroke-width="1.5"/>
      <circle cx="48" cy="36" r="6" fill="#38bdf8"/>
      <path d="M36 66L60 44L78 58L94 42L116 66H36Z" fill="#818cf8" fill-opacity="0.45" stroke="#a5b4fc" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="142" y="24" width="54" height="48" rx="8" fill="#10b981" fill-opacity="0.16" stroke="#34d399" stroke-width="1.6"/>
      <path d="M169 36V56M161 48L169 56L177 48" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  selection: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="28" y="42" width="32" height="36" rx="6" fill="#6366f1" fill-opacity="0.28"/>
      <rect x="74" y="20" width="32" height="58" rx="6" fill="#10b981" stroke="#34d399" stroke-width="2.2"/>
      <circle cx="90" cy="34" r="5" fill="#ffffff"/>
      <rect x="120" y="30" width="32" height="48" rx="6" fill="#0ea5e9" stroke="#38bdf8" stroke-width="2.2"/>
      <circle cx="136" cy="44" r="5" fill="#ffffff"/>
      <rect x="166" y="48" width="28" height="30" rx="6" fill="#6366f1" fill-opacity="0.28"/>
    </svg>`,
  bootstrapping: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="22" y="20" width="76" height="56" rx="8" fill="#6366f1" fill-opacity="0.14" stroke="#818cf8" stroke-width="1.5"/>
      <rect x="34" y="34" width="52" height="10" rx="5" fill="#818cf8" fill-opacity="0.35"/>
      <circle cx="42" cy="39" r="3.5" fill="#94a3b8"/>
      <rect x="34" y="52" width="52" height="10" rx="5" fill="#10b981" fill-opacity="0.3"/>
      <circle cx="78" cy="57" r="3.5" fill="#34d399"/>
      <path d="M106 48H126M120 42L126 48L120 54" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="134" y="20" width="64" height="56" rx="8" fill="#0ea5e9" fill-opacity="0.14" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="4 3"/>
      <path d="M152 54L164 38L176 46L184 34" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  webgl: `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="22" y="16" width="176" height="64" rx="8" fill="#0f172a" stroke="#22c55e" stroke-opacity="0.6" stroke-width="1.5"/>
      <circle cx="56" cy="52" r="4" fill="#38bdf8" fill-opacity="0.85"/>
      <circle cx="68" cy="44" r="3.5" fill="#38bdf8" fill-opacity="0.75"/>
      <circle cx="62" cy="60" r="3" fill="#38bdf8" fill-opacity="0.8"/>
      <circle cx="78" cy="54" r="4.5" fill="#38bdf8" fill-opacity="0.85"/>
      <polygon points="118,28 124,34 118,40 112,34" fill="#a855f7" fill-opacity="0.85"/>
      <polygon points="130,36 135,41 130,46 125,41" fill="#a855f7" fill-opacity="0.8"/>
      <polygon points="108,38 113,43 108,48 103,43" fill="#a855f7" fill-opacity="0.75"/>
      <polygon points="154,50 160,60 148,60" fill="#22c55e" fill-opacity="0.9"/>
      <polygon points="168,46 174,56 162,56" fill="#22c55e" fill-opacity="0.8"/>
      <polygon points="142,56 147,65 137,65" fill="#22c55e" fill-opacity="0.85"/>
    </svg>`,
  'ai-context': `
    <svg viewBox="0 0 220 96" fill="none" aria-hidden="true">
      <rect x="34" y="18" width="152" height="60" rx="10" fill="currentColor" fill-opacity="0.06" stroke="#a855f7" stroke-opacity="0.6" stroke-width="1.5"/>
      <rect x="52" y="32" width="60" height="7" rx="3.5" fill="#a855f7" fill-opacity="0.85"/>
      <rect x="52" y="46" width="114" height="6" rx="3" fill="currentColor" fill-opacity="0.42"/>
      <rect x="52" y="58" width="86" height="6" rx="3" fill="#38bdf8" fill-opacity="0.65"/>
    </svg>`
};
