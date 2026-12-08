import assert from 'node:assert/strict';
import { generate, defaultTag, nextTag } from '../js/outfit.js';
const mk = (cat, col, id) => ({ id, cat, col, tag: defaultTag(cat) });
const wardrobe = [mk(0, 1, 1), mk(1, 2, 2), mk(2, 0, 3), mk(3, 0, 4), mk(3, 4, 5), mk(4, 1, 6)];
const cold = generate(wardrobe, { T: 3, rain: true });
assert.equal(cold.looks.length, 2); // две куртки дают два варианта
assert.ok(cold.looks.every((l) => l.items.some((i) => i.cat === 3)), 'в холод есть верхняя одежда');
assert.equal(generate([], { T: 10, rain: false }).looks.length, 0);
assert.deepEqual(generate([mk(0, 1, 1)], { T: 20, rain: false }).missing, ['Джинсы', 'Обувь']);
assert.notDeepEqual(nextTag(defaultTag(0)), defaultTag(0));
console.log('ok');
