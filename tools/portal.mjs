/* Builds the copy for game portals (CrazyGames and similar): node tools/portal.mjs <output folder>
   Portals don't allow outside sign-in, links to other sites or other games, so this copy has no accounts, live rooms, notifications, share links or footer.
   index.html stays the only source. Every change below stops the build if the text it looks for has moved. */
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), out = path.resolve(process.argv[2] || "portal-build");
let s = fs.readFileSync(path.join(root, "index.html"), "utf8");
const cut = (a, z, to = "") => { const i = s.indexOf(a), j = s.indexOf(z, i); if (i < 0 || j < 0) throw new Error("not found: " + a); s = s.slice(0, i) + to + s.slice(j + z.length); };
const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error("not found once: " + a); s = s.replace(a, () => b); };
for (const n of ["fz-live", "fz-accounts", "fz-ways"]) if (s.includes(`<meta name="${n}"`)) cut(`<meta name="${n}"`, ">\n");
cut('<link rel="canonical"', ">\n");
cut('<script type="application/ld+json">', "</script>\n");
s = s.replace(/<meta (property="og:|name="twitter:)[^>]*>\n/g, "").replace(/<link rel="(alternate|manifest)"[^>]*>\n/g, "");
cut('<footer class="links">', "</footer>");
cut("<!-- build:foot -->", "<!-- /build:foot -->");
swap("function shareBox(vs){", 'function shareBox(){return ""}\nfunction shareBoxSite(vs){');
swap("function shareWire(o){", "function shareWire(){}\nfunction shareWireSite(o){");
swap("function keepHTML(){", 'function keepHTML(){return ""}\nfunction keepHTMLSite(){');
cut('try{if("serviceWorker" in navigator&&location.protocol==="https:"', "}catch(e){}");
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "fonts"), { recursive: true });
fs.writeFileSync(path.join(out, "index.html"), s);
for (const f of fs.readdirSync(root)) if (/^(q-|packs-).*\.js$|^icon-(32|180)\.png$/.test(f)) fs.copyFileSync(path.join(root, f), path.join(out, f));
for (const f of fs.readdirSync(path.join(root, "fonts"))) if (s.includes("fonts/" + f)) fs.copyFileSync(path.join(root, "fonts", f), path.join(out, "fonts", f));
console.log("Portal copy in " + out);
