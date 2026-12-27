import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowUpRight, Bell, Bookmark, BookOpen, BriefcaseBusiness, Compass, Film, Flag, Gamepad2, Home, LayoutGrid, LogOut, MessageCircle, Plus, Search, Settings2, Shield, Sparkles, Users, UserRoundX, Zap, X } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

type Section = "Home" | "Discover" | "Marketplace" | "Communities" | "Workspace" | "Apps";
type Profile = { display_name: string; username: string | null; avatar_url: string | null; bio: string; account_type: "member" | "creator" | "business" };
type ServiceCardData={id:string;name:string;category:string;person:string;detail:string;price:string;initials:string;tone:string;ownerId?:string};
type EnquiryItem={id:string;listing_id:string;sender_id:string;provider_id:string;message:string;status:"open"|"in_progress"|"closed";created_at:string;listingTitle:string;otherParty:string;direction:"received"|"sent"};
type NotificationItem={id:string;notification_type:"new_enquiry"|"enquiry_status"|"community_post";title:string;body:string;target_type:"enquiry"|"community";target_id:string;read_at:string|null;created_at:string};
type BlockedMember={id:string;display_name:string;username:string|null};
const nav = [{label:"Home",icon:Home},{label:"Discover",icon:Compass},{label:"Marketplace",icon:BriefcaseBusiness},{label:"Communities",icon:Users},{label:"Workspace",icon:Settings2},{label:"Apps",icon:LayoutGrid}] as const;
const services: Omit<ServiceCardData,"id">[]=[{name:"Brand identity design",category:"Design",person:"Amina K.",detail:"Visual identity systems for growing teams.",price:"From UGX 180k",initials:"AK",tone:"lavender"},{name:"Web development",category:"Development",person:"Daniel M.",detail:"Fast, responsive websites and web apps.",price:"From UGX 350k",initials:"DM",tone:"blue"},{name:"Video editing",category:"Creative",person:"Nia Studio",detail:"Short-form edits, reels and product stories.",price:"From UGX 90k",initials:"NS",tone:"orange"}];
const groups=[{name:"Builders & Founders",members:"2.4k members",tag:"Entrepreneurship",color:"violet"},{name:"Design Circle",members:"1.8k members",tag:"Creative",color:"cyan"},{name:"Code Together",members:"3.1k members",tag:"Technology",color:"lime"}];
const categories=["All","Design","Development","Creative","Business","Education","Marketing","Events","Other"];
type CommunityCardData={id:string;name:string;members:string;tag:string;color:string};
type CommunityPost={id:string;author_id:string;body:string;created_at:string;author:string};
type ModerationReport={id:string;target_type:string;target_id:string;reason:string;status:string;created_at:string};
const TERMS_VERSION="2026-12-25-v1";
const discoveryTopics=[{name:"Design & identity",category:"Design",description:"Visual systems, product design and creative direction.",icon:"✳",tone:"violet"},{name:"Build with code",category:"Development",description:"Web apps, software projects and practical engineering.",icon:"⌘",tone:"cyan"},{name:"Video & storytelling",category:"Creative",description:"Editing, motion, photography and digital storytelling.",icon:"◒",tone:"orange"},{name:"People & communities",category:"Community",description:"Meet people learning, building and sharing together.",icon:"◎",tone:"lime"}];

