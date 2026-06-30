export function escapeHtml(s) {
  // Kept for parity with the original; in React we mostly avoid needing
  // this since JSX escapes text content automatically. Useful if you ever
  // need to build raw HTML strings.
  return (s || '').toString().replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function scoreColor(score) {
  if (score >= 75) return 'var(--pass)';
  if (score >= 50) return 'var(--warn)';
  return 'var(--fail)';
}

export function scoreDimBg(score) {
  if (score >= 75) return '#E3F5F2';
  if (score >= 50) return '#FCF1DE';
  return '#FBE5E5';
}

export function verdictColors(label) {
  const l = (label || '').toLowerCase();
  if (l.includes('strong')) return { fg: 'var(--pass)', bg: '#E3F5F2' };
  if (l.includes('good')) return { fg: '#2E8F77', bg: '#E9F6F0' };
  if (l.includes('partial')) return { fg: 'var(--warn)', bg: '#FCF1DE' };
  return { fg: 'var(--fail)', bg: '#FBE5E5' };
}
