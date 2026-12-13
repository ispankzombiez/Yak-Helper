export const THEMES = Object.freeze([
  { id: 'dark', name: 'Forest', mode: 'dark', chrome: '#183a32' },
  { id: 'light', name: 'Meadow', mode: 'light', chrome: '#f8f6e8' },
  { id: 'ocean', name: 'Ocean', mode: 'dark', chrome: '#173b48' },
  { id: 'twilight', name: 'Twilight', mode: 'dark', chrome: '#332640' },
  { id: 'sand', name: 'Sand', mode: 'light', chrome: '#fff6e2' }
]);

export function getTheme(id) {
  return THEMES.find((theme) => theme.id === id) ?? THEMES.find((theme) => theme.id === 'ocean');
}