export default function App(){
 const [section,setSection]=useState<Section>("Home"),[query,setQuery]=useState(""),[activeCategory,setActiveCategory]=useState("All"),[saved,setSaved]=useState<string[]>([]),[notice,setNotice]=useState("");
 const [session,setSession]=useState<Session|null>(null),[profile,setProfile]=useState<Profile|null>(null),[profileOpen,setProfileOpen]=useState(false),[profileBusy,setProfileBusy]=useState(false),[profileLoading,setProfileLoading]=useState(false),[authOpen,setAuthOpen]=useState(false),[authMode,setAuthMode]=useState<"signin"|"signup">("signin");
 const [liveServices,setLiveServices]=useState<ServiceCardData[]>([]),[liveGroups,setLiveGroups]=useState<CommunityCardData[]>([]),[contentLoading,setContentLoading]=useState(false),[contentError,setContentError]=useState("");
 const [selectedService,setSelectedService]=useState<ServiceCardData|null>(null),[enquiryDraft,setEnquiryDraft]=useState(""),[enquiryBusy,setEnquiryBusy]=useState(false);
 const [enquiries,setEnquiries]=useState<EnquiryItem[]>([]),[enquiriesLoading,setEnquiriesLoading]=useState(false),[enquiriesError,setEnquiriesError]=useState("");
 const [notifications,setNotifications]=useState<NotificationItem[]>([]),[notificationOpen,setNotificationOpen]=useState(false),[notificationsLoading,setNotificationsLoading]=useState(false);
 const [listingOpen,setListingOpen]=useState(false),[listingTitle,setListingTitle]=useState(""),[listingCategory,setListingCategory]=useState(""),[listingDescription,setListingDescription]=useState(""),[listingPrice,setListingPrice]=useState(""),[listingBusy,setListingBusy]=useState(false);
 const [liveJoinedIds,setLiveJoinedIds]=useState<string[]>([]),[selectedCommunity,setSelectedCommunity]=useState<CommunityCardData|null>(null),[communityPosts,setCommunityPosts]=useState<CommunityPost[]>([]),[postDraft,setPostDraft]=useState(""),[postsLoading,setPostsLoading]=useState(false),[postBusy,setPostBusy]=useState(false);
 const [blockedIds,setBlockedIds]=useState<string[]>([]),[blockedMembers,setBlockedMembers]=useState<BlockedMember[]>([]),[termsAccepted,setTermsAccepted]=useState(false),[termsOpen,setTermsOpen]=useState(false),[safetyOpen,setSafetyOpen]=useState(false),[reportTarget,setReportTarget]=useState<{type:"post"|"community"|"profile";id:string}|null>(null),[reportReason,setReportReason]=useState(""),[reportBusy,setReportBusy]=useState(false),[isStaff,setIsStaff]=useState(false),[moderationReports,setModerationReports]=useState<ModerationReport[]>([]),[deletionBusy,setDeletionBusy]=useState(false);
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[confirmPassword,setConfirmPassword]=useState(""),[displayName,setDisplayName]=useState(""),[authBusy,setAuthBusy]=useState(false),[authError,setAuthError]=useState(""),[authMessage,setAuthMessage]=useState(""),[recoveryMode,setRecoveryMode]=useState(false);
 const [editName,setEditName]=useState(""),[editUsername,setEditUsername]=useState(""),[editBio,setEditBio]=useState(""),[editAccountType,setEditAccountType]=useState<Profile["account_type"]>("member"),[editAvatar,setEditAvatar]=useState("");
 const displayedServices=session?liveServices:services.map((s,i)=>({...s,id:"demo-"+i}));
 const displayedGroups=session?liveGroups:groups.map((g,i)=>({...g,id:"demo-"+i}));
 const filtered=useMemo(()=>displayedServices.filter(s=>(activeCategory==="All"||s.category===activeCategory)&&(s.name+s.category+s.person+s.detail).toLowerCase().includes(query.toLowerCase())),[displayedServices,query,activeCategory]);
 const notify=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(""),2500)};

 useEffect(()=>{
  const client=supabase;
  if(!client)return;
  let active=true;
  client.auth.getSession().then(({data,error})=>{if(active){if(error)setAuthError(error.message);setSession(data.session)}});
  const {data:{subscription}}=client.auth.onAuthStateChange((event,nextSession)=>{setSession(nextSession);if(!nextSession)setProfile(null);if(event==="PASSWORD_RECOVERY"){setRecoveryMode(true);setAuthOpen(true);setAuthError("");setAuthMessage("Choose a new password for your PULSE account.");}});
  return ()=>{active=false;subscription.unsubscribe()};
 },[]);
 useEffect(()=>{
  const client=supabase;
  if(!client||!session?.user){setBlockedIds([]);setBlockedMembers([]);setTermsAccepted(false);setIsStaff(false);setModerationReports([]);return;}
  let active=true;
  const loadSafety=async()=>{
   const [{data:blocks},{data:terms},{data:roles}]=await Promise.all([
    client.from("user_blocks").select("blocked_id").eq("blocker_id",session.user.id),
    client.from("terms_acceptances").select("terms_version").eq("user_id",session.user.id).eq("terms_version",TERMS_VERSION).maybeSingle(),
    client.from("user_roles").select("role").eq("user_id",session.user.id)
   ]);
   if(!active)return;
   setBlockedIds((blocks||[]).map((row:any)=>row.blocked_id));
   const blockedUserIds=(blocks||[]).map((row:any)=>row.blocked_id);
   const {data:blockedProfiles}=blockedUserIds.length?await client.from("profiles").select("id,display_name,username").in("id",blockedUserIds):{data:[]};
   if(!active)return;
   setBlockedMembers((blockedProfiles||[]) as BlockedMember[]);
   setTermsAccepted(Boolean(terms));
   const staff=Boolean(roles?.some((row:any)=>row.role==="admin"||row.role==="moderator"));
   setIsStaff(staff);
   if(staff){
    const {data}=await client.from("content_reports").select("id,target_type,target_id,reason,status,created_at").order("created_at",{ascending:false}).limit(50);
    if(active)setModerationReports((data||[]) as ModerationReport[]);
   }
  };
  void loadSafety();
  return ()=>{active=false};
 },[session?.user.id]);
 useEffect(()=>{
  const client=supabase;
  if(!client||!session?.user){setEnquiries([]);setEnquiriesError("");return;}
  let active=true;
  const loadEnquiries=async()=>{
   setEnquiriesLoading(true);setEnquiriesError("");
   try{
    const userId=session.user.id;
    const {data:rows,error}=await client.from("enquiries").select("id,listing_id,sender_id,provider_id,message,status,created_at").or("provider_id.eq."+userId+",sender_id.eq."+userId).order("created_at",{ascending:false}).limit(100);
    if(error)throw error;
    const listingIds=[...new Set((rows||[]).map(row=>row.listing_id))];
    const profileIds=[...new Set((rows||[]).map(row=>row.sender_id===userId?row.provider_id:row.sender_id))];
    const listingResult=listingIds.length?await client.from("service_listings").select("id,title").in("id",listingIds):{data:[],error:null};
    const peopleResult=profileIds.length?await client.from("profiles").select("id,display_name,username").in("id",profileIds):{data:[],error:null};
    if(listingResult.error)throw listingResult.error;if(peopleResult.error)throw peopleResult.error;
    const listingMap=new Map((listingResult.data||[]).map(item=>[item.id,item.title]));
    const personMap=new Map((peopleResult.data||[]).map(person=>[person.id,person.display_name||person.username||"PULSE member"]));
    if(!active)return;
    setEnquiries((rows||[]).map(row=>({id:row.id,listing_id:row.listing_id,sender_id:row.sender_id,provider_id:row.provider_id,message:row.message,status:row.status,created_at:row.created_at,listingTitle:listingMap.get(row.listing_id)||"Service listing",otherParty:personMap.get(row.sender_id===userId?row.provider_id:row.sender_id)||"PULSE member",direction:row.provider_id===userId?"received":"sent"})));
   }catch(error){if(active)setEnquiriesError(error instanceof Error?error.message:"Could not load enquiries.");}
   finally{if(active)setEnquiriesLoading(false);}
  };
  void loadEnquiries();
  return ()=>{active=false};
 },[session?.user.id,section]);
 useEffect(()=>{
  const client=supabase;
  if(!client||!session?.user){setLiveServices([]);setLiveGroups([]);setLiveJoinedIds([]);setContentError("");return;}
  let active=true;
  const loadDiscovery=async()=>{
   setContentLoading(true);setContentError("");
   try{
    const [{data:listings,error:listError},{data:communities,error:communityError},{data:categoriesData,error:categoryError},{data:counts,error:countError},{data:myMemberships,error:membershipError}]=await Promise.all([
     client.from("service_listings").select("id,owner_id,category_id,title,description,price_label").eq("status","approved").order("created_at",{ascending:false}).limit(12),
     client.from("communities").select("id,owner_id,name,description,topic").eq("status","approved").order("created_at",{ascending:false}).limit(8),
     client.from("service_categories").select("id,name"),
     client.rpc("get_community_member_counts"),
     client.from("community_memberships").select("community_id").eq("user_id",session.user.id)
    ]);
    if(listError)throw listError;if(communityError)throw communityError;if(categoryError)throw categoryError;if(countError)throw countError;if(membershipError)throw membershipError;
    const ownerIds=[...new Set([...(listings||[]).map(x=>x.owner_id),...(communities||[]).map(x=>x.owner_id)])];
    const {data:owners,error:ownerError}=ownerIds.length?await client.from("profiles").select("id,display_name,username,avatar_url").in("id",ownerIds):{data:[],error:null};
    if(ownerError)throw ownerError;
    const ownerMap=new Map((owners||[]).map(x=>[x.id,x]));
    const categoryMap=new Map((categoriesData||[]).map(x=>[x.id,x.name]));
    const memberCountMap=new Map((counts||[]).map((x:any)=>[x.community_id,Number(x.member_count)]));
    if(!active)return;
    setLiveServices((listings||[]).map(item=>{
     const owner=ownerMap.get(item.owner_id);
     const category=categoryMap.get(item.category_id)||"Other";
     return {id:item.id,ownerId:item.owner_id,name:item.title,category,person:owner?.display_name||owner?.username||"PULSE member",detail:item.description,price:item.price_label||"Contact for details",initials:(owner?.display_name||"P").slice(0,2).toUpperCase(),tone:category==="Design"?"lavender":category==="Development"?"blue":category==="Creative"?"orange":"blue"};
    }));
    setLiveGroups((communities||[]).map(item=>({id:item.id,name:item.name,members:(memberCountMap.get(item.id)||0).toLocaleString()+" members",tag:item.topic||"Community",color:"violet"})));
    setLiveJoinedIds((myMemberships||[]).map((item:any)=>item.community_id));
   }catch(error){if(active)setContentError(error instanceof Error?error.message:"Could not load community content.");}
   finally{if(active)setContentLoading(false);}
  };
  void loadDiscovery();
  return ()=>{active=false};
 },[session?.user.id]);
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
   if(recoveryMode){
    if(password.length<8)throw new Error("Use at least 8 characters for your new password.");
    if(password!==confirmPassword)throw new Error("The passwords do not match.");
    const {error}=await supabase.auth.updateUser({password});if(error)throw error;
    setRecoveryMode(false);setAuthOpen(false);setPassword("");setConfirmPassword("");setAuthMessage("Your password has been updated. You can now sign in.");
   }else if(authMode==="signup"){
    const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin,data:{display_name:displayName.trim()||"New member"}}});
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
 const openAuth=(mode:"signin"|"signup"="signin")=>{setRecoveryMode(false);setAuthMode(mode);setAuthError("");setAuthMessage("");setPassword("");setConfirmPassword("");setAuthOpen(true)};

 const toggleCommunity=async(community:CommunityCardData)=>{
  if(!session){openAuth();return;}
  if(!supabase)return;
  const isJoined=liveJoinedIds.includes(community.id);
  const result=isJoined
   ?await supabase.from("community_memberships").delete().eq("community_id",community.id).eq("user_id",session.user.id)
   :await supabase.from("community_memberships").insert({community_id:community.id,user_id:session.user.id});
  if(result.error){notify(result.error.message);return;}
  setLiveJoinedIds(old=>isJoined?old.filter(id=>id!==community.id):[...old,community.id]);
  setLiveGroups(old=>old.map(item=>item.id===community.id?{...item,members:(Math.max(0,Number.parseInt(item.members,10)+(isJoined?-1:1))).toLocaleString()+" members"}:item));
 };
 const openCommunity=async(community:CommunityCardData)=>{
  setSelectedCommunity(community);setCommunityPosts([]);setPostDraft("");
  if(!session||!supabase){notify("Sign in and join this community to read its posts.");return;}
  setPostsLoading(true);
  const {data,error}=await supabase.from("community_posts").select("id,author_id,body,created_at").eq("community_id",community.id).order("created_at",{ascending:false}).limit(40);
  if(error){notify(error.message);setPostsLoading(false);return;}
  const visiblePosts=(data||[]).filter((post:any)=>!blockedIds.includes(post.author_id));
  const ids=[...new Set(visiblePosts.map((post:any)=>post.author_id))];
  const {data:authors}=ids.length?await supabase.from("profiles").select("id,display_name,username").in("id",ids):{data:[]};
  const authorMap=new Map((authors||[]).map((author:any)=>[author.id,author.display_name||author.username||"PULSE member"]));
  setCommunityPosts(visiblePosts.map((post:any)=>({...post,author:authorMap.get(post.author_id)||"PULSE member"})));
  setPostsLoading(false);
 };
 const acceptTerms=async()=>{
  if(!session||!supabase)return;
  const {error}=await supabase.from("terms_acceptances").upsert({user_id:session.user.id,terms_version:TERMS_VERSION},{onConflict:"user_id,terms_version"});
  if(error){notify(error.message);return;}
  setTermsAccepted(true);setTermsOpen(false);notify("Terms acceptance saved.");
 };
 const submitReport=async()=>{
  if(!session||!supabase||!reportTarget||reportReason.trim().length<5)return;
  setReportBusy(true);
  const {error}=await supabase.from("content_reports").insert({reporter_id:session.user.id,target_type:reportTarget.type,target_id:reportTarget.id,reason:reportReason.trim()});
  if(error)notify(error.message);else notify("Report submitted to the moderation team.");
  setReportBusy(false);setReportTarget(null);setReportReason("");
 };
 const blockUser=async(userId:string)=>{
  if(!session||!supabase||userId===session.user.id)return;
  if(blockedIds.includes(userId)){
   const {error}=await supabase.from("user_blocks").delete().eq("blocker_id",session.user.id).eq("blocked_id",userId);
   if(error){notify(error.message);return;}
   setBlockedIds(old=>old.filter(id=>id!==userId));setBlockedMembers(old=>old.filter(member=>member.id!==userId));notify("Member unblocked.");
  }else{
   const {error}=await supabase.from("user_blocks").insert({blocker_id:session.user.id,blocked_id:userId});
   if(error){notify(error.message);return;}
   setBlockedIds(old=>[...old,userId]);
   const {data:blockedProfile}=await supabase.from("profiles").select("id,display_name,username").eq("id",userId).maybeSingle();
   if(blockedProfile)setBlockedMembers(old=>[...old.filter(member=>member.id!==userId),blockedProfile as BlockedMember]);
   setCommunityPosts(old=>old.filter(post=>post.author_id!==userId));notify("Member blocked. Their posts are hidden from you.");
  }
 };
 const requestAccountDeletion=async()=>{
  if(!session||!supabase)return;
  if(!window.confirm("Submit an account deletion request? This sends a request to the PULSE team; it does not immediately delete your account."))return;
  setDeletionBusy(true);
  const {error}=await supabase.from("account_deletion_requests").insert({user_id:session.user.id,message:"Account deletion requested from the PULSE app."});
  if(error)notify(error.message);else notify("Deletion request submitted. The PULSE team must securely complete it.");
  setDeletionBusy(false);
 };
 const updateReportStatus=async(reportId:string,status:"reviewing"|"resolved"|"dismissed")=>{
  if(!supabase||!isStaff)return;
  const {error}=await supabase.from("content_reports").update({status}).eq("id",reportId);
  if(error)notify(error.message);else{setModerationReports(old=>old.map(item=>item.id===reportId?{...item,status}:item));notify("Moderation status updated.");}
 };
 const publishPost=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();
  if(!session||!supabase||!selectedCommunity||!postDraft.trim())return;
  if(!termsAccepted){setTermsOpen(true);notify("Please review and accept the community terms before posting.");return;}
  setPostBusy(true);
  const {error}=await supabase.from("community_posts").insert({community_id:selectedCommunity.id,author_id:session.user.id,body:postDraft.trim()});
  if(error)notify(error.message);
  else{setPostDraft("");await openCommunity(selectedCommunity);notify("Post published.");}
  setPostBusy(false);
 };

 const submitListing=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();
  if(!session||!supabase)return;
  setListingBusy(true);
  try{
   const {data:category,error:categoryError}=await supabase.from("service_categories").select("id").eq("name",listingCategory).maybeSingle();
   if(categoryError)throw categoryError;
   if(!category)throw new Error("That service category is not available yet. Choose another category.");
   const {error}=await supabase.from("service_listings").insert({owner_id:session.user.id,category_id:category.id,title:listingTitle.trim(),description:listingDescription.trim(),price_label:listingPrice.trim()||"Contact for details",status:"pending"});
   if(error)throw error;
   setListingOpen(false);setListingTitle("");setListingCategory("");setListingDescription("");setListingPrice("");notify("Your service was submitted for review. It will appear in the marketplace after approval.");
  }catch(error){notify(error instanceof Error?error.message:"Could not submit your service.");}
  finally{setListingBusy(false);}
 };
 const sendServiceEnquiry=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();
  if(!session||!supabase||!selectedService?.ownerId||!enquiryDraft.trim())return;
  if(selectedService.ownerId===session.user.id){notify("You cannot send an enquiry to your own listing.");return;}
  setEnquiryBusy(true);
  const {error}=await supabase.from("enquiries").insert({listing_id:selectedService.id,sender_id:session.user.id,provider_id:selectedService.ownerId,message:enquiryDraft.trim()});
  if(error)notify(error.message);else{setSelectedService(null);setEnquiryDraft("");notify("Enquiry sent. The provider can now respond through PULSE.");}
  setEnquiryBusy(false);
 };

   const updateEnquiryStatus=async(enquiryId:string,status:"in_progress"|"closed")=>{
   if(!supabase||!session?.user)return;
   const {error}=await supabase.from("enquiries").update({status}).eq("id",enquiryId).eq("provider_id",session.user.id);
   if(error){notify(error.message);return;}
   setEnquiries(old=>old.map(item=>item.id===enquiryId?{...item,status}:item));
   notify(status==="closed"?"Enquiry marked complete.":"Enquiry marked in progress.");
  };


 const unreadNotificationCount=notifications.filter(item=>!item.read_at).length;
 const loadNotifications=async()=>{
  if(!supabase||!session?.user){setNotifications([]);return;}
  setNotificationsLoading(true);
  const {data,error}=await supabase.from("notifications").select("id,notification_type,title,body,target_type,target_id,read_at,created_at").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(30);
  if(error){notify(error.message);setNotificationsLoading(false);return;}
  setNotifications((data||[]) as NotificationItem[]);
  setNotificationsLoading(false);
 };
 const toggleNotifications=async()=>{
  if(!session){openAuth();return;}
  setNotificationOpen(value=>!value);
  await loadNotifications();
 };
 const markNotificationRead=async(id:string)=>{
  if(!supabase)return;
  const {error}=await supabase.rpc("mark_notification_read",{p_notification_id:id});
  if(error){notify(error.message);return;}
  setNotifications(old=>old.map(item=>item.id===id?{...item,read_at:new Date().toISOString()}:item));
 };
 const markAllNotificationsRead=async()=>{
  if(!supabase)return;
  const {error}=await supabase.rpc("mark_all_notifications_read");
  if(error){notify(error.message);return;}
  const now=new Date().toISOString();
  setNotifications(old=>old.map(item=>({...item,read_at:item.read_at||now})));
 };
 const openNotification=async(item:NotificationItem)=>{
  if(!item.read_at)await markNotificationRead(item.id);
  setNotificationOpen(false);
  if(item.target_type==="enquiry"){setSection("Workspace");return;}
  setSection("Communities");
  const community=liveGroups.find(group=>group.id===item.target_id);
  if(community)void openCommunity(community);
 };
 useEffect(()=>{
  if(!session?.user){setNotifications([]);setNotificationOpen(false);return;}
  void loadNotifications();
 },[session?.user.id]);

