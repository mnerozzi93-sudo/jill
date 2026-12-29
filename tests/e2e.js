// Prove dell'app intera in un browser vero: node tests/e2e.js [filtro sul nome]
// Serve solo Playwright. Il meteo è finto: nessuna richiesta esce dal computer.
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..");
const BASE = "/sotto/jill/"; // l'app deve funzionare anche in una sottocartella
const MIME = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", png: "image/png", webmanifest: "application/manifest+json" };

/* ---------- Server: "override" permette di pubblicare una versione diversa ---------- */
function startServer() {
  const s = { override: {} };
  s.http = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0]);
    if (!p.startsWith(BASE)) { r.writeHead(404); return r.end(); }
    p = p.slice(BASE.length) || "index.html";
    let body = s.override[p];
    const file = path.join(ROOT, p);
    if (body === undefined && file.startsWith(ROOT) && fs.existsSync(file) && fs.statSync(file).isFile()) body = fs.readFileSync(file);
    if (body === undefined || body === null) { r.writeHead(404); return r.end("404"); }
    r.writeHead(200, { "Content-Type": MIME[p.split(".").pop()] || "text/plain" });
    r.end(body);
  });
  return new Promise((ok) => s.http.listen(0, "127.0.0.1", () => { s.url = `http://127.0.0.1:${s.http.address().port}${BASE}`; ok(s); }));
}

/* ---------- Meteo finto ---------- */
const romeDate = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date(Date.now() + n * 864e5));
// t: temperatura, c: codice, pp: probabilità di pioggia
function forecast(today, tomorrow) {
  const days = [today, tomorrow], dates = [romeDate(0), romeDate(1)];
  const hours = days.flatMap((d, i) => Array.from({ length: 24 }, (_, h) => ({ ...d, time: `${dates[i]}T${String(h).padStart(2, "0")}:00` })));
  const col = (a, k) => a.map((x) => x[k]);
  return { timezone: "Europe/Rome", utc_offset_seconds: 3600, current: { temperature_2m: today.t, apparent_temperature: today.t },
    hourly: { time: col(hours, "time"), temperature_2m: col(hours, "t"), apparent_temperature: col(hours, "t"), weather_code: col(hours, "c"), precipitation_probability: col(hours, "pp") },
    daily: { time: dates, weather_code: col(days, "c"), precipitation_probability_max: col(days, "pp"),
      temperature_2m_max: days.map((d) => d.t + 1), temperature_2m_min: days.map((d) => d.t - 1),
      apparent_temperature_max: days.map((d) => d.t + 1), apparent_temperature_min: days.map((d) => d.t - 1) } };
}
const COLD_WET = { t: 5, c: 63, pp: 90 }, HOT = { t: 30, c: 0, pp: 0 }, MILD = { t: 20, c: 1, pp: 5 };
const EVIL = '<img src=x onerror="window.__xss=1">';
const CITIES = {
  roma: { name: "Roma", admin1: "Lazio", latitude: 41.9, longitude: 12.5 },
  milano: { name: "Milano", admin1: "Lombardia", latitude: 45.46, longitude: 9.19 },
  cattiva: { name: EVIL, admin1: EVIL, latitude: 40, longitude: 10 },
};

/* ---------- Attrezzi ---------- */
let server, browser;
const tests = [];
const test = (name, fn, opt = {}) => tests.push({ name, fn, opt });

