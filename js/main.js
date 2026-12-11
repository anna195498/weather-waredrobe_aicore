import { load, save, reset } from './storage.js';
import { CATS, COLORS, defaultTag, nextTag, generate } from './outfit.js';
import { CITIES, getForecast, detectCity } from './weather.js';
import { track, visit, funnel, retention } from './analytics.js';

const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const icon = (name) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  svg.setAttribute('class', 'icon'); svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#i-${name}`); svg.appendChild(use); return svg;
};
const PREC = ['Нет', 'Дождь', 'Снег'], WIND = ['Слабый', 'Средний', 'Сильный'], WIND_KMH = [5, 20, 40];
let S = load(), cat = 0, col = 0;
let manual = { on: false, t: 7, pr: 1, wi: 0 };
const persist = () => {
  const ok = save(S);
  if (!ok) $('err1').textContent = 'Не удалось сохранить данные в браузере.';
  return ok;
};

/* ---------- навигация ---------- */
function go(n) {
  for (let i = 0; i < 8; i++) $('s' + i).hidden = i !== n;
  window.scrollTo(0, 0);
  if (n === 1) drawItems();
  if (n === 2) showLooks();
  if (n === 3) initWeather();
  if (n === 4) initDefaults();
  if (n === 5) { fb.step = 0; fbRender(); }
  if (n === 6) showStats();
  if (n === 7) showFavorites();
}
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => go(+b.dataset.go)));

/* ---------- переключатели и сегменты ---------- */
function sw(id, get, set) { const b = $(id); b.setAttribute('aria-checked', get()); b.onclick = () => { set(!get()); b.setAttribute('aria-checked', get()); }; }
function seg(id, opts, get, set) {
  const c = $(id); c.innerHTML = '';
  const categoryIcons = ['shirt', 'hoodie', 'pants', 'coat', 'shoe'];
  opts.forEach((t, i) => {
    const b = el('button', 'tab'); b.type = 'button';
    if (id === 'cats') b.appendChild(icon(categoryIcons[i]));
    b.appendChild(el('span', '', t)); b.setAttribute('aria-pressed', get() === i);
    b.onclick = () => { set(i); seg(id, opts, get, set); }; c.appendChild(b);
  });
}
function fillCities(id, v) { const s = $(id); if (!s.options.length) CITIES.forEach((c) => s.appendChild(el('option', '', c.n))); s.value = v; }

/* ---------- гардероб ---------- */
function addItem(photo) {
  const err = $('err1'); err.textContent = '';
  if (S.items.length >= S.limit) { $('limitBox').hidden = false; err.textContent = 'Лимит ' + S.limit + ' вещей. Посмотрите рекламу, чтобы открыть ещё.'; return; }
  S.items.push({ id: Date.now() + Math.random(), cat, col, tag: defaultTag(cat), photo: photo || null });
  track(S, 'item_added'); persist(); drawItems();
}
function drawItems() {
  const L = $('list'); L.innerHTML = '';
  S.items.forEach((it, i) => {
    const d = el('div', 'item'), q = el('div', 'sq');
    if (it.photo) q.style.backgroundImage = `url(${it.photo})`; else q.style.background = COLORS[it.col][1];
    const n = el('div', 'nm', CATS[it.cat].n + (it.photo ? ' (фото)' : ' · ' + COLORS[it.col][0]));
    const t = el('button', 'tag'); t.type = 'button'; t.title = 'Изменить температуру'; t.append(icon('sun'), el('span', '', `${it.tag.tmin}…${it.tag.tmax}°`));
    t.onclick = () => { it.tag = nextTag(it.tag); persist(); drawItems(); };
    const r = el('button', 'tag'); r.type = 'button'; r.appendChild(icon('rain')); r.setAttribute('aria-pressed', it.tag.rain); r.setAttribute('aria-label', 'Защита от дождя');
    r.onclick = () => { it.tag.rain = !it.tag.rain; persist(); drawItems(); };
    const x = el('button', 'x'); x.type = 'button'; x.appendChild(icon('trash')); x.setAttribute('aria-label', 'Удалить');
    x.onclick = () => { S.items.splice(i, 1); persist(); drawItems(); };
    [q, n, t, r, x].forEach((c) => d.appendChild(c)); L.appendChild(d);
  });
  $('cnt').textContent = `${S.items.length} из ${S.limit} вещей`;
  $('limitBox').hidden = S.items.length < S.limit;
}
function thumb(file) { // уменьшаем фото, чтобы оно влезло в localStorage
  return new Promise((ok, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 96; const k = Math.max(96 / img.width, 96 / img.height);
      c.getContext('2d').drawImage(img, (96 - img.width * k) / 2, (96 - img.height * k) / 2, img.width * k, img.height * k); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.7)); };
    img.onerror = () => fail(new Error('bad image')); img.src = url;
  });
}
$('photo').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; const err = $('err1'); err.textContent = '';
  if (!f) return;
  if (!f.type.startsWith('image/')) { err.textContent = 'Нужен файл-изображение (JPG, PNG, WebP).'; return; }
  if (f.size > 5 * 1024 * 1024) { err.textContent = 'Фото больше 5 МБ. Выберите файл поменьше.'; return; }
  try { addItem(await thumb(f)); } catch { err.textContent = 'Не удалось прочитать фото.'; }
};
$('add').onclick = () => addItem();
$('done').onclick = () => {
  if (!S.items.length) { $('err1').textContent = 'Добавьте хотя бы одну вещь.'; return; }
  go(2);
};
$('watch').onclick = () => {
  $('ad').hidden = false; let n = 5; const t = $('adT'), b = $('adClose'); t.textContent = n; b.disabled = true;
  const iv = setInterval(() => { n--; t.textContent = n > 0 ? n : 'Готово'; if (n <= 0) { clearInterval(iv); b.disabled = false; } }, 1000);
};
$('adClose').onclick = () => { S.limit += 5; track(S, 'ad_watched'); persist(); $('ad').hidden = true; drawItems(); };

