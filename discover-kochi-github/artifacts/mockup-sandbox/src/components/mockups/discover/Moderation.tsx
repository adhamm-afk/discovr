import "./_group.css";
import { useState } from "react";
import { ArrowLeft, Check, EyeOff, Flag, ShieldCheck, Clock3 } from "lucide-react";

type QueueItem = { title: string; place: string; description: string; who: string; initials: string; image: string };
const submissions: QueueItem[] = [
  { title:"A lunch counter worth finding", place:"Mattancherry · Food", description:"A tiny family-run spot serving fish curry on banana leaf. Best before the lunch rush.", who:"Mira P.", initials:"MP", image:"/__mockup/images/kerala-meal.jpg" },
  { title:"The lane behind the old post office", place:"Fort Kochi · History", description:"A quieter path with beautiful old balconies and a small neighbourhood shrine.", who:"Dev R.", initials:"DR", image:"/__mockup/images/fort-kochi-street.jpg" },
];
const reports: QueueItem[] = [
  { title:"Waterfront walk access note", place:"Fort Kochi · Nature", description:"A visitor says this route is temporarily difficult to access. Please check the details before changing the listing.", who:"Reported by Nisha", initials:"N", image:"/__mockup/images/kochi-fishing-nets.jpg" },
];

export function Moderation() {
  const [tab, setTab] = useState<"Submissions"|"Reports">("Submissions");
  const [items, setItems] = useState(submissions);
  const [toast, setToast] = useState("");
  const notify = (message:string) => {setToast(message);window.setTimeout(()=>setToast(""),2400);};
  const choose = (title:string, action:string) => { setItems(current=>current.filter(item=>item.title!==title));notify(`${action} · sample action only`); };
  const list = tab === "Submissions" ? items : reports;
  return <main className="discover-ui">
    <div className="d-shell">
      <header className="d-topline"><a className="d-icon-btn" href="/__mockup/preview/discover/Discovery" aria-label="Back"><ArrowLeft size={17}/></a><div className="d-brand" style={{fontSize:23}}>discov<em>er.</em></div><span className="d-status"><ShieldCheck size={10}/> Steward</span></header>
      <section className="d-mod-intro"><span className="d-kicker">Community desk · Kochi</span><h1>Keep the good<br/>things findable.</h1><p>Thoughtful local additions, checked by people who know the place.</p></section>
      <div className="d-section-head"><div><h2>Review queue</h2><p>Small actions, a better map.</p></div><span className="d-kicker">Demo view</span></div>
      <div className="d-mod-tabs">
        <button className={tab==="Submissions"?"active":""} onClick={()=>setTab("Submissions")}>Submissions <span className="d-count">{items.length}</span></button>
        <button className={tab==="Reports"?"active":""} onClick={()=>setTab("Reports")}>Reports <span className="d-count">{reports.length}</span></button>
      </div>
      {list.length ? list.map(item=><article className="d-queue-card" key={item.title}>
        <div className="d-queue-photo" style={{backgroundImage:`url('${item.image}')`}}><span className="d-photo-label">{tab==="Reports"?"Needs a look":"New local tip"}</span></div>
        <h3>{item.title}</h3><p>{item.place}<br/>{item.description}</p>
        <div className="d-submitter"><span className="d-initial">{item.initials}</span><span>Shared by <b>{item.who}</b> · sample</span><span style={{marginLeft:"auto"}}><Clock3 size={10} style={{verticalAlign:"-2px"}}/> Today</span></div>
        <div className="d-queue-actions">
          <button onClick={()=>choose(item.title,tab==="Reports"?"Marked for review":"Verified")}>{tab==="Reports"?"Review":"Verify"} <Check size={11} style={{verticalAlign:"-2px"}}/></button>
          <button onClick={()=>choose(item.title,"Hidden")}>Hide <EyeOff size={11} style={{verticalAlign:"-2px"}}/></button>
          <button onClick={()=>choose(item.title,"Flagged for follow-up")}>Flag <Flag size={11} style={{verticalAlign:"-2px"}}/></button>
        </div>
      </article>) : <div className="d-queue-card" style={{textAlign:"center",padding:"27px 15px"}}><ShieldCheck size={24} color="var(--leaf)"/><h3>All clear for now.</h3><p>Handled sample submissions disappear from this local demo queue.</p></div>}
      <aside className="d-demo-callout"><b>Sample controls only.</b> These actions change this screen’s local demo state. Nothing is saved, submitted, or connected to a live moderation system.</aside>
      <div className="d-mod-footer">Community care · one place at a time</div>
    </div>
    <nav className="d-bottom"><a href="/__mockup/preview/discover/Discovery"><ArrowLeft/><span>Discover</span></a><a href="/__mockup/preview/discover/Destination"><ShieldCheck/><span>Places</span></a><a className="active" href="/__mockup/preview/discover/Moderation"><Flag/><span>Review</span></a><a href="#" onClick={e=>{e.preventDefault();notify("Steward profile is sample UI only");}}><EyeOff/><span>Steward</span></a></nav>
    {toast&&<div className="d-toast" role="status">{toast}</div>}
  </main>;
}