async function open(opt) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "it-IT", timezoneId: "Europe/Rome",
    serviceWorkers: opt.sw ? "allow" : "block", reducedMotion: "reduce", ...opt.context });
  const t = { ctx, errors: [], wx: { mode: "ok", days: [COLD_WET, HOT], delay: { ...opt.delay }, at: [] } };
  await ctx.route(/open-meteo\.com\/v1\//, async (route) => {
    const u = new URL(route.request().url()), w = t.wx;
    w.at.push(u.href);
    if (w.mode === "down") return route.abort("internetdisconnected");
    if (w.mode === "500") return route.fulfill({ status: 500, body: "errore" });
    const json = (o) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) }).catch(() => {});
    if (u.pathname.endsWith("/search")) {
      const n = u.searchParams.get("name").toLowerCase();
      if (w.delay[n]) await new Promise((r) => setTimeout(r, w.delay[n]));
      return json(CITIES[n] ? { results: [CITIES[n]] } : {});
    }
    return json(w.raw || forecast(...(u.searchParams.get("latitude") === "45.460" && w.milano || w.days)));
  });
  if (opt.storage) await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("__pronto")) return; sessionStorage.setItem("__pronto", "1");
    for (const k in s) localStorage.setItem(k, s[k]);
  }, opt.storage);
  if (opt.init) await ctx.addInitScript(opt.init);
  t.watch = (page) => {
    page.setDefaultTimeout(6000);
    page.on("pageerror", (e) => t.errors.push("eccezione: " + e.message));
    page.on("console", (m) => { if (m.type() !== "error") return;
      // Unici errori ammessi: quelli che il browser scrive da sé per il meteo spento apposta qui.
      if (/^Failed to load resource/.test(m.text()) && /open-meteo\.com/.test(m.location().url) && opt.wxFails) return;
      t.errors.push("console: " + m.text() + " " + m.location().url); });
    return page;
  };
  const page = t.page = t.watch(await ctx.newPage());
  if (!opt.noGoto) await page.goto(server.url + (opt.query || ""));
  t.$ = (s) => page.locator(s);
  t.chip = (id, text) => page.locator(`#${id} .chip`, { hasText: text });
  // Molti comandi stanno nel pannello #set, che si apre toccando il titolo.
  t.set = async () => { if (await page.locator("#set:not([open])").count()) await page.click("#set > summary"); };
  t.tap = async (l) => { if (typeof l === "string") l = page.locator(l);
    if (await l.evaluate((e) => !!e.closest("#set"))) await t.set(); await l.click(); };
  t.look = async () => { await t.tap("#go"); await page.waitForSelector("#out .piece"); };
  t.city = async (n) => { await t.set(); await page.fill("#city", n); await page.click("#cityGo"); };
  t.pieces = () => page.locator("#out .piece[data-id]").evaluateAll((a) => a.map((e) => ({ id: e.dataset.id, text: e.querySelector(".pn").innerText })));
  t.ls = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
  t.wxText = () => t.$("#wx").innerText();
  return t;
}
async function until(fn, what, ms = 6000) {
  const end = Date.now() + ms; let last;
  for (;;) { try { last = await fn(); if (last) return last; } catch (e) { last = e.message; }
    if (Date.now() > end) throw new Error(`atteso: ${what} (ultimo valore: ${last})`);
    await new Promise((r) => setTimeout(r, 50)); }
}
const pressed = async (loc) => (await loc.getAttribute("aria-pressed")) === "true";
const isOn = (loc, what, v = true) => until(async () => (await pressed(loc)) === v, `${what} ${v ? "attivo" : "spento"}`);
const locSays = (t, re) => until(async () => re.test(await t.$("#loc").textContent()), `#loc contiene ${re}`);
const clean = async (t, where) => { const x = await t.$("body").innerText(); assert.ok(!/undefined|\bnull|NaN|\[object/.test(x), `testo sporco ${where}: ${(x.match(/.{0,40}(undefined|\bnull|NaN|\[object).{0,20}/) || [])[0]}`); };
async function noScrollX(page, where) {
  const w = await page.evaluate(() => { const lim = document.documentElement.clientWidth;
    return { sw: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), lim, out: [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > lim + 1; }).slice(0, 4).map((e) => e.tagName + "#" + e.id + "." + e.className) }; });
  assert.ok(w.sw <= w.lim, `scroll orizzontale ${where}: ${w.sw} > ${w.lim} ${w.out}`);
}
async function swReady(page) {
  await until(() => page.evaluate(() => !!navigator.serviceWorker.controller), "service worker attivo");
}

