/* The way in to a live room: POST new opens one, GET r/CODE joins it over a WebSocket. And to the daily notification: GET bell is the public key, POST bell turns it on, changes it or turns it off. */
import { nameBad } from "../functions/api/_names.js";
const LETTERS = "ABCDEFGHJKLMNPRSTUVWXYZ", rand = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
const made = new Map(), rang = new Map();
const tooMany = (map, ip, max) => { const now = Date.now(), m = map.get(ip) || { t: now, n: 0 }; if (now - m.t > 6e5) { m.t = now; m.n = 0; } m.n++; if (map.size > 5000) map.clear(); map.set(ip, m); return m.n > max; };
export async function door(req, env, path, okOrigin) {
  const head = { "cache-control": "no-store", "content-type": "application/json" }, no = (e, status) => new Response(JSON.stringify({ error: e }), { status, headers: head });
  /* Only the game's own pages may open or join a room. */
  if (!env.ROOM) return no("off", 503);
  const isBell = /\/bell$/.test(path); if (isBell && req.method === "GET") return new Response(JSON.stringify({ key: await env.ROOM.get(env.ROOM.idFromName("~bell")).bell(null) }), { headers: head });
  if (!okOrigin || req.headers.get("origin") !== okOrigin) return no("origin", 403);
  if (isBell && req.method === "POST") {
    if (tooMany(rang, req.headers.get("cf-connecting-ip") || "", 300)) return no("slow", 429);
    const raw = await req.text(); let b; try { b = raw.length < 2000 && JSON.parse(raw); } catch (e) {} if (!b || typeof b.ep !== "string") return no("bad", 400);
    const r = await env.ROOM.get(env.ROOM.idFromName("~bell")).bell(b); return r === "ok" ? new Response('{"ok":true}', { headers: head }) : no(r, r === "full" ? 503 : 400);
  }
  if (req.method === "POST" && /\/new$/.test(path)) {
    if (tooMany(made, req.headers.get("cf-connecting-ip") || "", 60)) return no("slow", 429);
    const lang = new URL(req.url).searchParams.get("lang") === "en" ? "en" : "ar", key = hex(16);
    for (let i = 0; i < 6; i++) { const code = Array.from({ length: 4 }, () => LETTERS[rand(LETTERS.length)]).join(""); if (nameBad(code)) continue; if (await env.ROOM.get(env.ROOM.idFromName(code)).create(key, lang)) return new Response(JSON.stringify({ code, key }), { headers: head }); }
    return no("busy", 503);
  }
  const r = path.match(/\/r\/([A-Z]{4})$/);
  if (r && req.headers.get("upgrade") === "websocket") return env.ROOM.get(env.ROOM.idFromName(r[1])).fetch(req);
  return no("none", 404);
}