/* ---------- образы ---------- */
async function showLooks() {
  $('looks').innerHTML = ''; $('wt').textContent = '…'; $('wd').textContent = 'Загружаем прогноз';
  const W = manual.on ? { city: S.settings.city, src: 'вручную', parts: [{ n: 'Сейчас', t: manual.t, feels: manual.t - [1, 3, 5][manual.wi], pop: manual.pr ? 70 : 0, wind: WIND_KMH[manual.wi] }] }
    : await getForecast(S.settings.city);
  const key = S.settings.feels ? 'feels' : 't';
  const T = Math.min(...W.parts.map((p) => p[key])) + [-2, 0, 2][S.settings.sens];
  const rain = Math.max(...W.parts.map((p) => p.pop)) >= 50 || (manual.on && manual.pr > 0);
  $('wt').textContent = (T > 0 ? '+' : '') + T + '°';
  $('wc').textContent = `${W.city} · ${W.src}`;
  $('wd').textContent = rain ? 'Ожидаются осадки' : 'Без осадков';
  $('parts').textContent = W.parts.map((p) => `${p.n}: ${p.t}°, осадки ${p.pop}%, ветер ${p.wind} км/ч`).join(' | ');
  $('date').textContent = new Date().toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' });
  const { looks, missing } = generate(S.items, { T, rain });
  looks.forEach((l, i) => {
    const c = el('div', 'card look-card'), key = l.items.map((x) => x.id).join('|');
    const saved = S.favorites.some((favorite) => favorite.key === key);
    const favorite = el('button', 'favorite'); favorite.type = 'button'; favorite.setAttribute('aria-pressed', saved);
    favorite.append(icon(saved ? 'bookmark-check' : 'bookmark'), el('span', '', saved ? 'В избранном' : 'Сохранить'));
    favorite.onclick = () => {
      const index = S.favorites.findIndex((entry) => entry.key === key);
      const removed = index >= 0 ? S.favorites.splice(index, 1)[0] : null;
      if (index < 0) S.favorites.push({
        key,
        date: new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }),
        weather: `${W.city}, ${T > 0 ? '+' : ''}${T}°`,
        items: l.items.map((x) => CATS[x.cat].n + (x.photo ? '' : ` · ${COLORS[x.col][0]}`)),
        note: l.note,
      });
      if (!persist()) {
        if (removed) S.favorites.splice(index, 0, removed);
        else S.favorites.pop();
        $('favoriteErr').textContent = 'Не удалось сохранить изменения. Проверьте свободное место в браузере.';
        return;
      }
      $('favoriteErr').textContent = '';
      const isSaved = index < 0;
      favorite.setAttribute('aria-pressed', isSaved);
      favorite.replaceChildren(icon(isSaved ? 'bookmark-check' : 'bookmark'), el('span', '', isSaved ? 'В избранном' : 'Сохранить'));
    };
    c.appendChild(favorite);
    c.appendChild(el('h2', '', 'Образ ' + (i + 1)));
    c.appendChild(el('div', 'mut', l.items.map((x) => CATS[x.cat].n.toLowerCase() + (x.photo ? '' : ', ' + COLORS[x.col][0])).join(' · ')));
    const pill = el('span', 'pill'); pill.append(icon('check'), el('span', '', l.note)); c.appendChild(pill); $('looks').appendChild(c);
  });
  $('miss').textContent = !S.items.length ? 'Гардероб пуст: добавьте вещи.' : missing.length ? 'Не хватает: ' + missing.join(', ').toLowerCase() : '';
  track(S, 'looks_generated'); persist();
}
function showFavorites() {
  const list = $('favorites'); list.innerHTML = '';
  $('favoriteErr').textContent = '';
  $('emptyFavorites').hidden = S.favorites.length > 0;
  S.favorites.forEach((favorite, index) => {
    const card = el('div', 'card look-card');
    const remove = el('button', 'favorite'); remove.type = 'button'; remove.append(icon('trash'), el('span', '', 'Убрать'));
    remove.setAttribute('aria-label', `Убрать образ ${index + 1} из избранного`);
    remove.onclick = () => {
      const removed = S.favorites.splice(index, 1)[0];
      if (!persist()) { S.favorites.splice(index, 0, removed); $('favoriteErr').textContent = 'Не удалось сохранить изменения. Проверьте свободное место в браузере.'; return; }
      showFavorites();
    };
    card.append(remove, el('h2', '', `Образ · ${favorite.date}`), el('div', 'mut', favorite.items.join(' · ')));
    const weather = el('span', 'pill'); weather.append(icon('cloud'), el('span', '', favorite.weather)); card.append(weather);
    card.append(el('div', 'mut', favorite.note)); list.appendChild(card);
  });
}

