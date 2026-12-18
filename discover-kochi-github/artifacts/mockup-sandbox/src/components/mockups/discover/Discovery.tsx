import "./_group.css";
import { useState } from "react";
import { ArrowRight, Compass, MapPin, SlidersHorizontal, Leaf, Star, CalendarDays, Sparkles, Home, Bookmark, CircleUserRound, ShieldCheck } from "lucide-react";

const categories = ["All", "Food", "History", "Culture", "Adventure", "Nature", "Local"];

export function Discovery() {
  const [category, setCategory] = useState("All");
  const [scope, setScope] = useState("Nearby");
  const [radius, setRadius] = useState(12);
  const [toast, setToast] = useState("");
  const [surprise, setSurprise] = useState(0);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2400); };
  const picks = [
    { name: "Kashi Art Café", kind: "Culture · Café", rating: "4.8", distance: "1.2 km", type: "Verified", image: "/__mockup/images/fort-kochi-street.jpg" },
    { name: "A quiet backwater ride", kind: "Nature · Local", rating: "4.7", distance: "8.4 km", type: "Community Added", image: "/__mockup/images/kochi-fishing-nets.jpg" },
    { name: "Lunch at a leaf table", kind: "Food · Local", rating: "4.9", distance: "2.6 km", type: "Verified", image: "/__mockup/images/kerala-meal.jpg" },
  ];
  const featured = picks[surprise % picks.length];
  return <main className="discover-ui">
    <div className="d-shell">
      <header className="d-topline">
        <div className="d-brand">discov<em>er.</em></div>
        <span className="d-kicker">A little closer</span>
        <button className="d-icon-btn" aria-label="Filters" onClick={() => notify("Filters are ready to explore")}><SlidersHorizontal size={17}/></button>
      </header>
      <section className="d-location">
        <span className="d-pin"><MapPin size={16}/></span>
        <div><strong>Kochi, Kerala</strong><small>Manual sample location</small></div>
        <div className="d-scope">
          {["Nearby", "Kerala"].map(value => <button key={value} className={scope === value ? "active" : ""} onClick={() => setScope(value)}>{value}</button>)}
        </div>
      </section>
      <section>
        <div className="d-section-head"><div><h2>Find your kind of day.</h2><p>Good places, not just the famous ones.</p></div></div>
        <div className="d-cats">{categories.map(item => <button key={item} onClick={() => setCategory(item)} className={`d-chip ${category === item ? "active" : ""}`}>{item}</button>)}</div>
        <div className="d-radius"><span className="d-radius-label">Widen the circle</span><input aria-label="Search radius" type="range" min="2" max="30" value={radius} onChange={e => setRadius(Number(e.target.value))}/><strong>{radius} km</strong></div>
      </section>
      <button className="d-feature" onClick={() => notify("A slow morning by the water sounds right.")}>
        <img className="d-feature-image" src="/__mockup/images/kochi-fishing-nets.jpg" alt="Chinese fishing nets at the Fort Kochi waterfront"/>
        <span className="d-feature-tag">A local favourite</span>
        <div className="d-feature-content"><span className="d-kicker">Fort Kochi · slow morning</span><h2>Watch the city wake at the water’s edge.</h2><p>Chinese fishing nets · about 20 min away</p></div>
        <span className="d-feature-arrow"><ArrowRight size={16}/></span>
      </button>
      <section>
        <div className="d-section-head"><div><h2>{category === "All" ? "Nearby, worth the detour" : `${category} around you`}</h2><p>{scope === "Nearby" ? "Handpicked within your circle" : "A few good corners across Kerala"}</p></div><span className="d-kicker">03 spots</span></div>
        <div className="d-card-list">{picks.slice(0, 2).map((place, index) => <a className="d-place-card" href="/__mockup/preview/discover/Destination" key={place.name}>
          <img className="d-place-img" src={place.image} alt={place.name}/>
          <div className="d-place-copy"><div className="d-place-top"><h3>{place.name}</h3><span className="d-rate"><Star size={11} fill="currentColor"/>{place.rating}</span></div>
            <p>{place.kind}</p><div className="d-card-meta"><MapPin size={10}/>{place.distance}<span>·</span><span className={`d-status ${index ? "community" : ""}`}>{index ? null : <ShieldCheck size={9}/>} {place.type}</span></div>
          </div>
        </a>)}</div>
      </section>
      <section className="d-event">
        <div className="d-event-date"><b>??</b><span>Sample</span></div>
        <div><h3>Evening stories by the harbour</h3><p><CalendarDays size={10} style={{verticalAlign:"-2px"}}/> An illustrative event · Fort Kochi</p><div className="d-note">Date intentionally not specified</div></div>
      </section>
      <button className="d-surprise" onClick={() => { setSurprise(surprise + 1); notify(`Try this next: ${featured.name}`); }}><Sparkles size={16}/> Surprise me with something nearby</button>
      <nav className="d-bottom">
        <a className="active" href="/__mockup/preview/discover/Discovery"><Home/><span>Discover</span></a>
        <a href="/__mockup/preview/discover/Destination"><Compass/><span>Places</span></a>
        <a href="/__mockup/preview/discover/Moderation"><Leaf/><span>Community</span></a>
        <a href="#" onClick={e => {e.preventDefault();notify("Your saved places will live here.");}}><Bookmark/><span>Saved</span></a>
      </nav>
    </div>
    {toast && <div className="d-toast" role="status">{toast}</div>}
  </main>;
}