/* ---------- Scenari ---------- */
test("look base senza meteo", async (t) => {
  assert.equal(await t.$("#out").isVisible(), false, "prima visita: nessun look finché non lo si chiede");
  await t.look();
  const p = await t.pieces();
  assert.ok(p.length >= 4, "almeno 4 capi: " + p.length);
  assert.equal(new Set(p.map((x) => x.id)).size, p.length, "id univoci");
  assert.ok(await t.$("#out svg").count() >= 1, "illustrazione");
  await clean(t, "look base");
  assert.equal(t.wx.at.length, 0, "nessuna richiesta senza consenso");
  await t.page.reload(); await t.page.waitForSelector("#out .piece"); // dalla seconda visita il look è già lì
});

test("tutte le combinazioni persona × occasione × tempo × pioggia", async (t) => {
  await t.set();
  for (const g of await t.$("#g .chip").all()) { await g.click();
    for (let c = 0; c < await t.$("#c .chip").count(); c++) { await t.$("#c .chip").nth(c).click();
      for (let k = 0; k < 4; k++) { await t.$("#t .chip").nth(k).click();
        for (let r = 0; r < 2; r++) { await t.page.click("#rain"); if (await t.$("#out").isHidden()) { await t.look(); await t.set(); }
          assert.ok((await t.pieces()).length >= 3, `capi in ${c}/${k}`); await clean(t, `${c}/${k}`); } } } }
});

test("un altro look cambia davvero", async (t) => {
  await t.look();
  let prev = await t.$("#out").innerHTML();
  for (let i = 0; i < 4; i++) { await t.tap("#again");
    prev = await until(async () => { const h = await t.$("#out").innerHTML(); return h !== prev && h; }, "look diverso"); }
});

test("città trovata, oggi e domani", async (t) => {
  await t.city("Roma");
  await until(async () => /Roma/.test(await t.wxText()), "Roma nel riquadro meteo");
  assert.match(await t.wxText(), /5°/);
  await isOn(t.chip("t", "Freddo"), "Freddo"); await isOn(t.$("#rain"), "Piove");
  await t.look();
  const today = (await t.pieces()).map((p) => p.text).join("|");
  await t.tap(t.chip("day", /domani/i));
  await isOn(t.chip("t", "Caldo"), "Caldo"); await isOn(t.$("#rain"), "Piove", false);
  assert.match(await t.wxText(), /29|30|31/); assert.doesNotMatch(await t.wxText(), /\b5°/, "niente temperatura di oggi in domani");
  await t.look();
  assert.match(await t.$("#out").innerText(), /domani/i);
  assert.notEqual((await t.pieces()).map((p) => p.text).join("|"), today);
  await t.tap(t.chip("day", /oggi/i));
  await isOn(t.chip("t", "Freddo"), "Freddo"); await isOn(t.$("#rain"), "Piove");
  assert.equal((await t.ls("jill.wx")).v, 2);
});

test("la città resta dopo la ricarica", async (t) => {
  await t.city("Roma"); await isOn(t.chip("t", "Freddo"), "Freddo");
  await t.page.reload();
  await isOn(t.chip("t", "Freddo"), "Freddo dal meteo salvato");
  assert.match(await t.page.inputValue("#city"), /Roma/);
});

test("città con Invio; non trovata; vuota", async (t) => {
  await t.set();
  await t.page.fill("#city", "Zzzz"); await t.page.press("#city", "Enter");
  await locSays(t, /trov/i); assert.match(await t.$("#loc").textContent(), /Zzzz/);
  await t.city(""); await t.look();
  assert.ok(!(await t.ls("jill.city")), "una città sbagliata non si salva");
});

test("rete assente ed errore del server", async (t) => {
  for (const mode of ["down", "500"]) {
    t.wx.mode = mode; await t.city("Roma");
    await locSays(t, /non riesco|offline|non risponde|rete|connession/i);
    await t.look();
  }
  t.wx.mode = "ok"; await t.city("Roma"); await isOn(t.chip("t", "Freddo"), "Freddo dopo il ritorno della rete");
}, { wxFails: true });