/* ---------- погода и настройки ---------- */
function initWeather() {
  $('err3').textContent = ''; fillCities('city', S.settings.city);
  const upd = () => { $('city').disabled = S.settings.auto; $('manual').hidden = !manual.on; };
  $('city').onchange = () => { S.settings.city = $('city').value; };
  sw('swAuto', () => S.settings.auto, async (v) => { S.settings.auto = v; if (v) { S.settings.city = await detectCity(S.settings.city); $('city').value = S.settings.city; } upd(); });
  sw('swMan', () => manual.on, (v) => { manual.on = v; upd(); });
  seg('prec', PREC, () => manual.pr, (i) => (manual.pr = i)); seg('wind', WIND, () => manual.wi, (i) => (manual.wi = i)); upd();
}
$('saveW').onclick = () => {
  if (manual.on) {
    const v = $('tv').value.trim().replace(',', '.'), n = Number(v);
    if (v === '' || Number.isNaN(n)) { $('err3').textContent = 'Введите температуру числом, например 7.'; return; }
    if (n < -40 || n > 45) { $('err3').textContent = 'Температура должна быть от −40 до 45.'; return; }
    manual.t = Math.round(n);
  }
  persist(); go(2);
};
function initDefaults() {
  fillCities('dcity', S.settings.city);
  $('dcity').onchange = () => { S.settings.city = $('dcity').value; };
  sw('dFeels', () => S.settings.feels, (v) => (S.settings.feels = v));
  seg('dSens', ['Мёрзну', 'Норма', 'Жарко'], () => S.settings.sens, (i) => (S.settings.sens = i));
}
$('saveD').onclick = () => { persist(); go(2); };
$('resetD').onclick = () => { if (confirm('Удалить все данные приложения?')) { S = reset(); manual = { on: false, t: 7, pr: 1, wi: 0 }; go(0); } };

