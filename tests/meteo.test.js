// node --test tests/meteo.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const FILE = path.join(__dirname, "../js/meteo.js");
const Meteo = require(FILE);

const realNow = Date.now, realFetch = globalThis.fetch;
const setNow = (iso) => { Date.now = () => Date.parse(iso); };
test.beforeEach(() => setNow("2026-05-10T08:30:00Z")); // 10:30 a Roma
test.afterEach(() => { Date.now = realNow; globalThis.fetch = realFetch; });

const reply = (body, ok = true, status = 200) => Promise.resolve({ ok, status, json: async () => body });
// edit(ora, giorno) -> campi da cambiare per quell'ora
function api(edit = () => ({}), dates = ["2026-05-10", "2026-05-11"]) {
  const hourly = { time: [], temperature_2m: [], apparent_temperature: [], weather_code: [], precipitation_probability: [] };
  dates.forEach((d, i) => { for (let h = 0; h < 24; h++) {
    const v = { t: 18, c: 1, pp: 5, ...edit(h, i) };
    hourly.time.push(`${d}T${String(h).padStart(2, "0")}:00`);
    hourly.temperature_2m.push(v.t);
    hourly.apparent_temperature.push(v.f === undefined ? v.t : v.f);
    hourly.weather_code.push(v.c);
    hourly.precipitation_probability.push(v.pp);
  } });
  return { timezone: "Europe/Rome", utc_offset_seconds: 7200, current: { temperature_2m: 17.6, apparent_temperature: 16.9 }, hourly,
    daily: { time: dates, weather_code: [3, 3], temperature_2m_max: [20, 21], temperature_2m_min: [10, 11],
      apparent_temperature_max: [19, 20], apparent_temperature_min: [9, 10], precipitation_probability_max: [5, 5] } };
}
const get = (body) => { globalThis.fetch = () => reply(body); return Meteo.byCoords(41.9, 12.5, "Roma"); };

test("forma della previsione", async () => {
  const f = await get(api());
  assert.equal(f.v, 2); assert.equal(f.city, "Roma"); assert.equal(f.now, 17.6); assert.equal(f.feel, 16.9);
  assert.deepEqual(f.days.map((d) => d.date), ["2026-05-10", "2026-05-11"]);
  const d = Meteo.day(f, 0);
  assert.deepEqual([d.min, d.max, d.dress, d.band, d.rain, d.pp, d.label, d.hint], [10, 20, 18, "mite", false, 5, "Poco nuvoloso", null]);
  assert.ok(Meteo.isFresh(f) && Meteo.isUsable(f));
  assert.deepEqual(Meteo.day(JSON.parse(JSON.stringify(f)), 1), Meteo.day(f, 1)); // regge il salvataggio
});

test("pioggia nel pomeriggio", async () => {
  const f = await get(api((h) => h >= 17 ? { c: 63, pp: 80 } : {}));
  assert.equal(Meteo.day(f, 0).hint, "Piove dalle 17: porta l'ombrello");
  assert.equal(Meteo.day(f, 0).rain, true);
  assert.equal(Meteo.day(f, 0).code, 63);
  setNow("2026-05-10T17:10:00Z"); // 19:10
  assert.equal(Meteo.day(f, 0).hint, "Pioggia fino a sera: porta l'ombrello");
});

test("le ore già passate non contano per oggi ma contano per domani", async () => {
  const f = await get(api((h) => h >= 7 && h < 10 ? { c: 61, pp: 90 } : {}));
  assert.deepEqual([Meteo.day(f, 0).hint, Meteo.day(f, 0).rain], [null, false]);
  assert.equal(Meteo.day(f, 1).hint, "Pioggia tra le 7 e le 10: porta l'ombrello");
});

test("previsione salvata: l'hint segue l'orologio", async () => {
  const f = await get(api((h) => h >= 12 && h < 15 ? { c: 80 } : {}));
  assert.match(Meteo.day(f, 0).hint, /tra le 12 e le 15/);
  setNow("2026-05-10T11:20:00Z"); // 13:20
  assert.match(Meteo.day(f, 0).hint, /fino alle 15/);
  setNow("2026-05-10T14:00:00Z"); // 16:00
  assert.equal(Meteo.day(f, 0).hint, null);
});

test("la pioggia notturna non fa portare l'ombrello", async () => {
  const f = await get(api((h) => h < 5 ? { c: 65, pp: 100 } : {}));
  assert.equal(Meteo.day(f, 1).rain, false); assert.equal(Meteo.day(f, 1).hint, null);
});

