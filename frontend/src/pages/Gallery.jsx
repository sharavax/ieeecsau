import { useState } from "react";
import { asset, useApi } from "../api.js";
import { GREETINGS } from "../chapter.js";
import Photos from "../components/Photos.jsx";
import { PageHead, Status } from "../components/ui.jsx";

export default function Gallery() {
  const { data, error } = useApi("events");
  const [view, setView] = useState("All");
  const photos = (data ?? []).flatMap((e) => (e.photos ?? []).map((src, i) => ({ src, alt: `${e.title}, photo ${i + 1}`, label: e.title, to: `/events/${e.id}`, year: e.startDate.slice(0, 4) })));
  const posters = [
    ...(data ?? []).filter((e) => e.posterUrl).map((e) => ({ src: e.posterUrl, alt: `Poster for ${e.title}`, label: e.title, to: `/events/${e.id}` })),
    ...GREETINGS.map(([file, name]) => ({ src: asset(`greetings/${file}.jpg`), alt: `${name} greeting`, label: `${name} greeting` }))
  ];
  const views = ["All", ...new Set(photos.map((p) => p.year)), "Posters"];
  const items = view === "Posters" ? posters : photos.filter((p) => view === "All" || p.year === view);
  return (
    <>
      <PageHead title="Gallery">Three years of workshops, contests, visits and late-night hackathons.</PageHead>
      {!data ? <div className="wrap section"><Status error={error} what="photos" /></div> : (
        <div className="wrap section">
          <div className="tabs" role="group" aria-label="Show">
            {views.map((v) => <button key={v} type="button" className="btn line" aria-pressed={v === view} onClick={() => setView(v)}>{v}</button>)}
          </div>
          {items.length ? <Photos key={view} items={items} className={view === "Posters" ? "photos posters" : "photos mosaic"} /> : <p className="empty">Photos will appear here once they are added to an event.</p>}
        </div>
      )}
    </>
  );
}
