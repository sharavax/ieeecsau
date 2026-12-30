// Copies the public content of the online Java server into frontend/saved, which Vercel shows while the server wakes.
// GitHub runs this every day (.github/workflows/save-content.yml). To run it by hand: node save.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dirname;
const SERVER = process.env.ONLINE_SITE ?? JSON.parse(readFileSync(join(here, "vercel.json"), "utf8")).rewrites[0].destination.replace(/\/api\/.*/, "");
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

for (let tries = 0; ; tries++) {
  const up = await fetch(`${SERVER}/api/health`, { signal: AbortSignal.timeout(120000) }).then((r) => r.ok).catch(() => false);
  if (up) break;
  if (tries === 20) { console.error(`${SERVER} did not answer.`); process.exit(1); }
  await pause(10000);
}
const lists = {};
for (const kind of ["members", "events", "meetings", "achievements"]) {
  const res = await fetch(`${SERVER}/api/${kind}`);
  if (!res.ok) { console.error(`${kind}: error ${res.status}`); process.exit(1); }
  lists[kind] = await res.json();
}
// Never replace a good copy with an empty one.
if (!lists.members.length || !lists.events.length) { console.error("The server has no members or no events. Nothing was saved."); process.exit(1); }
mkdirSync(join(here, "saved/uploads"), { recursive: true });
// Photos never change once uploaded, so only new ones are downloaded.
let added = 0;
for (const [, id, ext] of JSON.stringify(lists).matchAll(/\/uploads\/([\w-]+)\.(jpg|png)/g))
  for (const file of [`${id}.${ext}`, `${id}_s.jpg`]) {
    const to = join(here, "saved/uploads", file);
    if (existsSync(to)) continue;
    const res = await fetch(`${SERVER}/uploads/${file}`);
    if (!res.ok) { console.error(`Photo ${file}: error ${res.status}`); process.exit(1); }
    writeFileSync(to, Buffer.from(await res.arrayBuffer())); added++;
  }
for (const [kind, list] of Object.entries(lists)) writeFileSync(join(here, "saved", `${kind}.json`), JSON.stringify(list, null, 1) + "\n");
console.log(`Saved ${lists.events.length} events and ${lists.members.length} people, and added ${added} photo files.`);
