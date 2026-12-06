import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

test('Pages artifact includes the site and all locally imported modules and data', async () => {
  const root = new URL('../', import.meta.url);
  const workflow = await readFile(new URL('.github/workflows/pages.yml', root), 'utf8');
  const line = workflow.split('\n').map((item) => item.trim()).find((item) => item.startsWith('cp ') && item.endsWith(' _site/'));
  assert.ok(line, 'Pages workflow must list the static website files');
  const files = new Set(line.split(/\s+/).slice(1, -1));
  const required = new Set(['index.html', 'styles.css', 'app.js']);
  const queue = ['app.js'];
  while (queue.length) {
    const file = queue.shift();
    const source = await readFile(new URL(file, root), 'utf8');
    for (const match of source.matchAll(/(?:from\s+|fetch\()\s*['"]\.\/([^'"]+)['"]/g)) {
      const dependency = match[1];
      if (required.has(dependency)) continue;
      required.add(dependency);
      if (dependency.endsWith('.js')) queue.push(dependency);
    }
  }
  for (const file of required) {
    assert.ok(files.has(file), `${file} is missing from the Pages artifact`);
    await access(new URL(file, root));
  }
});
