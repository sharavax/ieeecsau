import { useApi } from "../api.js";
import Photos from "./Photos.jsx";

/** Awards from outside the chapter. Shows nothing until there is one to show. */
export default function Achievements() {
  const { data } = useApi("achievements");
  const items = (data ?? []).filter((a) => a.photoUrl).map((a) => ({
    src: a.photoUrl, alt: `${a.title}, ${a.person}`, label: `${a.title}, ${a.person}`,
    caption: <><h3>{a.title}</h3><p className="who">{a.person}</p>{a.detail && <p>{a.detail}</p>}</>
  }));
  if (!items.length) return null;
  return <section className="awards"><div className="wrap section"><h2>Recognised beyond campus</h2><Photos items={items} className="photos awards-list" /></div></section>;
}
