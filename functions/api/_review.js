/* Questions written by players. They wait here until a reviewer reads them, and nothing reaches the game without a yes.
   CLAIM is the SHA-256 of a one-time link. The first signed-in account that opens that link becomes the reviewer, and the link stops working. The link itself is never in this repository. */
import { nameBad, nameKey, nameOK } from "./_names.js";
export const CLAIM = "3cde2c9ec4d5f2483783387829abec137c622dcad9ddeb28b845c962a299b8e0";
const tidy = (v, n) => String(v == null ? "" : v).normalize("NFC").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069|{}<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const LINK = /https?:|www\.|\b[a-z0-9-]+\.(com|net|org|io|me|co|ly|app|dev|shop|store|link|info|xyz|tv|gg)\b|@[a-z0-9_.]{3,}/i;
/* Returns the clean question, or the id of what is wrong with it. */
export function cleanAsk(b) {
  const q = tidy(b.q, 160), a = tidy(b.a, 60), w = (Array.isArray(b.w) ? b.w : []).slice(0, 3).map(x => tidy(x, 60)), by = tidy(b.by, 16);
  if (q.length < 8 || !a || w.length !== 3 || w.some(x => !x)) return "askshort";
  if (new Set([a, ...w].map(nameKey)).size !== 4) return "asksame";
  if (b.lang === "ar" ? !/[\u0621-\u064a]/.test(q) : !/[a-z]/i.test(q)) return "asklang";
  if ([q, a, by, ...w].some(x => LINK.test(x))) return "asklink";
  /* Every question is read by a person, so its words are not filtered: "lioness" in Arabic is also an insult. Only the name is checked. */
  return { q, a, w, by: by && nameOK(by.replace(/ /g, "_")) && !nameBad(by) ? by : "" };
}
export const askKey = (lang, q) => lang + nameKey(q).replace(/[^a-z0-9\u0621-\u064a]/g, "");
