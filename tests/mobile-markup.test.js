import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mobile Browse menu and main tabs cover the same site sections', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const menu = html.match(/<details class="mobile-menu"[^>]*>.*?<\/details>/s)?.[0];
  const tabs = html.match(/<nav class="page-tabs"[^>]*>.*?<\/nav>/s)?.[0];
  assert.ok(menu?.includes('<summary>Browse'), 'mobile menu must have a native summary');
  assert.ok(tabs, 'main tab navigation must exist');
  const links = (fragment) => [...fragment.matchAll(/data-page-link="([^"]+)"/g)].map((match) => match[1]).sort();
  const sections = [...html.matchAll(/id="([^"]+)"\s+data-page(?:\s|>)/g)].map((match) => match[1]).sort();
  assert.deepEqual(links(menu), sections);
  assert.deepEqual(links(tabs), sections);
});
