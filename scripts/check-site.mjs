import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../dist");
const htmlFiles = ["index.html", ...["zh-cn", "zh-tw", "es", "fr", "de", "pt-br", "ja", "ko", "ru", "ar"].map((language) => `${language}/index.html`),
  "tuner/index.html", "zh-cn/tuner/index.html", "privacy/index.html", "zh-cn/privacy/index.html", "terms/index.html", "zh-cn/terms/index.html", "guides/index.html", "zh-cn/guides/index.html"];
const routeBase = new URL(process.env.SITE_URL || "https://hcreativelf.github.io/Lyreniq-officialWebsite/");
for (const file of htmlFiles) {
  const source = await readFile(resolve(root, file), "utf8");
  assert.doesNotMatch(source, /\{\{[a-zA-Z][a-zA-Z0-9]*\}\}/, `unrendered template token in ${file}`);
  for (const [, target] of source.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(?:https?:|mailto:|data:|#)/i.test(target)) continue;
    const url = new URL(target, `https://local.invalid/${file}`);
    const rel = decodeURIComponent(url.pathname.replace(/^\//, ""));
    const disk = resolve(root, rel || "index.html");
    try { await access(disk); }
    catch { assert.fail(`dead local link in ${file}: ${target}`); }
  }
  if (/^(?:tuner|privacy|terms|guides)\/|^zh-cn\/(?:tuner|privacy|terms|guides)\//.test(file)) {
    const canonical = source.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(canonical, `missing canonical in ${file}`);
    const alternates = [...source.matchAll(/hreflang="(en|zh-CN|x-default)" href="([^"]+)"/g)];
    assert.deepEqual(alternates.map(([, lang]) => lang).sort(), ["en", "x-default", "zh-CN"]);
    for (const [, , href] of alternates) {
      const url = new URL(href);
      assert.equal(url.origin, routeBase.origin);
      assert.ok(url.pathname.startsWith(routeBase.pathname), `wrong SITE_URL base for ${file}: ${href}`);
    }
  }
}
assert.match(await readFile(resolve(root, "ar/index.html"), "utf8"), /<html lang="ar" dir="rtl">/);
for (const route of ["tuner", "zh-cn/tuner", "privacy", "zh-cn/privacy", "terms", "zh-cn/terms", "guides", "zh-cn/guides"]) {
  const source = await readFile(resolve(root, route, "index.html"), "utf8");
  assert.match(source, /<meta http-equiv="Content-Security-Policy"/);
}
console.log(`PASS: ${htmlFiles.length} localized pages, internal asset links, tuner canonicals and hreflang`);
