import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, Bell, Bookmark, BookOpen, BriefcaseBusiness, Compass, Film, Gamepad2, Home, LayoutGrid, LogOut, MessageCircle, Plus, Search, Settings2, Sparkles, Users, Zap, X } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

type Section = "Home" | "Discover" | "Marketplace" | "Communities" | "Workspace" | "Apps";
type Profile = { display_name: string; username: string | null; avatar_url: string | null; bio: string; account_type: "member" | "creator" | "business" };
const nav = [{label:"Home",icon:Home},{label:"Discover",icon:Compass},{label:"Marketplace",icon:BriefcaseBusiness},{label:"Communities",icon:Users},{label:"Workspace",icon:Settings2},{label:"Apps",icon:LayoutGrid}] as const;
const services=[{name:"Brand identity design",category:"Design",person:"Amina K.",detail:"Visual identity systems for growing teams.",price:"From UGX 180k",initials:"AK",tone:"lavender"},{name:"Web development",category:"Development",person:"Daniel M.",detail:"Fast, responsive websites and web apps.",price:"From UGX 350k",initials:"DM",tone:"blue"},{name:"Video editing",category:"Creative",person:"Nia Studio",detail:"Short-form edits, reels and product stories.",price:"From UGX 90k",initials:"NS",tone:"orange"}];
const groups=[{name:"Builders & Founders",members:"2.4k members",tag:"Entrepreneurship",color:"violet"},{name:"Design Circle",members:"1.8k members",tag:"Creative",color:"cyan"},{name:"Code Together",members:"3.1k members",tag:"Technology",color:"lime"}];

