import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { eventDates, isPast } from "../api.js";
import { setTheme, useTheme } from "../theme.js";

const PAGES = ["achievements", "about", "team", "events", "gallery", "meetings", "join"];
const HELP = [
  "team            who leads the chapter",
  "committee NAME  who is in it, e.g. committee design",
  "events          what is coming up, or recent",
  "binary TEXT     your words in 0s and 1s",
  "theme           switch between light and dark",
  "open PAGE       " + PAGES.join(", "),
  "clear           empty the screen"
];

/** A small command line that answers from the site's own data. */
export default function Terminal({ members, events }) {
  const [log, setLog] = useState([{ out: ["Type a command, or tap one below."] }]);
  const [text, setText] = useState("");
  const past = useRef([]), at = useRef(0), screen = useRef(null), input = useRef(null);
  const go = useNavigate(), theme = useTheme();
  useEffect(() => { screen.current.scrollTop = screen.current.scrollHeight; }, [log]);

  const answer = (line) => {
    const [cmd, ...rest] = line.split(/\s+/), arg = rest.join(" ");
    const names = [...new Set(members.map((m) => m.committee).filter(Boolean))];
    switch (cmd.toLowerCase()) {
      case "help": return HELP;
      case "team": return members.filter((m) => m.body === "SENIOR" && !m.committee).map((m) => `${m.position.padEnd(17)} ${m.name}`);
      case "committee": {
        const name = names.find((n) => n.toLowerCase() === arg.toLowerCase());
        return name ? members.filter((m) => m.committee === name).map((m) => `${(m.body === "SENIOR" ? "Lead" : "Junior").padEnd(8)} ${m.name}`) : ["Choose one: " + names.join(", ")];
      }
      case "events": {
        const next = events.filter((e) => !isPast(e)).reverse();
        return next.length ? next.map((e) => `${eventDates(e)}  ${e.title}`) : ["Nothing is scheduled right now. Recently:", ...events.slice(0, 5).map((e) => `${eventDates(e)}  ${e.title}`)];
      }
      case "binary": return arg ? [[...new TextEncoder().encode(arg.slice(0, 40))].map((b) => b.toString(2).padStart(8, "0")).join(" ")] : ["Add some text, e.g. binary hello"];
      case "theme": { const t = theme === "dark" ? "light" : "dark"; setTimeout(() => setTheme(t), 0); return [`Switched to ${t} mode.`]; }
      case "open": if (PAGES.includes(arg.toLowerCase())) { go(`/${arg.toLowerCase()}`); return []; } return ["Pages: " + PAGES.join(", ")];
      case "sudo": return ["Nice try. Only the committee has admin access."];
      default: return [`Command not found: ${cmd}. Type help to see what works.`];
    }
  };
  const run = (raw) => {
    const line = raw.trim();
    if (!line) return;
    past.current.push(line); at.current = past.current.length; setText("");
    setLog((old) => line.toLowerCase() === "clear" ? [] : old);
    if (line.toLowerCase() !== "clear") { const out = answer(line); setLog((old) => [...old, { line, out }].slice(-40)); }
  };
  const recall = (e) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    at.current = Math.max(0, Math.min(past.current.length, at.current + step));
    setText(past.current[at.current] ?? "");
  };

  return (
    <div className="terminal">
      <div className="screen" ref={screen} role="log" tabIndex={0} aria-label="Terminal output">
        {log.map((l, i) => (
          <div key={i}>{l.line && <p className="cmd">$ {l.line}</p>}{l.out.map((o, j) => <p key={j} style={{ animationDelay: `${j * 45}ms` }}>{o}</p>)}</div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); run(text); }}>
        <span aria-hidden="true">$</span>
        <input ref={input} aria-label="Command" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={recall} placeholder="help" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={80} />
        <button>Run</button>
      </form>
      <div className="chips">{["help", "team", "committee technical", "events", "binary IEEE", "theme"].map((c) => <button key={c} type="button" onClick={() => run(c)}>{c}</button>)}</div>
    </div>
  );
}
