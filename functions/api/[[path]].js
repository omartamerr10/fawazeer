/* Accounts, leaderboards and friend groups. Runs on Cloudflare Pages Functions with one D1 database bound as DB.
   - No email and no real name. A password never reaches this file: the browser stretches it first (PBKDF2) and sends the result, which is salted and hashed again here.
   - The session is a random token in an HttpOnly cookie; only its hash is stored.
   - Scores are casual: the puzzles run in the browser, so a determined cheat can send a perfect day. One ranked result per account per day, impossible times don't rank, and "hidden" takes an account off every board. */
import { SCHEMA } from "./_schema.js";
import { nameKey, nameOK, nameBad, groupName } from "./_names.js";

const topCache = new Map(); /* the public top 50, kept a few seconds */
const DAY0 = Date.UTC(2026, 11, 16), H = 36e5, KEEP = 180 * 864e5, LANGS = ["ar", "en"];
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async s => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/* 31 letters and digits that can't be mixed up; bytes past 247 are thrown away so every one is equally likely. */
const code = n => { let s = ""; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 248 && s.length < n) s += ALPHA[b % 31]; return s; };
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const dayAt = (t, h) => Math.floor((t + h * H - DAY0) / 864e5) + 1;
const weekOf = n => "w" + Math.floor((n - 4) / 7); /* weeks start on Saturday */
const sum = r => [...r].reduce((a, x) => a + +x, 0);
class Err extends Error { constructor(status, id) { super(id); this.status = status; this.id = id; } }
const out = (data, status = 200, head = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...head } });
const cookie = (v, age) => ({ "set-cookie": `fzs=${v}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}` });

/* Counts tries for a key inside a time window. */
async function limit(db, k, max, mins) {
  const now = Date.now(), r = await db.prepare(`INSERT INTO hits (k, n, until) VALUES (?1, 1, ?2) ON CONFLICT (k) DO UPDATE SET n = CASE WHEN until < ?3 THEN 1 ELSE n + 1 END, until = CASE WHEN until < ?3 THEN ?2 ELSE until END RETURNING n`).bind(k, now + mins * 6e4, now).first();
  if (r.n > max) throw new Err(429, "slow");
  if (Math.random() < .01) await db.batch([db.prepare("DELETE FROM hits WHERE until < ?").bind(now), db.prepare("DELETE FROM sessions WHERE until < ?").bind(now)]);
}
async function who(db, req) {
  const t = (req.headers.get("cookie") || "").match(/(?:^|;\s*)fzs=([0-9a-f]{64})/); if (!t) return null;
  return db.prepare("SELECT u.id, u.name, u.key, u.salt, u.pass, u.hidden, s.hash FROM sessions s JOIN users u ON u.id = s.uid WHERE s.hash = ? AND s.until > ?").bind(await sha(t[1]), Date.now()).first();
}
async function open(db, uid) { const t = rnd(32); await db.prepare("INSERT INTO sessions (hash, uid, until) VALUES (?, ?, ?)").bind(await sha(t), uid, Date.now() + KEEP).run(); return cookie(t, KEEP / 1000); }
const needKey = pk => { if (typeof pk !== "string" || !/^[0-9a-f]{64}$/.test(pk)) throw new Err(400, "bad"); return pk; };
const needLang = l => { if (!LANGS.includes(l)) throw new Err(400, "bad"); return l; };

const groupsOf = async (db, uid) => (await db.prepare("SELECT g.code, g.name, g.owner = ?1 AS mine FROM members m JOIN groups g ON g.id = m.gid WHERE m.uid = ?1 ORDER BY g.id").bind(uid).all()).results.map(g => ({ code: g.code, name: g.name, mine: !!g.mine }));

