import "./_group.css";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Bookmark, Check, Clock3, MapPin, Play, Share2, Star, Ticket, ShieldCheck } from "lucide-react";

export function Destination() {
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState("");
  const notify = (text: string) => { setToast(text); window.setTimeout(() => setToast(""), 2200); };
  const act = (text: string) => { if (text === "Saved") setSaved(!saved); else notify(text); };
  return <main className="discover-ui">
    <div className="d-shell" style={{paddingTop:0}}>
      <section className="d-detail-hero">
        <div className="d-hero-nav">
          <button className="d-icon-btn" aria-label="Back to discovery" onClick={() => window.location.href="/__mockup/preview/discover/Discovery"}><ArrowLeft size={17}/></button>
          <button className="d-icon-btn" aria-label="Share destination" onClick={() => act("Share link copied for this sample")}><Share2 size={16}/></button>
        </div>
        <div className="d-detail-title"><span className="d-kicker" style={{color:"#e5edbc"}}>Fort Kochi · Kerala</span><h1>Old streets,<br/>open stories.</h1><p>A walk through the layered heart of the coast.</p></div>
      </section>
      <div className="d-detail-main">
        <div className="d-verify-row"><ShieldCheck size={15}/> Verified place <span className="d-status"><Check size={9}/> Local checked</span><small>Sample listing</small></div>
        <p className="d-summary">Portuguese balconies, spice-scented lanes, and a waterfront that still keeps its own time. Fort Kochi rewards the unhurried wander — take the long way between the old quarter and the sea.</p>
        <div className="d-actions">
          <button className="d-action primary" onClick={() => act("Directions are a sample only")}><MapPin size={14}/>Directions</button>
          <button className="d-action" onClick={() => act("Saved")}><Bookmark size={14} fill={saved ? "currentColor" : "none"}/>{saved ? "Saved" : "Save"}</button>
          <button className="d-action" onClick={() => act("Share link copied for this sample")}><Share2 size={14}/>Share</button>
        </div>
        <div className="d-info-grid">
          <div className="d-info"><span>Cost</span><b>Free to wander</b></div>
          <div className="d-info"><span>Hours</span><b>Open streets · all day</b></div>
          <div className="d-info"><span>Best time</span><b>Early morning</b></div>
          <div className="d-info"><span>Getting around</span><b>On foot · easy pace</b></div>
        </div>
        <section className="d-detail-section"><h2>Make a day of it</h2><div className="d-things">
          <div className="d-thing"><b>See the nets</b><span>Watch the waterfront crew work at first light.</span></div>
          <div className="d-thing"><b>Take the lanes</b><span>Look up: every doorway has another chapter.</span></div>
          <div className="d-thing"><b>Stop for lunch</b><span>Find a banana-leaf meal just off the main road.</span></div>
        </div></section>
        <section className="d-detail-section"><h2>Little films from here</h2><div className="d-reels">
          <button className="d-reel" onClick={() => notify("Preview clip · Chinese fishing nets")}><i><Play size={13} fill="currentColor"/></i><span>Morning at the nets · 0:18</span></button>
          <button className="d-reel" onClick={() => notify("Preview clip · a local lunch")}><i><Play size={13} fill="currentColor"/></i><span>Lunch, the local way · 0:24</span></button>
        </div><div className="d-note">Short-form previews · illustrative sample media</div></section>
        <section className="d-detail-section"><div className="d-section-head" style={{marginTop:0}}><div><h2>Visitors’ notes</h2><p><Star size={11} fill="currentColor" style={{color:"var(--coral)"}}/> 4.8 · sample rating from 248 reviews</p></div><button className="d-kicker" onClick={() => notify("All reviews shown are sample content")}>See all</button></div>
          <article className="d-review"><div className="d-review-head"><span className="d-initial">AM</span><div><b>Ananya M.</b><small>Local note · sample</small></div><span className="d-rate" style={{marginLeft:"auto"}}><Star size={10} fill="currentColor"/>5.0</span></div><p>“Go before the heat sets in. The best part was leaving my map in my pocket and following the smell of cardamom.”</p></article>
        </section>
        <div className="d-mod-footer"><Ticket size={10} style={{verticalAlign:"-2px"}}/> Sample experience · Fort Kochi, Kerala</div>
      </div>
    </div>
    <nav className="d-bottom"><a href="/__mockup/preview/discover/Discovery"><ArrowLeft/><span>Discover</span></a><a className="active" href="/__mockup/preview/discover/Destination"><MapPin/><span>Experience</span></a><a href="/__mockup/preview/discover/Moderation"><ShieldCheck/><span>Community</span></a><a href="#" onClick={e=>{e.preventDefault();notify("Local share preview only");}}><ArrowUpRight/><span>Share</span></a></nav>
    {toast && <div className="d-toast" role="status">{toast}</div>}
  </main>;
}
