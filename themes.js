export const THEMES = Object.freeze([
  { id: 'dark', name: 'Forest', mode: 'dark', chrome: '#15231f' },
  { id: 'light', name: 'Meadow', mode: 'light', chrome: '#ffffff' },
  { id: 'ocean', name: 'Ocean', mode: 'dark', chrome: '#122433' },
  { id: 'twilight', name: 'Twilight', mode: 'dark', chrome: '#241b2a' },
  { id: 'sand', name: 'Sand', mode: 'light', chrome: '#f6eddb' }
]);

export function getTheme(id) {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}
