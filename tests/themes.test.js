import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { THEMES, getTheme } from '../themes.js';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const bootstrap = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];

test('all themes initialize before styles using their correct light or dark mode', () => {
  assert.ok(bootstrap, 'theme bootstrap must exist');
  assert.equal(new Set(THEMES.map((theme) => theme.id)).size, THEMES.length);
  for (const theme of THEMES) {
    const root = { dataset: {} };
    runInNewContext(bootstrap, { document: { documentElement: root }, localStorage: { getItem: () => theme.id } });
    assert.equal(root.dataset.palette, theme.id);
    assert.equal(root.dataset.theme, theme.mode);
    assert.equal(root.dataset.customTheme, ['dark', 'light'].includes(theme.id) ? undefined : theme.id);
  }
});

test('legacy preferences, invalid values and unavailable storage have safe fallbacks', () => {
  assert.equal(getTheme('dark').name, 'Forest');
  assert.equal(getTheme('light').name, 'Meadow');
  assert.equal(getTheme('unknown').id, 'ocean');
  for (const localStorage of [{ getItem: () => null }, { getItem: () => 'unknown' }, { getItem: () => { throw new Error('blocked'); } }]) {
    const root = { dataset: {} };
    runInNewContext(bootstrap, { document: { documentElement: root }, localStorage });
    assert.equal(root.dataset.palette, 'ocean');
    assert.equal(root.dataset.theme, 'dark');
    assert.equal(root.dataset.customTheme, 'ocean');
  }
});

test('play-inspired theme covers the saved palettes and overview shortcuts', async () => {
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /--yak-bg:/);
  assert.match(css, /html\[data-theme="dark"\]\s*\{[^}]*--yak-bg:/s);
  for (const id of ['ocean', 'twilight', 'sand']) {
    assert.match(css, new RegExp(`html\\[data-custom-theme="${id}"\\]\\s*\\{[^}]*--yak-bg:`));
  }
  assert.match(css, /yakkamon\.com\/images\/brand\/meadow_backdrop\.png/);
  for (const page of ['creatures', 'skills', 'definitions']) assert.match(html, new RegExp(`href="#${page}"`));
});
