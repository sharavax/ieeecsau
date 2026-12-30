import { useEffect, useState } from "react";

/** The GitHub Pages copy has no Java server at all: it only reads saved JSON files. */
export const STATIC = import.meta.env.MODE === "static";
/** On Vercel, pages show the saved files at once and then update from the Java server, which may be asleep. */
const ONLINE = import.meta.env.MODE === "online";
/** Address of a file in public/, correct wherever the site is hosted. */
export const asset = (path) => import.meta.env.BASE_URL + path;

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const failure = (status, fields = {}) => Object.assign(new Error(`Request failed (${status})`), { status, fields });

async function saved(path) {
  const [kind, id] = path.split("/");
  const res = await fetch(asset(`data/${kind}.json`));
  // A missing file can come back as the home page, so check that this is really JSON.
  if (!res.ok || !res.headers.get("content-type")?.includes("json")) throw failure(res.ok ? 404 : res.status);
  const list = await res.json();
  if (!id) return list;
  const item = list.find((x) => String(x.id) === id);
  if (!item) throw failure(404);
  return item;
}

/** Waits until the Java server answers. Render's free plan needs a minute or more to wake it. */
let awake = null;
export function wake() {
  awake ??= (async () => {
    for (let tries = 0; tries < 40; tries++) {
      const ok = await fetch("/api/health", { cache: "no-store", signal: AbortSignal.timeout(100000) })
        .then((r) => r.ok && r.json()).then((d) => d?.status === "ok").catch(() => false);
      if (ok) return;
      await pause(5000);
    }
    awake = null;
    throw failure(503);
  })();
  setTimeout(() => { awake = null; }, 600000);
  return awake;
}

const csrf = () => document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/)?.[1];

/** Calls the Java API. Throws an Error with .status and .fields (messages per input). */
export async function api(path, { method = "GET", body } = {}) {
  if (STATIC) return saved(path);
  if (ONLINE) await wake();
  const headers = {};
  if (method !== "GET") {
    if (!csrf()) await fetch("/api/auth/me");
    headers["X-XSRF-TOKEN"] = decodeURIComponent(csrf() ?? "");
  }
  const raw = body instanceof FormData || body instanceof URLSearchParams;
  if (body && !raw) headers["Content-Type"] = "application/json";
  const res = await fetch(`/api/${path}`, { method, headers, body: body && !raw ? JSON.stringify(body) : body });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) throw failure(res.status, data?.fields);
  return data;
}

export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let live = true, shown = null;
    const show = (data) => {
      const text = JSON.stringify(data);
      if (live && text !== shown) { shown = text; setState({ data, error: null }); }
    };
    setState({ data: null, error: null });
    (async () => {
      if (ONLINE) await saved(path).then(show, () => {});
      try { show(await api(path)); }
      catch (error) { if (live && (!shown || error.status === 404)) setState({ data: null, error }); }
    })();
    return () => { live = false; };
  }, [path]);
  return state;
}

// Dates arrive as "2027-01-22" and are read as local days, so they never shift by time zone.
export const day = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const longDate = (s) => day(s).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
export const eventDates = (e) => (e.endDate && e.endDate !== e.startDate ? `${longDate(e.startDate)} to ${longDate(e.endDate)}` : longDate(e.startDate));
const midnight = () => new Date(new Date().setHours(0, 0, 0, 0));
export const isPast = (e) => day(e.endDate || e.startDate) < midnight();
export const daysUntil = (s) => Math.round((day(s) - midnight()) / 864e5);
export const lines = (s) => (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
/** The small version of a photo: Cloudinary makes one on request, and the local server keeps one beside each upload. */
export const thumb = (url) =>
  url.startsWith("https://res.cloudinary.com/") ? url.replace("/image/upload/", "/image/upload/c_limit,w_640,q_auto,f_auto/")
    : url.includes("/uploads/") ? url.replace(/\.\w+$/, "_s.jpg") : url;
/** The large version, sized for a full screen. */
export const large = (url) => url.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, "$1c_limit,w_1600,q_auto,f_auto/");
