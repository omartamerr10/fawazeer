/* Builds the text pages, sitemap.xml, robots.txt, 404.html and ads.txt, and updates the site address in index.html.
   Edit site.config.json (address, contact, AdSense and analytics ids) or tools/pages.mjs (copy), then run: node tools/build.mjs */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { pages } from "./pages.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const write = (f, s) => { const p = path.join(root, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const cfg = JSON.parse(read("site.config.json"));
if (!/^https:\/\/.+\/$/.test(cfg.url)) throw new Error("url must start with https:// and end with /");
if (cfg.adsensePublisherId && !/^pub-\d{16}$/.test(cfg.adsensePublisherId)) throw new Error("adsensePublisherId looks like pub-1234567890123456");
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* Sample puzzles come from the game's own packs. */
const packs = { en: {}, ar: {} };
const ctx = vm.createContext({ window: {}, FZ: (l, id, n, t) => (packs[l][id] ||= []).push(...t.trim().split("\n").map(x => x.trim()).filter(Boolean)) });
fs.readdirSync(root).filter(f => /^q-.*\.js$/.test(f)).sort().forEach(f => vm.runInContext(read(f), ctx));
function clues(lang, id, lvl, n) {
  let q = packs[lang][id].map(s => s.split("|"));
  if (lvl !== "mix") q = q.filter(f => f[0] === lvl);
  if (q.length < n) throw new Error(`${lang}:${id} level ${lvl} has only ${q.length} of ${n}`);
  /* "mix" spreads the picks over the whole pack, so categories and levels vary. */
  const step = lvl === "mix" ? q.length / n : 1;
  return `<ul class="clues">\n` + Array.from({ length: n }, (_, i) => q[Math.floor(i * step)]).map(([, text, a]) => {
    const m = text.match(/\{\{(.+?)\}\}/);
    let label = "";
    if (m && id !== "gibberish" || m && lang === "en") label = text.replace(m[0], "").replace(/^[^\p{L}]+/u, "").replace(/^No vowels! It’s |^Say it out loud\. It’s |^Name |^من غير نقط! |, vowels removed| من غير نقط|^اسم /g, "").replace(/[:\s]+$/, "");
    return `<li><details><summary>${m ? `<span class="c${/[\u0600-\u06FF]/.test(m[1]) ? " rasm" : ""}" dir="auto">${esc(m[1])}</span>` : `<span>${esc(text)}</span>`}${label ? `<small>${esc(label)}</small>` : ""}</summary><p class="a" dir="auto">${esc(a)}</p></details></li>`;
  }).join("\n") + `\n</ul>`;
}

const all = pages(cfg), L = { en: 0, ar: 1 };
const rel = (p, l) => { const s = typeof p.slug === "string" ? p.slug : p.slug[l]; return `${l}/${s ? s + "/" : ""}`; };
const beacon = cfg.cloudflareAnalyticsToken ? `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${cfg.cloudflareAnalyticsToken}"}'></script>\n` : "";
const adsMeta = cfg.adsensePublisherId ? `<meta name="google-adsense-account" content="ca-${cfg.adsensePublisherId}">\n` : "";
const FONTS = "";

