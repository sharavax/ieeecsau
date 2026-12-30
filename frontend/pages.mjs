import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Writes a real page per address, so links open directly and show a title and picture when shared. */
export function writePages(out, SITE, data) {
  const NAME = "IEEE Computer Society, Anurag University";
  const html = readFileSync(join(out, "index.html"), "utf8");
  const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const about = html.match(/name="description" content="([^"]*)"/)[1];
  const cover = data.events.find((e) => e.featured && e.photos.length) ?? data.events.find((e) => e.photos.length);
  const page = (path, title, description, image) => {
    const tags = [["og:title", title], ["og:description", description], ["og:url", SITE + path], ["og:type", "website"], ...(image ? [["og:image", image.startsWith("http") ? image : SITE + image.slice(1)]] : [])]
      .map(([p, c]) => `<meta property="${p}" content="${esc(c)}">`).join("\n  ");
    mkdirSync(join(out, path), { recursive: true });
    writeFileSync(join(out, path, "index.html"), html
      .replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`)
      .replace(/(name="description" content=")[^"]*/, (_, a) => a + esc(description))
      .replace("</head>", () => `  ${tags}\n  <link rel="canonical" href="${SITE + path}">\n</head>`));
  };
  page("", NAME, about, cover?.photos[0]);
  for (const [path, title, text] of [["about", "About", "What the chapter does and how it fits into IEEE."], ["team", "Team", "Current and past committees of the chapter."], ["events", "Events", "Reports and photos from our workshops, contests, talks and visits."], ["achievements", "Achievements", "Scholarships, awards and wins by our members."], ["gallery", "Gallery", "Photos and posters from chapter events."], ["meetings", "Meetings", "Summaries of chapter meetings."], ["join", "Join", "How to join the IEEE Computer Society at Anurag University."]])
    page(`${path}/`, `${title} | ${NAME}`, text, cover?.photos[0]);
  for (const e of data.events) page(`events/${e.id}/`, `${e.title} | ${NAME}`, e.summary, e.photos[0]);
}
