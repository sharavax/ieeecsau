import { Link } from "react-router";
import { motion } from "motion/react";
import { isPast, lines, useApi } from "../api.js";
import Achievements from "../components/Achievements.jsx";
import { Cascade, PageHead, rise } from "../components/ui.jsx";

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

export default function Awards() {
  const { data } = useApi("events");
  return (
    <>
      <PageHead title="Achievements">Scholarships, awards and wins by our members, and the winners of our own contests.</PageHead>
      <Achievements />
      {data && <Winners events={data.filter((e) => isPast(e) && lines(e.winners).length)} />}
    </>
  );
}
