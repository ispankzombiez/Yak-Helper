import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stampAssetUrls } from '../scripts/stamp-assets.js';

test('Pages asset stamping updates local HTML, module, and catalog URLs', async () => {
  const revision = 'abc123';
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  const stampedHtml = stampAssetUrls('index.html', html, revision);
  const stampedApp = stampAssetUrls('app.js', app, revision);
  assert.match(stampedHtml, /href="styles\.css\?v=abc123"/);
  assert.match(stampedHtml, /src="app\.js\?v=abc123"/);
  assert.match(stampedApp, /from '\.\/themes\.js\?v=abc123'/);
  assert.match(stampedApp, /fetch\('\.\/yakkamon-catalog\.json\?v=abc123'\)/);
  assert.match(stampedApp, /fetch\('\.\/game-tools-data\.json\?v=abc123'\)/);
  assert.equal(stampAssetUrls('app.js', stampedApp, revision), stampedApp);
  assert.throws(() => stampAssetUrls('app.js', app, '../bad'), TypeError);
});

test('asset stamping leaves external URLs and unrelated content alone', () => {
  const js = `import x from 'https://example.com/a.js';\nimport './local.js';\nfetch('./catalog.json');`;
  assert.equal(stampAssetUrls('a.js', js, '123'), `import x from 'https://example.com/a.js';\nimport './local.js?v=123';\nfetch('./catalog.json?v=123');`);
  assert.equal(stampAssetUrls('data.json', '{"x":1}', '123'), '{"x":1}');
});
