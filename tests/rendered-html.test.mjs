import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("calicatas registration opens the dedicated app and hides the location filter", async () => {
  const appSource = await readFile(new URL("../public/app/propuesta.js", import.meta.url), "utf8");

  assert.match(appSource, /const CALICATAS_APP_URL = 'https:\/\/bastianvargas790-maker\.github\.io\/\-ficha-cerezo-agricola-yoye\.\/calicatas\/registro-v16\.html\?release=dedicated-v21-2'/);
  assert.match(appSource, /href="\$\{CALICATAS_APP_URL\}" target="_blank" rel="noopener noreferrer">＋ Registrar nueva calicata<\/a>/);
  assert.match(appSource, /\$\('#calicataDashboardLocation'\)\?\.closest\('label'\)\?\.remove\(\)/);
});

test("operational panel dates normalize Google Sheets Date(y,m,d) values", async () => {
  const appSource = await readFile(new URL("../public/app/propuesta.js", import.meta.url), "utf8");

  assert.match(appSource, /const gvizDateLabel = value => \{/);
  assert.match(appSource, /\/\^Date\\\(\(\\d\+\),\(\\d\+\),\(\\d\+\)\//);
  assert.match(appSource, /gvizDateLabel\(field\(row, \['fecha'\]\)\)/);
  assert.doesNotMatch(appSource, /field\(row, \['caseta'\]\), field\(row, \['equipo'\]\), field\(row, \['fecha'\]\)/);
});

test("quarter search ranks exact/prefix code matches first and filters collapse on mobile", async () => {
  const appSource = await readFile(new URL("../public/app/propuesta.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../public/app/index.html", import.meta.url), "utf8");

  assert.match(appSource, /function quarterSearchRank\(quarter, term\) \{/);
  assert.match(appSource, /quarterSearchRank\(a, term\) - quarterSearchRank\(b, term\)/);
  assert.match(html, /<details class="filter-disclosure">\s*<summary>Filtros<\/summary>/);
});

test("irrigation form errors are associated to fields via aria-invalid/aria-describedby", async () => {
  const appSource = await readFile(new URL("../public/app/propuesta.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../public/app/index.html", import.meta.url), "utf8");

  assert.match(appSource, /function markFieldInvalid\(field, message\) \{/);
  assert.match(appSource, /markFieldInvalid\(\$\('#irrigationQuarter'\), 'Selecciona un cuartel\.'\)/);
  assert.match(html, /id="irrigationQuarter" required aria-describedby="formMessage"/);
  assert.match(html, /id="irrigationDate" type="date" required aria-describedby="formMessage"/);
});

test("crop technical library marks spec topics without a verified source as pending, not invented", async () => {
  await import("../public/app/technical-data.js");
  const guides = globalThis.YOYE_TECHNICAL_FALLBACK;
  const pendingTopics = ["Descripción", "Clima y suelo", "Kc", "Plagas", "Enfermedades", "Variedades y portainjertos", "Deficiencias", "Recomendaciones", "Fuentes"];

  for (const [crop, topics] of Object.entries(guides)) {
    for (const topic of pendingTopics) {
      assert.ok(topic in topics, `${crop} is missing a "${topic}" entry`);
      assert.match(topics[topic], /^Pendiente —/, `${crop}.${topic} should be marked pending, not invented`);
    }
    assert.doesNotMatch(topics.Riego, /^Pendiente —/);
  }
});

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  assert.match(await response.text(), developmentPreviewMeta);
});

test("approved app keeps private access without the public review bypass", async () => {
  const authSource = await readFile(new URL("../public/assets/shared-auth.js", import.meta.url), "utf8");
  const appSource = await readFile(new URL("../public/app/propuesta.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../public/app/index.html", import.meta.url), "utf8");

  assert.doesNotMatch(authSource, /revision=1|Revisar diseño sin datos/);
  assert.doesNotMatch(appSource, /reviewMode|Modo revisión/);
  assert.doesNotMatch(html, /Aplicación móvil · Versión aprobada/);
  assert.match(html, /id="profileDisplayName">Bastián Vargas</);
  assert.match(html, /id="profileJobTitle">Jefe de riego</);
});
