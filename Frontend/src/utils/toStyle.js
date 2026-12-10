export function toStyle(css) {
  const out = {};
  String(css || '')
    .split(/;(?![^(]*\))/)
    .forEach((decl) => {
      const i = decl.indexOf(':');
      if (i < 0) return;
      const key = decl.slice(0, i).trim();
      const value = decl.slice(i + 1).trim();
      if (!key) return;
      const name = key.startsWith('--') ? key : key.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
      out[name] = value;
    });
  return out;
}
