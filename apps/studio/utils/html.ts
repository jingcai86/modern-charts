export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeHtmlAttribute(raw: string): string {
  return escapeHtml(raw)
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
