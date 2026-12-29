import { useState } from "react";
import { motion } from "motion/react";
import { useApi } from "../api.js";
import { Cascade, PageHead, Portrait, Profiles, Status, rise } from "../components/ui.jsx";

// The card leans towards the pointer.
const lean = (e) => {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--ry", `${((e.clientX - r.x) / r.width - 0.5) * 22}deg`);
  e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - r.y) / r.height) * 22}deg`);
};
const settle = (e) => { e.currentTarget.style.removeProperty("--ry"); e.currentTarget.style.removeProperty("--rx"); };

const Card = ({ m }) => (
  <motion.li data-card className="person" variants={rise}>
    <div className="frame" onPointerMove={lean} onPointerLeave={settle}><Portrait m={m} /></div>
    <h3>{m.name}</h3><p className="role">{m.position}</p>
    {m.responsibility && <p>{m.responsibility}</p>}
    <Profiles m={m} />
  </motion.li>
);

function Term({ list }) {
  const of = (body) => list.filter((m) => m.body === body);
  const senior = of("SENIOR"), junior = of("JUNIOR"), faculty = of("FACULTY");
  const core = senior.filter((m) => !m.committee), leads = senior.filter((m) => m.committee);
  const group = (title, people) => people.length > 0 && (
    <section className="wrap section"><div className="head"><h2>{title}</h2></div><Cascade className="people">{people.map((m) => <Card key={m.id} m={m} />)}</Cascade></section>
  );
  return (
    <>
      {group("Faculty", faculty)}
      {group("Core team", core)}
      {group("Committee leads", leads)}
      {junior.length > 0 && (
        <section className="juniors section"><div className="wrap">
          <div className="head"><h2>Junior body</h2></div>
          {[...new Set(junior.map((m) => m.committee || m.position))].map((c) => (
            <div className="crew" key={c}>
              <h3>{c}</h3>
              <Cascade>{junior.filter((m) => (m.committee || m.position) === c).map((m) => (
                <motion.li key={m.id} data-card variants={rise}><Portrait m={m} tone="ink" /><div>{m.name}<Profiles m={m} /></div></motion.li>
              ))}</Cascade>
            </div>
          ))}
        </div></section>
      )}
    </>
  );
}

export default function Team() {
  const { data, error } = useApi("members");
  const [picked, setPicked] = useState(null);
  const terms = data ? [...new Set(data.map((m) => m.termYear))].sort().reverse() : [];
  const term = picked ?? terms[0];
  return (
    <>
      <PageHead title="Meet the team">The students who plan, promote, photograph and run everything we do.</PageHead>
      {!data ? <div className="wrap section"><Status error={error} what="the team" /></div> : (
        <>
          {terms.length > 1 && (
            <div className="wrap years" role="group" aria-label="Committee year">
              {terms.map((t, i) => <button key={t} type="button" className="btn line" aria-pressed={t === term} onClick={() => setPicked(t)}>{t}{i === 0 && " (current)"}</button>)}
            </div>
          )}
          <Term key={term} list={data.filter((m) => m.termYear === term)} />
        </>
      )}
    </>
  );
}
