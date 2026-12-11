import assert from 'node:assert/strict';

const data = new Map();
globalThis.localStorage = {
  getItem: (key) => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
  removeItem: (key) => data.delete(key),
};

const { load, save } = await import('../js/storage.js');
data.set('ww.v1', JSON.stringify({ items: [], settings: { city: 'Астана' } }));
assert.deepEqual(load().favorites, [], 'older saved state should receive an empty favorites list');

const state = load();
state.favorites.push({ key: '1|2', items: ['Футболка · чёрный'], note: 'Лёгкий образ', date: '8 декабря', weather: 'Алматы, +12°' });
assert.equal(save(state), true);
assert.equal(load().favorites[0].key, '1|2', 'favorites should persist between visits');
console.log('ok');
