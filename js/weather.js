// Погода: Open-Meteo (без ключа). При сбое сети возвращаем понятный офлайн-пример.
export const CITIES = [
  { n: 'Алматы', lat: 43.238, lon: 76.945 }, { n: 'Астана', lat: 51.169, lon: 71.449 },
  { n: 'Шымкент', lat: 42.317, lon: 69.596 }, { n: 'Караганда', lat: 49.806, lon: 73.085 },
  { n: 'Актобе', lat: 50.283, lon: 57.167 },
];
const SAMPLE = [
  { n: 'Утро', t: 4, feels: 1, pop: 60, wind: 9 }, { n: 'День', t: 9, feels: 7, pop: 40, wind: 12 },
  { n: 'Вечер', t: 6, feels: 3, pop: 60, wind: 8 },
];
export async function getForecast(city) {
  const c = CITIES.find((x) => x.n === city) || CITIES[0];
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}` +
      '&hourly=temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m&forecast_days=1&timezone=auto';
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const h = (await r.json()).hourly;
    const parts = [['Утро', 8], ['День', 14], ['Вечер', 20]].map(([n, i]) => ({
      n, t: Math.round(h.temperature_2m[i]), feels: Math.round(h.apparent_temperature[i]),
      pop: h.precipitation_probability[i] ?? 0, wind: Math.round(h.wind_speed_10m[i]),
    }));
    return { city: c.n, parts, src: 'Open-Meteo' };
  } catch { return { city: c.n, parts: SAMPLE, src: 'офлайн-пример' }; }
}
export function detectCity(fallback) { // ближайший город из списка по геолокации
  return new Promise((ok) => {
    if (!navigator.geolocation) return ok(fallback);
    navigator.geolocation.getCurrentPosition(({ coords: { latitude: a, longitude: b } }) => {
      const d = (c) => (c.lat - a) ** 2 + (c.lon - b) ** 2;
      ok([...CITIES].sort((x, y) => d(x) - d(y))[0].n);
    }, () => ok(fallback), { timeout: 5000 });
  });
}
