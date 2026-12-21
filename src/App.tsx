import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, Bell, Bookmark, BriefcaseBusiness, Compass, Film, Home, LogOut, MessageCircle, Plus, Search, Settings2, Sparkles, Users, Zap, X } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

type Section = "Home" | "Discover" | "Marketplace" | "Communities" | "Workspace";
type Profile = { display_name: string; username: string | null; avatar_url: string | null; account_type: string };
const nav = [{label:"Home",icon:Home},{label:"Discover",icon:Compass},{label:"Marketplace",icon:BriefcaseBusiness},{label:"Communities",icon:Users},{label:"Workspace",icon:Settings2}] as const;
const services=[{name:"Brand identity design",category:"Design",person:"Amina K.",detail:"Visual identity systems for growing teams.",price:"From UGX 180k",initials:"AK",tone:"lavender"},{name:"Web development",category:"Development",person:"Daniel M.",detail:"Fast, responsive websites and web apps.",price:"From UGX 350k",initials:"DM",tone:"blue"},{name:"Video editing",category:"Creative",person:"Nia Studio",detail:"Short-form edits, reels and product stories.",price:"From UGX 90k",initials:"NS",tone:"orange"}];
const groups=[{name:"Builders & Founders",members:"2.4k members",tag:"Entrepreneurship",color:"violet"},{name:"Design Circle",members:"1.8k members",tag:"Creative",color:"cyan"},{name:"Code Together",members:"3.1k members",tag:"Technology",color:"lime"}];