test("altri suggerimenti", async () => {
  const hint = async (edit, i = 1) => Meteo.day(await get(api(edit)), i).hint;
  assert.match(await hint((h) => ({ t: h >= 19 ? 8.4 : 16 })), /^La sera scende a 8°/);
  assert.match(await hint((h) => ({ t: h < 10 ? 6 : 18 })), /^Al mattino 6°, poi sale a 18°/);
  assert.match(await hint(() => ({ t: 31, f: 35 })), /^Percepiti fino a 35°/);
  assert.match(await hint(() => ({ t: -1, c: 73 })), /^Neve per tutto il giorno: scarpe/);
  assert.match(await hint((h) => h === 16 ? { c: 95 } : {}), /^Temporale tra le 16 e le 17/);
  assert.match(await hint((h) => h >= 20 ? { pp: 60 } : {}), /^Possibile pioggia dalle 20/);
  assert.match(await hint((h) => ({ t: h >= 19 ? -0.3 : 8 })), /scende a 0°/);
});

test("date nel fuso della località, non del telefono", async () => {
  setNow("2026-05-10T16:00:00Z"); // a Tokyo è già l'11, all'1 di notte
  const body = api(undefined, ["2026-05-11", "2026-05-12"]);
  body.timezone = "Asia/Tokyo"; body.utc_offset_seconds = 32400;
  let f = await get(body);
  assert.equal(Meteo.day(f, 0).date, "2026-05-11"); assert.equal(Meteo.day(f, 1).date, "2026-05-12");
  f = { ...f, tz: "Non/Esiste" };
  assert.equal(Meteo.day(f, 0).date, "2026-05-11"); // ripiego sullo scarto in secondi
});

test("dopo mezzanotte quella di ieri non passa per oggi", async () => {
  setNow("2026-05-10T21:30:00Z"); // 23:30
  const f = await get(api((h, i) => ({ t: i ? 28 : 12 })));
  assert.equal(Meteo.day(f, 0).band, "fresco");
  setNow("2026-05-10T22:30:00Z"); // 00:30 dell'11
  assert.equal(Meteo.day(f, 0).date, "2026-05-11"); assert.equal(Meteo.day(f, 0).band, "caldo");
  assert.equal(Meteo.day(f, 1), null);
  assert.equal(Meteo.isUsable(f), true); assert.equal(Meteo.isFresh(f), false);
  setNow("2026-05-11T22:30:00Z");
  assert.equal(Meteo.isUsable(f), false); assert.equal(Meteo.day(f, 0), null);
});

test("scadenze di 3 e 24 ore", async () => {
  setNow("2026-05-09T22:10:00Z"); // 00:10 del 10
  const f = await get(api());
  setNow("2026-05-10T01:09:00Z"); assert.equal(Meteo.isFresh(f), true);
  setNow("2026-05-10T01:11:00Z"); assert.equal(Meteo.isFresh(f), false); assert.equal(Meteo.isUsable(f), true);
  setNow("2026-05-09T20:00:00Z"); assert.equal(Meteo.isUsable(f), false); // salvata nel futuro
});

test("dati vecchi o corrotti: mai eccezioni", () => {
  const old = { at: Date.now(), la: 45, lo: 9, now: 12, feel: 11, code: 3, max: 15, min: 7, fmax: 14, fmin: 6, pp: 10 };
  for (const f of [undefined, null, 0, "x", [], {}, old, { v: 2 }, { v: 2, at: Date.now(), days: null },
    { v: 2, at: Date.now(), days: [null, 3, {}] }, { v: 2, at: "ieri", days: [] }, { v: 2, at: Date.now(), tz: 7, off: "x", days: [{ date: 5 }] }]) {
    assert.equal(Meteo.isUsable(f), false); assert.equal(Meteo.isFresh(f), false); assert.equal(Meteo.day(f, 0), null);
  }
  const d = Meteo.day({ v: 2, at: Date.now(), tz: "Europe/Rome", days: [{ date: "2026-05-10", hours: [null, "x", [12, "a", {}, null]], min: "<b>" }] }, 0);
  assert.deepEqual([d.min, d.dress, d.rain, d.hint, d.band], [null, null, false, null, "mite"]);
  assert.equal(Meteo.day({ v: 2, days: [] }, 2), null);
});

