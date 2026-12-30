import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, animate, motion, useInView, useScroll, useTransform } from "motion/react";
import { daysUntil, eventDates, isPast, large, thumb, useApi } from "../api.js";
import Achievements from "../components/Achievements.jsx";
import DigitField from "../components/DigitField.jsx";
import Terminal from "../components/Terminal.jsx";
import { Decode, EventRows, Portrait, Status } from "../components/ui.jsx";

function NextEvent({ events }) {
  const e = events.filter((x) => !isPast(x)).at(-1); // the API sorts newest first
  if (!e) return null;
  const n = daysUntil(e.startDate);
  return (
    <section className="next">
      <div className="wrap">
        <motion.p className="count" initial={{ opacity: 0, scale: 0.6 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
          {n > 0 ? <><b>{n}</b> {n === 1 ? "day to go" : "days to go"}</> : <b>Now on</b>}
        </motion.p>
        <motion.div initial={{ opacity: 0, x: 60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
          <p className="when">{e.type}, {eventDates(e)}</p>
          <h2>{e.title}</h2>
          <p>{e.summary}</p>
          <Link className="btn orange" to={`/events/${e.id}`}>See details</Link>
        </motion.div>
      </div>
    </section>
  );
}

/** The newest event marked "Feature on the home page". Its photo drifts as you scroll. */
function Featured({ events }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  const e = events.find((x) => x.featured && x.photos?.length);
  if (!e) return <div ref={ref} />;
  return (
    <section className="featured" ref={ref}>
      <motion.img src={large(e.photos[0])} alt="" style={{ y, scale: 1.13 }} />
      <motion.div className="card" initial={{ opacity: 0, x: -60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.3 }}>
        <p>{e.type}, {eventDates(e)}</p><h2>{e.title}</h2><p>{e.summary}</p>
        <Link className="btn" to={`/events/${e.id}`}>Read the report</Link>
      </motion.div>
    </section>
  );
}

/** Two rows of photos that slide in opposite directions with the scroll. */
function Film({ events }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const left = useTransform(scrollYProgress, [0, 1], ["0%", "-28%"]), right = useTransform(scrollYProgress, [0, 1], ["-28%", "0%"]);
  const shots = events.filter((e) => e.photos?.length).flatMap((e) => e.photos.slice(1, 2).map((src) => ({ src, e })));
  const half = Math.ceil(shots.length / 2);
  return (
    <section className="film section" ref={ref}>
      {shots.length > 5 && [[shots.slice(0, half), left], [shots.slice(half), right]].map(([row, x], i) => (
        <motion.div key={i} style={{ x }}>{row.map(({ src, e }) => <Link key={src} to={`/events/${e.id}`}><img src={thumb(src)} alt={e.title} loading="lazy" /></Link>)}</motion.div>
      ))}
      <div className="wrap"><Link className="btn" to="/gallery">Open the gallery</Link></div>
    </section>
  );
}

function Count({ to }) {
  const ref = useRef(null), seen = useInView(ref, { once: true, amount: 0.6 });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const run = animate(0, to, { duration: 1.4, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) });
    return () => run.stop();
  }, [seen, to]);
  return <b ref={ref}><span className="sr">{to}</span><span aria-hidden="true">{n.toLocaleString("en-IN")}</span></b>;
}

function Numbers({ members, events }) {
  const past = events.filter(isPast), seats = past.reduce((a, e) => a + (e.attendance ?? 0), 0);
  const term = members.reduce((a, m) => (m.termYear > a ? m.termYear : a), "");
  const now = members.filter((m) => m.termYear === term && m.body !== "FACULTY" && m.name !== "To be announced");
  const committees = new Set(now.map((m) => m.committee).filter(Boolean)).size;
  return <section className="wrap section"><p className="numbers"><Count to={now.length} /> students in <Count to={committees} /> committees run this chapter.{past.length > 1 && <> So far: <Count to={past.length} /> events and <Count to={seats} /> attendances.</>}</p></section>;
}

function Committees({ members }) {
  const term = members.reduce((a, m) => (m.termYear > a ? m.termYear : a), "");
  const current = members.filter((m) => m.termYear === term);
  const names = [...new Set(current.map((m) => m.committee).filter(Boolean))];
  const [picked, setPicked] = useState(null);
  const active = picked ?? names[0];
  const people = current.filter((m) => m.committee === active);
  if (!names.length) return null;
  return (
    <section className="wrap section">
      <div className="head"><h2>Pick a committee, meet its people</h2><Link to="/team">See the full team</Link></div>
      <div className="explorer">
        <div className="names" role="group" aria-label="Committees">
          {names.map((n) => (
            <button key={n} type="button" aria-pressed={n === active} onClick={() => setPicked(n)} onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(n)}>
              {n === active && <motion.span layoutId="pick" className="pick" />}<span>{n}</span>
            </button>
          ))}
        </div>
        <div className="stage">
          <AnimatePresence mode="popLayout" initial={false}>
            {people.map((m, i) => (
              <motion.div key={m.id} data-card className="mini" initial={{ opacity: 0, y: 40, rotate: i % 2 ? 3 : -3 }}
                animate={{ opacity: 1, y: 0, rotate: 0, transition: { delay: i * 0.05, duration: 0.45 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
                <Portrait m={m} tone={m.body === "SENIOR" ? "orange" : "ink"} />
                <h3>{m.name}</h3><p>{m.body === "SENIOR" ? m.position : "Junior body"}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const events = useApi("events"), members = useApi("members");
  const { scrollY } = useScroll();
  const drift = useTransform(scrollY, [0, 700], [0, 140]);
  return (
    <>
      <section className="hero">
        <DigitField />
        <motion.div className="wrap" style={{ y: drift }}>
          <h1><Decode delay={0.2}>We’re the Computer Society at Anurag University</Decode></h1>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
            <p>A student chapter running workshops, talks, hackathons and competitions for anyone interested in computing.</p>
            <div className="actions"><Link className="btn" to="/join">Join the chapter</Link><Link to="/events">Browse events</Link></div>
          </motion.div>
        </motion.div>
      </section>
      {events.data && <><NextEvent events={events.data} /><Featured events={events.data} /></>}
      {members.data ? <>{events.data && <Numbers members={members.data} events={events.data} />}<Committees members={members.data} /></> : <div className="wrap section"><Status error={members.error} what="the team" /></div>}
      {events.data && members.data && (
        <section className="wrap section ask">
          <div><h2>Ask the chapter, in its own language</h2><p>It’s a working command line. Look up the team, check what’s coming up, or turn your name into binary.</p></div>
          <Terminal members={members.data} events={events.data} />
        </section>
      )}
      <section className="wrap section">
        <div className="head"><h2>Recent events</h2><Link to="/events">All events</Link></div>
        {events.data ? <EventRows events={events.data.filter(isPast).slice(0, 4)} empty="Reports will appear here after our first event." /> : <Status error={events.error} what="events" />}
      </section>
      <Achievements />
      {events.data && <Film events={events.data} />}
      <section className="band"><div className="wrap">
        <h2>New to IEEE? You don’t need experience to take part.</h2>
        <Link className="btn" to="/join">How to join</Link>
      </div></section>
    </>
  );
}
