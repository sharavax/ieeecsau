import { useEffect, useState } from "react";

/** True in the public GitHub Pages copy, which has no Java server: it reads saved JSON files instead. */
export const STATIC = import.meta.env.MODE === "static";
/** Address of a file in public/, correct on both the Java server and GitHub Pages. */
export const asset = (path) => import.meta.env.BASE_URL + path;

async function saved(path) {
  const [kind, id] = path.split("/");
  const res = await fetch(asset(`data/${kind}.json`));
  if (!res.ok) throw Object.assign(new Error("Not available"), { status: res.status });
  const list = await res.json();
  if (!id) return list;
  const item = list.find((x) => String(x.id) === id);
  if (!item) throw Object.assign(new Error("Not found"), { status: 404 });
  return item;
}

const csrf = () => document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/)?.[1];

/** Calls the Java API. Throws an Error with .status and .fields (messages per input). */
export async function api(path, { method = "GET", body } = {}) {
  if (STATIC) return saved(path);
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
  if (!res.ok) throw Object.assign(new Error(`Request failed (${res.status})`), { status: res.status, fields: data?.fields ?? {} });
  return data;
}

export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let live = true;
    setState({ data: null, error: null });
    api(path).then((data) => live && setState({ data, error: null }), (error) => live && setState({ data: null, error }));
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
/** The small copy the server keeps beside every upload. */
export const thumb = (url) => (url.includes("/uploads/") ? url.replace(/\.\w+$/, "_s.jpg") : url);