test("rete assente: il meteo di una città non passa per quello di un'altra", async (t) => {
  await t.city("Roma"); await until(async () => /Roma/.test(await t.wxText()), "Roma");
  t.wx.mode = "down"; await t.city("Milano"); await locSays(t, /non riesco|offline|non risponde|rete|connession/i);
  const seen = await t.wxText() + await t.$("#loc").textContent();
  assert.ok(/Roma/.test(seen) || !/5°/.test(seen), "se si mostra il meteo salvato si dice di quale città: " + seen);
}, { wxFails: true });

test("la risposta lenta di una città vecchia non copre la nuova", async (t) => {
  t.wx.milano = [HOT, HOT];
  await t.city("Roma"); await t.city("Milano");
  await until(async () => /Milano/.test(await t.wxText()), "Milano");
  await t.page.waitForTimeout(1400);
  assert.match(await t.wxText(), /Milano/); assert.match(await t.ls("jill.city"), /milano/i); assert.match((await t.ls("jill.wx")).city, /Milano/);
}, { delay: { roma: 900 } });

test("correzione manuale non coperta dall'aggiornamento silenzioso", async (t) => {
  await t.tap(t.chip("t", "Caldo"));
  assert.equal(await t.ls("jill.wx"), null, "l'aggiornamento non è ancora arrivato");
  await until(async () => /Roma/.test(await t.wxText()), "aggiornamento silenzioso arrivato");
  await t.page.waitForTimeout(200);
  assert.equal(await pressed(t.chip("t", "Caldo")), true, "resta Caldo");
  await t.city("Roma"); await isOn(t.chip("t", "Freddo"), "Freddo dopo una ricerca esplicita");
}, { storage: { "jill.city": '"Roma"' }, delay: { roma: 1500 } });

test("posizione concessa", async (t) => {
  await t.tap("#geo"); await isOn(t.chip("t", "Freddo"), "Freddo");
  assert.match(t.wx.at.join(" "), /latitude=41\.900/); assert.equal(await t.ls("jill.geoOk"), true);
  await t.page.reload(); await isOn(t.chip("t", "Freddo"), "Freddo");
}, { context: { geolocation: { latitude: 41.9, longitude: 12.5 }, permissions: ["geolocation"] } });

test("posizione negata", async (t) => {
  await t.tap("#geo"); await locSays(t, /città/i); await t.look();
  await t.city("Roma"); await isOn(t.chip("t", "Freddo"), "Freddo");
}, { init: () => { navigator.geolocation.getCurrentPosition = (ok, no) => setTimeout(() => no({ code: 1, message: "negata" }), 10); } });

test("Non ce l'ho e ripristino", async (t) => {
  await t.look();
  const before = await t.pieces();
  const b = t.$("#out .piece .nothave").first();
  const id = await b.evaluate((e) => e.closest(".piece").dataset.id);
  await b.click();
  await until(async () => !(await t.pieces()).some((p) => p.id === id), "capo sostituito");
  assert.equal((await t.pieces()).length, before.length, "stesso numero di capi");
  assert.ok((await t.ls("jill.excluded")).includes(id));
  await t.page.reload(); await t.look();
  assert.ok(!(await t.pieces()).some((p) => p.id === id), "escluso anche dopo la ricarica");
  await t.tap("#resetExcluded");
  await until(async () => !((await t.ls("jill.excluded")) || []).length, "esclusi svuotati");
  await t.page.reload(); await t.page.waitForSelector("#out .piece");
  assert.ok((await t.pieces()).some((p) => p.id === id), "il capo torna");
});

test("escludere tutto l'armadio non rompe nulla", async (t) => {
  await t.look();
  let n = 0;
  while (await t.$("#out .piece .nothave").count() && n < 200) { await t.$("#out .piece .nothave").first().click(); n++; }
  assert.ok(n > 3 && n < 200, "clic: " + n);
  assert.ok((await t.pieces()).length >= 4); await clean(t, "armadio vuoto");
});

