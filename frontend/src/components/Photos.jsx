import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import { large, thumb } from "../api.js";

/** Full-screen viewer. Arrow keys move, Escape closes. */
function Viewer({ items, at, onMove, onClose }) {
  const ref = useRef(null), item = items[at];
  useEffect(() => { ref.current.showModal(); }, []);
  const step = (n) => onMove((at + n + items.length) % items.length);
  return (
    <dialog ref={ref} className="viewer" aria-label="Photo viewer" onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current.close()}
      onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
      <motion.img key={item.src} src={large(item.src)} alt={item.alt} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} />
      <div className="viewer-bar">
        <p>{item.to ? <Link to={item.to}>{item.label}</Link> : item.label} <span>{at + 1} of {items.length}</span></p>
        <div>
          {items.length > 1 && <><button type="button" onClick={() => step(-1)}>Previous</button><button type="button" onClick={() => step(1)}>Next</button></>}
          <button type="button" onClick={() => ref.current.close()}>Close</button>
        </div>
      </div>
    </dialog>
  );
}

/** items: { src, alt, label, to, caption } */
export default function Photos({ items, className = "photos" }) {
  const [at, setAt] = useState(null);
  return (
    <>
      <ul className={className}>
        {items.map((p, i) => (
          <motion.li key={p.src} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px 15% 0px" }} transition={{ duration: 0.45, delay: (i % 4) * 0.05 }}>
            <button type="button" onClick={() => setAt(i)} aria-label={`Open ${p.alt}`}><img src={thumb(p.src)} alt="" loading="lazy" /></button>
            {p.caption}
          </motion.li>
        ))}
      </ul>
      {at !== null && <Viewer items={items} at={at} onMove={setAt} onClose={() => setAt(null)} />}
    </>
  );
}
