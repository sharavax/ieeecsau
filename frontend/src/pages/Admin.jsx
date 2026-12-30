import { useCallback, useEffect, useState } from "react";
import { api, thumb } from "../api.js";
import useSlow from "../components/useSlow.js";
import Field from "../components/Field.jsx";
import { PageHead } from "../components/ui.jsx";

const BODIES = [["SENIOR", "Senior body"], ["JUNIOR", "Junior body"], ["FACULTY", "Faculty"]];
const KINDS = {
  members: {
    label: "Members", one: "member", title: (m) => m.name, note: (m) => `${m.position}, ${m.termYear}`,
    blank: { name: "", body: "SENIOR", position: "", committee: "", responsibility: "", termYear: "", photoUrl: "", linkedin: "", github: "", sortOrder: 0 },
    fields: [
      ["name", "Name", { required: true }], ["body", "Group", { type: "select", options: BODIES }],
      ["position", "Position", { required: true }],
      ["committee", "Committee", { hint: "Spell it the same for the lead and juniors, e.g. Design. Leave empty for the core team." }],
      ["responsibility", "Responsibility"], ["termYear", "Year", { required: true, placeholder: "2026-27", hint: "Members from earlier years appear under that year on the Team page." }],
      ["photoUrl", "Photo", { type: "photo" }], ["linkedin", "LinkedIn link"], ["github", "GitHub link"],
      ["sortOrder", "Order", { type: "number", hint: "Lower numbers appear first." }]
    ]
  },
  events: {
    label: "Events", one: "event", title: (e) => e.title, note: (e) => `${e.type}, ${e.startDate}`,
    blank: { title: "", type: "", startDate: "", endDate: "", timeText: "", venue: "", summary: "", description: "", speakers: "", winners: "", attendance: "", registerUrl: "", posterUrl: "", featured: false, photos: [] },
    fields: [
      ["title", "Title", { required: true }], ["type", "Type", { required: true, placeholder: "Workshop, Talk, Hackathon" }],
      ["startDate", "Date", { type: "date", required: true }], ["endDate", "End date, if longer than a day", { type: "date" }],
      ["timeText", "Time", { placeholder: "10 AM to 1 PM" }], ["venue", "Venue"],
      ["summary", "Summary", { required: true, maxLength: 300, hint: "One or two sentences, shown in lists." }],
      ["description", "Full description or report", { type: "textarea", hint: "Leave a blank line between paragraphs." }],
      ["speakers", "Speakers, one per line", { type: "textarea", rows: 3 }], ["winners", "Winners, one per line", { type: "textarea", rows: 3, hint: "Write the place, a colon, then the name. For example, 1st place: Team Name" }],
      ["attendance", "Attendance", { type: "number", min: 0 }], ["registerUrl", "Registration link", { hint: "For example, a Google Form." }],
      ["posterUrl", "Poster", { type: "photo", hint: "Leave out posters that show phone numbers." }],
      ["featured", "Feature on the home page", { type: "select", options: [["false", "No"], ["true", "Yes"]] }],
      ["photos", "Photos (the first one is the cover)", { type: "photos" }]
    ]
  },
  achievements: {
    label: "Achievements", one: "achievement", title: (a) => a.title, note: (a) => a.person,
    blank: { title: "", person: "", detail: "", photoUrl: "", sortOrder: 0 },
    fields: [
      ["title", "Award or recognition", { required: true }], ["person", "Who received it", { required: true }], ["detail", "One line about it"],
      ["photoUrl", "Photo", { type: "photo", hint: "Needed for it to appear on the site." }], ["sortOrder", "Order", { type: "number", hint: "Lower numbers appear first." }]
    ]
  },
  meetings: {
    label: "Meetings", one: "meeting", title: (m) => m.title, note: (m) => m.meetingDate,
    blank: { title: "", meetingDate: "", venue: "", agenda: "", decisions: "" },
    fields: [
      ["title", "Title", { required: true }], ["meetingDate", "Date", { type: "date", required: true }], ["venue", "Venue"],
      ["agenda", "Agenda, one item per line", { type: "textarea" }],
      ["decisions", "Decisions, one per line", { type: "textarea", hint: "Everyone can read this. Leave out budgets and private matters." }]
    ]
  }
};