export default function App(){
 const [section,setSection]=useState<Section>("Home"),[query,setQuery]=useState(""),[joined,setJoined]=useState<string[]>([]),[saved,setSaved]=useState<string[]>([]),[notice,setNotice]=useState("");
 const [session,setSession]=useState<Session|null>(null),[profile,setProfile]=useState<Profile|null>(null),[profileOpen,setProfileOpen]=useState(false),[profileBusy,setProfileBusy]=useState(false),[profileLoading,setProfileLoading]=useState(false),[authOpen,setAuthOpen]=useState(false),[authMode,setAuthMode]=useState<"signin"|"signup">("signin");
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[displayName,setDisplayName]=useState(""),[authBusy,setAuthBusy]=useState(false),[authError,setAuthError]=useState(""),[authMessage,setAuthMessage]=useState("");
 const [editName,setEditName]=useState(""),[editUsername,setEditUsername]=useState(""),[editBio,setEditBio]=useState(""),[editAccountType,setEditAccountType]=useState<Profile["account_type"]>("member"),[editAvatar,setEditAvatar]=useState("");
 const filtered=useMemo(()=>services.filter(s=>(s.name+s.category+s.person).toLowerCase().includes(query.toLowerCase())),[query]);
 const notify=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(""),2500)};

 useEffect(()=>{
  const client=supabase;
  if(!client)return;
  let active=true;
  client.auth.getSession().then(({data,error})=>{if(active){if(error)setAuthError(error.message);setSession(data.session)}});
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,nextSession)=>{setSession(nextSession);if(!nextSession)setProfile(null)});
  return ()=>{active=false;subscription.unsubscribe()};
 },[]);
 useEffect(()=>{
  const client=supabase;
  if(!client||!session?.user)return;
  let active=true;
  setProfileLoading(true);
  const loadProfile=async()=>{
   const {data,error}=await client.from("profiles").select("display_name,username,avatar_url,bio,account_type").eq("id",session.user.id).maybeSingle();
   if(!active)return;
   if(error){setAuthError("Your account is signed in, but profile data could not be loaded. "+error.message);setProfileLoading(false);return;}
   if(data){setProfile(data as Profile);setProfileLoading(false);return;}
   const fallbackName=String(session.user.user_metadata?.display_name||session.user.email?.split("@")[0]||"New member").slice(0,60);
   const {data:created,error:createError}=await client.from("profiles").upsert({id:session.user.id,display_name:fallbackName},{onConflict:"id"}).select("display_name,username,avatar_url,bio,account_type").single();
   if(!active)return;
   if(createError)setAuthError("Your account is active, but its profile could not be created. "+createError.message);
   else setProfile(created as Profile);
   setProfileLoading(false);
  };
  void loadProfile();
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
 const signOut=async()=>{if(!supabase)return;const {error}=await supabase.auth.signOut();if(error)notify(error.message);else{setProfileOpen(false);notify("Signed out.")}};
 const openProfile=()=>{if(!session){openAuth();return;}setEditName(profile?.display_name||name);setEditUsername(profile?.username||"");setEditBio(profile?.bio||"");setEditAccountType(profile?.account_type||"member");setEditAvatar(profile?.avatar_url||"");setProfileOpen(true)};
 const saveProfile=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();if(!supabase||!session?.user)return;
  setProfileBusy(true);setAuthError("");
  const username=editUsername.trim().replace(/^@/,"");
  const {data,error}=await supabase.from("profiles").upsert({id:session.user.id,display_name:editName.trim(),username:username||null,bio:editBio.trim(),avatar_url:editAvatar.trim()||null,account_type:editAccountType},{onConflict:"id"}).select("display_name,username,avatar_url,bio,account_type").single();
  if(error)setAuthError(error.message);
  else{setProfile(data as Profile);setProfileOpen(false);notify("Profile updated.");}
  setProfileBusy(false);
 };
 const resetPassword=async()=>{
  if(!supabase||!email.trim()){setAuthError("Enter your email address first, then request a password reset.");return;}
  setAuthBusy(true);setAuthError("");setAuthMessage("");
  const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin});
  if(error)setAuthError(error.message);else setAuthMessage("If an account exists for that email, a password reset link has been sent.");
  setAuthBusy(false);
 };
 const signInWithGoogle=async()=>{
  if(!supabase)return;
  setAuthBusy(true);setAuthError("");
  const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin}});
  if(error){setAuthError(error.message);setAuthBusy(false);}
 };
 const openAuth=(mode:"signin"|"signup"="signin")=>{setAuthMode(mode);setAuthError("");setAuthMessage("");setAuthOpen(true)};
 const name=profile?.display_name||session?.user.email?.split("@")[0]||"Your profile";
 const initials=name.slice(0,1).toUpperCase();

 const groupCards=<div className="community-grid">{groups.map(g=><article className="community-card" key={g.name}><div className={"community-symbol "+g.color}>{g.name[0]}</div><div className="community-details"><span>{g.tag}</span><h3>{g.name}</h3><small>{g.members}</small></div><button className={joined.includes(g.name)?"join-button joined":"join-button"} onClick={()=>setJoined(old=>old.includes(g.name)?old.filter(x=>x!==g.name):[...old,g.name])}>{joined.includes(g.name)?"Joined":"Join"}</button></article>)}</div>;
 const serviceCards=<div className="service-grid">{filtered.map((s,i)=><article className="service-card" key={s.name}><div className={"service-art art-"+s.tone}><span className="art-number">0{i+1}</span><span className="art-symbol">{i===0?"✳":i===1?"⌘":"◒"}</span><button className={saved.includes(s.name)?"save-button saved":"save-button"} onClick={()=>setSaved(old=>old.includes(s.name)?old.filter(x=>x!==s.name):[...old,s.name])}><Bookmark size={16}/></button></div><div className="service-info"><span className="category">{s.category}</span><h3>{s.name}</h3><p>{s.detail}</p><div className="service-footer"><span className="provider"><span className="avatar avatar-provider">{s.initials}</span>{s.person}</span><b>{s.price}</b></div><button className="outline-button" onClick={()=>notify(session?"Service enquiries will be enabled after marketplace services are connected.":"Sign in to continue with service enquiries.")}>{session?"View service":"Sign in to enquire"} <ArrowUpRight size={15}/></button></div></article>)}</div>;

 return <div className="app-shell">
 <aside className="sidebar"><a className="brand" href="#home" onClick={e=>{e.preventDefault();setSection("Home")}}><span className="brand-mark"><img src="/pulse-mark.svg" alt="" /></span><span>PULSE<span className="brand-dot">.</span><small>CONNECT · CREATE · DISCOVER</small></span></a><div className="workspace-label">YOUR SPACE</div><nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={section===item.label?"nav-item active":"nav-item"} onClick={()=>setSection(item.label)}><Icon size={18}/><span>{item.label}</span></button>})}</nav><div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Zap size={17}/></div><b>Make room to grow.</b><p>Tools for your next big move.</p><button onClick={()=>notify("Membership options are not active in this prototype.")}>Explore plans <ArrowUpRight size={14}/></button></div><button className="profile-mini" onClick={openProfile}><span className="avatar avatar-self">{initials}</span><span><b>{session?name:"Your profile"}</b><small>{session?"Account connected":"Sign in or create account"}</small></span><Settings2 size={16}/></button></div></aside>
 <main className="main-area"><header className="topbar"><div className="mobile-brand"><span className="brand-mark"><img src="/pulse-mark.svg" alt="" /></span> PULSE</div><div className="search-wrap"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search people, services and communities"/></div><div className="top-actions"><button className="icon-button" aria-label="Notifications" onClick={()=>notify("You're all caught up.")}><Bell size={19}/></button>{session?<button className="account-chip" onClick={openProfile} title="Open profile settings">{profile?.avatar_url?<img className="avatar avatar-self account-avatar-image" src={profile.avatar_url} alt="" referrerPolicy="no-referrer"/>:<span className="avatar avatar-self">{initials}</span>}<span>{name}</span><Settings2 size={15}/></button>:<button className="sign-in-button" onClick={()=>openAuth()}>Sign in</button>}</div></header>
 <div className="content"><div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR WORLD, IN MOTION</div><h1>{section==="Home"?<>Build something<br/><em>that moves you.</em></>:section}</h1><p className="intro">{session?"Welcome back, "+name+".":section==="Home"?"Find your people, discover great work, and turn ideas into momentum.":"Explore "+section.toLowerCase()+" and find your next connection."}</p></div><button className="primary-button" onClick={()=>session?notify("Creation tools are coming in the next build."):openAuth("signup")}><Plus size={17}/> {session?"Create something":"Join PULSE"}</button></div>
 {section==="Home"&&<><div className="hero-panel"><div className="hero-glow"/><div className="hero-copy"><span className="hero-kicker">THE PULSE COMMUNITY</span><h2>Good things happen<br/>when we <em>connect.</em></h2><p>A new space for people building, sharing and growing together.</p><button className="hero-button" onClick={()=>setSection("Discover")}>Explore your world <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orb orb-main">P</div><div className="orb orb-small orb-a">✳</div><div className="orb orb-small orb-b">↗</div><div className="orb orb-small orb-c">✦</div></div><div className="hero-index">01 <span/> 03</div></div><div className="section-heading"><div><span className="eyebrow">GOOD WORK, GOOD PEOPLE</span><h2>Made to move you forward</h2></div><button className="text-link" onClick={()=>setSection("Marketplace")}>Explore marketplace <ArrowUpRight size={15}/></button></div>{serviceCards}<div className="section-heading community-heading"><div><span className="eyebrow">FIND YOUR PEOPLE</span><h2>Communities with momentum</h2></div><button className="text-link" onClick={()=>setSection("Communities")}>View all <ArrowUpRight size={15}/></button></div>{groupCards}</>}
 {section==="Marketplace"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">SKILLS MEET OPPORTUNITY</span><h2>Find the right people for the work.</h2></div></div>{serviceCards}{filtered.length===0&&<p className="empty-state">No services match that search.</p>}</>}
 {section==="Discover"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">EXPAND YOUR CIRCLE</span><h2>People and ideas worth finding.</h2></div></div><div className="discover-panel"><div className="discover-icon"><Compass size={27}/></div><h3>Your next connection starts here.</h3><p>Search for creators, independent professionals and businesses using the search bar above.</p><button className="primary-button" onClick={()=>setSection("Marketplace")}>Explore services <ArrowUpRight size={16}/></button></div></>}
 {section==="Communities"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">SHARED INTERESTS, REAL PROGRESS</span><h2>Find your corner of PULSE.</h2></div></div>{groupCards}</>}
 {section==="Apps"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">THE KIMULI TECHNOLOGIES ECOSYSTEM</span><h2>More ways to learn, play and create.</h2></div></div><div className="apps-grid"><article className="app-directory-card"><div className="directory-icon"><BookOpen size={25}/></div><span className="category">LEARNING</span><h3>Master Mind</h3><p>Study notes, explanations, interactive quizzes and learning progress.</p><span className="app-status">In development</span></article><article className="app-directory-card"><div className="directory-icon"><Gamepad2 size={25}/></div><span className="category">GAMING</span><h3>INTERSTELLAR</h3><p>A story-driven science-fiction game with space exploration and missions.</p><span className="app-status">In development</span></article><article className="app-directory-card"><div className="directory-icon"><LayoutGrid size={25}/></div><span className="category">COMMUNITY</span><h3>PULSE</h3><p>Discover people, services and communities in one place.</p><span className="app-status current">You are here</span></article></div><div className="ecosystem-note"><b>More from KIMULI Technologies</b><p>Explore other KIMULI applications and company information. Official downloads will be added when their release pages are available.</p></div></>}{section==="Workspace"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">YOUR WORK, IN ONE PLACE</span><h2>A clearer view of what you're building.</h2></div></div><div className="workspace-grid"><div className="workspace-tile"><BriefcaseBusiness/><h3>Your storefront</h3><p>Present your services and make it easier for people to find your work.</p></div><div className="workspace-tile"><MessageCircle/><h3>Enquiries</h3><p>Keep customer conversations and project requests organised.</p></div><div className="workspace-tile"><Film/><h3>Creator corner</h3><p>Share your creative work and build an audience around it.</p></div></div></>}
 <footer><span>© 2026 KIMULI TECHNOLOGIES · PULSE</span><span>Built for people with ideas.</span><span>Connect · Create · Grow</span></footer></div></main>
 <nav className="mobile-nav">{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={section===item.label?"mobile-active":""} onClick={()=>setSection(item.label)}><Icon size={19}/><small>{item.label}</small></button>})}</nav>
 {authOpen&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setAuthOpen(false)}}><section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title"><button className="auth-close" aria-label="Close" onClick={()=>setAuthOpen(false)}><X size={19}/></button><span className="auth-mark">P</span><div className="eyebrow">WELCOME TO PULSE</div><h2 id="auth-title">{authMode==="signin"?"Sign in to your space":"Create your account"}</h2><p className="auth-subtitle">{authMode==="signin"?"Pick up where you left off.":"Join the community and start building."}</p>
 {!isSupabaseConfigured?<div className="auth-alert">Supabase is not configured in this app build. Add the project URL and publishable key to your local <code>.env.local</code>, then rebuild.</div>:null}
 <form onSubmit={submitAuth}>{authMode==="signup"&&<label>Display name<input autoComplete="name" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Your name" maxLength={60}/></label>}<label>Email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" autoComplete={authMode==="signin"?"current-password":"new-password"} required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>{authError&&<p className="auth-error" role="alert">{authError}</p>}{authMessage&&<p className="auth-success" role="status">{authMessage}</p>}{authMode==="signin"&&<button type="button" className="auth-secondary" onClick={resetPassword} disabled={authBusy}>Forgot password?</button>}<button className="auth-submit" disabled={authBusy||!isSupabaseConfigured}>{authBusy?"Please wait…":authMode==="signin"?"Sign in":"Create account"}</button></form>
 {authMode==="signin"&&<><div className="auth-divider"><span>OR</span></div><button type="button" className="google-auth-button" onClick={signInWithGoogle} disabled={authBusy||!isSupabaseConfigured}><span className="google-g">G</span> Continue with Google</button></>}
 <p className="auth-switch">{authMode==="signin"?"New to PULSE?":"Already have an account?"} <button onClick={()=>{setAuthMode(authMode==="signin"?"signup":"signin");setAuthError("");setAuthMessage("")}}>{authMode==="signin"?"Create an account":"Sign in"}</button></p></section></div>}
 {profileOpen&&session&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false)}}><section className="auth-dialog profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title"><button className="auth-close" aria-label="Close" onClick={()=>setProfileOpen(false)}><X size={19}/></button><span className="auth-mark">P</span><div className="eyebrow">YOUR PULSE ACCOUNT</div><h2 id="profile-title">Profile settings</h2><p className="auth-subtitle">{session.user.email}</p>{profileLoading&&<p className="auth-subtitle">Loading your profile…</p>}<form onSubmit={saveProfile}><label>Display name<input required maxLength={60} value={editName} onChange={e=>setEditName(e.target.value)} placeholder="Your name"/></label><label>Username<input maxLength={24} pattern="[A-Za-z0-9_]{3,24}" value={editUsername} onChange={e=>setEditUsername(e.target.value)} placeholder="your_username"/><small className="field-hint">3–24 letters, numbers or underscores.</small></label><label>About you<textarea maxLength={500} rows={3} value={editBio} onChange={e=>setEditBio(e.target.value)} placeholder="A short introduction"/></label><label>Avatar image URL<input type="url" value={editAvatar} onChange={e=>setEditAvatar(e.target.value)} placeholder="https://…"/></label><label>Account type<select value={editAccountType} onChange={e=>setEditAccountType(e.target.value as Profile["account_type"])}><option value="member">Member</option><option value="creator">Creator</option><option value="business">Business</option></select></label>{authError&&<p className="auth-error" role="alert">{authError}</p>}<button className="auth-submit" disabled={profileBusy||profileLoading}>{profileBusy?"Saving…":"Save profile"}</button></form><button className="profile-signout" onClick={signOut}><LogOut size={15}/> Sign out</button></section></div>}
 {notice&&<div className="toast">{notice}</div>}</div>
}
