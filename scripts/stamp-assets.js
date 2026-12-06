import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// GitHub Pages can cache files for a short period. Give every local runtime
// asset the same commit-specific URL so an update cannot mix old and new code.
export function stampAssetUrls(filename, content, revision) {
  if (!/^[A-Za-z0-9_-]+$/.test(revision)) throw new TypeError('Invalid asset revision.');
  const suffix = `?v=${revision}`;
  if (filename === 'index.html') {
    return content.replace(/(\b(?:src|href)=["'])(\.\/)?(app\.js|styles\.css)(?:\?[^"']*)?(["'])/g,
      (_, prefix, relative, asset, quote) => `${prefix}${relative ?? ''}${asset}${suffix}${quote}`);
  }
  if (!filename.endsWith('.js')) return content;
  return content
    .replace(/(\bfrom\s*["'])(\.\/[^"'?#]+\.js)(?:\?[^"']*)?(["'])/g, (_, prefix, asset, quote) => `${prefix}${asset}${suffix}${quote}`)
    .replace(/(\bimport\s*(?:\(\s*)?["'])(\.\/[^"'?#]+\.js)(?:\?[^"']*)?(["'])/g, (_, prefix, asset, quote) => `${prefix}${asset}${suffix}${quote}`)
    .replace(/(\bfetch\s*\(\s*["'])(\.\/[^"'?#]+\.json)(?:\?[^"']*)?(["'])/g, (_, prefix, asset, quote) => `${prefix}${asset}${suffix}${quote}`);
}

export async function stampDirectory(directory, revision) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isFile() || (entry.name !== 'index.html' && !entry.name.endsWith('.js'))) continue;
    const path = resolve(directory, entry.name);
    const original = await readFile(path, 'utf8');
    const stamped = stampAssetUrls(entry.name, original, revision);
    if (stamped !== original) await writeFile(path, stamped, 'utf8');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , directory, revision] = process.argv;
  if (!directory || !revision) throw new Error('Usage: node scripts/stamp-assets.js <directory> <revision>');
  await stampDirectory(directory, revision);
}