test("preferiti dopo la ricarica", async (t) => {
  await t.look(); await t.tap("#again");
  const saved = (await t.pieces()).map((p) => p.text);
  await t.tap("#favSave");
  await until(async () => (await t.ls("jill.fav") || []).length === 1, "un preferito salvato");
  assert.ok(!JSON.stringify(await t.ls("jill.fav")).includes("<"), "si salvano dati, non HTML");
  await t.page.reload(); await t.tap(t.$("#c .chip").nth(3)); await t.look();
  await t.$("#fav .favrow .favopen").first().click();
  await until(async () => (await t.pieces()).map((p) => p.text).join() === saved.join(), "stesso look di quando è stato salvato");
  await t.$("#fav .favrow .favdel").first().click();
  await until(async () => (await t.ls("jill.fav") || []).length === 0, "preferito eliminato");
  await t.page.reload(); assert.equal(await t.$("#fav .favrow").count(), 0);
});

test("preferiti: massimo 30", async (t) => {
  await t.look(); await t.tap("#favSave");
  await t.page.evaluate(() => { const f = JSON.parse(localStorage.getItem("jill.fav"))[0];
    localStorage.setItem("jill.fav", JSON.stringify(Array.from({ length: 30 }, (_, i) => ({ ...f, id: "f" + i, sig: "s" + i })))); });
  await t.page.reload(); await t.page.waitForSelector("#out .piece"); await t.tap("#favSave");
  assert.equal((await t.ls("jill.fav")).length, 30);
  assert.match(await t.$("#toast").innerText(), /30/, "si spiega perché non salva");
});

test("richiesta scritta", async (t) => {
  await t.page.fill("#q", "Sono una donna, domani ho una cena e non piove, farà freddo"); await t.page.press("#q", "Enter");
  await t.page.waitForSelector("#out .piece");
  await isOn(t.chip("g", "Donna"), "Donna"); await isOn(t.chip("c", "Serata"), "Serata");
  await isOn(t.chip("day", /domani/i), "Domani"); await isOn(t.$("#rain"), "Piove", false);
  await isOn(t.chip("t", "Freddo"), "Freddo");
  for (const q of [EVIL, "", "asdfgh"]) { await t.page.fill("#q", q); await t.page.press("#q", "Enter"); await t.page.waitForTimeout(100); await clean(t, "dopo " + q); }
  assert.equal(await t.page.evaluate(() => window.__xss), undefined);
});

test("?oggi mostra subito il look", async (t) => { await t.page.waitForSelector("#out .piece"); }, { query: "?oggi" });
test("?domani mostra il look di domani", async (t) => {
  await t.page.waitForSelector("#out .piece"); await isOn(t.chip("day", /domani/i), "Domani");
}, { query: "?domani" });

test("condividi: ripiego negli appunti", async (t) => {
  await t.look(); await t.tap("#share");
  const txt = await until(() => t.page.evaluate(() => navigator.clipboard.readText()), "testo copiato");
  assert.ok(txt.length > 30 && !/[<>]|undefined/.test(txt), txt);
}, { context: { permissions: ["clipboard-read", "clipboard-write"] }, init: () => { Object.defineProperty(navigator, "share", { value: undefined }); } });

test("condividi: annullare non è un errore", async (t) => {
  await t.look(); await t.tap("#share"); await until(() => t.page.evaluate(() => window.__shared && window.__shared.text), "share chiamato");
}, { init: () => { navigator.share = (d) => { window.__shared = d; return Promise.reject(new DOMException("annullato", "AbortError")); }; } });

test("nome di città con HTML malevolo", async (t) => {
  await t.city("cattiva"); await isOn(t.chip("t", "Freddo"), "Freddo"); await t.look(); await t.tap("#favSave");
  await t.page.reload(); await t.look();
  await t.city(EVIL); await locSays(t, /trov/i);
  assert.equal(await t.page.evaluate(() => window.__xss), undefined);
  assert.equal(await t.$('img[src="x"]').count(), 0);
});

