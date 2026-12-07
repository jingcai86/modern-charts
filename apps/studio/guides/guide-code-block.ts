import { guideInstructionPrefix, type GuideInstruction } from './guide-instructions';
import { renderChartActionButton } from '../pages/chart-detail/section-info';

// ============================================================================
// Accessible Copy-Button Wiring (Invoker Commands + Fallback)
// ============================================================================
let copyWiringInstalled = false;
let copySnippetSeq = 0;

export function nextGuideSnippetId(): number {
  return ++copySnippetSeq;
}
let lastCopyAnnouncement = '';
const copyTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function reportCopyResult(button: HTMLElement, ok: boolean): void {
  const status = button.parentElement?.querySelector<HTMLElement>('.guide-copy-status');
  const prevTimer = copyTimers.get(button);
  if (prevTimer) clearTimeout(prevTimer);

  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');

  let message = ok ? 'Copied' : 'Copy failed';
  // VoiceOver skips identical consecutive announcements from the same live region.
  if (message === lastCopyAnnouncement) message += '\u00A0';
  lastCopyAnnouncement = message;

  if (status) status.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  if (status) {
    requestAnimationFrame(() => {
      status.textContent = message;
    });
  }

  copyTimers.set(
    button,
    setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      if (status) status.textContent = '';
    }, 1800)
  );
}

async function copyTargetText(button: HTMLElement, target: HTMLElement): Promise<void> {
  const text = target.matches('input, textarea')
    ? (target as HTMLTextAreaElement).value
    : target.innerText.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    reportCopyResult(button, true);
  } catch {
    reportCopyResult(button, false);
  }
}

function ensureCopyWiring(): void {
  if (copyWiringInstalled || typeof document === 'undefined') return;
  copyWiringInstalled = true;

  if (typeof window !== 'undefined' && 'CommandEvent' in window) {
    document.addEventListener(
      'command',
      (event: Event) => {
        const ce = event as Event & {
          command?: string;
          source?: HTMLElement | null;
          target?: EventTarget | null;
        };
        if (
          ce.command === '--copy' &&
          ce.source instanceof HTMLElement &&
          ce.target instanceof HTMLElement
        ) {
          void copyTargetText(ce.source, ce.target);
        }
      },
      true
    );
  } else {
    document.addEventListener('click', (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const targetEl = event.target as HTMLElement | null;
      const button = targetEl?.closest?.(
        'button[command="--copy"]'
      ) as HTMLElement | null;
      if (!button) return;
      const forId = button.getAttribute('commandfor');
      if (!forId) return;
      const copyTarget = document.getElementById(forId);
      if (copyTarget) void copyTargetText(button, copyTarget);
    });
  }
}

export function createCopyControl(targetId: string, iconLabel?: string): HTMLElement {
  ensureCopyWiring();
  const wrap = document.createElement(iconLabel ? 'div' : 'span');
  wrap.className = 'guide-copy-wrap';

  if (iconLabel) {
    wrap.innerHTML = renderChartActionButton({
      id: `${targetId}-copy`,
      label: iconLabel,
      tooltip: iconLabel,
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <rect x="8" y="8" width="12" height="12" rx="2"/>
        <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>
      </svg>`
    });
  } else {
    const textButton = document.createElement('button');
    textButton.type = 'button';
    textButton.className = 'guide-copy-btn';
    textButton.textContent = 'Copy';
    wrap.appendChild(textButton);
  }
  const btn = wrap.querySelector('button')!;
  btn.setAttribute('command', '--copy');
  btn.setAttribute('commandfor', targetId);

  // Keep status live region outside <button> so assistive tech reliably announces it.
  const status = document.createElement('span');
  status.className = 'guide-copy-status';
  status.setAttribute('role', 'status');

  wrap.appendChild(status);
  return wrap;
}

// ============================================================================
// Read-Only Reference Snippet (for framework integration snippets)
// ============================================================================
export function createCodeBlock(
  code: string,
  title = 'Code Example',
  instruction?: GuideInstruction
): HTMLElement {
  const targetId = `guide-code-ref-${nextGuideSnippetId()}`;
  const wrap = document.createElement('div');
  wrap.className = 'guide-code-wrap';

  const header = document.createElement('div');
  header.className = 'guide-code-header';

  const titleEl = document.createElement('span');
  titleEl.className = 'guide-code-title';
  titleEl.textContent = title;
  if (instruction) {
    titleEl.insertAdjacentHTML('afterbegin', guideInstructionPrefix(instruction));
  }

  const actions = document.createElement('div');
  actions.className = 'guide-code-actions';
  actions.appendChild(createCopyControl(targetId));

  header.append(titleEl, actions);

  const pre = document.createElement('pre');
  pre.className = 'guide-code-pre';
  const codeEl = document.createElement('code');
  codeEl.id = targetId;
  codeEl.textContent = code.trim();
  pre.appendChild(codeEl);

  wrap.append(header, pre);
  return wrap;
}
