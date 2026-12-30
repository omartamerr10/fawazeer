/* Player and group names. nameKey must match the copy in index.html: it is also the salt the password is stretched with. */
export const nameKey = s => String(s).normalize("NFKC").toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
export const nameOK = s => typeof s === "string" && /^[A-Za-z0-9_\u0621-\u063a\u0641-\u064a]{3,16}$/.test(s) && /[A-Za-z\u0621-\u064a]/.test(s);
const RESERVED = ["admin", "administrator", "moderator", "fawazeer", "fawazir", "support", "owner", "system", "claude", "anthropic", "فوازير", "ادمن", "الادمن", "مشرف", "الاداره"];
/* Checked inside a longer name (first list) or only as the whole name (second list), so ordinary names aren't caught by accident. */
const BAD_IN = ["fuck", "nigg", "faggot", "whore", "bitch", "pussy", "cunt", "porn", "hitler", "rapist", "sharmot", "sharmut", "5awal", "khawal", "metnak", "kosom", "kosomak", "a7a", "شرموط", "متناك", "منيوك", "كسمك", "كسام", "خولات", "عرص", "قحبه", "لبوه", "طيزك"];
const BAD_IS = ["sex", "sexy", "xxx", "dick", "ass", "shit", "slut", "خول", "طيز", "زب", "كس", "نيك", "سكس", "احا"];
export const nameBad = s => { const k = nameKey(s).replace(/[_\s]/g, ""); return RESERVED.includes(k) || BAD_IS.includes(k) || BAD_IN.some(w => k.includes(nameKey(w))); };
export const groupName = s => { const t = String(s || "").normalize("NFKC").replace(/[^\p{L}\p{N} _\-!؟?.،]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24); return t.length >= 2 && !t.split(" ").some(nameBad) && !nameBad(t) ? t : ""; };
