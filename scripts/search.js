// scripts/search.js
// This handles regex-based searching and highlighting for records


function escapeHtml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Accepts plain text or /pattern/flags format
export function compileRegex(input, flags = 'i') {
  if (!input || String(input).trim() === '') return null;
  const str = String(input);
  if (str.length > 200) return null; // prevent excessive patterns

  try {
    const slashMatch = str.match(/^\/(.+)\/([gimsuy]*)$/);
    if (slashMatch) {
      // Extract pattern and flags if in /pattern/flags format
      const useFlags = flags || slashMatch[2] || 'i';
      return new RegExp(slashMatch[1], useFlags);
    }
    // Otherwise, treat input as a normal string
    return new RegExp(str, flags);
  } catch (e) {
    // If invalid regex, use escaped literal version instead
    try {
      const escaped = str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(escaped, flags);
    } catch {
      return null;
    }
  }
}

// Highlight all matches of a regex in a text string
export function highlight(text, re) {
  if (!re) return escapeHtml(text);
  const escaped = escapeHtml(text);

  // Ensure regex is global to match all occurrences
  let flags = (re.flags || '');
  if (!flags.includes('g')) {
    try {
      re = new RegExp(re.source, flags + 'g');
    } catch {
      // keep the original regex if this fails
    }
  }

  return escaped.replace(re, (m) => `<mark>${escapeHtml(m)}</mark>`);
}

// Test if a record matches a regex in any of its searchable fields
export function recordMatches(record, re) {
  if (!re) return true;
  const fields = ['description', 'category', 'date', 'amount'];

  return fields.some(f => {
    const val = String(record[f] ?? '');
    try {
      return re.test(val);
    } catch {
      return false;
    }
  });
}
