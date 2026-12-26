/**
 * Sanitizes untrusted SVG strings before storing or rendering inside the app.
 * Blocks scripts, event handlers, foreignObject, embedded frames, and unsafe URI schemes.
 */
export function sanitizeSvg(raw: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.toLowerCase().includes('<svg')) return null;

  let safe = trimmed
    // Strip XML declarations and DOCTYPE entity expansions
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    // Remove dangerous elements completely
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/<link[\s\S]*?>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    // Strip inline event handlers (onclick, onload, onerror, etc.)
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Strip javascript:, vbscript:, and data: href/xlink:href attributes
    .replace(/\s+(?:xlink:)?href\s*=\s*("(?:\s*(?:javascript|vbscript|data):[^"]*)"|'(?:\s*(?:javascript|vbscript|data):[^']*)'|(?:\s*(?:javascript|vbscript|data):[^\s>]+))/gi, '');

  // Ensure root tag is an <svg> element
  const openIdx = safe.toLowerCase().indexOf('<svg');
  const closeIdx = safe.toLowerCase().lastIndexOf('</svg>');
  if (openIdx === -1 || closeIdx === -1 || closeIdx <= openIdx) {
    return null;
  }
  safe = safe.slice(openIdx, closeIdx + 6);
  return safe;
}

export function svgToDataUrl(svg: string): string {
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22');
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}
