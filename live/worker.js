/* Live rooms: everyone answers on their own phone. One Durable Object per room runs the game, keeps the clock and the scores, and is the only one that knows the answers until they are revealed.
   Phones talk to it over a WebSocket. Between messages the object sleeps (hibernation), which is what keeps this inside the free plan, so nothing may live only in memory:
   - the questions are stored once, the rest of the game at every change of phase
   - an answer is kept on the player's own socket until the question ends, which costs no storage write */
import { DurableObject } from "cloudflare:workers";
import { shGrade } from "./grade.js";
import { nameBad } from "../functions/api/_names.js";

const LETTERS = "ABCDEFGHJKLMNPRSTUVWXYZ", MAX = 40, IDLE = 30 * 6e4, READY = 3500, SHOW = 6000, GRACE = 700;
const rand = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
const str = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, n) : "";
const okOrigin = (req, env) => { const o = req.headers.get("origin") || ""; return env.ORIGINS.split(" ").includes(o) || !!env.DEV && /^http:\/\/localhost:\d+$/.test(o) ? o : ""; };

/* What the host's phone sends, checked and cut to size. Kinds: "t" type the answer, "c" pick a choice. */
function cleanQs(list) {
  if (!Array.isArray(list)) return null; const out = [];
  for (const q of list.slice(0, 20)) {
    if (!q || typeof q !== "object") return null;
    const x = { kind: q.kind === "c" ? "c" : "t", g: str(q.g, 4), ask: str(q.ask, 260), a: str(q.a, 140), cat: str(q.cat, 40), alts: (Array.isArray(q.alts) ? q.alts : []).slice(0, 8).map(v => str(v, 140)).filter(Boolean) };
    if (!x.a) return null;
    if (x.kind === "c") { const w = (Array.isArray(q.w) ? q.w : []).slice(0, 3).map(v => str(v, 140)).filter(v => v && v !== x.a); if (!w.length || !x.ask) return null; x.clue = str(q.clue, 260); x.opts = [x.a, ...w]; for (let i = x.opts.length - 1; i > 0; i--) { const j = rand(i + 1); [x.opts[i], x.opts[j]] = [x.opts[j], x.opts[i]]; } }
    else { const three = v => [0, 1, 2].map(i => str((Array.isArray(v) ? v : [])[i], 400)); x.s = three(q.s); x.h = three(q.h); if (!x.s[0]) return null; }
    out.push(x);
  }
  return out.length ? out : null;
}

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "q")); this.g = null; this.qs = null; }
  async load() {
    if (this.g) return this.g;
    const g = await this.ctx.storage.get("g"); if (!g) return null;
    this.qs = await this.ctx.storage.get("qs") || [];
    /* Answers given before a nap are still on the sockets. */
    if (g.phase === "q") for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); const p = a && g.players[a.pid]; if (p && a.ans && a.ans.k === g.k) p.ans = a.ans; }
    return this.g = g;
  }
  async save(next) { this.g.next = next; await this.ctx.storage.put("g", this.g); await this.ctx.storage.setAlarm(next); }

  async create(key, lang) { if (await this.load()) return false; this.g = { key, lang, phase: "lobby", k: -1, sec: 20, seq: 0, players: {}, next: 0 }; this.qs = []; await this.save(Date.now() + IDLE); return true; }

  async fetch() {
    const g = await this.load(), [a, b] = Object.values(new WebSocketPair());
    if (!g) { b.accept(); b.send('{"t":"none"}'); b.close(4404, "none"); return new Response(null, { status: 101, webSocket: a }); }
    this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a });
  }

  sockets() { return this.ctx.getWebSockets().filter(w => { const a = w.deserializeAttachment(); return a && a.in && w.readyState === 1; }); }
  onNow() { const s = new Set(); for (const w of this.sockets()) s.add(w.deserializeAttachment().pid); return s; }
  /* If the host's phone drops, the next player can carry on. The host takes over again on return. */
  hostPid(on = this.onNow()) { const g = this.g, L = Object.entries(g.players).filter(([p, x]) => on.has(p) && !x.tv).sort((x, y) => x[1].n - y[1].n), h = L.find(([, x]) => x.host); return (h || L[0] || [null])[0]; }
  view(pid, on, host) {
    const g = this.g, now = Date.now(), q = this.qs[g.k], v = { t: "s", phase: g.phase, lang: g.lang, k: g.k, of: this.qs.length, left: Math.max(0, g.next - now), me: g.players[pid] ? g.players[pid].n : 0, host: host === pid, players: Object.entries(g.players).filter(([, x]) => !x.tv).map(([p, x]) => ({ n: x.n, name: x.name, score: x.score, on: on.has(p), done: g.phase === "q" && !!(x.ans && x.ans.done), gain: x.gain || 0, ok: !!x.ok, host: !!x.host, streak: x.streak || 0 })) };
    if (g.phase === "q" || g.phase === "show") {
      v.q = { kind: q.kind, g: q.g, ask: q.ask, cat: q.cat, clue: q.kind === "c" ? q.clue : q.s[g.phase === "show" ? 0 : g.st], hint: q.kind === "t" && g.phase === "q" ? q.h[g.st] : "", opts: q.opts }; v.sec = g.sec; v.left = g.phase === "q" ? Math.max(0, g.t0 + g.sec * 1000 - now) : v.left;
      const m = g.players[pid]; if (m && m.ans) v.mine = m.ans.v; if (g.phase === "show") { v.a = q.a; v.fast = g.fast; if (q.opts) v.votes = g.votes; }
    }
    return JSON.stringify(v);
  }
  tell() { const on = this.onNow(), host = this.hostPid(on); for (const w of this.sockets()) try { w.send(this.view(w.deserializeAttachment().pid, on, host)); } catch (e) {} }
  all(m) { const s = JSON.stringify(m); for (const w of this.sockets()) try { w.send(s); } catch (e) {} }

  async ask(k) {
    const g = this.g; g.phase = "q"; g.k = k; g.st = 0; g.t0 = Date.now(); for (const p of Object.values(g.players)) { p.ans = null; p.gain = 0; p.ok = false; }
    await this.save(g.t0 + (this.qs[k].kind === "t" ? g.sec * 1000 / 3 : g.sec * 1000 + GRACE)); this.tell();
  }
  async show() {
    const g = this.g, q = this.qs[g.k]; let best = null; g.phase = "show";
    for (const p of Object.values(g.players)) { if (p.tv) continue; const a = p.ans && p.ans.k === g.k ? p.ans : null; if (a && a.ok) { p.streak = (p.streak || 0) + 1; p.ok = true; p.gain = a.pts + Math.min(4, p.streak - 1) * 50; p.score += p.gain; if (!best || a.ms < best.ms) best = { n: p.n, ms: a.ms }; } else { p.streak = 0; p.ok = false; p.gain = 0; } }
    g.fast = best; g.votes = q.opts ? q.opts.map((_, i) => Object.values(g.players).filter(p => p.ans && p.ans.v === i).length) : null;
    await this.save(Date.now() + SHOW); this.tell();
  }
  async step() { const g = this.g; if (g.phase === "ready") return this.ask(0); if (g.phase === "show") { if (g.k + 1 < this.qs.length) return this.ask(g.k + 1); g.phase = "end"; await this.save(Date.now() + IDLE); this.tell(); } }
  async alarm() {
    const g = await this.load(); if (!g) return; const now = Date.now();
    if (g.next > now + 50) return this.ctx.storage.setAlarm(g.next);
    if (g.phase === "q") {
      const q = this.qs[g.k];
      if (q.kind === "t" && g.st < 2) { g.st++; await this.save(g.t0 + (g.st < 2 ? g.sec * 2000 / 3 : g.sec * 1000 + GRACE)); return this.all({ t: "h", k: g.k, st: g.st, clue: q.s[g.st], hint: q.h[g.st] }); }
      return this.show();
    }
    if (g.phase === "ready" || g.phase === "show") { if (this.sockets().length) return this.step(); }
    /* Nobody has touched the room for half an hour, or everybody has left mid-game. */
    this.all({ t: "none" }); for (const w of this.ctx.getWebSockets()) try { w.close(4408, "idle"); } catch (e) {}
    this.g = null; await this.ctx.storage.deleteAll();
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 60000) return ws.close(4400, "big");
    /* A phone that floods the room is dropped. */
    const now = Date.now(); if (!ws.t || now - ws.t > 5000) { ws.t = now; ws.c = 0; } if (++ws.c > 40) return ws.close(4429, "slow");
    let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m !== "object") return;
    const g = await this.load(); if (!g) { ws.send('{"t":"none"}'); return ws.close(4404, "none"); }
    const at = ws.deserializeAttachment() || {};
    if (m.t === "hi") return this.join(ws, m);
    if (!at.in || !g.players[at.pid]) return; const me = g.players[at.pid];
    if (m.t === "a") return this.answer(ws, at, me, m, now);
    if (m.t === "r") { const i = m.r | 0; if (i >= 0 && i < 6 && now - (at.r || 0) > 700) { at.r = now; ws.serializeAttachment(at); this.all({ t: "r", r: i, n: me.n }); } return; }
    if (m.t === "bye") { if (g.phase === "lobby") delete g.players[at.pid]; ws.serializeAttachment({}); ws.close(1000, "bye"); await this.save(g.next); return this.tell(); }
    if (this.hostPid() !== at.pid) return;
    if (m.t === "start" && (g.phase === "lobby" || g.phase === "end")) {
      const qs = cleanQs(m.qs); if (!qs) return ws.send('{"t":"err","e":"qs"}'); if (new TextEncoder().encode(JSON.stringify(qs)).length > 100000) return;
      this.qs = qs; g.sec = [15, 20, 30, 45].includes(m.sec) ? m.sec : 20; g.phase = "ready"; g.k = -1; for (const p of Object.values(g.players)) Object.assign(p, { score: 0, streak: 0, gain: 0, ok: false, ans: null });
      await this.ctx.storage.put("qs", qs); await this.save(now + READY); return this.tell();
    }
    if (m.t === "next" && g.phase === "show") return this.step();
    if (m.t === "lobby" && g.phase === "end") { g.phase = "lobby"; g.k = -1; for (const [p, x] of Object.entries(g.players)) { if (!this.onNow().has(p)) delete g.players[p]; else Object.assign(x, { score: 0, streak: 0, gain: 0, ans: null }); } await this.save(now + IDLE); return this.tell(); }
    if (m.t === "kick") { const e = Object.entries(g.players).find(([, x]) => x.n === m.n); if (!e || e[0] === at.pid) return; delete g.players[e[0]]; (g.out = g.out || []).push(e[0]); for (const w of this.ctx.getWebSockets()) { const a = w.deserializeAttachment(); if (a && a.pid === e[0]) { w.send('{"t":"out"}'); w.serializeAttachment({}); w.close(4403, "out"); } } await this.save(g.next); return this.tell(); }
  }
  async join(ws, m) {
    const g = this.g, pid = str(m.pid, 40); if (!/^[0-9a-f]{24}$/.test(pid)) return ws.close(4400, "pid"); if ((g.out || []).includes(pid)) { ws.send('{"t":"out"}'); return ws.close(4403, "out"); }
    let p = g.players[pid];
    if (!p) {
      const seats = Object.values(g.players).filter(x => !x.tv).length, tv = m.tv === true; if (Object.keys(g.players).length >= MAX + 4 || !tv && seats >= MAX) { ws.send('{"t":"full"}'); return ws.close(4409, "full"); }
      let name = str(m.name, 14).replace(/\s+/g, " "); if (!name || name.split(" ").some(nameBad) || nameBad(name)) name = (g.lang === "ar" ? "لاعب " : "Player ") + (seats + 1);
      const taken = new Set(Object.values(g.players).map(x => x.name)); let n2 = name, i = 2; while (taken.has(n2)) n2 = name.slice(0, 12) + " " + i++;
      p = g.players[pid] = { n: ++g.seq, name: tv ? "" : n2, tv, score: 0, streak: 0, host: !tv && !!m.key && m.key === g.key };
    } else if (m.key && m.key === g.key && !p.tv) p.host = true;
    /* The same phone opened twice: the newer one stays. */
    for (const w of this.ctx.getWebSockets()) if (w !== ws) { const a = w.deserializeAttachment(); if (a && a.pid === pid && a.in) { w.serializeAttachment({}); try { w.send('{"t":"dup"}'); w.close(4410, "dup"); } catch (e) {} } }
    ws.serializeAttachment({ in: 1, pid, ans: p.ans || null }); await this.save(g.phase === "lobby" || g.phase === "end" ? Date.now() + IDLE : g.next); this.tell();
  }
  async answer(ws, at, me, m, now) {
    const g = this.g, q = this.qs[g.k]; if (g.phase !== "q" || m.k !== g.k || me.tv || me.ans && me.ans.done) return; const ms = now - g.t0, total = g.sec * 1000; if (ms > total + GRACE) return;
    let v, ok; if (q.kind === "c") { v = m.v | 0; if (v < 0 || v >= q.opts.length) return; ok = q.opts[v] === q.a; }
    else { v = str(m.v, 80); if (!v) return; ok = !!shGrade(v, q); if (!ok) return ws.send(JSON.stringify({ t: "no", v })); }
    me.ans = { k: g.k, v, ok, ms, done: true, pts: ok ? Math.round((1000 - 600 * Math.min(1, ms / total)) / 10) * 10 : 0 }; at.ans = me.ans; ws.serializeAttachment(at);
    ws.send(JSON.stringify({ t: "ok", v })); this.all({ t: "d", n: me.n });
    const on = this.onNow(); if (Object.entries(g.players).every(([p, x]) => x.tv || !on.has(p) || x.ans && x.ans.done)) return this.show();
  }
  async webSocketClose(ws) { try { ws.close(); } catch (e) {} const g = await this.load(); if (!g) return; const a = ws.deserializeAttachment(); if (!a || !a.in) return;
    const p = g.players[a.pid]; if (p && a.ans && a.ans.k === g.k) p.ans = a.ans; await this.save(g.next); this.tell();
    const on = this.onNow(); if (g.phase === "q" && on.size && Object.entries(g.players).every(([x, y]) => y.tv || !on.has(x) || y.ans && y.ans.done)) return this.show(); }
  async webSocketError(ws) { return this.webSocketClose(ws); }
}

