import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../dist");
const htmlFiles = ["index.html", ...["zh-cn", "zh-tw", "es", "fr", "de", "pt-br", "ja", "ko", "ru", "ar"].map((language) => `${language}/index.html`),
  "tuner/index.html", "zh-cn/tuner/index.html", "privacy/index.html", "zh-cn/privacy/index.html", "terms/index.html", "zh-cn/terms/index.html", "guides/index.html", "zh-cn/guides/index.html"];
const routeBase = new URL(process.env.SITE_URL || "https://hcreativelf.github.io/Lyreniq-officialWebsite/");
if (!routeBase.pathname.endsWith("/")) routeBase.pathname += "/";
for (const file of htmlFiles) {
  const source = await readFile(resolve(root, file), "utf8");
  assert.doesNotMatch(source, /\{\{[a-zA-Z][a-zA-Z0-9]*\}\}/, `unrendered template token in ${file}`);
  for (const [, target] of source.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(?:https?:|mailto:|data:|#)/i.test(target)) continue;
    const url = new URL(target, new URL(file, routeBase));
    assert.equal(url.origin, routeBase.origin);
    assert.ok(url.pathname.startsWith(routeBase.pathname));
    const rel = decodeURIComponent(url.pathname.slice(routeBase.pathname.length));
    if (file.startsWith("zh-cn/") && file !== "zh-cn/index.html" && /^(?:zh-cn\/)?(?:guides|privacy|terms|tuner)?\/?$/.test(rel)) {
      assert.ok(rel.startsWith("zh-cn/"), "Chinese navigation must stay localized: " + target);
    }
    const disk = resolve(root, rel.endsWith("/") || !rel ? rel + "index.html" : rel);
    try { await access(disk); }
    catch { assert.fail(`dead local link in ${file}: ${target}`); }
  }
  if (/^(?:tuner|privacy|terms|guides)\/|^zh-cn\/(?:tuner|privacy|terms|guides)\//.test(file)) {
    const canonical = source.match(/<link rel="canonical" href="([^"]+)"/);
    const path = file.slice(0, -"index.html".length);
    assert.equal(canonical?.[1], new URL(path, routeBase).href);
    if (path.endsWith("tuner/")) {
      assert.match(source, /content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"/);
      assert.match(source, /class="ad-slot" hidden aria-hidden="true" data-ad-provider="" data-ad-unit=""/);
      assert.equal([...source.matchAll(/<script\b/g)].length, 1);
    }
    const alternates = [...source.matchAll(/hreflang="(en|zh-CN|x-default)" href="([^"]+)"/g)];
    assert.deepEqual(alternates.map(([, lang]) => lang).sort(), ["en", "x-default", "zh-CN"]);
    for (const [, lang, href] of alternates) {
      const route = (lang === "zh-CN" ? "zh-cn/" : "") + path.replace(/^zh-cn\//, "");
      assert.equal(href, new URL(route, routeBase).href);
      await access(resolve(root, route, "index.html"));
    }
  }
}
assert.match(await readFile(resolve(root, "ar/index.html"), "utf8"), /<html lang="ar" dir="rtl">/);
for (const route of ["tuner", "zh-cn/tuner", "privacy", "zh-cn/privacy", "terms", "zh-cn/terms", "guides", "zh-cn/guides"]) {
  const source = await readFile(resolve(root, route, "index.html"), "utf8");
  assert.match(source, /<meta http-equiv="Content-Security-Policy"/);
}
console.log(`PASS: ${htmlFiles.length} localized pages, internal asset links, tuner canonicals and hreflang`);