const OLD_WX = JSON.stringify({ at: Date.now() - 1000, la: 45, lo: 9, now: 12, feel: 11, code: 3, max: 15, min: 7, fmax: 14, fmin: 6, pp: 10, city: "Milano" });
test("dati salvati dalla versione precedente", async (t) => {
  await isOn(t.chip("g", "Donna"), "Donna conservata"); await isOn(t.chip("c", "Cerimonia"), "Cerimonia conservata");
  await isOn(t.chip("t", "Freddo"), "meteo riscaricato per la città salvata"); await t.look();
}, { storage: { "jill.pref": '{"g":"f","c":"cer"}', "jill.wx": OLD_WX, "jill.city": '"Roma"', "jill.geoOk": "true" } });

const KEYS = ["jill.pref", "jill.wx", "jill.city", "jill.geoOk", "jill.excluded", "jill.fav"];
for (const bad of ["{rotto", "null", '"testo"', "7", "[]", "{}", "[null,1,{}]", '{"g":"zz","c":{},"v":2,"at":"x","days":[{}]}', '[{"id":"a","g":"zz","c":"<b>","t":{},"excluded":7,"date":"x"}]']) {
  test("localStorage corrotto: " + bad.slice(0, 24), async (t) => {
    await t.look(); assert.ok((await t.pieces()).length >= 4);
    for (const f of await t.$("#fav .favopen").all()) { await f.click(); assert.ok((await t.pieces()).length >= 4, "preferito corrotto"); await clean(t, "preferito"); }
    await t.tap("#favSave"); await t.$("#out .piece .nothave").first().click(); await t.city("Roma");
    await isOn(t.chip("t", "Freddo"), "Freddo"); await t.page.reload(); await t.look(); await clean(t, "ricarica");
    assert.equal(await t.$("#g [aria-pressed=true]").count(), 1); assert.equal(await t.$("#c [aria-pressed=true]").count(), 1);
  }, { storage: Object.fromEntries(KEYS.map((k) => [k, bad])) });
}

test("localStorage bloccato dal browser", async (t) => { await t.look(); await t.tap("#favSave"); await t.city("Roma"); await isOn(t.chip("t", "Freddo"), "Freddo"); },
  { init: () => { Object.defineProperty(window, "localStorage", { get() { throw new DOMException("bloccato", "SecurityError"); } }); } });

test("meteo incompleto: niente null a schermo", async (t) => {
  const f = forecast(MILD, MILD);
  for (const o of [f.hourly, f.daily]) for (const k in o) if (k !== "time") o[k] = o[k].map(() => null);
  f.daily.weather_code = [1, 3]; f.daily.temperature_2m_max = [19, null]; delete f.current; t.wx.raw = f;
  await t.city("Roma"); await until(async () => /Roma/.test(await t.wxText()), "Roma");
  for (const d of [/domani/i, /oggi/i]) { await t.tap(t.chip("day", d)); await t.look(); await clean(t, String(d)); }
});

test("nessuno scroll orizzontale a 320 px", async (t) => {
  await noScrollX(t.page, "iniziale");
  await t.city("Roma"); await isOn(t.chip("t", "Freddo"), "Freddo"); await t.look();
  for (const g of ["Uomo", "Donna"]) { await t.tap(t.chip("g", g));
    for (let c = 0; c < await t.$("#c .chip").count(); c++) { await t.$("#c .chip").nth(c).click(); await noScrollX(t.page, `${g}/${c}`); } }
  await t.tap("#favSave"); await noScrollX(t.page, "con preferiti");
  await t.city("Q".repeat(120)); await locSays(t, /trov/i); await noScrollX(t.page, "nome lunghissimo");
}, { context: { viewport: { width: 320, height: 640 } } });

test("accessibilità di base: nomi e bersagli da 44 px", async (t) => {
  await t.look(); await t.tap("#favSave"); await t.set();
  const bad = await t.page.evaluate(() => [...document.querySelectorAll("button, input, summary")].filter((e) => e.offsetParent)
    .map((e) => { const r = e.getBoundingClientRect(), name = e.getAttribute("aria-label") || e.innerText.trim() || (e.labels && e.labels.length) || e.title;
      return { id: e.id || e.className, w: Math.round(r.width), h: Math.round(r.height), name: !!name }; }).filter((x) => x.h < 44 || x.w < 44 || !x.name));
  assert.deepEqual(bad, []);
});