/* What a browser keeps about a player, cleaned and joined with what is stored: the better of the two always wins. */
const int = (v, max) => Number.isFinite(+v) ? Math.min(max, Math.max(0, Math.floor(+v))) : 0;
const isDate = s => typeof s === "string" && /^20\d\d-\d\d-\d\d$/.test(s) ? s : "";
function mergeSave(a, b) {
  const A = a.stats || {}, B = (b && b.stats) || {}, la = isDate(A.last), lb = isDate(B.last), st = lb > la ? B : la > lb ? A : int(B.streak, 9999) > int(A.streak, 9999) ? B : A;
  const best = Object.create(null); for (const src of [a.best || {}, (b && b.best) || {}]) for (const k of Object.keys(src).slice(0, 300)) if (k.length <= 80 && Object.keys(best).length < 300 || k in best) best[k] = Math.max(best[k] || 0, int(src[k], 999));
  return { stats: { streak: int(st.streak, 9999), last: isDate(st.last), fz: isDate(st.fz), max: Math.max(int(A.max, 9999), int(B.max, 9999)), played: Math.max(int(A.played, 9999), int(B.played, 9999)) }, best };
}
async function pull(db, uid) {
  const [d, s] = await db.batch([db.prepare("SELECT lang, day, res FROM days WHERE uid = ?").bind(uid), db.prepare("SELECT lang, data FROM saves WHERE uid = ?").bind(uid)]), o = { ar: { days: {}, stats: {}, best: {} }, en: { days: {}, stats: {}, best: {} } };
  for (const r of d.results) o[r.lang].days[r.day] = r.res; for (const r of s.results) Object.assign(o[r.lang], JSON.parse(r.data)); return o;
}
async function push(db, u, lang, b) {
  const now = Date.now(), last = dayAt(now, 14), days = [];
  if (b.days && typeof b.days === "object") for (const k of Object.keys(b.days).slice(0, 800)) { const n = +k, r = b.days[k]; if (Number.isInteger(n) && n >= 1 && n <= last && /^[0-3]{5}$/.test(r)) days.push([n, r]); }
  /* The day itself comes before the history, so a day played on time is ranked even when the history already names it. */
  const t = b.today; let ranked = false;
  if (t && Number.isInteger(t.day) && /^[0-3]{5}$/.test(t.res)) {
    const solved = [...t.res].filter(x => x !== "0").length, ms = int(t.ms, 3e5), live = t.day >= 1 && t.day >= dayAt(now, -12) && t.day <= last;
    if (live) {
      const ok = ms >= solved * 900 ? 1 : 0, r = await db.prepare("INSERT INTO days (uid, lang, day, res, ms, ranked) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(u.id, lang, t.day, t.res, ms, ok).run();
      if (r.meta.changes && ok) { ranked = true; const up = p => db.prepare("INSERT INTO board (lang, period, uid, pts, days, ms) VALUES (?1, ?2, ?3, ?4, 1, ?5) ON CONFLICT (lang, period, uid) DO UPDATE SET pts = pts + ?4, days = days + 1, ms = ms + ?5").bind(lang, p, u.id, sum(t.res), ms); await db.batch([up("d" + t.day), up(weekOf(t.day)), up("all")]); for (const p of ["d" + t.day, weekOf(t.day), "all"]) topCache.delete(lang + p); }
    }
  }
  if (days.length) await db.prepare("INSERT INTO days (uid, lang, day, res) SELECT ?1, ?2, json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?3) WHERE true ON CONFLICT DO NOTHING").bind(u.id, lang, JSON.stringify(days)).run();
  if (b.stats || b.best) { const old = await db.prepare("SELECT data FROM saves WHERE uid = ? AND lang = ?").bind(u.id, lang).first(), data = JSON.stringify(mergeSave(b, old ? JSON.parse(old.data) : null)); if (!old || old.data !== data) await db.prepare("INSERT INTO saves (uid, lang, data) VALUES (?1, ?2, ?3) ON CONFLICT (uid, lang) DO UPDATE SET data = ?3").bind(u.id, lang, data).run(); }
  return ranked;
}
const periodOf = (p, day) => p === "w" ? weekOf(day) : p === "a" ? "all" : "d" + day;
const MINE = "SELECT pts, days, ms FROM board WHERE lang = ? AND period = ? AND uid = ?";
async function rankOf(db, lang, period, me) { const r = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT 1 FROM board b JOIN users u ON u.id = b.uid WHERE b.lang = ?1 AND b.period = ?2 AND u.hidden = 0 AND (b.pts > ?3 OR b.pts = ?3 AND b.ms < ?4) LIMIT 2000)").bind(lang, period, me.pts, me.ms).first(); return r.n + 1; }
const API = {
  async "POST signup"({ db, b, ip }) {
    if (!nameOK(b.name)) throw new Err(400, "name"); if (nameBad(b.name)) throw new Err(400, "badname"); needKey(b.pk);
    /* Whole neighbourhoods share one address on Egyptian mobile networks, so this only stops a flood. */
    await limit(db, "su:" + ip, 100, 60);
    const salt = rnd(16), rec = code(12), r = await db.prepare("INSERT INTO users (name, key, salt, pass, rec, made) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id").bind(b.name, nameKey(b.name), salt, await sha(salt + b.pk), await sha(salt + rec), Date.now()).first();
    if (!r) throw new Err(409, "taken");
    return out({ name: b.name, code: rec, groups: [] }, 200, await open(db, r.id));
  },
  async "POST login"({ db, b, ip }) {
    if (!nameOK(b.name)) throw new Err(401, "wrong"); needKey(b.pk); const key = nameKey(b.name);
    await limit(db, "li:" + ip, 120, 15); await limit(db, "ln:" + key + ":" + ip, 10, 15); await limit(db, "lk:" + key, 300, 60);
    const u = await db.prepare("SELECT id, name, salt, pass FROM users WHERE key = ?").bind(key).first();
    if (!u || !same(await sha(u.salt + b.pk), u.pass)) throw new Err(401, "wrong");
    return out({ name: u.name, groups: await groupsOf(db, u.id), ...await pull(db, u.id) }, 200, await open(db, u.id));
  },
  async "POST reset"({ db, b, ip }) {
    if (!nameOK(b.name)) throw new Err(401, "wrongcode"); needKey(b.pk); const key = nameKey(b.name), c = String(b.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    await limit(db, "rs:" + ip, 30, 60); await limit(db, "rk:" + key, 15, 60);
    const u = await db.prepare("SELECT id, name, salt, rec FROM users WHERE key = ?").bind(key).first();
    if (!u || !same(await sha(u.salt + c), u.rec)) throw new Err(401, "wrongcode");
    const salt = rnd(16), rec = code(12);
    await db.batch([db.prepare("UPDATE users SET salt = ?, pass = ?, rec = ? WHERE id = ?").bind(salt, await sha(salt + b.pk), await sha(salt + rec), u.id), db.prepare("DELETE FROM sessions WHERE uid = ?").bind(u.id)]);
    return out({ name: u.name, code: rec, groups: await groupsOf(db, u.id), ...await pull(db, u.id) }, 200, await open(db, u.id));
  },
  async "POST logout"({ db, me }) { if (me) await db.prepare("DELETE FROM sessions WHERE hash = ?").bind(me.hash).run(); return out({ ok: true }, 200, cookie("", 0)); },
  async "POST delete"({ db, b, me }) {
    if (!me) throw new Err(401, "out"); needKey(b.pk); await limit(db, "dl:" + me.id, 10, 15);
    if (!same(await sha(me.salt + b.pk), me.pass)) throw new Err(401, "wrong");
    const x = q => db.prepare(q).bind(me.id);
    /* A group outlives the person who made it: the next member takes it over, and an empty one goes. */
    await db.batch([x("DELETE FROM members WHERE uid = ?"), x("UPDATE groups SET owner = COALESCE((SELECT MIN(uid) FROM members WHERE gid = groups.id), 0) WHERE owner = ?"), db.prepare("DELETE FROM groups WHERE owner = 0"), x("DELETE FROM board WHERE uid = ?"), x("DELETE FROM days WHERE uid = ?"), x("DELETE FROM saves WHERE uid = ?"), x("DELETE FROM sessions WHERE uid = ?"), x("DELETE FROM users WHERE id = ?")]);
    topCache.clear(); return out({ ok: true }, 200, cookie("", 0));
  },
  async "GET me"({ db, me }) { if (!me) throw new Err(401, "out"); return out({ name: me.name, groups: await groupsOf(db, me.id), ...await pull(db, me.id) }); },
  async "POST sync"({ db, b, me }) {
    if (!me) throw new Err(401, "out"); const lang = needLang(b.lang); await limit(db, "sy:" + me.id, 120, 60);
    const ranked = await push(db, me, lang, b); let rank = 0;
    if (b.today && Number.isInteger(b.today.day)) { const p = "d" + b.today.day, m = await db.prepare(MINE).bind(lang, p, me.id).first(); if (m && !me.hidden) rank = await rankOf(db, lang, p, m); }
    return out({ ranked, rank });
  },
  async "GET board"({ db, q, me }) {
    const lang = needLang(q.get("lang")), now = Date.now(), day = Math.max(dayAt(now, -12), Math.min(dayAt(now, 14), +q.get("day") || dayAt(now, 2))), p = ["d", "w", "a"].includes(q.get("p")) ? q.get("p") : "d", period = periodOf(p, day), g = q.get("g");
    const cols = "u.name, b.pts, b.days, b.ms, b.uid"; let rows, group = null;
    if (g) {
      if (!me) throw new Err(401, "out");
      group = await db.prepare("SELECT g.id, g.code, g.name, g.owner = ?2 AS mine FROM groups g JOIN members m ON m.gid = g.id AND m.uid = ?2 WHERE g.code = ?1").bind(g, me.id).first(); if (!group) throw new Err(404, "nogroup");
      rows = (await db.prepare(`SELECT u.name, COALESCE(b.pts, 0) AS pts, COALESCE(b.days, 0) AS days, COALESCE(b.ms, 0) AS ms, u.id AS uid FROM members m JOIN users u ON u.id = m.uid LEFT JOIN board b ON b.lang = ?2 AND b.period = ?3 AND b.uid = u.id WHERE m.gid = ?1 ORDER BY b.uid IS NULL, pts DESC, ms LIMIT 100`).bind(group.id, lang, period).all()).results;
    } else {
      const k = lang + period, c = topCache.get(k);
      if (c && c.t > now - 15e3) rows = c.rows; else { rows = (await db.prepare(`SELECT ${cols} FROM board b JOIN users u ON u.id = b.uid WHERE b.lang = ? AND b.period = ? AND u.hidden = 0 ORDER BY b.pts DESC, b.ms LIMIT 50`).bind(lang, period).all()).results; if (topCache.size > 50) topCache.clear(); topCache.set(k, { t: now, rows }); }
    }
    let mine = null; if (me && !group && !me.hidden) { const m = await db.prepare(MINE).bind(lang, period, me.id).first(); if (m) mine = { rank: await rankOf(db, lang, period, m), name: me.name, pts: m.pts, days: m.days, ms: m.ms }; }
    return out({ day, me: me ? me.name : null, rows: rows.map(r => ({ name: r.name, pts: r.pts, days: r.days, ms: r.ms, me: !!me && r.uid === me.id })), mine, group: group && { code: group.code, name: group.name, mine: !!group.mine } });
  },
  async "POST group"({ db, b, me }) {
    if (!me) throw new Err(401, "out"); const name = groupName(b.name); if (!name) throw new Err(400, "gname"); await limit(db, "gr:" + me.id, 10, 60);
    if ((await groupsOf(db, me.id)).length >= 20) throw new Err(400, "manygroups");
    const c = code(8), r = await db.prepare("INSERT INTO groups (code, name, owner, made) VALUES (?, ?, ?, ?) RETURNING id").bind(c, name, me.id, Date.now()).first();
    await db.prepare("INSERT INTO members (gid, uid) VALUES (?, ?)").bind(r.id, me.id).run(); return out({ code: c, name, groups: await groupsOf(db, me.id) });
  },
  async "GET group"({ db, q, ip }) { await limit(db, "gg:" + ip, 200, 60); const g = await db.prepare("SELECT g.name, (SELECT COUNT(*) FROM members WHERE gid = g.id) AS n FROM groups g WHERE g.code = ?").bind(String(q.get("code") || "")).first(); if (!g) throw new Err(404, "nogroup"); return out(g); },
  async "POST join"({ db, b, me }) {
    if (!me) throw new Err(401, "out"); await limit(db, "jo:" + me.id, 30, 60); const g = await db.prepare("SELECT id, code, name, (SELECT COUNT(*) FROM members WHERE gid = groups.id) AS n FROM groups WHERE code = ?").bind(String(b.code || "").toUpperCase()).first(); if (!g) throw new Err(404, "nogroup");
    if (g.n >= 100) throw new Err(400, "full"); if ((await groupsOf(db, me.id)).length >= 20) throw new Err(400, "manygroups");
    await db.prepare("INSERT INTO members (gid, uid) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(g.id, me.id).run(); return out({ code: g.code, name: g.name, groups: await groupsOf(db, me.id) });
  },
  async "POST leave"({ db, b, me }) {
    if (!me) throw new Err(401, "out"); const g = await db.prepare("SELECT id, owner FROM groups WHERE code = ?").bind(String(b.code || "")).first(); if (!g) throw new Err(404, "nogroup");
    await db.prepare("DELETE FROM members WHERE gid = ? AND uid = ?").bind(g.id, me.id).run();
    const next = await db.prepare("SELECT MIN(uid) AS u FROM members WHERE gid = ?").bind(g.id).first();
    if (!next.u) await db.prepare("DELETE FROM groups WHERE id = ?").bind(g.id).run(); else if (g.owner === me.id) await db.prepare("UPDATE groups SET owner = ? WHERE id = ?").bind(next.u, g.id).run();
    return out({ groups: await groupsOf(db, me.id) });
  }
};

export async function onRequest({ request, env }) {
  const url = new URL(request.url), path = url.pathname.replace(/^\/api\/?/, ""), fn = Object.hasOwn(API, request.method + " " + path) && API[request.method + " " + path];
  try {
    if (!env.DB) throw new Err(503, "off"); if (!fn) throw new Err(404, "none");
    let b = {};
    if (request.method === "POST") {
      /* Only this site's own pages may post. */
      if (request.headers.get("origin") !== url.origin || !/^application\/json/.test(request.headers.get("content-type") || "")) throw new Err(403, "origin");
      const raw = await request.text(); if (raw.length > 40000) throw new Err(413, "big"); try { b = JSON.parse(raw); } catch (e) { throw new Err(400, "bad"); } if (!b || typeof b !== "object") throw new Err(400, "bad");
    }
    const run = async () => { const ip = (await sha("ip" + new Date().toISOString().slice(0, 10) + (request.headers.get("cf-connecting-ip") || ""))).slice(0, 24); return fn({ db: env.DB, b, q: url.searchParams, ip, me: await who(env.DB, request) }); };
    try { return await run(); } catch (e) { if (!/no such table/i.test(e.message + (e.cause ? e.cause.message : ""))) throw e; await env.DB.batch(SCHEMA.map(q => env.DB.prepare(q))); return await run(); }
  } catch (e) {
    if (e instanceof Err) return out({ error: e.id }, e.status, e.id === "out" ? cookie("", 0) : {});
    console.error(e); return out({ error: "server" }, 500);
  }
}
