import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

const source = new URL("../site/", import.meta.url);
const output = new URL("../dist/", import.meta.url);
const siteUrl = new URL("https://hcreativelf.github.io/Lyreniq-officialWebsite/");
const languages = [
  { lang: "en", name: "English" },
  { lang: "zh-CN", name: "简体中文" },
  { lang: "zh-TW", name: "繁體中文" },
  { lang: "es", name: "Español" },
  { lang: "fr", name: "Français" },
  { lang: "de", name: "Deutsch" },
  { lang: "pt-BR", name: "Português" },
  { lang: "ja", name: "日本語" },
  { lang: "ko", name: "한국어" },
  { lang: "ru", name: "Русский" },
  { lang: "ar", name: "العربية", dir: "rtl" },
].map((language) => ({
  dir: "ltr",
  ...language,
  path: language.lang === "en" ? "" : `${language.lang.toLowerCase()}/`,
}));

const htmlEntities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => htmlEntities[character]);
const placeholder = /\{\{([a-zA-Z]+)\}\}/g;
const template = await readFile(new URL("index.html", source), "utf8");
const templateKeys = new Set(Array.from(template.matchAll(placeholder), ([, key]) => key));
const alternateLinks = [
  `<link rel="alternate" hreflang="x-default" href="${siteUrl.href}">`,
  ...languages.map(({ lang, path }) =>
    `<link rel="alternate" hreflang="${lang}" href="${new URL(path, siteUrl).href}">`,
  ),
];

const pages = await Promise.all(languages.map(async (language) => {
  const translations = JSON.parse(
    await readFile(new URL(`locales/${language.lang}.json`, source), "utf8"),
  );
  for (const key of Object.keys(translations)) {
    if (!templateKeys.has(key)) throw new Error(`${language.lang}: unknown translation "${key}"`);
  }

  const base = language.path ? "../" : "./";
  const languageLinks = languages.map(({ lang, name, dir, path }) => {
    const current = lang === language.lang ? ' aria-current="page"' : "";
    return `<li><a href="${base}${path}" lang="${lang}" hreflang="${lang}" dir="${dir}"${current}>${escapeHtml(name)}</a></li>`;
  });
  const snippets = {
    localeLinks: [
      `<link rel="canonical" href="${new URL(language.path, siteUrl).href}">`,
      ...alternateLinks,
    ].join("\n    "),
    languageMenu: `<nav class="language-options" aria-label="${escapeHtml(translations.languageLabel)}"><ul>\n              ${languageLinks.join("\n              ")}\n            </ul></nav>`,
  };
  const values = {
    ...translations, lang: language.lang, dir: language.dir, languageName: language.name, base,
    pageUrl: new URL(language.path, siteUrl).href,
    previewImage: new URL("assets/tuner.png", siteUrl).href,
  };
  const html = template.replace(placeholder, (_, key) => {
    if (Object.hasOwn(snippets, key)) return snippets[key];
    const value = values[key];
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error(`${language.lang}: missing translation "${key}"`);
    }
    return escapeHtml(value);
  });
  return { language, html };
}));

await mkdir(output, { recursive: true });
await Promise.all(
  ["assets", "styles.css", "site.js"].map((path) =>
    cp(new URL(path, source), new URL(path, output), { recursive: true }),
  ),
);
await Promise.all(pages.map(async ({ language, html }) => {
  const folder = new URL(language.path, output);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL("index.html", folder), html);
}));
console.log(`Built ${pages.length} languages in dist/ (English at the root).`);