for (const p of all) for (const l of ["en", "ar"]) {
  const t = p[l], me = rel(p, l), up = "../".repeat(me.split("/").length - 1), o = l === "en" ? "ar" : "en";
  const body = t.body.replace(/\{\{play:(\w*)\}\}/g, (_, m) => `${up}?lang=${l}${m ? "&amp;mode=" + m : ""}`)
    .replace(/\{\{link:(\w+)\}\}/g, (_, id) => up + rel(all.find(x => x.id === id), l))
    .replace(/\{\{clues:(\w+):(\w+):(\w+):(\d+)\}\}/g, (_, a, b, c, n) => clues(a, b, c, +n));
  write(me + "index.html", `<!DOCTYPE html>
<html lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}${/Fawazeer|فوازير/.test(t.title) ? "" : l === "ar" ? " | لعبة فوازير" : " | Fawazeer"}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${cfg.url}${me}">
<link rel="alternate" hreflang="en" href="${cfg.url}${rel(p, "en")}">
<link rel="alternate" hreflang="ar" href="${cfg.url}${rel(p, "ar")}">
<meta name="theme-color" content="#101429">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Fawazeer · فوازير">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${cfg.url}${me}">
<meta property="og:image" content="${cfg.url}og.png?2">
<meta name="twitter:card" content="summary_large_image">
${adsMeta}<link rel="icon" type="image/png" sizes="32x32" href="${up}icon-32.png">
${FONTS}
<link rel="stylesheet" href="${up}site.css">
</head>
<body>
<header><div class="wrap"><a class="back" href="${up}?lang=${l}" aria-label="${l === "ar" ? "رجوع" : "Back"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 5l-7 7 7 7"/></svg></a><a class="logo" href="${up}?lang=${l}"><b>فوازير</b><span>Fawazeer</span></a><a href="${up}${rel(p, o)}" hreflang="${o}" lang="${o}">${o === "ar" ? "عربي" : "English"}</a></div></header>
<div class="bulbs"></div>
<main class="wrap">${body}
</main>
<footer><nav class="wrap">
<a href="${up}?lang=${l}">${l === "ar" ? "العب" : "Play"}</a>
${all.map(x => `<a href="${up}${rel(x, l)}">${x.nav[L[l]]}</a>`).join("\n")}
</nav></footer>
${beacon}</body>
</html>
`);
}

/* Counter pages: one empty page per step, holding only the visitor counter. index.html opens them out of sight, and the clinic demo uses the clinic-* ones. */
const steps = [..."shout gib solo quiz board rapid potato daily".split(" ").map(m => "start-" + m), "start-past-day", "finish-party", "finish-solo", "finish-daily", "share", "picture", "challenge-sent", "challenge-open", "reminder", "bell", "install", "start-live", "live-join", "finish-live", "signup", "board", "group-new", "group-join", ..."tiktok instagram whatsapp youtube facebook shared-result notification".split(" ").map(m => "from-" + m), "clinic-open", "clinic-roof", "clinic-book", "clinic-owner"];
fs.rmSync(path.join(root, "c"), { recursive: true, force: true });
if (beacon) for (const s of steps) write(`c/${s}.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>${s}</title>${beacon.trim()}</head><body></body></html>\n`);
/* Short links for bios and messages: /tt, /ig, /wa, /yt, /fb. */
write("_redirects", ["tt", "ig", "wa", "yt", "fb"].map(k => `/${k} /?lang=ar&f=${k} 302`).join("\n") + "\n");

/* Only /api/ runs code. Everything else stays a plain file, which is free without limit. */
write("_routes.json", JSON.stringify({ version: 1, include: ["/api/*"], exclude: [] }) + "\n");
/* Fonts never change, so phones may keep them. */
write("_headers", "/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n");
/* The daily reminder for iPhones: 9 pm in the player's own time, every day. */
for (const [l, sum, note] of [["ar", "فوازير · فزورة اليوم", "https://fawazeer.pages.dev/?lang=ar"], ["en", "Fawazeer · Daily 5", "https://fawazeer.pages.dev/?lang=en"]])
  write(`remind-${l}.ics`, ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fawazeer//Daily reminder//EN", "BEGIN:VEVENT", `UID:daily-${l}@fawazeer.pages.dev`, "DTSTAMP:20261230T000000Z", "DTSTART:20261230T210000", "DTEND:20261230T211000", "RRULE:FREQ=DAILY", `SUMMARY:${sum}`, `DESCRIPTION:${note}`, `URL:${note}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${sum}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n"));

write("404.html", `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | Fawazeer</title>${FONTS}<link rel="stylesheet" href="${cfg.url}site.css"></head>
<body><main class="wrap"><h1>This page isn’t here</h1><p lang="ar" dir="rtl">الصفحة دي مش موجودة.</p><p><a class="btn" href="${cfg.url}">Play Fawazeer · العب فوازير</a></p></main></body></html>
`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...all.flatMap(p => [rel(p, "en"), rel(p, "ar")])].map(u => `<url><loc>${cfg.url}${u}</loc></url>`).join("\n")}
</urlset>
`);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${cfg.url}sitemap.xml\n`);
if (cfg.adsensePublisherId) write("ads.txt", `google.com, ${cfg.adsensePublisherId}, DIRECT, f08c47fec0942fa0\n`);
else fs.rmSync(path.join(root, "ads.txt"), { force: true });

