import { renderChartStatusTag } from '../catalog';
import {
  getStudioTagLabel,
  searchStudioItems,
  STUDIO_SEARCH_TAGS,
  type StudioSearchItem,
  type StudioSearchScope
} from './search-index';

export interface StudioSearchController {
  readonly dialog: HTMLDialogElement;
  readonly input: HTMLInputElement;
  open: (initialQuery?: string) => void;
  close: () => void;
  destroy: () => void;
}

export interface StudioSearchOptions {
  trigger?: HTMLButtonElement | null;
  container?: HTMLElement;
  onNavigate?: (item: StudioSearchItem) => void;
}

const SEARCH_ICON_SVG = `
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
    <circle cx="7" cy="7" r="4.75" stroke="currentColor" stroke-width="1.6"/>
    <path d="M10.75 10.75L14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  </svg>
`;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isMacPlatform(): boolean {
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    navigator.userAgent ??
    '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

function appendHighlightedText(
  container: HTMLElement,
  text: string,
  tokens: readonly string[]
): void {
  const uniqueTokens = [...new Set(tokens.filter((token) => token.length > 0))]
    .sort((a, b) => b.length - a.length);
  if (uniqueTokens.length === 0) {
    container.textContent = text;
    return;
  }

  const pattern = new RegExp(`(${uniqueTokens.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  const tokenSet = new Set(uniqueTokens.map((t) => t.toLowerCase()));

  for (const part of parts) {
    if (!part) continue;
    if (tokenSet.has(part.toLowerCase())) {
      const mark = document.createElement('mark');
      mark.className = 'studio-search-mark';
      mark.textContent = part;
      container.appendChild(mark);
    } else {
      container.appendChild(document.createTextNode(part));
    }
  }
}

export function initStudioSearch(options: StudioSearchOptions = {}): StudioSearchController {
  const trigger =
    options.trigger !== undefined
      ? options.trigger
      : (document.getElementById('studio-search-trigger') as HTMLButtonElement | null);
  const container = options.container ?? document.body;

  // Sync platform shortcut hint in trigger button
  const triggerKbd = trigger?.querySelector<HTMLElement>('.studio-search-kbd');
  if (triggerKbd) {
    triggerKbd.textContent = isMacPlatform() ? '⌘K' : 'Ctrl K';
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'studio-search-dialog';
  dialog.className = 'studio-search-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'studio-search-title');
  trigger?.setAttribute('aria-controls', dialog.id);

  dialog.innerHTML = `
    <div class="studio-search-shell">
      <h1 id="studio-search-title" class="visually-hidden">Search charts and guides</h1>

      <div class="studio-search-header">
        <span class="studio-search-header-icon">${SEARCH_ICON_SVG}</span>
        <label for="studio-search-input" class="visually-hidden">Search charts and guides</label>
        <input
          type="search"
          id="studio-search-input"
          class="studio-search-input"
          placeholder="Search charts, guides, or #tags…"
          autocomplete="off"
          spellcheck="false"
          autofocus
          role="combobox"
          aria-expanded="true"
          aria-controls="studio-search-results"
          aria-autocomplete="list"
        />
        <button type="button" class="studio-search-clear" hidden aria-label="Clear search and tags">
          Clear
        </button>
        <button type="button" class="studio-search-close" aria-label="Close search">
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      <div class="studio-search-controls">
        <div class="studio-search-scopes" role="group" aria-label="Filter by type">
          <button type="button" class="studio-search-scope" data-scope="all" aria-pressed="true">
            <span>All</span>
            <span class="studio-search-scope-count" data-scope-count="all">0</span>
          </button>
          <button type="button" class="studio-search-scope" data-scope="chart" aria-pressed="false">
            <span>Chart Types</span>
            <span class="studio-search-scope-count" data-scope-count="chart">0</span>
          </button>
          <button type="button" class="studio-search-scope" data-scope="guide" aria-pressed="false">
            <span>Guides &amp; Resources</span>
            <span class="studio-search-scope-count" data-scope-count="guide">0</span>
          </button>
        </div>

        <div class="studio-search-tags-bar">
          <div class="studio-search-tags-header">
            <span class="studio-search-tags-label">Tags</span>
            <button type="button" class="studio-search-tags-toggle" aria-expanded="false">
              Show all tags
            </button>
          </div>
          <div class="studio-search-tags-list" role="group" aria-label="Filter by tag"></div>
        </div>
      </div>

      <p class="visually-hidden" role="status" aria-live="polite" id="studio-search-status"></p>

      <div
        id="studio-search-results"
        class="studio-search-results"
        role="listbox"
        aria-label="Search results"
      ></div>

      <footer class="studio-search-footer" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
        <span><kbd>↵</kbd> Open</span>
        <span><kbd>Esc</kbd> Close</span>
        <span><code>#tag</code> Filter by tag</span>
      </footer>
    </div>
  `;

  container.appendChild(dialog);

  const input = dialog.querySelector<HTMLInputElement>('#studio-search-input')!;
  const clearBtn = dialog.querySelector<HTMLButtonElement>('.studio-search-clear')!;
  const closeBtn = dialog.querySelector<HTMLButtonElement>('.studio-search-close')!;
  const scopesWrap = dialog.querySelector<HTMLElement>('.studio-search-scopes')!;
  const tagsList = dialog.querySelector<HTMLElement>('.studio-search-tags-list')!;
  const tagsToggle = dialog.querySelector<HTMLButtonElement>('.studio-search-tags-toggle')!;
  const resultsWrap = dialog.querySelector<HTMLElement>('#studio-search-results')!;
  const statusEl = dialog.querySelector<HTMLElement>('#studio-search-status')!;

  let activeScope: StudioSearchScope = 'all';
  let selectedTags: string[] = [];
  let showAllTags = false;
  let renderedItems: StudioSearchItem[] = [];
  let activeIndex = 0;

  function navigateToItem(item: StudioSearchItem): void {
    close();
    if (options.onNavigate) {
      options.onNavigate(item);
      return;
    }
    if (item.external) {
      window.open(item.href, '_blank', 'noopener,noreferrer');
    } else {
      window.location.hash = item.href;
    }
  }

  function toggleTag(tagId: string): void {
    const normalized = tagId.toLowerCase();
    if (selectedTags.includes(normalized)) {
      selectedTags = selectedTags.filter((tag) => tag !== normalized);
    } else {
      selectedTags = [...selectedTags, normalized];
    }
    activeIndex = 0;
    render();
  }

  function resetFilters(): void {
    input.value = '';
    activeScope = 'all';
    selectedTags = [];
    activeIndex = 0;
    render();
    input.focus();
  }

  const tagButtons = new Map<string, HTMLButtonElement>();
  for (const tag of STUDIO_SEARCH_TAGS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'studio-search-tag-chip';
    btn.dataset.tag = tag.id;
    btn.dataset.tagCategory = tag.category;
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = `<span class="studio-search-tag-hash" aria-hidden="true">#</span><span></span>`;
    btn.lastElementChild!.textContent = tag.label;
    tagButtons.set(tag.id, btn);
    tagsList.appendChild(btn);
  }

  function renderTags(): void {
    tagsToggle.textContent = showAllTags
      ? 'Fewer tags'
      : `All tags (${STUDIO_SEARCH_TAGS.length})`;
    tagsToggle.setAttribute('aria-expanded', String(showAllTags));

    for (const tag of STUDIO_SEARCH_TAGS) {
      const btn = tagButtons.get(tag.id);
      if (!btn) continue;
      const isSelected = selectedTags.includes(tag.id);
      btn.hidden = !(showAllTags || tag.featured || isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    }
  }

  function syncActiveOption(scrollIntoView = false): void {
    const optionsList = resultsWrap.querySelectorAll<HTMLElement>('.studio-search-item');
    if (optionsList.length === 0) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    activeIndex = Math.max(0, Math.min(activeIndex, optionsList.length - 1));
    let activeEl: HTMLElement | null = null;
    optionsList.forEach((el, idx) => {
      const isSelected = idx === activeIndex;
      el.setAttribute('aria-selected', String(isSelected));
      el.classList.toggle('is-active', isSelected);
      if (isSelected) activeEl = el;
    });
    if (activeEl) {
      const activeNode = activeEl as HTMLElement;
      input.setAttribute('aria-activedescendant', activeNode.id);
      if (scrollIntoView && typeof activeNode.scrollIntoView === 'function') {
        activeNode.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function createResultElement(
    item: StudioSearchItem,
    flatIndex: number,
    queryTokens: readonly string[]
  ): HTMLElement {
    const row = document.createElement('div');
    row.className = 'studio-search-item';
    row.id = `studio-search-option-${flatIndex}`;
    row.setAttribute('role', 'option');
    row.dataset.index = String(flatIndex);
    row.dataset.itemKey = item.key;

    const link = document.createElement('a');
    link.className = 'studio-search-item-link';
    link.href = item.href;
    link.tabIndex = -1;
    if (item.external) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }

    const head = document.createElement('div');
    head.className = 'studio-search-item-head';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'studio-search-item-title-wrap';

    if (item.icon) {
      const iconSpan = document.createElement('span');
      iconSpan.className = 'studio-search-item-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = item.icon;
      titleWrap.appendChild(iconSpan);
    }

    const titleEl = document.createElement('span');
    titleEl.className = 'studio-search-item-title';
    appendHighlightedText(titleEl, item.title, queryTokens);
    titleWrap.appendChild(titleEl);

    if (item.status) {
      const badgeHolder = document.createElement('span');
      badgeHolder.innerHTML = renderChartStatusTag(item.status);
      if (badgeHolder.firstElementChild) {
        titleWrap.appendChild(badgeHolder.firstElementChild);
      }
    } else if (item.groupTitle) {
      const groupBadge = document.createElement('span');
      groupBadge.className = 'studio-search-group-badge';
      groupBadge.textContent = item.groupTitle;
      titleWrap.appendChild(groupBadge);
    }

    const arrow = document.createElement('span');
    arrow.className = 'studio-search-item-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = item.external ? '↗' : '→';

    head.append(titleWrap, arrow);
    link.appendChild(head);

    if (item.tagName) {
      const code = document.createElement('code');
      code.className = 'studio-search-tagname';
      code.textContent = `<${item.tagName}>`;
      link.appendChild(code);
    }

    const summary = document.createElement('p');
    summary.className = 'studio-search-item-summary';
    appendHighlightedText(summary, item.summary, queryTokens);
    link.appendChild(summary);

    row.appendChild(link);

    if (item.tags.length > 0) {
      const tagRow = document.createElement('div');
      tagRow.className = 'studio-search-item-tags';
      for (const tagId of item.tags) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'studio-search-tag-pill';
        pill.dataset.tag = tagId;
        pill.setAttribute('aria-pressed', String(selectedTags.includes(tagId)));
        pill.textContent = `#${getStudioTagLabel(tagId)}`;
        tagRow.appendChild(pill);
      }
      row.appendChild(tagRow);
    }

    return row;
  }

  function render(): void {
    const result = searchStudioItems({
      query: input.value,
      scope: activeScope,
      tags: selectedTags
    });

    renderedItems = result.items;
    clearBtn.hidden = input.value.trim().length === 0 && selectedTags.length === 0 && activeScope === 'all';

    // Update scope buttons and live counts
    scopesWrap.querySelectorAll<HTMLButtonElement>('.studio-search-scope').forEach((btn) => {
      const scope = btn.dataset.scope as StudioSearchScope;
      btn.setAttribute('aria-pressed', String(scope === activeScope));
      const countEl = btn.querySelector<HTMLElement>('[data-scope-count]');
      if (countEl) {
        countEl.textContent = String(result.counts[scope]);
      }
    });

    renderTags();

    if (result.items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'studio-search-empty';
      const msg = document.createElement('p');
      msg.textContent = 'No matching charts or guides found.';
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'studio-search-reset-btn';
      reset.textContent = 'Reset search & tags';
      reset.addEventListener('click', resetFilters);
      empty.append(msg, reset);
      resultsWrap.replaceChildren(empty);
      statusEl.textContent = 'No matching charts or guides found.';
      input.removeAttribute('aria-activedescendant');
      return;
    }

    const fragment = document.createDocumentFragment();
    let flatIndex = 0;

    const appendSection = (headingText: string, sectionItems: StudioSearchItem[]) => {
      if (sectionItems.length === 0) return;
      if (activeScope === 'all') {
        const heading = document.createElement('div');
        heading.className = 'studio-search-section-heading';
        heading.setAttribute('aria-hidden', 'true');
        heading.innerHTML = `<span></span><span class="studio-search-section-count"></span>`;
        heading.firstElementChild!.textContent = headingText;
        heading.lastElementChild!.textContent = String(sectionItems.length);
        fragment.appendChild(heading);
      }
      for (const item of sectionItems) {
        fragment.appendChild(createResultElement(item, flatIndex++, result.queryTokens));
      }
    };

    if (activeScope === 'all') {
      const charts = result.items.filter((item) => item.kind === 'chart');
      const guides = result.items.filter((item) => item.kind === 'guide');
      appendSection('Chart Types', charts);
      appendSection('Guides & Resources', guides);
      renderedItems = [...charts, ...guides];
    } else {
      appendSection(activeScope === 'chart' ? 'Chart Types' : 'Guides & Resources', result.items);
    }

    resultsWrap.replaceChildren(fragment);
    statusEl.textContent = `${renderedItems.length} ${renderedItems.length === 1 ? 'result' : 'results'}`;
    activeIndex = Math.min(activeIndex, Math.max(0, renderedItems.length - 1));
    syncActiveOption(false);
  }

  function open(initialQuery?: string): void {
    if (typeof initialQuery === 'string') {
      input.value = initialQuery;
      activeIndex = 0;
    }
    render();
    if (!dialog.open) {
      dialog.showModal();
    }
    input.focus();
    input.select();
  }

  function close(): void {
    if (dialog.open) {
      dialog.close();
    }
  }

  // Wire trigger button
  const handleTriggerClick = () => open();
  trigger?.addEventListener('click', handleTriggerClick);

  // Wire close & clear buttons
  closeBtn.addEventListener('click', close);
  clearBtn.addEventListener('click', resetFilters);

  // Wire scope selector
  scopesWrap.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('.studio-search-scope');
    if (!btn) return;
    activeScope = (btn.dataset.scope as StudioSearchScope) ?? 'all';
    activeIndex = 0;
    render();
  });

  // Wire tag bar & toggle
  tagsToggle.addEventListener('click', () => {
    showAllTags = !showAllTags;
    renderTags();
  });

  tagsList.addEventListener('click', (event) => {
    const chip = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('.studio-search-tag-chip');
    if (!chip?.dataset.tag) return;
    toggleTag(chip.dataset.tag);
  });

  // Wire search input & keyboard navigation (IME-safe Enter)
  input.addEventListener('input', () => {
    activeIndex = 0;
    render();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      if (renderedItems.length === 0) return;
      event.preventDefault();
      activeIndex = (activeIndex + 1) % renderedItems.length;
      syncActiveOption(true);
    } else if (event.key === 'ArrowUp') {
      if (renderedItems.length === 0) return;
      event.preventDefault();
      activeIndex = (activeIndex - 1 + renderedItems.length) % renderedItems.length;
      syncActiveOption(true);
    } else if (event.key === 'Home' && renderedItems.length > 0 && input.value.length === 0) {
      event.preventDefault();
      activeIndex = 0;
      syncActiveOption(true);
    } else if (event.key === 'End' && renderedItems.length > 0 && input.value.length === 0) {
      event.preventDefault();
      activeIndex = renderedItems.length - 1;
      syncActiveOption(true);
    } else if (event.key === 'Enter') {
      // IME-safe Enter handling (covers Safari's keyCode 229 ordering)
      if (event.isComposing || event.keyCode === 229) {
        return;
      }
      const target = renderedItems[activeIndex];
      if (!target) return;
      event.preventDefault();
      navigateToItem(target);
    }
  });

  // Wire clicks & hover highlight on results list
  resultsWrap.addEventListener('click', (event) => {
    const tagPill = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>(
      '.studio-search-tag-pill'
    );
    if (tagPill?.dataset.tag) {
      event.preventDefault();
      toggleTag(tagPill.dataset.tag);
      return;
    }

    const link = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
      '.studio-search-item-link'
    );
    if (!link) return;
    const itemEl = link.closest<HTMLElement>('.studio-search-item');
    const idx = Number(itemEl?.dataset.index ?? -1);
    const item = renderedItems[idx];
    if (!item) return;

    if (options.onNavigate) {
      event.preventDefault();
      navigateToItem(item);
      return;
    }

    close();
  });

  resultsWrap.addEventListener('pointermove', (event) => {
    const row = (event.target as HTMLElement | null)?.closest<HTMLElement>('.studio-search-item');
    if (!row) return;
    const idx = Number(row.dataset.index);
    if (Number.isInteger(idx) && idx !== activeIndex) {
      activeIndex = idx;
      syncActiveOption(false);
    }
  });

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
  const supportsClosedBy =
    typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
  let pressedOutside = false;
  const isOutsideDialog = (event: PointerEvent): boolean => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };
  const handlePointerDown = (event: PointerEvent) => {
    pressedOutside = isOutsideDialog(event);
  };
  const handlePointerUp = (event: PointerEvent) => {
    if (pressedOutside && isOutsideDialog(event)) {
      close();
    }
    pressedOutside = false;
  };
  if (!supportsClosedBy) {
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
  }

  // Global keyboard shortcuts: Cmd/Ctrl+K or '/'
  const handleGlobalKeydown = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) {
        close();
      } else {
        open();
      }
      return;
    }

    if (
      event.key === '/' &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !dialog.open &&
      !isEditableTarget(event.target)
    ) {
      event.preventDefault();
      open();
    }
  };
  window.addEventListener('keydown', handleGlobalKeydown);

  const destroy = () => {
    trigger?.removeEventListener('click', handleTriggerClick);
    window.removeEventListener('keydown', handleGlobalKeydown);
    if (!supportsClosedBy) {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    }
    dialog.remove();
  };

  return { open, close, destroy, dialog, input };
}
