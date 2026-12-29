import { Link } from "react-router";
import { motion } from "motion/react";
import { lines, useApi } from "../api.js";
import Achievements from "../components/Achievements.jsx";
import { Cascade, DateBlock, PageHead, Status, rise } from "../components/ui.jsx";

/** Two circles slide together: the chapter is where they overlap. */
function Overlap() {
  const circle = (from, cx, fill) => (
    <motion.circle cx={cx} cy="175" r="118" fill={fill} stroke="#15171a" strokeWidth="2" initial={{ x: from }} whileInView={{ x: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }} />
  );
  return (
    <svg className="overlap" viewBox="0 0 480 340" role="img" aria-label="Diagram: inside IEEE, the Computer Society and the Anurag University Student Branch overlap. The overlap is our chapter.">
      <motion.rect x="2" y="2" width="476" height="336" fill="none" stroke="currentColor" strokeWidth="2" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.1 }} />
      <text x="20" y="34" className="big" fill="currentColor">IEEE</text>
      {circle(-90, 172, "#f9a318")}
      {circle(90, 308, "rgb(255 255 255 / .55)")}
      <motion.g initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.8 }} textAnchor="middle">
        <text x="118" y="171">Computer</text><text x="118" y="193">Society</text>
        <text x="240" y="171" className="big">Our</text><text x="240" y="195" className="big">chapter</text>
        <text x="364" y="160">Anurag</text><text x="364" y="182">University</text><text x="364" y="204">Branch</text>
      </motion.g>
    </svg>
  );
}

export function About() {
  return (
    <>
      <PageHead title="About the chapter">Who we are, and how we fit into IEEE.</PageHead>
      <div className="wrap section split even">
        <div className="prose">
          <h2>What we do</h2>
          <p>We run hands-on workshops, coding contests, hackathons and panel discussions, and take students out to see industry and community work up close. In 2026 we hosted the All Hyderabad Computer Society Student Congress. <Link to="/events">See every event</Link>.</p>
          <h2>How it fits together</h2>
          <p><strong>IEEE</strong> is a worldwide professional organisation for people in engineering, computing and technology. The <strong>Computer Society</strong> is the part of IEEE focused on computing. It was founded in 1946 and turned 80 in 2026.</p>
          <p>The <strong>student branch</strong> represents IEEE at Anurag University. <strong>Our chapter</strong> is the Computer Society group within that branch.</p>
          <h2>Who runs it</h2>
          <p>A senior body leads the chapter, and nine junior committees work alongside them. <Link to="/team">Meet the team</Link>.</p>
        </div>
        <Overlap />
      </div>
      <Achievements />
    </>
  );
}

export function Meetings() {
  const { data, error } = useApi("meetings");
  const items = (title, text) => lines(text).length > 0 && <div><h3>{title}</h3><ul>{lines(text).map((x, i) => <li key={i}>{x}</li>)}</ul></div>;
  return (
    <>
      <PageHead title="Meetings">Short summaries of what we discussed and decided.</PageHead>
      <div className="wrap section">
        {!data ? <Status error={error} what="meetings" /> : !data.length ? <p className="empty">No meeting summaries have been published yet.</p> : (
          <Cascade className="plain">{data.map((m) => (
            <motion.li key={m.id} className="meeting" variants={rise}>
              <DateBlock date={m.meetingDate} />
              <div><h2>{m.title}</h2>{m.venue && <p>{m.venue}</p>}<div className="cols">{items("Agenda", m.agenda)}{items("Decisions", m.decisions)}</div></div>
            </motion.li>
          ))}</Cascade>
        )}
      </div>
    </>
  );
}
