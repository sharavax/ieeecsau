import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { motion, useScroll } from "motion/react";
import { STATIC, asset } from "./api.js";
import { setTheme, useTheme } from "./theme.js";
import { EMAIL, LOCATION, SOCIAL } from "./chapter.js";
import { PageHead } from "./components/ui.jsx";
import Home from "./pages/Home.jsx";
import Team from "./pages/Team.jsx";
import { EventPage, Events } from "./pages/Events.jsx";
import { About, Meetings } from "./pages/Info.jsx";
import Awards from "./pages/Awards.jsx";
import Gallery from "./pages/Gallery.jsx";
import Join from "./pages/Join.jsx";
const Admin = lazy(() => import("./pages/Admin.jsx"));

const NAV = [["/", "Home"], ["/achievements", "Achievements"], ["/events", "Events"], ["/gallery", "Gallery"], ["/team", "Team"], ["/about", "About"], ["/meetings", "Meetings"], ["/join", "Join"]];

function ThemeButton() {
  const dark = useTheme() === "dark";
  const flip = (e) => { const r = e.currentTarget.getBoundingClientRect(); setTheme(dark ? "light" : "dark", r.x + r.width / 2, r.y + r.height / 2); };
  return (
    <button type="button" className="theme" onClick={flip} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <mask id="moon"><rect width="24" height="24" fill="#fff" /><circle className="bite" cx="17" cy="8" r="7" fill="#000" /></mask>
        <circle className="disc" cx="12" cy="12" r="8" fill="currentColor" mask="url(#moon)" />
        <path className="rays" d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

function Header() {
  const { scrollYProgress } = useScroll();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className="top" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <div className="wrap bar">
        <Link to="/" className="logo"><img src={asset("logo.png")} width="800" height="273" alt="IEEE Computer Society, Anurag University SB Chapter: home" /><img className="uni" src={asset("anurag-university.png")} alt="" /></Link>
        <ThemeButton />
        <button type="button" className="btn line menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>Menu</button>
        <nav id="nav" className={open ? "open" : ""} aria-label="Main">
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"}>
              {({ isActive }) => <>{label}{isActive && <motion.span layoutId="mark" className="mark" />}</>}
            </NavLink>
          ))}
        </nav>
      </div>
      <motion.div className="progress" style={{ scaleX: scrollYProgress }} />
    </header>
  );
}

function Footer() {
  const links = Object.entries(SOCIAL).filter(([, u]) => u);
  return (
    <footer><div className="wrap foot">
      <div><img className="uni-foot" src={asset("anurag-university.png")} alt="Anurag University" /><strong>IEEE Computer Society</strong><p>Anurag University Student Branch Chapter</p><p>{LOCATION}</p></div>
      <ul>{NAV.map(([to, l]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul>
      <ul>
        {EMAIL && <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>}
        {links.map(([n, u]) => <li key={n}><a href={u}>{n}</a></li>)}
        {!STATIC && <li><Link to="/admin">Committee sign-in</Link></li>}
      </ul>
    </div></footer>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const main = useRef(null), first = useRef(true);
  useEffect(() => {
    const name = NAV.find(([p]) => p === (pathname.replace(/\/+$/, "") || "/"))?.[1];
    document.title = `${name && name !== "Home" ? `${name} | ` : ""}IEEE Computer Society, Anurag University`;
    if (first.current) { first.current = false; return; }
    window.scrollTo(0, 0);
    main.current.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main" ref={main} tabIndex={-1}>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/team" element={<Team />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/:id" element={<EventPage />} />
            <Route path="/achievements" element={<Awards />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/meetings" element={<Meetings />} />
            <Route path="/join" element={<Join />} />
            {!STATIC && <Route path="/admin" element={<Admin />} />}
            <Route path="*" element={<PageHead title="Page not found">The link may be old or mistyped. <Link to="/">Go to the home page</Link></PageHead>} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