export default function App(){
 const [section,setSection]=useState<Section>("Home"),[query,setQuery]=useState(""),[joined,setJoined]=useState<string[]>([]),[saved,setSaved]=useState<string[]>([]),[notice,setNotice]=useState("");
 const [session,setSession]=useState<Session|null>(null),[profile,setProfile]=useState<Profile|null>(null),[authOpen,setAuthOpen]=useState(false),[authMode,setAuthMode]=useState<"signin"|"signup">("signin");
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[displayName,setDisplayName]=useState(""),[authBusy,setAuthBusy]=useState(false),[authError,setAuthError]=useState(""),[authMessage,setAuthMessage]=useState("");
 const filtered=useMemo(()=>services.filter(s=>(s.name+s.category+s.person).toLowerCase().includes(query.toLowerCase())),[query]);
 const notify=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(""),2500)};

 useEffect(()=>{
  if(!supabase)return;
  let active=true;
  supabase.auth.getSession().then(({data,error})=>{if(active){if(error)setAuthError(error.message);setSession(data.session)}});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>{setSession(nextSession);if(!nextSession)setProfile(null)});
  return ()=>{active=false;subscription.unsubscribe()};
 },[]);
 useEffect(()=>{
  if(!supabase||!session?.user)return;
  let active=true;
  supabase.from("profiles").select("display_name,username,avatar_url,account_type").eq("id",session.user.id).maybeSingle()
   .then(({data,error})=>{if(!active)return;if(error)setAuthError("Signed in, but profile could not be loaded: "+error.message);else setProfile(data as Profile|null)});
  return ()=>{active=false};
 },[session?.user.id]);

 const submitAuth=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();if(!supabase){setAuthError("Supabase is not configured in this build.");return}
  setAuthBusy(true);setAuthError("");setAuthMessage("");
  try{
   if(authMode==="signup"){
    const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{display_name:displayName.trim()||"New member"}}});
    if(error)throw error;
    if(data.session){setAuthOpen(false);setAuthMessage("Account created and signed in.");}
    else setAuthMessage("Account created. Check your email for the confirmation link, then sign in.");
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;
    setAuthOpen(false);setPassword("");
   }
  }catch(err){setAuthError(err instanceof Error?err.message:"Authentication failed. Please try again.")}
  finally{setAuthBusy(false)}
 };
 const signOut=async()=>{if(!supabase)return;const {error}=await supabase.auth.signOut();if(error)notify(error.message);else notify("Signed out.")};
 const openAuth=(mode:"signin"|"signup"="signin")=>{setAuthMode(mode);setAuthError("");setAuthMessage("");setAuthOpen(true)};
 const name=profile?.display_name||session?.user.email?.split("@")[0]||"Your profile";
 const initials=name.slice(0,1).toUpperCase();

 const groupCards=<div className="community-grid">{groups.map(g=><article className="community-card" key={g.name}><div className={"community-symbol "+g.color}>{g.name[0]}</div><div className="community-details"><span>{g.tag}</span><h3>{g.name}</h3><small>{g.members}</small></div><button className={joined.includes(g.name)?"join-button joined":"join-button"} onClick={()=>setJoined(old=>old.includes(g.name)?old.filter(x=>x!==g.name):[...old,g.name])}>{joined.includes(g.name)?"Joined":"Join"}</button></article>)}</div>;
 const serviceCards=<div className="service-grid">{filtered.map((s,i)=><article className="service-card" key={s.name}><div className={"service-art art-"+s.tone}><span className="art-number">0{i+1}</span><span className="art-symbol">{i===0?"✳":i===1?"⌘":"◒"}</span><button className={saved.includes(s.name)?"save-button saved":"save-button"} onClick={()=>setSaved(old=>old.includes(s.name)?old.filter(x=>x!==s.name):[...old,s.name])}><Bookmark size={16}/></button></div><div className="service-info"><span className="category">{s.category}</span><h3>{s.name}</h3><p>{s.detail}</p><div className="service-footer"><span className="provider"><span className="avatar avatar-provider">{s.initials}</span>{s.person}</span><b>{s.price}</b></div><button className="outline-button" onClick={()=>notify(session?"Service enquiries will be enabled after marketplace services are connected.":"Sign in to continue with service enquiries.")}>{session?"View service":"Sign in to enquire"} <ArrowUpRight size={15}/></button></div></article>)}</div>;

 return <div className="app-shell">
 <aside className="sidebar"><a className="brand" href="#home" onClick={e=>{e.preventDefault();setSection("Home")}}><span className="brand-mark">P</span><span>PLASMA<span className="brand-dot">.</span><small>CONNECT · CREATE · GROW</small></span></a><div className="workspace-label">YOUR SPACE</div><nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={section===item.label?"nav-item active":"nav-item"} onClick={()=>setSection(item.label)}><Icon size={18}/><span>{item.label}</span></button>})}</nav><div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Zap size={17}/></div><b>Make room to grow.</b><p>Tools for your next big move.</p><button onClick={()=>notify("Membership options are not active in this prototype.")}>Explore plans <ArrowUpRight size={14}/></button></div><button className="profile-mini" onClick={()=>session?notify("Signed in as "+name):openAuth()}><span className="avatar avatar-self">{initials}</span><span><b>{session?name:"Your profile"}</b><small>{session?"Account connected":"Sign in or create account"}</small></span><Settings2 size={16}/></button></div></aside>
 <main className="main-area"><header className="topbar"><div className="mobile-brand"><span className="brand-mark">P</span> PLASMA</div><div className="search-wrap"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search people, services and communities"/></div><div className="top-actions"><button className="icon-button" aria-label="Notifications" onClick={()=>notify("You're all caught up.")}><Bell size={19}/></button>{session?<button className="account-chip" onClick={signOut} title="Sign out"><span className="avatar avatar-self">{initials}</span><span>{name}</span><LogOut size={15}/></button>:<button className="sign-in-button" onClick={()=>openAuth()}>Sign in</button>}</div></header>
 <div className="content"><div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR WORLD, IN MOTION</div><h1>{section==="Home"?<>Build something<br/><em>that moves you.</em></>:section}</h1><p className="intro">{session?"Welcome back, "+name+".":section==="Home"?"Find your people, discover great work, and turn ideas into momentum.":"Explore "+section.toLowerCase()+" and find your next connection."}</p></div><button className="primary-button" onClick={()=>session?notify("Creation tools are coming in the next build."):openAuth("signup")}><Plus size={17}/> {session?"Create something":"Join PLASMA"}</button></div>
 {section==="Home"&&<><div className="hero-panel"><div className="hero-glow"/><div className="hero-copy"><span className="hero-kicker">THE PLASMA COMMUNITY</span><h2>Good things happen<br/>when we <em>connect.</em></h2><p>A new space for people building, sharing and growing together.</p><button className="hero-button" onClick={()=>setSection("Discover")}>Explore your world <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orb orb-main">P</div><div className="orb orb-small orb-a">✳</div><div className="orb orb-small orb-b">↗</div><div className="orb orb-small orb-c">✦</div></div><div className="hero-index">01 <span/> 03</div></div><div className="section-heading"><div><span className="eyebrow">GOOD WORK, GOOD PEOPLE</span><h2>Made to move you forward</h2></div><button className="text-link" onClick={()=>setSection("Marketplace")}>Explore marketplace <ArrowUpRight size={15}/></button></div>{serviceCards}<div className="section-heading community-heading"><div><span className="eyebrow">FIND YOUR PEOPLE</span><h2>Communities with momentum</h2></div><button className="text-link" onClick={()=>setSection("Communities")}>View all <ArrowUpRight size={15}/></button></div>{groupCards}</>}
 {section==="Marketplace"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">SKILLS MEET OPPORTUNITY</span><h2>Find the right people for the work.</h2></div></div>{serviceCards}{filtered.length===0&&<p className="empty-state">No services match that search.</p>}</>}
 {section==="Discover"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">EXPAND YOUR CIRCLE</span><h2>People and ideas worth finding.</h2></div></div><div className="discover-panel"><div className="discover-icon"><Compass size={27}/></div><h3>Your next connection starts here.</h3><p>Search for creators, independent professionals and businesses using the search bar above.</p><button className="primary-button" onClick={()=>setSection("Marketplace")}>Explore services <ArrowUpRight size={16}/></button></div></>}
 {section==="Communities"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">SHARED INTERESTS, REAL PROGRESS</span><h2>Find your corner of PLASMA.</h2></div></div>{groupCards}</>}
 {section==="Workspace"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">YOUR WORK, IN ONE PLACE</span><h2>A clearer view of what you're building.</h2></div></div><div className="workspace-grid"><div className="workspace-tile"><BriefcaseBusiness/><h3>Your storefront</h3><p>Present your services and make it easier for people to find your work.</p></div><div className="workspace-tile"><MessageCircle/><h3>Enquiries</h3><p>Keep customer conversations and project requests organised.</p></div><div className="workspace-tile"><Film/><h3>Creator corner</h3><p>Share your creative work and build an audience around it.</p></div></div></>}
 <footer><span>© 2026 PLASMA</span><span>Built for people with ideas.</span><span>Connect · Create · Grow</span></footer></div></main>
 <nav className="mobile-nav">{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={section===item.label?"mobile-active":""} onClick={()=>setSection(item.label)}><Icon size={19}/><small>{item.label}</small></button>})}</nav>
 {authOpen&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setAuthOpen(false)}}><section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title"><button className="auth-close" aria-label="Close" onClick={()=>setAuthOpen(false)}><X size={19}/></button><span className="auth-mark">P</span><div className="eyebrow">WELCOME TO PLASMA</div><h2 id="auth-title">{authMode==="signin"?"Sign in to your space":"Create your account"}</h2><p className="auth-subtitle">{authMode==="signin"?"Pick up where you left off.":"Join the community and start building."}</p>
 {!isSupabaseConfigured?<div className="auth-alert">Supabase is not configured in this app build. Add the project URL and publishable key to your local <code>.env.local</code>, then rebuild.</div>:null}
 <form onSubmit={submitAuth}>{authMode==="signup"&&<label>Display name<input autoComplete="name" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Your name" maxLength={60}/></label>}<label>Email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" autoComplete={authMode==="signin"?"current-password":"new-password"} required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>{authError&&<p className="auth-error" role="alert">{authError}</p>}{authMessage&&<p className="auth-success" role="status">{authMessage}</p>}<button className="auth-submit" disabled={authBusy||!isSupabaseConfigured}>{authBusy?"Please wait…":authMode==="signin"?"Sign in":"Create account"}</button></form>
 <p className="auth-switch">{authMode==="signin"?"New to PLASMA?":"Already have an account?"} <button onClick={()=>{setAuthMode(authMode==="signin"?"signup":"signin");setAuthError("");setAuthMessage("")}}>{authMode==="signin"?"Create an account":"Sign in"}</button></p></section></div>}
 {notice&&<div className="toast">{notice}</div>}</div>
}