test("offline con service worker, anche ?oggi", async (t) => {
  await swReady(t.page); await t.city("Roma"); await isOn(t.chip("t", "Freddo"), "Freddo");
  await t.ctx.setOffline(true); t.wx.mode = "down";
  await t.page.reload(); await isOn(t.chip("t", "Freddo"), "meteo salvato"); await t.look();
  await t.page.goto(server.url + "?oggi"); await t.page.waitForSelector("#out .piece");
  assert.ok(await t.page.evaluate(() => [...document.styleSheets].some((s) => s.cssRules.length > 5)), "stile presente");
}, { sw: true, wxFails: true });

test("il service worker non tocca le cache di altri", async (t) => {
  await t.page.goto(server.url + "LEGGIMI.md"); await t.page.evaluate(() => Promise.all([caches.open("altra-app"), caches.open("jill-v5")]));
  await t.page.goto(server.url); await swReady(t.page);
  await until(async () => (await t.page.evaluate(() => caches.keys())).sort().join() === "altra-app,jill-v6", "cache giuste");
}, { sw: true, noGoto: true });

// Copia essenziale della versione 5: pagina in un file unico, cache aggiornata a ogni richiesta.
const OLD_HTML = '<!DOCTYPE html><html lang="it"><title>v5</title><body id="v5">Jill v5<script>navigator.serviceWorker.register("sw.js")</script></body></html>';
const OLD_SW = `var V="jill-v5";self.addEventListener("install",function(e){e.waitUntil(caches.open(V).then(function(c){return c.addAll(["./","index.html"])}));self.skipWaiting()});
self.addEventListener("activate",function(){self.clients.claim()});
self.addEventListener("fetch",function(e){if(new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.match(e.request).then(function(hit){var net=fetch(e.request).then(function(r){if(r.ok){var k=r.clone();caches.open(V).then(function(c){c.put(e.request,k)})}return r}).catch(function(){return hit});return hit||net}))});`;
const checkUpdate = (page) => page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update().catch(() => {}); return !!r.waiting; });
test("aggiornamento dalla versione 5", async (t) => {
  server.override = { "index.html": OLD_HTML, "sw.js": OLD_SW };
  await t.page.goto(server.url); await swReady(t.page); assert.equal(await t.$("#v5").count(), 1);
  server.override = {};
  await t.page.reload(); assert.equal(await t.$("#v5").count(), 1, "la v5 mostra ancora il vecchio file");
  await until(async () => { await checkUpdate(t.page); return (await t.page.evaluate(() => caches.keys())).join() === "jill-v6"; }, "v6 installata, v5 tolta");
  await t.ctx.setOffline(true); await t.page.reload(); await t.look(); // subito offline: tutto dalla v6
}, { sw: true, noGoto: true });

const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const nextSW = () => { const s = read("sw.js").replace('"jill-v6"', '"jill-v7"'); assert.ok(s.includes("jill-v7")); return s; };
test("aggiornamento futuro: mai file di versioni mescolate", async (t) => {
  await swReady(t.page);
  server.override = { "sw.js": nextSW(), "index.html": read("index.html").replace("</body>", '<i id="v7"></i></body>'), "js/look.js": read("js/look.js") + "\nwindow.__v=7;" };
  // Versione mostrata da una finestra a caricamento finito: "6", "7" oppure "mista".
  const version = (p) => until(() => p.evaluate(() => { if (document.readyState !== "complete" || !document.getElementById("go")) return "";
    const html = !!document.getElementById("v7"), js = window.__v === 7; return html !== js ? "mista" : html ? "7" : "6"; }), "pagina caricata");
  const second = t.watch(await t.ctx.newPage()); await second.goto(server.url); assert.equal(await version(second), "6");
  await until(() => checkUpdate(t.page), "v7 in attesa"); await t.page.waitForTimeout(500);
  assert.ok(await checkUpdate(t.page), "con due finestre aperte la v7 resta in attesa");
  await t.page.reload(); assert.equal(await version(t.page), "6"); await second.close();
  // Una sola finestra: a pagina caricata la v7 subentra senza disturbare, e si vede alla ricarica dopo.
  await until(async () => { await t.page.reload(); const v = await version(t.page); assert.notEqual(v, "mista"); await t.look(); await t.page.waitForTimeout(150); return v === "7"; }, "v7 con le ricariche", 15000);
  await until(async () => (await t.page.evaluate(() => caches.keys())).join() === "jill-v7", "resta solo la v7");
  await t.ctx.setOffline(true); await t.page.reload(); assert.equal(await version(t.page), "7"); await t.look();
}, { sw: true });

