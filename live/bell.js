/* The daily notification. Each subscription is one row: the address the browser gave us, the hour, the time zone and the language. No name, no account.
   A push carries no text. The phone writes it (sw.js), so nothing about the player passes through Google, Apple or Mozilla.
   Rows are spread over a few objects by the hash of their address. The object called "keys" makes the signing key once and keeps it. */
import { DurableObject } from "cloudflare:workers";

const SHARDS = 8, FULL = 4000, BATCH = 40, GIVEUP = 10, HOURS = [10, 14, 18, 21];
const HOST = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const text = s => new TextEncoder().encode(s);

const shift = (tz, t) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(t).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000; };
/* The next time it is this hour there. The clock change is handled by asking for the offset again at the answer. */
export function nextAt(tz, hour, now, skipToday) {
  const d = new Date(now + shift(tz, now));
  for (let i = skipToday ? 1 : 0; i < 4; i++) { const wall = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + i, hour); let t = wall - shift(tz, now); t = wall - shift(tz, t); if (t > now + 1000) return t; }
}
export const dayIn = (tz, now) => new Date(now + shift(tz, now)).toISOString().slice(0, 10);

/* What a browser sends, checked. Only the real push services are accepted, so this can't be used to call other sites. */
export function cleanSub(b, dev) {
  let u; try { u = new URL(b.ep); } catch (e) { return null; }
  if (b.ep.length > 700 || !(u.protocol === "https:" && !u.port && HOST.test(u.hostname) || dev && u.hostname === "localhost")) return null;
  if (b.off === true) return { ep: b.ep, off: true };
  if (!HOURS.includes(b.hour)) return null; const tz = String(b.tz || "").slice(0, 60); try { shift(tz, Date.now()); } catch (e) { return null; }
  return { ep: b.ep, hour: b.hour, tz, lang: b.lang === "en" ? "en" : "ar", played: /^\d{4}-\d\d-\d\d$/.test(b.played) ? b.played : "", ...(dev && b.soon ? { soon: b.soon } : {}) }; /* soon: local tests only */
}
export async function shardOf(ep) { return "s" + new Uint8Array(await crypto.subtle.digest("SHA-256", text(ep)))[0] % SHARDS; }

export class Bell extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS subs (ep TEXT PRIMARY KEY, hour INTEGER NOT NULL, tz TEXT NOT NULL, lang TEXT NOT NULL, quiet INTEGER NOT NULL DEFAULT 0, next INTEGER NOT NULL) WITHOUT ROWID");
    this.sql.exec("CREATE INDEX IF NOT EXISTS subs_next ON subs (next)");
  }
  /* Only ever called on the object named "keys". */
  async keys() {
    return this.k ||= await this.ctx.blockConcurrencyWhile(async () => {
      const old = await this.ctx.storage.get("k"); if (old) return old;
      const p = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]), k = { pub: b64(await crypto.subtle.exportKey("raw", p.publicKey)), jwk: await crypto.subtle.exportKey("jwk", p.privateKey) };
      await this.ctx.storage.put("k", k); return k;
    });
  }
  async plan() { const r = this.sql.exec("SELECT MIN(next) AS t FROM subs").one().t; if (r === null) return; const at = Math.max(r, Date.now() + 200), now = await this.ctx.storage.getAlarm(); if (now === null || now > at) await this.ctx.storage.setAlarm(at); }
  async set(s) {
    const now = Date.now(), has = this.sql.exec("SELECT 1 FROM subs WHERE ep = ?", s.ep).toArray().length;
    if (s.off) { if (has) this.sql.exec("DELETE FROM subs WHERE ep = ?", s.ep); return true; }
    if (!has && this.sql.exec("SELECT COUNT(*) AS n FROM subs").one().n >= FULL) return false;
    /* Played already: nothing until tomorrow. */
    const next = s.soon ? now + s.soon : nextAt(s.tz, s.hour, now, s.played === dayIn(s.tz, now));
    this.sql.exec("INSERT INTO subs (ep, hour, tz, lang, quiet, next) VALUES (?1, ?2, ?3, ?4, 0, ?5) ON CONFLICT (ep) DO UPDATE SET hour = ?2, tz = ?3, lang = ?4, quiet = 0, next = ?5", s.ep, s.hour, s.tz, s.lang, next);
    await this.plan(); return true;
  }
  async sign(origin, k) {
    this.jwt ||= new Map(); const now = Math.floor(Date.now() / 1000), c = this.jwt.get(origin); if (c && c.exp > now + 600) return c.h;
    const exp = now + 12 * 3600, body = b64(text('{"typ":"JWT","alg":"ES256"}')) + "." + b64(text(JSON.stringify({ aud: origin, exp, sub: "https://fawazeer.pages.dev/" })));
    const key = await crypto.subtle.importKey("jwk", k.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]), sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, text(body));
    const h = `vapid t=${body}.${b64(sig)}, k=${k.pub}`; this.jwt.set(origin, { exp, h }); return h;
  }
  async alarm() {
    const now = Date.now(), due = this.sql.exec("SELECT ep, hour, tz, quiet, next FROM subs WHERE next <= ? ORDER BY next LIMIT ?", now, BATCH).toArray();
    /* Tomorrow is written down before anything is sent, so a crash here can skip a day but never ring twice. */
    for (const s of due) if (s.quiet >= GIVEUP) this.sql.exec("DELETE FROM subs WHERE ep = ?", s.ep); else this.sql.exec("UPDATE subs SET quiet = quiet + 1, next = ? WHERE ep = ?", nextAt(s.tz, s.hour, now), s.ep);
    const go = due.filter(s => s.quiet < GIVEUP && now - s.next < 3 * 36e5);
    if (go.length) {
      const k = await this.env.BELL.get(this.env.BELL.idFromName("keys")).keys();
      await Promise.all(go.map(async s => { try {
        const r = await fetch(s.ep, { method: "POST", headers: { authorization: await this.sign(new URL(s.ep).origin, k), ttl: "14400", topic: "daily", urgency: "normal" }, signal: AbortSignal.timeout(10000) });
        if (r.status === 404 || r.status === 410) this.sql.exec("DELETE FROM subs WHERE ep = ?", s.ep); else if (!r.ok) console.error("push", new URL(s.ep).hostname, r.status); await r.body?.cancel();
      } catch (e) { console.error("push", e.message); } }));
    }
    await this.plan();
  }
}