const made = new Map();
export default {
  async fetch(req, env) {
    const url = new URL(req.url), o = okOrigin(req, env), head = { "access-control-allow-origin": o || "null", vary: "origin", "cache-control": "no-store", "content-type": "application/json" };
    if (!o) return new Response('{"error":"origin"}', { status: 403, headers: head });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...head, "access-control-allow-methods": "POST", "access-control-max-age": "86400" } });
    if (req.method === "POST" && url.pathname === "/new") {
      const ip = req.headers.get("cf-connecting-ip") || "", now = Date.now(), m = made.get(ip) || { t: now, n: 0 }; if (now - m.t > 6e5) { m.t = now; m.n = 0; } m.n++; if (made.size > 5000) made.clear(); made.set(ip, m); if (m.n > 60) return new Response('{"error":"slow"}', { status: 429, headers: head });
      const lang = url.searchParams.get("lang") === "en" ? "en" : "ar", key = hex(16);
      for (let i = 0; i < 6; i++) { const code = Array.from({ length: 4 }, () => LETTERS[rand(LETTERS.length)]).join(""); if (nameBad(code)) continue; if (await env.ROOM.get(env.ROOM.idFromName(code)).create(key, lang)) return new Response(JSON.stringify({ code, key }), { headers: head }); }
      return new Response('{"error":"busy"}', { status: 503, headers: head });
    }
    const r = url.pathname.match(/^\/r\/([A-Z]{4})$/);
    if (r && req.headers.get("upgrade") === "websocket") return env.ROOM.get(env.ROOM.idFromName(r[1])).fetch(req);
    return new Response('{"error":"none"}', { status: 404, headers: head });
  }
};
