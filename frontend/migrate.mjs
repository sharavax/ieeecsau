// Copies everything from the site on this computer to the online one. Safe to run again: it skips what is already there.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";

const here = import.meta.dirname, LOCAL = process.env.LOCAL_SITE ?? "http://localhost:8090";
const SERVER = process.env.ONLINE_SITE ?? JSON.parse(readFileSync(join(here, "vercel.json"), "utf8")).rewrites[0].destination.replace(/\/api\/.*/, "");
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const stop = (why) => { console.error(`\n${why}`); process.exit(1); };

function askPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  return new Promise((done) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question("Online admin password (it stays hidden): ", (answer) => { rl.close(); console.log(); done(answer); });
    rl._writeToOutput = () => {};
  });
}

const cookies = new Map();
async function call(method, path, body, form) {
  const headers = { cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; "), "x-xsrf-token": decodeURIComponent(cookies.get("XSRF-TOKEN") ?? "") };
  if (body && !form) headers["content-type"] = "application/json";
  const res = await fetch(`${SERVER}/api/${path}`, { method, headers, body: form ? body : body && JSON.stringify(body) });
  for (const c of res.headers.getSetCookie()) {
    const [, k, v] = c.match(/^([^=]+)=([^;]*)/);
    if (v) cookies.set(k, v); else cookies.delete(k);
  }
  const text = await res.text();
  if (!res.ok) throw Object.assign(new Error(`${method} ${path}: error ${res.status} ${text.slice(0, 200)}`), { status: res.status });
  return text ? JSON.parse(text) : null;
}

const local = {};
for (const kind of ["members", "events", "meetings", "achievements"])
  local[kind] = await fetch(`${LOCAL}/api/${kind}`).then((r) => r.json()).catch(() => stop("The site on this computer isn't running. Start it with start.bat, then try again."));

console.log(`Waking ${SERVER}`);
for (let tries = 0; !(await fetch(`${SERVER}/api/health`, { signal: AbortSignal.timeout(120000) }).then((r) => r.ok).catch(() => false)); tries++) {
  if (tries === 20) stop("The online server did not answer. Check it on Render.");
  await pause(10000);
}
const password = await askPassword();
await call("GET", "auth/me");
await call("POST", "auth/login", new URLSearchParams({ username: "admin", password }), true)
  .catch((e) => stop(e.status === 401 ? "That password isn't right." : e.status === 429 ? "Too many attempts. Wait 15 minutes." : e.message));
await call("GET", "auth/me");

async function upload(url) {
  if (!url?.startsWith("/uploads/")) return url;
  const body = new FormData();
  body.append("file", new Blob([readFileSync(join(here, "../backend", url))]), "photo.jpg");
  return (await call("POST", "uploads", body, true)).url;
}
const same = {
  members: (m) => `${m.name}|${m.termYear}|${m.position}`, events: (e) => `${e.title}|${e.startDate}`,
  meetings: (m) => `${m.title}|${m.meetingDate}`, achievements: (a) => `${a.title}|${a.person}`
};
for (const [kind, list] of Object.entries(local)) {
  const there = new Set((await call("GET", kind)).map(same[kind]));
  const todo = list.filter((x) => !there.has(same[kind](x))).reverse();
  for (const [n, item] of todo.entries()) {
    const copy = { ...item, id: null };
    if (copy.photoUrl) copy.photoUrl = await upload(copy.photoUrl);
    if (copy.posterUrl) copy.posterUrl = await upload(copy.posterUrl);
    if (copy.photos) for (const [i, p] of copy.photos.entries()) copy.photos[i] = await upload(p);
    await call("POST", kind, copy);
    process.stdout.write(`\r${kind}: ${n + 1} of ${todo.length} copied   `);
  }
  console.log(`\r${kind}: ${todo.length} copied, ${list.length - todo.length} already there`);
}
console.log("Done.");
