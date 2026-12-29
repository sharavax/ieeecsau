// Builds the public copy of the site from the running local one and, with --push, puts it online.
//   node publish.mjs          build into ../public-site
//   node publish.mjs --push   build, then send the changes to the gh-pages branch
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LOCAL = "http://localhost:8090", BASE = "/ieeecsau/", SITE = "https://sharavax.github.io" + BASE;
const REPO = "https://github.com/sharavax/ieeecsau.git";
const here = import.meta.dirname, out = join(here, "../public-site"), uploads = join(here, "../backend/uploads");

// Only public lists are copied. Messages from visitors are never read here.
const data = {};
for (const kind of ["members", "events", "meetings", "achievements"]) {
  const res = await fetch(`${LOCAL}/api/${kind}`).catch(() => null);
  if (!res?.ok) { console.error("The local site isn't running. Start it with start.bat, then try again."); process.exit(1); }
  data[kind] = await res.json();
}
if (!data.members.length || !data.events.length) { console.error("The local site has no members or no events, so nothing was published."); process.exit(1); }

execFileSync(process.execPath, [join(here, "node_modules/vite/bin/vite.js"), "build", "--mode", "static", "--logLevel", "warn"], { cwd: here, stdio: "inherit" });

mkdirSync(join(out, "data")); mkdirSync(join(out, "uploads"));
for (const [kind, list] of Object.entries(data)) {
  const text = JSON.stringify(list);
  for (const [, id, ext] of text.matchAll(/\/uploads\/([\w-]+)\.(jpg|png)/g))
    for (const file of [`${id}.${ext}`, `${id}_s.jpg`]) copyFileSync(join(uploads, file), join(out, "uploads", file));
  writeFileSync(join(out, "data", `${kind}.json`), text.replaceAll('"/uploads/', `"${BASE}uploads/`));
}

// A real page per address, so links open directly and show a title and picture when shared.
const NAME = "IEEE Computer Society, Anurag University";
const html = readFileSync(join(out, "index.html"), "utf8");
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const about = html.match(/name="description" content="([^"]*)"/)[1];
const cover = data.events.find((e) => e.featured && e.photos.length) ?? data.events.find((e) => e.photos.length);
const page = (path, title, description, image) => {
  const tags = [["og:title", title], ["og:description", description], ["og:url", SITE + path], ["og:type", "website"], ...(image ? [["og:image", SITE + image.slice(1)]] : [])]
    .map(([p, c]) => `<meta property="${p}" content="${esc(c)}">`).join("\n  ");
  mkdirSync(join(out, path), { recursive: true });
  writeFileSync(join(out, path, "index.html"), html
    .replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/(name="description" content=")[^"]*/, (_, a) => a + esc(description))
    .replace("</head>", () => `  ${tags}\n  <link rel="canonical" href="${SITE + path}">\n</head>`));
};
page("", NAME, about, cover?.photos[0]);
for (const [path, title, text] of [["about", "About", "What the chapter does and how it fits into IEEE."], ["team", "Team", "Current and past committees of the chapter."], ["events", "Events", "Reports and photos from our workshops, contests, talks and visits."], ["gallery", "Gallery", "Photos and posters from chapter events."], ["meetings", "Meetings", "Summaries of chapter meetings."], ["join", "Join", "How to join the IEEE Computer Society at Anurag University."]])
  page(`${path}/`, `${title} | ${NAME}`, text, cover?.photos[0]);
for (const e of data.events) page(`events/${e.id}/`, `${e.title} | ${NAME}`, e.summary, e.photos[0]);
writeFileSync(join(out, "404.html"), html);
writeFileSync(join(out, ".nojekyll"), "");
console.log(`Built: ${data.events.length} events, ${data.members.length} people.`);

if (process.argv.includes("--push")) {
  // The gh-pages branch has its own Git folder. It remembers what is already online, so only changes are uploaded.
  const env = { ...process.env, GIT_DIR: join(here, "../.publish-git"), GIT_WORK_TREE: out };
  const git = (...a) => execFileSync("git", a, { cwd: out, env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 26 });
  const push = () => git("push", "-q", REPO, "gh-pages");
  if (!existsSync(env.GIT_DIR)) {
    git("init", "-q", "-b", "gh-pages");
    git("config", "core.autocrlf", "false");
    git("config", "http.postBuffer", "20000000");
    const mail = execFileSync("git", ["config", "user.email"], { cwd: join(here, ".."), encoding: "utf8" }).trim();
    git("config", "user.email", mail);
    if (git("ls-remote", REPO, "gh-pages")) {
      git("fetch", "-q", "--depth", "1", REPO, "gh-pages");
      git("reset", "-q", "FETCH_HEAD");
    }
  }
  // Photos first, a few megabytes at a time, because GitHub drops large uploads on slow connections.
  const fresh = git("ls-files", "--others", "-z", "--", "uploads").split("\0").filter(Boolean);
  for (let batch = [], size = 0, n = 0; n < fresh.length; n++) {
    batch.push(fresh[n]); size += statSync(join(out, fresh[n])).size;
    if (size < 4e6 && n < fresh.length - 1) continue;
    git("add", "--", ...batch); git("commit", "-q", "-m", "Add photos"); push();
    console.log(`Uploaded ${n + 1} of ${fresh.length} photo files`);
    batch = []; size = 0;
  }
  git("add", "-A");
  if (git("status", "--porcelain")) git("commit", "-q", "-m", "Publish site");
  push();
  console.log(`Published. It can take a few minutes to appear at ${SITE}`);
}
