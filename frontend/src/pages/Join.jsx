import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { STATIC, api } from "../api.js";
import { EMAIL, LOCATION } from "../chapter.js";
import useSlow from "../components/useSlow.js";
import Field from "../components/Field.jsx";
import { Cascade, PageHead, rise } from "../components/ui.jsx";

const STEPS = [
  [<>Go to the <a href="https://www.ieee.org/membership/join/">IEEE membership page</a></>, "Create an account with an email you’ll keep using."],
  ["Choose student membership", "Select Anurag University as your school."],
  ["Add the Computer Society", "It’s a separate society you add before you check out."],
  ["Tell us", "Write to us below so we can add you to chapter updates."]
];
const BENEFITS = [
  ["Learn", "Workshops, talks and professional development, on campus and across IEEE."],
  ["Read", "IEEE publications, from Spectrum magazine to Computer Society journals."],
  ["Meet people", "Conferences, student congresses and IEEE volunteers from other colleges."],
  ["Get recognised", "Scholarships, awards and leadership roles for student members."]
];
const FAQ = [
  ["Do I need to know how to code?", "No. Each event page says who it is for."],
  ["What does it cost?", "IEEE sets the fees and they can change, so check the current price on the IEEE site before paying."],
  ["Can I join a committee?", "Committees change each year. Send us a message to ask when the next selection opens."]
];

function MessageForm() {
  const empty = { name: "", email: "", message: "" };
  const [form, setForm] = useState(empty), [state, setState] = useState("idle"), [errors, setErrors] = useState({}), [problem, setProblem] = useState("");
  const slow = useSlow(state === "sending");
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }), error: errors[k], required: true });
  const send = async (e) => {
    e.preventDefault();
    setState("sending"); setErrors({}); setProblem("");
    try { await api("messages", { method: "POST", body: form }); setForm(empty); setState("sent"); }
    catch (err) {
      setState("idle"); setErrors(err.fields ?? {});
      if (err.status !== 400) setProblem(err.status === 429 ? "You’ve sent several messages already. Try again in an hour." : "Your message wasn’t sent. Check your connection and try again.");
    }
  };
  return (
    <AnimatePresence mode="wait" initial={false}>
      {state === "sent" ? (
        <motion.div key="ok" role="status" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <h3>Message sent</h3><p>The committee can now read it and reply by email.</p>
          <button type="button" className="btn line" onClick={() => setState("idle")}>Send another</button>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={send} exit={{ opacity: 0 }}>
          <Field label="Name" autoComplete="name" maxLength={100} {...bind("name")} />
          <Field label="Email" type="email" autoComplete="email" maxLength={150} hint="Only the committee sees this. We use it to reply." {...bind("email")} />
          <Field label="Message" type="textarea" maxLength={2000} {...bind("message")} />
          {problem && <p className="error" role="alert">{problem}</p>}
          <button className="btn" disabled={state === "sending"}>{state === "sending" ? "Sending" : "Send message"}</button>
          {slow && <p className="hint" role="status">The server is waking up. This can take a minute or two, so keep this page open.</p>}
        </motion.form>
      )}
    </AnimatePresence>
  );
}

export default function Join() {
  return (
    <>
      <PageHead title="Join the chapter">Open to Anurag University students interested in computing.</PageHead>
      <section className="wrap section">
        <h2 className="sr">How to join</h2>
        <Cascade className="steps">{STEPS.map(([t, d], i) => <motion.li key={i} variants={rise}><b aria-hidden="true">{i + 1}</b><h3>{t}</h3><p>{d}</p></motion.li>)}</Cascade>
      </section>
      <section className="wrap section">
        <div className="head"><h2>What you get</h2></div>
        <Cascade className="benefits">{BENEFITS.map(([t, d]) => <motion.li key={t} variants={rise}><h3>{t}</h3><p>{d}</p></motion.li>)}</Cascade>
      </section>
      <section className="wrap section split even">
        <div className="prose">
          <h2>Common questions</h2>
          {FAQ.map(([q, a]) => <div key={q}><h3>{q}</h3><p>{a}</p></div>)}
        </div>
        <div className="facts"><h2>{STATIC ? "Write to us" : "Send us a message"}</h2>{STATIC ? <><p>Ask about joining, events or working with us.</p><a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent("Joining IEEE CS at Anurag University")}`}>Email the chapter</a></> : <MessageForm />}<p>{EMAIL && <><a href={`mailto:${EMAIL}`}>{EMAIL}</a><br /></>}{LOCATION}</p></div>
      </section>
    </>
  );
}
