import { formatGuideConfigAssignment, parseGuideConfig, type GuideCallbackCompiler } from './callback-config';
import { createCopyControl, nextGuideSnippetId } from './guide-code-block';

// ============================================================================
// Base Live-Editable Code Editor Widget
// ============================================================================
export interface LiveCodeEditorOptions {
  title: string;
  initialValue: string;
  language?: 'config' | 'css' | 'html' | 'js';
  hint?: string;
  onApply: (
    rawValue: string,
    compileCallback: GuideCallbackCompiler | undefined,
    onCallbackError: (error: unknown) => void
  ) => void | string | { pendingCallbacks: true };
  onReset?: () => void;
}

export interface LiveCodeEditorHandle {
  element: HTMLElement;
  textarea: HTMLTextAreaElement;
  setValue: (
    nextValue: string,
    opts?: { resetBaseline?: boolean; preserveFocus?: boolean }
  ) => void;
  setTitle: (nextTitle: string) => void;
  getValue: () => string;
  applyCurrent: () => void;
}

export function createLiveCodeEditor(
  options: LiveCodeEditorOptions
): LiveCodeEditorHandle {
  const idBase = `guide-live-editor-${nextGuideSnippetId()}`;
  const textareaId = `${idBase}-input`;
  const errorId = `${idBase}-error`;
  const lang = (options.language ?? 'config').toUpperCase();
  const defaultHint =
    options.hint ??
    `Live editable ${lang} — changes reflect on the chart immediately.`;

  let baselineValue = options.initialValue.trim();

  const wrap = document.createElement('div');
  wrap.className = 'guide-code-wrap guide-code-wrap--live';

  const header = document.createElement('div');
  header.className = 'guide-code-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'guide-code-title-group';

  const badge = document.createElement('span');
  badge.className = 'guide-code-live-badge';
  badge.textContent = `LIVE ${lang}`;

  const titleEl = document.createElement('span');
  titleEl.className = 'guide-code-title';
  titleEl.textContent = options.title;

  titleGroup.append(badge, titleEl);

  const actions = document.createElement('div');
  actions.className = 'guide-code-actions';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'guide-reset-btn';
  resetBtn.textContent = '↺ Reset';
  resetBtn.title = 'Restore example default';

  actions.append(resetBtn, createCopyControl(textareaId));
  header.append(titleGroup, actions);

  const textarea = document.createElement('textarea');
  textarea.id = textareaId;
  textarea.className = 'guide-code-editor';
  textarea.spellcheck = false;
  textarea.setAttribute('aria-label', `Live editable ${options.title}`);
  textarea.setAttribute('aria-invalid', 'false');
  textarea.value = baselineValue;

  const footer = document.createElement('div');
  footer.className = 'guide-code-footer';

  const statusEl = document.createElement('div');
  statusEl.id = errorId;
  statusEl.className = 'guide-code-status';
  statusEl.setAttribute('role', 'status');
  statusEl.textContent = defaultHint;
  footer.appendChild(statusEl);

  wrap.append(header, textarea, footer);

  const setErrorState = (errMsg: string | null) => {
    if (errMsg) {
      textarea.setAttribute('aria-invalid', 'true');
      textarea.setAttribute('aria-describedby', errorId);
      wrap.classList.add('guide-code-wrap--error');
      statusEl.classList.add('is-error');
      statusEl.textContent = errMsg;
    } else {
      textarea.setAttribute('aria-invalid', 'false');
      textarea.removeAttribute('aria-describedby');
      wrap.classList.remove('guide-code-wrap--error');
      statusEl.classList.remove('is-error');
      statusEl.textContent = defaultHint;
    }
  };

  const runButton = document.createElement('button');
  runButton.type = 'button';
  runButton.className = 'guide-reset-btn';
  runButton.textContent = 'Run callback edits';

  let editVersion = 0;
  let callbackError: string | null = null;
  const reportCallbackError = (error: unknown) => {
    if (!wrap.isConnected) return;
    callbackError = error instanceof Error ? error.message : 'Could not run callback edits';
    setErrorState(callbackError);
  };

  const applyCurrent = (compileCallback?: GuideCallbackCompiler) => {
    editVersion++;
    callbackError = null;
    runButton.remove();
    try {
      const result = options.onApply(textarea.value, compileCallback, reportCallbackError);
      setErrorState(callbackError ?? (typeof result === 'string' ? result : null));
      if (typeof result === 'object' && result.pendingCallbacks) {
        statusEl.textContent = 'Run your JavaScript callback edits to update the preview.';
        actions.prepend(runButton);
      }
    } catch (err) {
      setErrorState(err instanceof Error ? err.message : 'Invalid input');
    }
  };

  textarea.addEventListener('input', () => applyCurrent());
  runButton.addEventListener('click', async () => {
    const version = editVersion;
    runButton.disabled = true;
    statusEl.textContent = 'Loading the callback preview…';
    textarea.focus();
    try {
      const { loadGuideCallbackCompiler } = await import('./callback-runtime');
      const compiler = await loadGuideCallbackCompiler();
      if (version === editVersion && wrap.isConnected) applyCurrent(compiler);
    } catch (error) {
      if (version === editVersion) reportCallbackError(error);
    } finally {
      runButton.disabled = false;
    }
  });

  resetBtn.addEventListener('click', () => {
    editVersion++;
    runButton.remove();
    if (options.onReset) {
      options.onReset();
      setErrorState(null);
      return;
    }
    textarea.value = baselineValue;
    applyCurrent();
  });

  return {
    element: wrap,
    textarea,
    setValue: (nextValue, opts = {}) => {
      const trimmed = nextValue.trim();
      if (opts.resetBaseline !== false) {
        baselineValue = trimmed;
      }
      if (opts.preserveFocus && document.activeElement === textarea) {
        return;
      }
      editVersion++;
      textarea.value = trimmed;
      runButton.remove();
      setErrorState(null);
    },
    setTitle: (nextTitle) => {
      titleEl.textContent = nextTitle;
      textarea.setAttribute('aria-label', `Live editable ${nextTitle}`);
    },
    getValue: () => textarea.value,
    applyCurrent
  };
}