test("valori null e blocchi mancanti", async () => {
  let f = await get(api(() => ({ t: null, c: null, pp: null })));
  let d = Meteo.day(f, 0);
  assert.deepEqual([d.min, d.max, d.dress, d.code, d.pp, d.hint], [10, 20, 15, 3, 5, null]);
  const noDaily = api(); delete noDaily.daily; delete noDaily.current;
  f = await get(noDaily); d = Meteo.day(f, 0);
  assert.deepEqual([d.min, d.max, d.dress, f.now, f.feel], [18, 18, 18, 18, 18]);
  const noHourly = api(); delete noHourly.hourly; noHourly.daily.precipitation_probability_max = [null, 70];
  f = await get(noHourly);
  assert.equal(Meteo.day(f, 0).pp, null); assert.equal(Meteo.day(f, 0).rain, false); assert.equal(Meteo.day(f, 1).rain, true);
  const zero = api(() => ({ t: 0, c: 0, pp: 0 }));
  d = Meteo.day(await get(zero), 1);
  assert.deepEqual([d.dress, d.code, d.label, d.pp], [0, 0, "Sereno", 0]);
});

test("errori di rete: sempre code network", async () => {
  const cases = [() => Promise.reject(new TypeError("Failed to fetch")), () => { throw new Error("sincrono"); }, () => reply({}, false, 500),
    () => Promise.resolve({ ok: true, json: async () => { throw new SyntaxError("x"); } }), () => reply(null), () => reply({}), () => reply({ daily: { time: "x" }, hourly: 3 })];
  for (const c of cases) {
    globalThis.fetch = c;
    await assert.rejects(Meteo.byCoords(45, 9), { code: "network" });
  }
  await assert.rejects(Meteo.byCoords(null, undefined), { code: "network" });
});

test("timeout: la richiesta appesa viene interrotta", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let signal;
  globalThis.fetch = (u, o) => { signal = o.signal; return new Promise(() => {}); };
  const p = Meteo.byCoords(45, 9);
  t.mock.timers.tick(10001);
  await assert.rejects(p, { code: "network" });
  assert.equal(signal.aborted, true);
});

test("ricerca della città", async () => {
  const urls = [];
  const geo = (results) => { globalThis.fetch = (u) => { urls.push(u); return reply(/geocoding/.test(u) ? { results } : api()); }; };
  geo([{ name: "Forlì", admin1: "Emilia-Romagna", latitude: 44.2, longitude: 12 }]);
  assert.equal((await Meteo.byCity(" Forlì ")).city, "Forlì (Emilia-Romagna)");
  assert.match(urls[0], /name=Forl%C3%AC$/); assert.match(urls[1], /^https:\/\/api\.open-meteo\.com.*latitude=44\.200.*forecast_days=2&timezone=auto$/);
  geo([{ name: "Paris", admin1: "Île-de-France", latitude: 48.8, longitude: 2.3 }, { name: "Paris", admin1: "Texas", latitude: 33.6, longitude: -95.5 }]);
  assert.equal((await Meteo.byCity("Paris, texas")).city, "Paris (Texas)");
  geo(undefined);
  await assert.rejects(Meteo.byCity("Xyz"), { code: "notfound" });
  await assert.rejects(Meteo.byCity("  "), { code: "notfound" });
  await assert.rejects(Meteo.byCity(), { code: "notfound" });
  globalThis.fetch = () => Promise.reject(new Error("offline"));
  await assert.rejects(Meteo.byCity("Roma"), { code: "network" });
});

test("con WX_KEY si passa agli indirizzi a pagamento", async () => {
  const src = fs.readFileSync(FILE, "utf8").replace('var WX_KEY="";', 'var WX_KEY="chiave&1";');
  const urls = [];
  const box = { window: {}, setTimeout, clearTimeout, AbortController, Promise, Date, Intl,
    fetch: (u) => { urls.push(u); return reply(/geocoding/.test(u) ? { results: [{ name: "Roma", latitude: 41.9, longitude: 12.5 }] } : api()); } };
  vm.runInNewContext(src, box);
  await box.window.Meteo.byCity("Roma");
  assert.match(urls[0], /^https:\/\/customer-geocoding-api\.open-meteo\.com.*apikey=chiave%261$/);
  assert.match(urls[1], /^https:\/\/customer-api\.open-meteo\.com.*apikey=chiave%261$/);
});

test("clima tipico", () => {
  assert.equal(Meteo.typical(0), "freddo"); assert.equal(Meteo.typical(6), "caldo"); assert.equal(Meteo.typical(3), "fresco");
  assert.equal(Meteo.typical(6, -34), "fresco"); assert.equal(Meteo.typical(5, 46), "mite"); assert.equal(Meteo.typical(5, 38), "caldo");
  assert.ok(Meteo.typical(undefined, null));
});
