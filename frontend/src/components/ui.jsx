import { useMemo } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import DigitTile from "./DigitTile.jsx";
import { day, thumb } from "../api.js";

/** Text whose letters start as 0s and 1s and resolve one by one. The real text is always in the page. */
export function Decode({ children, delay = 0 }) {
  const words = useMemo(() => {
    let n = 0;
    return children.split(" ").map((w) => [...w].map((ch) => ({ ch, d: Math.random() < 0.5 ? "0" : "1", at: delay + n++ * 0.028 + Math.random() * 0.16 })));
  }, [children, delay]);
  return (
    <>
      <span className="sr">{children}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i}>{i > 0 && " "}<span className="word">{w.map((c, j) => <span key={j} className="ch" data-d={c.d} style={{ animationDelay: `${c.at}s` }}>{c.ch}</span>)}</span></span>
        ))}
      </span>
    </>
  );
}

/** List whose items rise in one after another when scrolled to. */
export function Cascade({ className, children }) {
  return (
    <motion.ul className={className} initial="off" whileInView="on" viewport={{ once: true, amount: 0.05 }}
      variants={{ on: { transition: { staggerChildren: 0.055 } } }}>{children}</motion.ul>
  );
}
export const rise = { off: { opacity: 0, y: 28 }, on: { opacity: 1, y: 0 } };

export function PageHead({ title, children, crumb }) {
  return (
    <div className="page-head"><div className="wrap">{crumb}<h1 key={title}><Decode delay={0.15}>{title}</Decode></h1>{children && <p className="lede">{children}</p>}</div></div>
  );
}

export function Status({ error, what }) {
  return <p className="empty" role={error ? "alert" : "status"}>{error ? `We couldn’t load ${what}. Refresh the page to try again.` : `Loading ${what}`}</p>;
}

export const Portrait = ({ m, tone }) =>
  m.photoUrl ? <img className="tile" src={thumb(m.photoUrl)} alt="" loading="lazy" /> : <DigitTile name={m.name} tone={tone} />;

export const Profiles = ({ m }) => (m.linkedin || m.github) && (
  <p className="out">
    {m.linkedin && <a href={m.linkedin} aria-label={`${m.name} on LinkedIn`}>LinkedIn</a>}
    {m.github && <a href={m.github} aria-label={`${m.name} on GitHub`}>GitHub</a>}
  </p>
);

export function DateBlock({ date }) {
  const d = day(date);
  return <time dateTime={date}><b>{d.getDate()}</b><span>{d.toLocaleDateString("en-IN", { month: "short" })} {d.getFullYear()}</span></time>;
}

export function EventRows({ events, empty }) {
  if (!events.length) return <p className="empty">{empty}</p>;
  return (
    <Cascade className="rows">
      {events.map((e) => (
        <motion.li key={e.id} className={`row${e.photos?.length ? " pic" : ""}`} variants={rise}>
          <DateBlock date={e.startDate} />
          {e.photos?.length > 0 && <span className="shot"><img src={thumb(e.photos[0])} alt="" loading="lazy" /></span>}
          <div><h3><Link to={`/events/${e.id}`}>{e.title}</Link></h3><p>{e.summary}</p></div>
          <span className="type">{e.type}{e.attendance > 0 && <small>{e.attendance} attended</small>}</span>
        </motion.li>
      ))}
    </Cascade>
  );
}