const name=profile?.display_name||session?.user.email?.split("@")[0]||"Your profile";
 const initials=name.slice(0,1).toUpperCase();

 const groupCards=<div className="community-grid">{displayedGroups.map(g=>{const isJoined=session?liveJoinedIds.includes(g.id):false;return <article className="community-card" key={g.id}><button className="community-open" onClick={()=>session?void openCommunity(g):openAuth()}><div className={"community-symbol "+g.color}>{g.name[0]}</div><div className="community-details"><span>{g.tag}</span><h3>{g.name}</h3><small>{g.members}</small></div></button><button className={isJoined?"join-button joined":"join-button"} onClick={()=>session?void toggleCommunity(g):openAuth()}>{isJoined?"Joined":"Join"}</button></article>})}</div>;
 const serviceCards=<div className="service-grid">{filtered.map((s,i)=><article className="service-card" key={s.id}><div className={"service-art art-"+s.tone}><span className="art-number">0{i+1}</span><span className="art-symbol">{i===0?"✳":i===1?"⌘":"◒"}</span><button className={saved.includes(s.name)?"save-button saved":"save-button"} onClick={()=>setSaved(old=>old.includes(s.name)?old.filter(x=>x!==s.name):[...old,s.name])}><Bookmark size={16}/></button></div><div className="service-info"><span className="category">{s.category}</span><h3>{s.name}</h3><p>{s.detail}</p><div className="service-footer"><span className="provider"><span className="avatar avatar-provider">{s.initials}</span>{s.person}</span><b>{s.price}</b></div><button className="outline-button" onClick={()=>{if(!session){openAuth();return;}if(!s.ownerId){notify("This is a preview listing. Live enquiries are available on approved listings.");return;}setSelectedService(s);setEnquiryDraft("");}}>{session?"Contact provider":"Sign in to enquire"} <ArrowUpRight size={15}/></button></div></article>)}</div>;

 return <div className="app-shell">
 <aside className="sidebar"><a className="brand" href="#home" onClick={e=>{e.preventDefault();setSection("Home")}}><span className="brand-mark"><img src="/pulse-mark.svg" alt="" /></span><span>PULSE<span className="brand-dot">.</span><small>CONNECT · CREATE · DISCOVER</small></span></a><div className="workspace-label">YOUR SPACE</div><nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={section===item.label?"nav-item active":"nav-item"} onClick={()=>setSection(item.label)}><Icon size={18}/><span>{item.label}</span></button>})}</nav><div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Zap size={17}/></div><b>Make room to grow.</b><p>Tools for your next big move.</p><button onClick={()=>notify("Membership options are not active in this prototype.")}>Explore plans <ArrowUpRight size={14}/></button></div><button className="profile-mini" onClick={openProfile}><span className="avatar avatar-self">{initials}</span><span><b>{session?name:"Your profile"}</b><small>{session?"Account connected":"Sign in or create account"}</small></span><Settings2 size={16}/></button></div></aside>
 <main className="main-area"><header className="topbar"><div className="mobile-brand"><span className="brand-mark"><img src="/pulse-mark.svg" alt="" /></span> PULSE</div><div className="search-wrap"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search people, services and communities"/></div><div className="top-actions"><button className={"icon-button notification-trigger"+(notificationOpen?" active":"")} aria-label={unreadNotificationCount+" unread notifications"} aria-expanded={notificationOpen} onClick={()=>void toggleNotifications()}><Bell size={19}/>{unreadNotificationCount>0&&<span className="notification-count">{unreadNotificationCount>9?"9+":unreadNotificationCount}</span>}</button>{notificationOpen&&<div className="notifications-panel"><div className="notifications-heading"><div><b>Notifications</b><small>{unreadNotificationCount} unread</small></div>{unreadNotificationCount>0&&<button className="text-link" onClick={()=>void markAllNotificationsRead()}>Mark all read</button>}</div>{notificationsLoading?<div className="notification-empty">Loading notifications…</div>:notifications.length===0?<div className="notification-empty">You're all caught up. New enquiries and community activity will appear here.</div>:<div className="notification-list">{notifications.map(item=><button className={"notification-item"+(!item.read_at?" unread":"")} key={item.id} onClick={()=>void openNotification(item)}><span className="notification-dot"/><span className="notification-copy"><b>{item.title}</b><span>{item.body}</span><small>{new Date(item.created_at).toLocaleString()}</small></span></button>)}</div>}</div>}{session?<button className="account-chip" onClick={openProfile} title="Open profile settings">{profile?.avatar_url?<img className="avatar avatar-self account-avatar-image" src={profile.avatar_url} alt="" referrerPolicy="no-referrer"/>:<span className="avatar avatar-self">{initials}</span>}<span>{name}</span><Settings2 size={15}/></button>:<button className="sign-in-button" onClick={()=>openAuth()}>Sign in</button>}</div></header>
 <div className="content"><div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR WORLD, IN MOTION</div><h1>{section==="Home"?<>Build something<br/><em>that moves you.</em></>:section}</h1><p className="intro">{session?"Welcome back, "+name+".":section==="Home"?"Find your people, discover great work, and turn ideas into momentum.":"Explore "+section.toLowerCase()+" and find your next connection."}</p></div><button className="primary-button" onClick={()=>session?setListingOpen(true):openAuth("signup")}><Plus size={17}/> {session?"List a service":"Join PULSE"}</button></div>
 {section==="Home"&&<>{session&&<div className="content-status" role="status">{contentLoading?"Loading approved PULSE content…":contentError?<><span>{contentError}</span><button className="text-link" onClick={()=>window.location.reload()}>Try again</button></>:liveServices.length===0&&liveGroups.length===0?"No approved services or communities have been published yet.":"Showing approved community content."}</div>}<div className="hero-panel"><div className="hero-glow"/><div className="hero-copy"><span className="hero-kicker">THE PULSE COMMUNITY</span><h2>Good things happen<br/>when we <em>connect.</em></h2><p>A new space for people building, sharing and growing together.</p><button className="hero-button" onClick={()=>setSection("Discover")}>Explore your world <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orb orb-main">P</div><div className="orb orb-small orb-a">✳</div><div className="orb orb-small orb-b">↗</div><div className="orb orb-small orb-c">✦</div></div><div className="hero-index">01 <span/> 03</div></div><div className="section-heading"><div><span className="eyebrow">GOOD WORK, GOOD PEOPLE</span><h2>Made to move you forward</h2></div><button className="text-link" onClick={()=>setSection("Marketplace")}>Explore marketplace <ArrowUpRight size={15}/></button></div>{serviceCards}<div className="section-heading community-heading"><div><span className="eyebrow">FIND YOUR PEOPLE</span><h2>Communities with momentum</h2></div><button className="text-link" onClick={()=>setSection("Communities")}>View all <ArrowUpRight size={15}/></button></div>{groupCards}</>}
 {section==="Marketplace"&&<>{session&&<div className="content-status" role="status">{contentLoading?"Loading approved PULSE content…":contentError?<><span>{contentError}</span><button className="text-link" onClick={()=>window.location.reload()}>Try again</button></>:null}</div>}<div className="section-heading inner-heading"><div><span className="eyebrow">SKILLS MEET OPPORTUNITY</span><h2>Find the right people for the work.</h2><p className="section-description">{session?"Approved services from the PULSE community.":"Sign in to browse approved services and community listings."}</p></div></div><div className="filter-row" aria-label="Filter services by category">{categories.map(category=><button key={category} className={activeCategory===category?"filter-chip selected":"filter-chip"} onClick={()=>setActiveCategory(category)}>{category}</button>)}</div>{serviceCards}{filtered.length===0&&<div className="empty-state-card"><div className="empty-state-icon"><Search size={20}/></div><b>No matching services</b><p>Try another search or choose a different category.</p><button className="text-link" onClick={()=>{setQuery("");setActiveCategory("All")}}>Clear filters <ArrowUpRight size={14}/></button></div>}</>}
 {section==="Discover"&&<>{session&&<div className="content-status" role="status">{contentLoading?"Loading approved PULSE content…":contentError?<><span>{contentError}</span><button className="text-link" onClick={()=>window.location.reload()}>Try again</button></>:null}</div>}<div className="section-heading inner-heading"><div><span className="eyebrow"><Compass size={13}/> EXPAND YOUR CIRCLE</span><h2>Find your next direction.</h2><p className="section-description">Explore interests, discover services and find communities built around shared goals.</p></div></div><div className="discover-feature"><div><span className="feature-kicker">START EXPLORING</span><h3>Ideas move further<br/>when they <em>connect.</em></h3><p>Choose an interest to see relevant work and people across PULSE.</p></div><div className="feature-mark">P<span>+</span></div></div><div className="section-heading discover-subheading"><div><span className="eyebrow">BROWSE BY INTEREST</span><h2>What brings you here?</h2></div></div><div className="topic-grid">{discoveryTopics.map(topic=><button className={"topic-card topic-"+topic.tone} key={topic.category} onClick={()=>{setActiveCategory(topic.category==="Community"?"All":topic.category);setSection(topic.category==="Community"?"Communities":"Marketplace")}}><span className="topic-icon">{topic.icon}</span><span className="topic-category">{topic.category}</span><b>{topic.name}</b><small>{topic.description}</small><span className="topic-action">Explore <ArrowUpRight size={14}/></span></button>)}</div><div className="section-heading discover-subheading"><div><span className="eyebrow">COMMUNITY PICKS</span><h2>Find your people</h2></div><button className="text-link" onClick={()=>setSection("Communities")}>All communities <ArrowUpRight size={15}/></button></div>{groupCards}<div className="discover-bottom-cta"><div><b>Have a skill to share?</b><p>Explore the marketplace and see what people are creating.</p></div><button className="primary-button" onClick={()=>{setActiveCategory("All");setSection("Marketplace")}}>Browse services <ArrowUpRight size={15}/></button></div></>}
 {section==="Communities"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">SHARED INTERESTS, REAL PROGRESS</span><h2>Find your corner of PULSE.</h2><p className="section-description">Join a community to meet members and take part in conversations.</p></div></div>{session&&<div className="content-status" role="status">{contentLoading?"Loading communities…":contentError?contentError:"Memberships and posts are connected to your account."}</div>}{selectedCommunity?<section className="community-detail"><button className="text-link" onClick={()=>setSelectedCommunity(null)}>← All communities</button><div className="community-detail-head"><div><span className="eyebrow">{selectedCommunity.tag}</span><h2>{selectedCommunity.name}</h2><p>{selectedCommunity.members}</p><button className="text-link" onClick={()=>setReportTarget({type:"community",id:selectedCommunity.id})}><Flag size={14}/> Report community</button></div><button className={liveJoinedIds.includes(selectedCommunity.id)?"join-button joined":"join-button"} onClick={async()=>{const wasJoined=liveJoinedIds.includes(selectedCommunity.id);await toggleCommunity(selectedCommunity);if(!wasJoined)await openCommunity(selectedCommunity)}}>{liveJoinedIds.includes(selectedCommunity.id)?"Leave":"Join community"}</button></div>{liveJoinedIds.includes(selectedCommunity.id)?<><form className="post-composer" onSubmit={publishPost}><label htmlFor="community-post">Start a conversation</label><textarea id="community-post" rows={3} maxLength={3000} value={postDraft} onChange={e=>setPostDraft(e.target.value)} placeholder="Share an update, idea or question with the community…"/><button className="primary-button" disabled={postBusy||!postDraft.trim()}>{postBusy?"Publishing…":"Publish post"}</button></form><div className="section-heading"><div><span className="eyebrow">COMMUNITY FEED</span><h2>Recent conversations</h2></div></div>{postsLoading?<div className="empty-state-card">Loading posts…</div>:communityPosts.length===0?<div className="empty-state-card"><b>No posts yet</b><p>Start the first conversation in this community.</p></div>:<div className="community-post-list">{communityPosts.map(post=><article className="community-post" key={post.id}><div className="post-meta"><b>{post.author}</b><time>{new Date(post.created_at).toLocaleString()}</time></div><p>{post.body}</p>{post.author_id!==session?.user.id&&<div className="safety-actions"><button className="text-link" onClick={()=>setReportTarget({type:"post",id:post.id})}><Flag size={14}/> Report post</button><button className="text-link" onClick={()=>void blockUser(post.author_id)}><UserRoundX size={14}/> {blockedIds.includes(post.author_id)?"Unblock member":"Block member"}</button><button className="text-link" onClick={()=>setReportTarget({type:"profile",id:post.author_id})}>Report member</button></div>}</article>)}</div>}</>:<div className="empty-state-card"><b>Join to participate</b><p>Community posts are available to members. Join this community to read and publish posts.</p><button className="primary-button" onClick={()=>void toggleCommunity(selectedCommunity)}>Join community</button></div>}</section>:groupCards}</>}
 {section==="Apps"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">THE KIMULI TECHNOLOGIES ECOSYSTEM</span><h2>More ways to learn, play and create.</h2></div></div><div className="apps-grid"><article className="app-directory-card"><div className="directory-icon"><BookOpen size={25}/></div><span className="category">LEARNING</span><h3>Master Mind</h3><p>Study notes, explanations, interactive quizzes and learning progress.</p><span className="app-status">In development</span></article><article className="app-directory-card"><div className="directory-icon"><Gamepad2 size={25}/></div><span className="category">GAMING</span><h3>INTERSTELLAR</h3><p>A story-driven science-fiction game with space exploration and missions.</p><span className="app-status">In development</span></article><article className="app-directory-card"><div className="directory-icon"><LayoutGrid size={25}/></div><span className="category">COMMUNITY</span><h3>PULSE</h3><p>Discover people, services and communities in one place.</p><span className="app-status current">You are here</span></article></div><div className="ecosystem-note"><b>More from KIMULI Technologies</b><p>Explore other KIMULI applications and company information. Official downloads will be added when their release pages are available.</p></div></>}{section==="Workspace"&&<><div className="section-heading inner-heading"><div><span className="eyebrow">YOUR WORK, IN ONE PLACE</span><h2>A clearer view of what you\'re building.</h2><p className="section-description">Manage service requests and keep track of conversations on PULSE.</p></div></div><div className="workspace-grid"><div className="workspace-tile"><BriefcaseBusiness/><h3>Your storefront</h3><p>Present your services and make it easier for people to find your work.</p><button className="text-link" onClick={()=>setListingOpen(true)}>List a service <ArrowUpRight size={14}/></button></div><div className="workspace-tile"><MessageCircle/><h3>Enquiries</h3><p>{enquiries.filter(item=>item.direction==="received"&&item.status!=="closed").length} open requests awaiting your attention.</p></div><div className="workspace-tile"><Film/><h3>Creator corner</h3><p>Share your creative work and build an audience around it.</p></div></div><section className="inbox-panel"><div className="section-heading"><div><span className="eyebrow">CUSTOMER CONNECTIONS</span><h2>Enquiry inbox</h2><p className="section-description">Requests sent to you and messages you have sent to providers.</p></div><button className="text-link" onClick={()=>setSection("Marketplace")}>Browse services <ArrowUpRight size={14}/></button></div>{enquiriesLoading?<div className="empty-state-card">Loading your enquiries…</div>:enquiriesError?<div className="empty-state-card"><p>{enquiriesError}</p><button className="text-link" onClick={()=>setSection("Workspace")}>Try again</button></div>:enquiries.length===0?<div className="empty-state-card"><b>Your inbox is ready</b><p>When someone contacts one of your approved services, their request will appear here. Your sent enquiries will also be listed.</p></div>:<div className="enquiry-list">{enquiries.map(item=><article className="enquiry-card" key={item.id}><div className="enquiry-card-head"><div><span className="eyebrow">{item.direction==="received"?"RECEIVED REQUEST":"SENT REQUEST"}</span><h3>{item.listingTitle}</h3><p>{item.direction==="received"?"From ":"To "}{item.otherParty}</p></div><span className={"enquiry-status status-"+item.status}>{item.status.replace("_"," ")}</span></div><p className="enquiry-message">{item.message}</p><div className="enquiry-card-foot"><time>{new Date(item.created_at).toLocaleString()}</time>{item.direction==="received"&&item.status!=="closed"&&<div className="moderation-actions"><button className="text-link" onClick={()=>void updateEnquiryStatus(item.id,"in_progress")}>Mark in progress</button><button className="text-link" onClick={()=>void updateEnquiryStatus(item.id,"closed")}>Close request</button></div>}</div></article>)}</div>}</section></>}<footer><span>© 2026 PULSE</span><span>An independent product by KIMULI Technologies.</span><span>Connect · Create · Discover</span></footer></div></main>
 <nav className="mobile-nav">{nav.map(item=>{const Icon=item.icon;return <button key={item.label} className={section===item.label?"mobile-active":""} onClick={()=>setSection(item.label)}><Icon size={19}/><small>{item.label}</small></button>})}</nav>
 {authOpen&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setAuthOpen(false)}}><section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title"><button className="auth-close" aria-label="Close" onClick={()=>setAuthOpen(false)}><X size={19}/></button><span className="auth-mark">P</span><div className="eyebrow">WELCOME TO PULSE</div><h2 id="auth-title">{recoveryMode?"Choose a new password":authMode==="signin"?"Sign in to your space":"Create your account"}</h2><p className="auth-subtitle">{recoveryMode?"Set a new password to secure your PULSE account.":authMode==="signin"?"Pick up where you left off.":"Join the community and start building."}</p>
 {!isSupabaseConfigured?<div className="auth-alert">Supabase is not configured in this app build. Add the project URL and publishable key to your local <code>.env.local</code>, then rebuild.</div>:null}
 <form onSubmit={submitAuth}>{!recoveryMode&&<label>Email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>}{!recoveryMode&&authMode==="signup"&&<label>Display name<input autoComplete="name" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Your name" maxLength={60}/></label>}<label>{recoveryMode?"New password":"Password"}<input type="password" autoComplete={recoveryMode||authMode==="signup"?"new-password":"current-password"} required minLength={recoveryMode?8:6} value={password} onChange={e=>setPassword(e.target.value)} placeholder={recoveryMode?"At least 8 characters":"At least 6 characters"}/></label>{recoveryMode&&<label>Confirm new password<input type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter the new password again"/></label>}{authError&&<p className="auth-error" role="alert">{authError}</p>}{authMessage&&<p className="auth-success" role="status">{authMessage}</p>}{!recoveryMode&&authMode==="signin"&&<button type="button" className="auth-secondary" onClick={resetPassword} disabled={authBusy}>Forgot password?</button>}<button className="auth-submit" disabled={authBusy||!isSupabaseConfigured}>{authBusy?"Please wait…":recoveryMode?"Save new password":authMode==="signin"?"Sign in":"Create account"}</button></form>
 {!recoveryMode&&authMode==="signin"&&<><div className="auth-divider"><span>OR</span></div><button type="button" className="google-auth-button" onClick={signInWithGoogle} disabled={authBusy||!isSupabaseConfigured}><span className="google-g">G</span> Continue with Google</button></>}
 {!recoveryMode&&<p className="auth-switch">{authMode==="signin"?"New to PULSE?":"Already have an account?"} <button onClick={()=>{setAuthMode(authMode==="signin"?"signup":"signin");setAuthError("");setAuthMessage("")}}>{authMode==="signin"?"Create an account":"Sign in"}</button></p>}
 <p className="auth-switch">{authMode==="signin"?"New to PULSE?":"Already have an account?"} <button onClick={()=>{setAuthMode(authMode==="signin"?"signup":"signin");setAuthError("");setAuthMessage("")}}>{authMode==="signin"?"Create an account":"Sign in"}</button></p></section></div>}
 {listingOpen&&session&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setListingOpen(false)}}><section className="auth-dialog profile-dialog" role="dialog" aria-modal="true" aria-labelledby="listing-title"><button className="auth-close" aria-label="Close" onClick={()=>setListingOpen(false)}><X size={19}/></button><span className="auth-mark"><BriefcaseBusiness size={20}/></span><div className="eyebrow">PULSE MARKETPLACE</div><h2 id="listing-title">List your service</h2><p className="auth-subtitle">Describe what you offer. New listings are reviewed before they become public.</p><form onSubmit={submitListing}><label>Service title<input required minLength={5} maxLength={100} value={listingTitle} onChange={e=>setListingTitle(e.target.value)} placeholder="e.g. Website design for small businesses"/></label><label>Category<select required value={listingCategory} onChange={e=>setListingCategory(e.target.value)}><option value="">Choose a category</option>{categories.filter(x=>x!=="All").map(x=><option key={x} value={x}>{x}</option>)}</select></label><label>Description<textarea required minLength={20} maxLength={3000} rows={4} value={listingDescription} onChange={e=>setListingDescription(e.target.value)} placeholder="Explain what you provide, who it helps and what customers can expect…"/></label><label>Price or starting price<input maxLength={80} value={listingPrice} onChange={e=>setListingPrice(e.target.value)} placeholder="e.g. From UGX 100,000 or Contact for details"/></label><small className="field-hint">Do not include private contact details. Customers can contact you through PULSE.</small><button className="auth-submit" disabled={listingBusy||listingTitle.trim().length<5||listingDescription.trim().length<20||!listingCategory}>{listingBusy?"Submitting…":"Submit for review"}</button></form></section></div>}
 {selectedService&&session&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedService(null)}}><section className="auth-dialog profile-dialog" role="dialog" aria-modal="true" aria-labelledby="enquiry-title"><button className="auth-close" aria-label="Close" onClick={()=>setSelectedService(null)}><X size={19}/></button><span className="auth-mark"><MessageCircle size={20}/></span><div className="eyebrow">MARKETPLACE ENQUIRY</div><h2 id="enquiry-title">Contact {selectedService.person}</h2><p className="auth-subtitle"><b>{selectedService.name}</b><br/>{selectedService.detail}<br/>{selectedService.price}</p><form onSubmit={sendServiceEnquiry}><label>Your message<textarea required minLength={10} maxLength={2000} rows={5} value={enquiryDraft} onChange={e=>setEnquiryDraft(e.target.value)} placeholder="Describe what you need, your goals and any useful project details…"/></label><small className="field-hint">10–2,000 characters. Your message will be shared with this service provider.</small><button className="auth-submit" disabled={enquiryBusy||enquiryDraft.trim().length<10}>{enquiryBusy?"Sending…":"Send enquiry"}</button></form></section></div>}
 {profileOpen&&session&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false)}}><section className="auth-dialog profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title"><button className="auth-close" aria-label="Close" onClick={()=>setProfileOpen(false)}><X size={19}/></button><span className="auth-mark">P</span><div className="eyebrow">YOUR PULSE ACCOUNT</div><h2 id="profile-title">Profile settings</h2><p className="auth-subtitle">{session.user.email}</p>{profileLoading&&<p className="auth-subtitle">Loading your profile…</p>}<form onSubmit={saveProfile}><label>Display name<input required maxLength={60} value={editName} onChange={e=>setEditName(e.target.value)} placeholder="Your name"/></label><label>Username<input maxLength={24} pattern="[A-Za-z0-9_]{3,24}" value={editUsername} onChange={e=>setEditUsername(e.target.value)} placeholder="your_username"/><small className="field-hint">3–24 letters, numbers or underscores.</small></label><label>About you<textarea maxLength={500} rows={3} value={editBio} onChange={e=>setEditBio(e.target.value)} placeholder="A short introduction"/></label><label>Avatar image URL<input type="url" value={editAvatar} onChange={e=>setEditAvatar(e.target.value)} placeholder="https://…"/></label><label>Account type<select value={editAccountType} onChange={e=>setEditAccountType(e.target.value as Profile["account_type"])}><option value="member">Member</option><option value="creator">Creator</option><option value="business">Business</option></select></label>{authError&&<p className="auth-error" role="alert">{authError}</p>}<button className="auth-submit" disabled={profileBusy||profileLoading}>{profileBusy?"Saving…":"Save profile"}</button></form><button className="profile-signout" onClick={()=>setSafetyOpen(true)}><Shield size={15}/> Trust, privacy & account controls</button><button className="profile-signout" onClick={signOut}><LogOut size={15}/> Sign out</button></section></div>}
 {safetyOpen&&session&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setSafetyOpen(false)}}><section className="auth-dialog profile-dialog" role="dialog" aria-modal="true" aria-labelledby="safety-title"><button className="auth-close" aria-label="Close" onClick={()=>setSafetyOpen(false)}><X size={19}/></button><span className="auth-mark"><Shield size={20}/></span><div className="eyebrow">PULSE ACCOUNT CONTROLS</div><h2 id="safety-title">Trust & privacy</h2><p className="auth-subtitle">Review community rules, manage blocked members and control your account.</p><div className="policy-draft"><b>Community rules — working draft</b><p>Be respectful. Do not harass, threaten, impersonate, share private information, or post unlawful or harmful material. Report concerns so moderators can review them.</p><small>Owner/legal review is required before public launch.</small></div><div className="policy-draft"><b>Privacy notice — not final</b><p>PULSE uses account and profile information to provide sign-in, profiles, community membership, posts and moderation. The final notice must be checked against deployed services, analytics and third-party SDKs.</p><small>This is not the final Google Play privacy policy.</small></div><div className="blocked-members-panel"><b>Blocked members ({blockedIds.length})</b>{blockedMembers.length===0?<p className="field-hint">No blocked members.</p>:blockedMembers.map(member=><div className="blocked-member-row" key={member.id}><span><b>{member.display_name||member.username||"PULSE member"}</b>{member.username&&<small>@{member.username}</small>}</span><button className="text-link" onClick={()=>void blockUser(member.id)}>Unblock</button></div>)}</div><button className="profile-signout" onClick={()=>{setSafetyOpen(false);setTermsOpen(true)}}>Review community terms</button><button className="profile-signout" disabled={deletionBusy} onClick={requestAccountDeletion}><UserRoundX size={15}/> {deletionBusy?"Submitting…":"Request account deletion"}</button><button className="profile-signout" onClick={()=>setSafetyOpen(false)}>Close</button></section></div>}
 {termsOpen&&session&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setTermsOpen(false)}}><section className="auth-dialog profile-dialog" role="dialog" aria-modal="true" aria-labelledby="terms-title"><button className="auth-close" aria-label="Close" onClick={()=>setTermsOpen(false)}><X size={19}/></button><span className="auth-mark">P</span><div className="eyebrow">PULSE COMMUNITY</div><h2 id="terms-title">Community terms</h2><p className="auth-subtitle">Before posting, agree to follow these community rules.</p><ul className="terms-list"><li>Be respectful and do not harass, threaten or bully others.</li><li>Do not impersonate people or share someone else's private information.</li><li>Do not post unlawful, deceptive or harmful material.</li><li>Use Report for content or behaviour that needs moderator review.</li><li>Moderators may review reports and remove content that breaks these rules.</li></ul><p className="field-hint">Working version {TERMS_VERSION}. Final Terms of Use require owner/legal review.</p><button className="auth-submit" onClick={acceptTerms}>I agree and continue</button><button className="profile-signout" onClick={()=>setTermsOpen(false)}>Cancel</button></section></div>}
 {reportTarget&&<div className="auth-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setReportTarget(null)}}><section className="auth-dialog profile-dialog" role="dialog" aria-modal="true" aria-labelledby="report-title"><button className="auth-close" aria-label="Close" onClick={()=>setReportTarget(null)}><X size={19}/></button><span className="auth-mark"><Flag size={20}/></span><div className="eyebrow">HELP KEEP PULSE SAFE</div><h2 id="report-title">Report {reportTarget.type}</h2><p className="auth-subtitle">Reports are visible to the moderation team. Describe the concern clearly.</p><form onSubmit={e=>{e.preventDefault();void submitReport()}}><label>Reason<textarea required minLength={5} maxLength={1000} rows={4} value={reportReason} onChange={e=>setReportReason(e.target.value)} placeholder="Explain what needs moderator attention…"/></label><button className="auth-submit" disabled={reportBusy||reportReason.trim().length<5}>{reportBusy?"Sending…":"Submit report"}</button></form></section></div>}
 {isStaff&&section==="Workspace"&&<section className="moderation-panel"><div className="section-heading"><div><span className="eyebrow">STAFF TOOLS</span><h2>Moderation queue</h2></div></div>{moderationReports.length===0?<p className="field-hint">No reports are waiting for review.</p>:moderationReports.map(report=><article className="moderation-row" key={report.id}><div><b>{report.target_type} report</b><p>{report.reason}</p><small>{new Date(report.created_at).toLocaleString()} · {report.status}</small></div><div className="moderation-actions"><button className="text-link" onClick={()=>void updateReportStatus(report.id,"reviewing")}>Review</button><button className="text-link" onClick={()=>void updateReportStatus(report.id,"resolved")}>Resolve</button><button className="text-link" onClick={()=>void updateReportStatus(report.id,"dismissed")}>Dismiss</button></div></article>)}</section>}
 {notice&&<div className="toast">{notice}</div>}</div>
}