/* ---------- отзыв ---------- */
const FQ = [
  { q: 'Как вам образы на сегодня?', o: ['Очень помогли', 'Помогли', 'Нейтрально', 'Не очень подошли', 'Совсем не подошли'] },
  { q: 'Что вы используете чаще всего?', m: 1, h: 'Выберите всё подходящее', o: ['Прогноз по времени суток', 'Три готовых образа', 'Авто-теги температуры', 'Загрузка вещи по фото'] },
  { q: 'Образы подошли по погоде?', o: ['Мёрз(ла)', 'В самый раз', 'Было жарко'] },
  { q: 'Что улучшить?', m: 1, h: 'Выберите всё подходящее', o: ['Точность образов', 'Больше шаблонов', 'Утренние уведомления', 'Меньше рекламы'] },
];
const fb = { step: 0, a: {} };
function fbRender() {
  const r = $('fb'); r.innerHTML = ''; const s = fb.step;
  if (s === 0 || s === 5) {
    r.append(el('div', 'bar'), el('h1', 'big', s ? 'Спасибо' : 'Feedback'), el('p', 'lead', s ? 'Ответы помогут сделать образы точнее.' : 'Четыре коротких вопроса, около минуты.'));
    const b = el('button', 'btn', s ? 'К образам' : 'Начать'); b.type = 'button'; b.style.marginTop = 'auto';
    b.onclick = () => { if (s) go(2); else { fb.step = 1; fb.a = {}; fbRender(); } }; r.appendChild(b); return;
  }
  const Q = FQ[s - 1], p = el('div', 'prog'); for (let i = 1; i <= 4; i++) p.appendChild(el('i', i <= s ? 'on' : ''));
  r.append(p, el('h1', '', Q.q)); if (Q.h) r.appendChild(el('div', 'mut', Q.h));
  const cur = fb.a[s] ?? (Q.m ? [] : null);
  Q.o.forEach((t, i) => {
    const on = Q.m ? cur.includes(i) : cur === i, b = el('button', 'opt' + (Q.m ? ' chk' : '')); b.type = 'button'; b.setAttribute('aria-pressed', on);
    b.append(el('span', 'ind'), el('span', '', t));
    b.onclick = () => { if (Q.m) { const k = cur.indexOf(i); k > -1 ? cur.splice(k, 1) : cur.push(i); fb.a[s] = cur; } else fb.a[s] = i; fbRender(); }; r.appendChild(b);
  });
  const row = el('div', 'row'); row.style.marginTop = 'auto';
  const back = el('button', 'btn sec', 'Назад'); back.type = 'button'; back.onclick = () => { fb.step = s - 1; fbRender(); };
  const next = el('button', 'btn', s === 4 ? 'Отправить' : 'Далее'); next.type = 'button'; next.disabled = !Q.m && fb.a[s] === undefined;
  next.onclick = () => { if (s === 4) track(S, 'feedback_sent'); fb.step = s + 1; persist(); fbRender(); };
  row.append(back, next); r.appendChild(row);
}

/* ---------- аналитика ---------- */
function showStats() {
  const F = $('funnel'); F.innerHTML = '';
  funnel(S).forEach(([n, ok]) => { const c = el('div', 'card row'); c.append(el('span', '', ok ? '✓' : '—'), el('span', '', n)); F.appendChild(c); });
  const r = retention(S); $('ret').textContent = `Возврат на 1-й день: ${r.d1 ? 'да' : 'нет'} · на 7-й день: ${r.d7 ? 'да' : 'нет'}`;
}

/* ---------- старт ---------- */
seg('cats', CATS.map((c) => c.n), () => cat, (i) => (cat = i));
(function dots() { const c = $('cols'); COLORS.forEach((v, i) => { const b = el('button', 'dot'); b.type = 'button'; b.style.background = v[1]; b.title = v[0]; b.setAttribute('aria-label', v[0]); b.setAttribute('aria-pressed', i === col);
  b.onclick = () => { col = i; [...c.children].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); }; c.appendChild(b); }); })();
const first = !S.events.length;
visit(S); track(S, 'app_open'); persist();
$('start').onclick = () => go(1);
$('toLooks').onclick = () => go(S.items.length ? 2 : 1);
if (!first && S.items.length) go(2);
