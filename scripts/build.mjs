import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const source = new URL("../site/", import.meta.url);
const output = new URL("../dist/", import.meta.url);
const siteUrl = new URL(process.env.SITE_URL || "https://hcreativelf.github.io/Lyreniq-officialWebsite/");
if (!siteUrl.pathname.endsWith("/")) siteUrl.pathname += "/";
if (siteUrl.protocol !== "https:" || siteUrl.username || siteUrl.password || siteUrl.search || siteUrl.hash) {
  throw new Error("SITE_URL must be an HTTPS base URL without credentials, query or fragment");
}
const webTunerSource = new URL("web-tuner/", source);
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
const webTunerFiles = ["capture.mjs", "detector.mjs", "THIRD_PARTY_NOTICES.txt", "tuner.mjs", "tuner.wasm"];
const sums = (await readFile(new URL("web-tuner.SHA256SUMS.txt", new URL("../scripts/", import.meta.url)), "ascii")).trim().split(/\r?\n/);
if (sums.length !== webTunerFiles.length) throw new Error("Web tuner checksum manifest must contain exactly five files");
for (const [index, line] of sums.entries()) {
  const match = /^([a-f0-9]{64})  ([A-Za-z0-9._-]+)$/.exec(line);
  if (!match || match[2] !== webTunerFiles[index]) throw new Error(`Invalid web tuner checksum entry: ${line}`);
  const bytes = await readFile(new URL(match[2], webTunerSource));
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== match[1]) throw new Error(`Web tuner checksum mismatch: ${match[2]}`);
}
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
    tunerHref: `${base}${language.lang === "zh-CN" ? "zh-cn/" : ""}tuner/`,
    privacyHref: `${base}${language.lang === "zh-CN" ? "zh-cn/" : ""}privacy/`,
    termsHref: `${base}${language.lang === "zh-CN" ? "zh-cn/" : ""}terms/`,
    guidesHref: `${base}${language.lang === "zh-CN" ? "zh-cn/" : ""}guides/`,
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
await mkdir(new URL("pages/", output), { recursive: true });
await Promise.all(["pages.css", "tuner.js"].map((file) => cp(new URL(`pages/${file}`, source), new URL(`pages/${file}`, output))));
await mkdir(new URL("web-tuner/", output), { recursive: true });
await Promise.all(webTunerFiles.map((file) => cp(new URL(file, webTunerSource), new URL(`web-tuner/${file}`, output))));
await Promise.all(pages.map(async ({ language, html }) => {
  const folder = new URL(language.path, output);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL("index.html", folder), html);
}));
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const markdown = (text) => text.trim().split(/\r?\n\s*\r?\n/).map((block) => {
  const heading = /^(#{2,3})\s+(.+)$/.exec(block);
  if (heading) return `<h${heading[1].length}>${escape(heading[2])}</h${heading[1].length}>`;
  let safe = escape(block.replaceAll("\n", " "));
  safe = safe.replace(/\[([^\]]+)\]\((https:\/\/[^ )]+)\)/g, '<a href="$2">$1</a>');
  safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return `<p>${safe}</p>`;
}).join("\n");
const pageBase = {
  "en": { tunerLink: "Online tuner", privacyLink: "Privacy", termsLink: "Terms", guidesLink: "Guides", homeLink: "Home" },
  "zh-CN": { tunerLink: "在线调音", privacyLink: "隐私政策", termsLink: "服务条款", guidesLink: "调音指南", homeLink: "首页" },
};
const tunerCopy = {
  "en": { description: "Tune one note in your browser. Audio stays on your device.", title: "Online instrument tuner", eyebrow: "Local browser tuning", intro: "Allow microphone access to measure one note at a time. Audio is processed in this browser and is not uploaded or saved.", a4Label: "Concert A calibration", start: "Start listening", stop: "Stop", ready: "Microphone starts only after you choose Start listening.", readingLabel: "Detected note", localNote: "Audio is processed locally. No advertising scripts or analytics are loaded.", notices: "Third-party notices for the Web tuner", desktopTitle: "More ways to practise with Lyreniq", desktopCopy: "The Windows desktop app also offers system audio capture, local recording analysis, and extended Eastern tuning systems.", desktopLink: "Explore the desktop app" },
  "zh-CN": { description: "在浏览器中逐个音调音，音频保留在你的设备上。", title: "在线乐器调音器", eyebrow: "浏览器本地调音", intro: "允许麦克风访问后，可逐个音测量音高。音频仅在当前浏览器本地处理，不会上传或保存。", a4Label: "标准音 A 校准", start: "开始监听", stop: "停止", ready: "点击“开始监听”后才会请求麦克风。", readingLabel: "检测音名", localNote: "音频在本地处理。本页不加载广告脚本或分析工具。", notices: "Web 调音器第三方许可声明", desktopTitle: "在 Lyreniq 中继续练习", desktopCopy: "Windows 桌面版还提供系统内录、本地录音分析和更多东方乐器律制。", desktopLink: "了解桌面版" },
};
const legalTitles = { "en": { privacy: "Privacy Policy", terms: "Terms of Service" }, "zh-CN": { privacy: "隐私政策", terms: "服务条款" } };
const guideData = {
  "en": { title: "Instrument tuning guides", description: "Tuning references for guzheng, erhu and guitar.", intro: "Use these starting points, then tune by ear and instrument setup. Open the local browser tuner to check one string at a time.", cards: [
    ["Guzheng · D major, 21 strings", "From string 21 to string 1, a common D pentatonic layout runs D2, E2, F♯2, A2, B2, then repeats by octave through D6. Check the maker's chart and intended register before moving bridges; setups can vary.", "https://orgs.wku.edu/cmc/documents/guzheng-tuning.pdf"],
    ["Erhu · D and G keys", "The common open-string tuning stays D4 (inner) and A4 (outer). In D-key notation these are scale degrees 1 and 5; in G-key notation they are 5 and 2. The key changes the score relationship, not the usual open-string pitches.", "https://www.ariazli.com/jianpu-erhu-fingerboard.html"],
    ["Guitar · Standard and Drop D", "Standard tuning from string 6 to 1: E2, A2, D3, G3, B3, E4. Drop D lowers string 6 to D2 while the other five stay the same.", "https://www.guitarworld.com/lessons/artist-lessons/joe-bonamassa-drop-d-blues-lesson"]
  ] },
  "zh-CN": { title: "乐器调音指南", description: "古筝、二胡与吉他定弦参考。", intro: "以下是常见起始定弦。请结合乐器状态、曲谱和听感复核；可打开本地在线调音器逐根检查。", cards: [
    ["古筝 · D 调 21 弦", "常见 D 调五声音列从 21 弦到 1 弦为 D2、E2、升 F2、A2、B2，随后逐八度重复至 D6。移琴码前请核对琴厂弦序图和目标音区；不同型号与演奏方案可能不同。", "https://orgs.wku.edu/cmc/documents/guzheng-tuning.pdf"],
    ["二胡 · D 调与 G 调曲目", "常见空弦仍为内弦 D4、外弦 A4。D 调简谱中分别为 1、5；G 调简谱中分别为 5、2。调名改变的是空弦在曲谱中的唱名关系，通常不改变空弦音高。", "https://www.ariazli.com/jianpu-erhu-fingerboard.html"],
    ["吉他 · 标准调弦与 Drop D", "标准调弦从 6 弦到 1 弦为 E2、A2、D3、G3、B3、E4。Drop D 只将 6 弦降至 D2，其余五弦不变。", "https://www.guitarworld.com/lessons/artist-lessons/joe-bonamassa-drop-d-blues-lesson"]
  ] },
};
const pageDefinitions = [
  ["tuner/", "tuner.html", "en", "tuner"], ["zh-cn/tuner/", "tuner.html", "zh-CN", "tuner"],
  ["privacy/", "privacy.html", "en", "privacy"], ["zh-cn/privacy/", "privacy.html", "zh-CN", "privacy"],
  ["terms/", "terms.html", "en", "terms"], ["zh-cn/terms/", "terms.html", "zh-CN", "terms"],
  ["guides/", "guides.html", "en", "guides"], ["zh-cn/guides/", "guides.html", "zh-CN", "guides"],
];
for (const [path, templateName, language, kind] of pageDefinitions) {
  let html = await readFile(new URL(`pages/${templateName}`, source), "utf8");
  const root = "../".repeat(path.split("/").filter(Boolean).length);
  const canonical = new URL(path, siteUrl).href;
  const alternatePath = path.startsWith("zh-cn/") ? path.slice("zh-cn/".length) : `zh-cn/${path}`;
  const alternate = new URL(alternatePath, siteUrl).href;
  const home = language === "zh-CN" ? root + "zh-cn/" : root;
  const english = language === "en" ? canonical : alternate;
  const values = { lang: language, root, home, canonical, hreflang: `<link rel="alternate" hreflang="en" href="${english}"><link rel="alternate" hreflang="zh-CN" href="${language === "zh-CN" ? canonical : alternate}"><link rel="alternate" hreflang="x-default" href="${english}">`, ...(pageBase[language] ?? pageBase.en) };
  if (kind === "tuner") Object.assign(values, tunerCopy[language]);
  if (kind === "privacy" || kind === "terms") {
    values.title = legalTitles[language][kind];
    values.description = values.title;
    values.body = markdown(await readFile(new URL(`legal/${kind}-${language === "en" ? "en" : "zh-CN"}.md`, source), "utf8"));
  }
  if (kind === "guides") {
    Object.assign(values, guideData[language]);
    values.guideCards = guideData[language].cards.map(([title, copy, reference]) => `<article class="guide-card"><h2>${escape(title)}</h2><p>${escape(copy)}</p><a href="${home}tuner/">${escape(values.tunerLink)}</a><p><a href="${reference}">${language === "zh-CN" ? "参考资料" : "Reference"}</a></p></article>`).join("\n");
  }
  html = html.replace(/\{\{([a-zA-Z][a-zA-Z0-9]*)\}\}/g, (_, key) => {
    if (typeof values[key] !== "string") throw new Error(`${path}: missing page value ${key}`);
    return values[key];
  });
  if (html.includes("{{")) throw new Error(`Unresolved token in ${path}: ${html.match(/\{\{[^}]+\}\}/)?.[0]}`);
  const folder = new URL(path, output);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL("index.html", folder), html);
}
console.log(`Built ${pages.length} languages in dist/ (English at the root).`);