test("aggiornamento futuro: basta una ricarica", async (t) => {
  await swReady(t.page);
  server.override = { "sw.js": nextSW(), "index.html": read("index.html").replace("</body>", '<i id="v7"></i></body>') };
  await t.page.reload(); assert.equal(await t.$("#v7").count(), 0);
  await until(async () => (await t.page.evaluate(() => caches.keys())).join() === "jill-v7", "la v7 subentra da sola a pagina caricata");
  await t.look(); await t.page.reload(); assert.equal(await t.$("#v7").count(), 1);
}, { sw: true });

test("installazione a metà: resta la versione precedente", async (t) => {
  await swReady(t.page);
  server.override = { "sw.js": nextSW(), "js/app.js": null };
  assert.equal(await checkUpdate(t.page), false); await t.page.waitForTimeout(800);
  assert.equal(await checkUpdate(t.page), false, "la versione incompleta non entra in attesa");
  await t.ctx.setOffline(true); await t.page.reload(); await t.look();
}, { sw: true, ignore: /js\/app\.js/ });

test("manifest: icone e scorciatoie esistono, SHELL completa", async (t) => {
  const m = JSON.parse(read("manifest.webmanifest"));
  for (const i of [...m.icons, ...m.shortcuts.flatMap((s) => s.icons)]) assert.ok(fs.existsSync(path.join(ROOT, i.src)), i.src);
  for (const s of m.shortcuts) assert.equal((await t.ctx.request.get(new URL(s.url, server.url).href)).status(), 200);
  const shell = read("sw.js").match(/SHELL = \[([^\]]+)\]/)[1];
  const used = await t.page.evaluate(() => [...document.querySelectorAll("script[src],link[href]")].map((e) => e.getAttribute("src") || e.getAttribute("href")));
  assert.ok(used.length >= 5);
  for (const u of used) assert.ok(shell.includes(`"${u}"`), "manca nella SHELL: " + u);
});

/* ---------- Esecuzione ---------- */
(async () => {
  server = await startServer(); browser = await chromium.launch();
  const only = process.argv[2]; let bad = 0, n = 0;
  for (const { name, fn, opt } of tests) {
    if (only && !name.includes(only)) continue;
    n++; server.override = {}; let t, err;
    try { t = await open(opt);
      let timer; await Promise.race([fn(t), new Promise((_, no) => { timer = setTimeout(() => no(new Error("prova bloccata per 90 secondi")), 90000); })]).finally(() => clearTimeout(timer));
      await t.page.waitForTimeout(50);
      const e = t.errors.filter((x) => !(opt.ignore && opt.ignore.test(x))); if (e.length) throw new Error("errori in console:\n" + e.join("\n"));
    } catch (e) { err = e;
      if (process.env.SHOTS && t) await t.page.screenshot({ path: path.join(process.env.SHOTS, n + ".png"), fullPage: true }).catch(() => {}); }
    if (t) await t.ctx.close();
    if (err) bad++;
    console.log((err ? "NO  " : "ok  ") + name + (err ? "\n    " + String(err.message).split("\n").slice(0, 8).join("\n    ") + (t && t.errors.length ? "\n    [console] " + t.errors.slice(0, 3).join(" | ") : "") : ""));
  }
  await browser.close(); server.http.close();
  console.log(`\n${n - bad}/${n} superati`);
  process.exitCode = bad || !n ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
