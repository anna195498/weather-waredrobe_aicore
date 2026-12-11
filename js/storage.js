// Хранение данных в localStorage. Любая ошибка браузера не должна ронять приложение.
const KEY = 'ww.v1';
const DEFAULTS = {
  items: [], favorites: [], limit: 30, events: [], visits: [],
  settings: { city: 'Алматы', auto: true, feels: true, sens: 1 },
};
export function load() {
  const base = structuredClone(DEFAULTS);
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!s || typeof s !== 'object') return base;
    return { ...base, ...s, settings: { ...base.settings, ...s.settings } };
  } catch { return base; }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
export function reset() { try { localStorage.removeItem(KEY); } catch {} return structuredClone(DEFAULTS); }
