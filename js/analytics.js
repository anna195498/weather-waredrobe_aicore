// Локальная воронка. Точка замены на Firebase/AppsFlyer: функция track().
const today = () => new Date().toISOString().slice(0, 10);
export function track(state, name) {
  state.events.push({ name, day: today() });
  if (state.events.length > 500) state.events.splice(0, state.events.length - 500);
}
export function visit(state) { if (!state.visits.includes(today())) state.visits.push(today()); }
const has = (s, n) => s.events.some((e) => e.name === n);
export function funnel(s) {
  return [['Установка (первый запуск)', has(s, 'app_open')], ['Добавил вещи', has(s, 'item_added')],
    ['Нажал «Собрать образы»', has(s, 'looks_generated')], ['Посмотрел рекламу', has(s, 'ad_watched')]];
}
export function retention(s) {
  const first = [...s.visits].sort()[0];
  if (!first) return { d1: false, d7: false };
  const at = (n) => s.visits.includes(new Date(Date.parse(first) + n * 864e5).toISOString().slice(0, 10));
  return { d1: at(1), d7: at(7) };
}