// ============================================================================
// Live JS Config Editor (preserves functions + named layer reordering)
// ============================================================================
export interface LiveConfigEditorOptions<T extends Record<string, any> = Record<string, any>> {
  title: string;
  initialConfig: T;
  /** Assignment prefix displayed before the config object (default: `'chart.config ='`). */
  assignPrefix?: string;
  hint?: string;
  /** Optional map of layer names/tokens to live custom layer functions/objects so users can reorder or restore them in `layers[]`. */
  layerRegistry?: Record<string, any>;
  onConfigChange: (nextConfig: T) => void;
  onReset?: () => void;
}

export interface LiveConfigEditorHandle<T extends Record<string, any> = Record<string, any>>
  extends LiveCodeEditorHandle {
  syncConfig: (
    nextConfig: T,
    opts?: { resetBaseline?: boolean; preserveFocus?: boolean; title?: string }
  ) => void;
}

export function createLiveConfigEditor<T extends Record<string, any> = Record<string, any>>(
  options: LiveConfigEditorOptions<T>
): LiveConfigEditorHandle<T> {
  let activeConfig: T = options.initialConfig;
  const assignPrefix = options.assignPrefix ?? 'chart.config =';

  const editor = createLiveCodeEditor({
    title: options.title,
    language: 'config',
    initialValue: formatGuideConfigAssignment(options.initialConfig, assignPrefix),
    hint:
      options.hint ??
      'Live editable chart.config — modify data, colors, labels, or options to update the chart immediately.',
    onReset: options.onReset,
    onApply: (rawValue, compileCallback, onCallbackError) => {
      let parsed: ReturnType<typeof parseGuideConfig>;
      try {
        parsed = parseGuideConfig(rawValue, activeConfig, {
          layerRegistry: options.layerRegistry,
          compileCallback,
          onCallbackError
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Syntax error';
        return `Waiting for valid chart.config: ${message}`;
      }
      if (parsed.hasPendingCallbacks) return { pendingCallbacks: true };

      options.onConfigChange(parsed.config as T);
      activeConfig = parsed.config as T;
    }
  });

  return {
    ...editor,
    syncConfig: (nextConfig, opts = {}) => {
      activeConfig = nextConfig;
      if (opts.title) editor.setTitle(opts.title);
      editor.setValue(formatGuideConfigAssignment(nextConfig, assignPrefix), {
        resetBaseline: opts.resetBaseline,
        preserveFocus: opts.preserveFocus
      });
    }
  };
}