/** Shrinks the photo in the browser. This also drops hidden data such as the GPS location. */
async function upload(file) {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bitmap.width * k); c.height = Math.round(bitmap.height * k);
  c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
  const body = new FormData();
  body.append("file", await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85)), "photo.jpg");
  return (await api("uploads", { method: "POST", body })).url;
}

function Photos({ label, hint, value, many, onChange, onBusy }) {
  const [error, setError] = useState("");
  const list = many ? value : value ? [value] : [];
  const add = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    setError(""); onBusy(true);
    const urls = [];
    try { for (const f of files) urls.push(await upload(f)); }
    catch { setError("A photo could not be added. Use a JPG or PNG file."); }
    if (urls.length) onChange(many ? [...value, ...urls] : urls[0]);
    onBusy(false);
  };
  return (
    <fieldset className="field-row"><legend>{label}</legend>
      <div className="thumbs">{list.map((u, i) => <div key={u}><img src={thumb(u)} alt={`Photo ${i + 1}`} /><button type="button" onClick={() => onChange(many ? value.filter((x) => x !== u) : "")}>Remove</button></div>)}</div>
      <input type="file" accept="image/jpeg,image/png" multiple={many} onChange={add} aria-label={`Add ${label.toLowerCase()}`} />
      {hint && <p className="hint">{hint}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </fieldset>
  );
}

function Editor({ kind, item, onDone, onExpired }) {
  const k = KINDS[kind];
  const [form, setForm] = useState(() => Object.fromEntries(Object.entries(k.blank).map(([f, v]) => [f, item[f] ?? v])));
  const [errors, setErrors] = useState({}), [problem, setProblem] = useState(""), [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErrors({}); setProblem("");
    const body = Object.fromEntries(Object.entries(form).map(([f, v]) => [f, v === "" && /date|attendance/i.test(f) ? null : v]));
    try { await api(item.id ? `${kind}/${item.id}` : kind, { method: item.id ? "PUT" : "POST", body }); onDone(true); }
    catch (err) {
      setBusy(false);
      if (err.status === 401) return onExpired();
      setErrors(err.fields ?? {});
      setProblem(err.status === 400 ? "Some details need fixing. See the messages above." : "This wasn’t saved. Check that the server is running and try again.");
    }
  };
  return (
    <form className="editor" onSubmit={save}>
      <h2>{item.id ? `Edit ${k.one}` : `Add ${k.one}`}</h2>
      {k.fields.map(([f, label, opts = {}]) => {
        const set = (v) => setForm((old) => ({ ...old, [f]: v }));
        return opts.type === "photo" || opts.type === "photos"
          ? <Photos key={f} label={label} hint={opts.hint} value={form[f]} many={opts.type === "photos"} onChange={set} onBusy={setBusy} />
          : <Field key={f} label={label} {...opts} value={form[f]} error={errors[f]} onChange={(e) => set(e.target.value)} />;
      })}
      {problem && <p className="error" role="alert">{problem}</p>}
      <div className="actions"><button className="btn" disabled={busy}>{busy ? "Please wait" : "Save"}</button><button type="button" className="btn line" onClick={() => onDone(false)}>Cancel</button></div>
    </form>
  );
}

