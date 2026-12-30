// Last step of the Vercel build: adds the saved copy of the content, if there is one.
import { cpSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { writePages } from "./pages.mjs";

const here = import.meta.dirname, saved = join(here, "saved"), out = join(here, "dist");
if (existsSync(join(saved, "events.json"))) {
  cpSync(saved, join(out, "data"), { recursive: true });
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost";
  const read = (kind) => JSON.parse(readFileSync(join(saved, `${kind}.json`), "utf8"));
  writePages(out, `https://${host}/`, { events: read("events") });
}