/* index.html: site address, ids and footer links. */
let html = read("index.html");
/* The live server checks typed answers with the same code as the page, copied from it here so the two can't drift apart. */
{ const n = Math.round((Date.parse(cfg.ramadanStart) - Date.UTC(2026, 11, 16)) / 864e5) + 1; write("functions/api/_season.js", `/* Written by tools/build.mjs from ramadanStart. The first day of Ramadan as a puzzle number. */\nexport const RAM = { from: ${n}, key: "r${cfg.ramadanStart.slice(0, 4)}" };\n`); }
write("functions/api/_google.js", `/* Written by tools/build.mjs from googleId. It is public: every site with a Google button shows its own. */\nexport const GOOGLE_ID = ${JSON.stringify(cfg.googleId || "")};\n`);
{ const i = html.indexOf("function nrm(x)"), j = html.indexOf("const shMatch="); if (i < 0 || j < i) throw new Error("answer check not found"); write("live/grade.js", "/* Copied from index.html by tools/build.mjs. Don't edit here. */\n" + html.slice(i, j).trimEnd() + "\nexport { shGrade };\n"); }
/* How many questions there are in both languages. A page only loads one language, so it can't count them itself. */
const files = Object.assign({}, JSON.parse(html.match(/window\.FZFILES=(\{.*?\});/)[1].replace(/(en|ar):/g, '"$1":')));
const total = Object.entries(files).reduce((n, [l, fs_]) => {
  const w = {}, X = { en: {}, ar: {} }, FZ = (k, id, _, t) => (X[k][id] = X[k][id] || []).push(...t.trim().split("\n").map(x => x.trim()).filter(Boolean));
  for (const f of fs_) new Function("window", "FZ", read(f))(w, FZ);
  const packs = new Map((w["PACKS_" + l.toUpperCase()] || []).map(p => [p.id, p.q.slice()]));
  for (const id in X[l]) packs.set(id, (packs.get(id) || []).concat(X[l][id]));
  const seen = new Set();
  for (const q of packs.values()) for (const x of q) { const f = x.split("|"); if (f.length === 4 || f.length === 6) seen.add(f[1].trim().toLowerCase()); }
  return n + seen.size;
}, 0);
const old = html.match(/<meta property="og:url" content="([^"]+)">/)[1];
html = html.replaceAll(old, cfg.url);
const block = (name, inner) => { const a = `<!-- build:${name} -->`, z = `<!-- /build:${name} -->`, i = html.indexOf(a), j = html.indexOf(z); if (i < 0 || j < 0) throw new Error("missing marker " + name); html = html.slice(0, i + a.length) + "\n" + inner + html.slice(j); };
block("head", `<link rel="canonical" href="${cfg.url}">\n<meta name="fz-ramadan" content="${cfg.ramadanStart}">\n<meta name="fz-total" content="${total}">\n${cfg.live ? `<meta name="fz-live" content="1">\n` : ""}${cfg.accounts ? `<meta name="fz-accounts" content="1">\n${cfg.signin ? `<meta name="fz-ways" content="${cfg.signin}">\n` : ""}` : ""}${cfg.sponsor && cfg.sponsor.name ? `<meta name="fz-sponsor" content="${esc(JSON.stringify(cfg.sponsor))}">\n` : ""}${adsMeta}`);
block("links", ["en", "ar"].map(l => `<nav lang="${l}">${all.map(x => `<a href="${rel(x, l)}">${x.nav[L[l]]}</a>`).join("")}<a href="${cfg.shebbakUrl}">${l === "ar" ? "شبّاك: خمّن الفيلم المصري" : "Shebbak: guess the Egyptian film"}</a></nav>\n`).join(""));
block("foot", beacon);
write("index.html", html);
console.log(`Built ${all.length * 2} pages for ${cfg.url}`);
