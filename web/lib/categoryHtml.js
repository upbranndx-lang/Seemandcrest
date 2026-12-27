const ALLOWED = new Set(['h1', 'h2', 'h3', 'p', 'br', 'strong', 'em', 'b', 'i', 'ul', 'ol', 'li', 'a']);
const VOID = new Set(['br']);

export function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function looksLikeHtml(value) {
  return /<\/?[a-z][\s\S]*>/i.test(String(value || ''));
}

export function plainToHtml(value) {
  return String(value || '')
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function safeHref(value) {
  const href = String(value || '').trim();
  if (!href) return '';
  if (href.startsWith('/') || href.startsWith('#') || href.startsWith('mailto:')) return href;
  if (/^https?:\/\//i.test(href)) return href;
  return '';
}

function readAttr(source, name) {
  const match = String(source || '').match(new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return match ? (match[2] ?? match[3] ?? match[4] ?? '') : '';
}

export function sanitizeCategoryHtml(value) {
  const source = looksLikeHtml(value) ? String(value || '') : plainToHtml(value);
  const tokens = source.match(/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g) || [];
  const stack = [];
  let html = '';
  let skip = '';
  for (const token of tokens) {
    if (token.startsWith('<!--')) continue;
    if (token[0] !== '<') {
      if (!skip) html += escapeHtml(token);
      continue;
    }
    const closing = token.startsWith('</');
    const name = (token.match(/^<\/?([a-zA-Z0-9]+)/) || [])[1]?.toLowerCase();
    if (name === 'script' || name === 'style') {
      skip = closing ? '' : name;
      continue;
    }
    if (skip) continue;
    if (!name || !ALLOWED.has(name)) continue;
    if (closing) {
      if (stack[stack.length - 1] !== name) continue;
      stack.pop();
      html += `</${name}>`;
      continue;
    }
    if (VOID.has(name)) {
      html += '<br>';
      continue;
    }
    if (name === 'a') {
      const href = safeHref(readAttr(token, 'href'));
      if (!href) continue;
      const external = /^https?:\/\//i.test(href);
      html += `<a href="${escapeHtml(href)}"${external ? ' rel="noopener noreferrer"' : ''}>`;
      stack.push(name);
      continue;
    }
    html += `<${name}>`;
    stack.push(name);
  }
  while (stack.length) html += `</${stack.pop()}>`;
  return html;
}

export function categoryHtml(value) {
  return sanitizeCategoryHtml(value).trim();
}
