import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { motion } from "motion/react";
import { eventDates, isPast, large, lines, thumb, useApi } from "../api.js";
import Photos from "../components/Photos.jsx";
import { Cascade, EventRows, PageHead, Status, rise } from "../components/ui.jsx";

function Winners({ events }) {
  if (!events.length) return null;
  return (
    <section className="winners"><div className="wrap section">
      <h2>Winners’ wall</h2>
      <Cascade>{events.flatMap((e) => lines(e.winners).map((w, i) => {
        const [place, ...name] = w.split(": ");
        return <motion.li key={`${e.id}-${i}`} variants={rise}><span>{place}</span><h3>{name.join(": ") || place}</h3><Link to={`/events/${e.id}`}>{e.title}</Link></motion.li>;
      }))}</Cascade>
    </div></section>
  );
}

export function Events() {
  const { data, error } = useApi("events");
  const [type, setType] = useState(""), [year, setYear] = useState("");
  const past = data?.filter(isPast) ?? [];
  const shown = past.filter((e) => (!type || e.type === type) && (!year || e.startDate.startsWith(year)));
  const options = (v) => [...new Set(v)].map((x) => <option key={x}>{x}</option>);
  return (
    <>
      <PageHead title="Events">What’s coming up, and reports from what we’ve already run.</PageHead>
      {!data ? <div className="wrap section"><Status error={error} what="events" /></div> : (
        <>
          {data.some((e) => !isPast(e)) && <section className="wrap section">
            <div className="head"><h2>Upcoming</h2></div>
            <EventRows events={data.filter((e) => !isPast(e)).reverse()} empty="" />
          </section>}
          <section className="wrap section">
            <div className="head"><h2>Past events</h2>
              {past.length > 0 && <div className="filters">
                <label>Type <select value={type} onChange={(e) => setType(e.target.value)}><option value="">All</option>{options(past.map((e) => e.type).sort())}</select></label>
                <label>Year <select value={year} onChange={(e) => setYear(e.target.value)}><option value="">All</option>{options(past.map((e) => e.startDate.slice(0, 4)))}</select></label>
              </div>}
            </div>
            {past.length > 0 && <p className="tally" role="status">{shown.length} events, {shown.reduce((a, e) => a + (e.attendance ?? 0), 0).toLocaleString("en-IN")} attendances recorded</p>}
            <EventRows key={type + year} events={shown} empty={past.length ? "No past events match. Try another type or year." : "Reports will appear here after our first event."} />
          </section>
          <Winners events={past.filter((e) => lines(e.winners).length)} />
        </>
      )}
    </>
  );
}

export function EventPage() {
  const { id } = useParams();
  const { data: e, error } = useApi(`events/${id}`);
  useEffect(() => { if (e) document.title = `${e.title} | IEEE Computer Society, Anurag University`; }, [e]);
  if (error?.status === 404) return <PageHead title="Event not found">It may have been removed. <Link to="/events">See all events</Link></PageHead>;
  if (!e) return <div className="wrap section"><Status error={error} what="this event" /></div>;
  const list = (title, text) => lines(text).length > 0 && <><h2>{title}</h2><ul className="plain">{lines(text).map((x, i) => <li key={i}>{x}</li>)}</ul></>;
  return (
    <>
      <PageHead title={e.title} crumb={<p><Link to="/events">Events</Link> / {e.type}</p>}>{e.summary}</PageHead>
      {e.photos?.length > 0 && <motion.div className="cover" key={e.id} initial={{ clipPath: "inset(0 50% 0 50%)" }} animate={{ clipPath: "inset(0 0% 0 0%)" }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}><img src={large(e.photos[0])} alt={`${e.title}, main photo`} /></motion.div>}
      <div className="wrap section split">
        <div className="prose">
          {(e.description ?? "").split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
          {list("Speakers", e.speakers)}
          {list("Winners", e.winners)}
        </div>
        <motion.aside className="facts" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}>
          <dl>{[["Date", eventDates(e)], ["Time", e.timeText], ["Venue", e.venue], ["Attendance", e.attendance]].filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {!isPast(e) && (e.registerUrl ? <a className="btn" href={e.registerUrl}>Register</a> : <p>Registration has not opened yet.</p>)}
          {e.posterUrl && <a className="poster" href={large(e.posterUrl)}><img src={thumb(e.posterUrl)} alt={`Open the poster for ${e.title}`} /></a>}
        </motion.aside>
      </div>
      {e.photos?.length > 0 && (
        <section className="wrap section"><div className="head"><h2>Photos</h2></div>
          <Photos items={e.photos.map((src, i) => ({ src, alt: `${e.title}, photo ${i + 1}`, label: e.title }))} className="photos mosaic" />
        </section>
      )}
    </>
  );
}
