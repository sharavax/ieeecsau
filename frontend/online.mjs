// Last step of the Vercel build: adds the saved copy of the content, if there is one.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { writePages } from "./pages.mjs";

const here = import.meta.dirname, saved = join(here, "saved"), out = join(here, "dist");
if (existsSync(join(saved, "events.json"))) {
  mkdirSync(join(out, "data"), { recursive: true });
  for (const kind of ["members", "events", "meetings", "achievements"]) copyFileSync(join(saved, `${kind}.json`), join(out, "data", `${kind}.json`));
  if (existsSync(join(saved, "uploads"))) cpSync(join(saved, "uploads"), join(out, "uploads"), { recursive: true });
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost";
  const read = (kind) => JSON.parse(readFileSync(join(saved, `${kind}.json`), "utf8"));
  writePages(out, `https://${host}/`, { events: read("events") });
}
