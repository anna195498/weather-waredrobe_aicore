// Правила: авто-тег температуры и генератор образов (без ИИ, чистые функции).
export const CATS = [
  { n: 'Футболка', s: 'top' }, { n: 'Худи', s: 'mid' }, { n: 'Джинсы', s: 'bottom' },
  { n: 'Верхняя одежда', s: 'outer' }, { n: 'Обувь', s: 'shoes' },
];
// [название, hex, нейтральный?]
export const COLORS = [
  ['чёрный', '#1E2A32', 1], ['белый', '#FFFFFF', 1], ['серый', '#9AA3AB', 1],
  ['бежевый', '#D9C7A3', 1], ['синий', '#1F4FD8', 0], ['зелёный', '#3E8E5A', 0],
];
export const TEMPS = [[15, 30], [5, 18], [5, 30], [-15, 12], [-30, 0]]; // пресеты тега
const DEFAULT_PRESET = [0, 1, 2, 3, 2];

export function defaultTag(cat) {
  const [tmin, tmax] = TEMPS[DEFAULT_PRESET[cat]];
  return { tmin, tmax, rain: cat === 3 };
}
export function nextTag(tag) { // правка тега в 1 тап: следующий пресет
  const i = TEMPS.findIndex(([a, b]) => a === tag.tmin && b === tag.tmax);
  const [tmin, tmax] = TEMPS[(i + 1) % TEMPS.length];
  return { ...tag, tmin, tmax };
}
const need = (T, rain) => ['top', ...(T < 18 ? ['mid'] : []), 'bottom', ...(T < 12 || rain ? ['outer'] : []), 'shoes'];
const fits = (it, T) => it.tag.tmin <= T && T <= it.tag.tmax;
const dist = (it, T) => Math.max(it.tag.tmin - T, T - it.tag.tmax, 0);

function candidates(items, slot, T, rain) {
  let list = items.filter((i) => CATS[i.cat].s === slot);
  if (slot === 'top') return list.slice(0, 4);
  let ok = list.filter((i) => fits(i, T));
  if (!ok.length) ok = list.sort((a, b) => dist(a, T) - dist(b, T)).slice(0, 1); // ближайший по температуре
  if (slot === 'outer' && rain) { const dry = ok.filter((i) => i.tag.rain); if (dry.length) ok = dry; }
  return ok.slice(0, 4);
}
function harmony(combo) {
  const acc = combo.filter((i) => !COLORS[i.col][2]).map((i) => i.col);
  const kinds = new Set(acc).size;
  return acc.length === 0 ? 1 : kinds === 1 ? 2 : -2 * (kinds - 1);
}
export function generate(items, { T, rain }) {
  const slots = need(T, rain);
  const pools = slots.map((s) => candidates(items, s, T, rain));
  const missing = slots.filter((_, i) => !pools[i].length).map((s) => CATS.find((c) => c.s === s).n);
  const used = pools.filter((p) => p.length);
  if (!used.length) return { looks: [], missing };
  let combos = [[]];
  for (const p of used) combos = combos.flatMap((c) => p.map((i) => [...c, i]));
  const score = (c) => harmony(c) - c.reduce((a, i) => a + dist(i, T) / 5, 0);
  const looks = combos.sort((a, b) => score(b) - score(a)).slice(0, 3).map((c) => ({
    items: c,
    note: rain && c.some((i) => CATS[i.cat].s === 'outer' && i.tag.rain) ? 'Защита от дождя' : T < 10 ? 'Тёплые слои' : 'Лёгкий образ',
  }));
  return { looks, missing };
}