function Records({ kind, onExpired }) {
  const [list, setList] = useState(null), [editing, setEditing] = useState(null), [problem, setProblem] = useState("");
  const fail = useCallback((e) => (e.status === 401 ? onExpired() : setProblem("The server didn’t respond as expected. Refresh and try again.")), [onExpired]);
  const load = useCallback(() => api(kind).then(setList, fail), [kind, fail]);
  useEffect(() => { load(); }, [load]);
  const remove = async (item, name) => {
    if (!window.confirm(`Delete "${name}"? This can’t be undone.`)) return;
    try { await api(`${kind}/${item.id}`, { method: "DELETE" }); await load(); } catch (e) { fail(e); }
  };
  if (editing) return <Editor kind={kind} item={editing} onExpired={onExpired} onDone={(saved) => { setEditing(null); if (saved) load(); }} />;
  if (problem) return <p className="error" role="alert">{problem}</p>;
  if (!list) return <p className="empty">Loading</p>;
  if (kind === "messages") return list.length ? (
    <ul className="records">{list.map((m) => <li key={m.id}><div><strong>{m.name}</strong> <a href={`mailto:${m.email}`}>{m.email}</a><p>{new Date(m.receivedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p><p className="msg">{m.message}</p></div>
      <button type="button" className="btn line" onClick={() => remove(m, `Message from ${m.name}`)}>Delete</button></li>)}</ul>
  ) : <p className="empty">No messages yet. They arrive from the form on the Join page.</p>;
  const k = KINDS[kind];
  return (
    <>
      <button type="button" className="btn" onClick={() => setEditing({})}>Add {k.one}</button>
      <ul className="records">{list.map((x) => (
        <li key={x.id}><div><strong>{k.title(x)}</strong><p>{k.note(x)}</p></div>
          <button type="button" className="btn line" aria-label={`Edit ${k.title(x)}`} onClick={() => setEditing(x)}>Edit</button>
          <button type="button" className="btn line" aria-label={`Delete ${k.title(x)}`} onClick={() => remove(x, k.title(x))}>Delete</button></li>
      ))}</ul>
    </>
  );
}

function SignIn({ onDone }) {
  const [username, setUsername] = useState("admin"), [password, setPassword] = useState(""), [problem, setProblem] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setProblem("");
    try { await api("auth/login", { method: "POST", body: new URLSearchParams({ username, password }) }); onDone(); }
    catch (err) {
      setProblem(err.status === 401 ? "That username or password isn’t right." : err.status === 429 ? "Too many attempts. Try again in 15 minutes." : "Couldn’t reach the server. Try again.");
    }
  };
  return (
    <form className="editor" onSubmit={submit}>
      <Field label="Username" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
      <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      {problem && <p className="error" role="alert">{problem}</p>}
      <button className="btn">Sign in</button>
    </form>
  );
}

export default function Admin() {
  const [signedIn, setSignedIn] = useState(null), [tab, setTab] = useState("events");
  const slow = useSlow(signedIn === null);
  const expired = useCallback(() => setSignedIn(false), []);
  useEffect(() => { api("auth/me").then((r) => setSignedIn(r.signedIn), expired); }, [expired]);
  const signOut = async () => { try { await api("auth/logout", { method: "POST" }); } finally { setSignedIn(false); } };
  return (
    <>
      <PageHead title="Manage the site">For committee members who update the website.</PageHead>
      <div className="wrap section">
        {signedIn === null && <p className="empty" role="status">{slow ? "The server is waking up. This can take a minute or two." : "Loading"}</p>}
        {signedIn === false && <SignIn onDone={() => setSignedIn(true)} />}
        {signedIn && <>
          <div className="tabs" role="group" aria-label="What to manage">
            {[...Object.entries(KINDS).map(([k, v]) => [k, v.label]), ["messages", "Messages"]].map(([k, l]) => <button key={k} type="button" className="btn line" aria-pressed={k === tab} onClick={() => setTab(k)}>{l}</button>)}
            <button type="button" className="btn line end" onClick={signOut}>Sign out</button>
          </div>
          <Records key={tab} kind={tab} onExpired={expired} />
        </>}
      </div>
    </>
  );
}
