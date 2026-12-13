import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  Activity, ArrowLeft, ArrowUpRight, BookOpen, Check, CheckCircle2, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, Code2, Flame, FolderPlus, GraduationCap,
  LayoutDashboard, ListFilter, Menu, Moon, MoreHorizontal, Play, Plus, Search, Settings2,
  Sparkles, Sun, Target, Trash2, Upload, X, Youtube, Download, ExternalLink,
} from 'lucide-react';
import type { AppData, Course, Video } from './types';
import { extractPlaylistId, fetchPlaylistVideos } from './youtube';

const STORAGE_KEY = 'learnspace.data.v1';
const DSA_PLAYLIST = 'PLbJhGqY-mq47k_WLUtzVjmarUm1EuXPj2';
const PALETTE = ['#8866dc','#e58bad','#e7a35e','#58a99b','#668fe0','#bd83d6'];
const seed: AppData = {
  courses: [{ id:'dsa-starter', title:'Data Structures & Algorithms', description:'DSA Patterns · Padho with Pratyush', playlistId:DSA_PLAYLIST, playlistUrl:`https://www.youtube.com/playlist?list=${DSA_PLAYLIST}`, videos:[], completed:[], color:PALETTE[0], createdAt:new Date().toISOString() }],
  activity:{}, theme:'light',
};
function readData(): AppData {
  try { const raw=localStorage.getItem(STORAGE_KEY); if(raw){const parsed=JSON.parse(raw) as AppData; if(Array.isArray(parsed.courses)) return {...seed,...parsed};} } catch { /* use fresh state */ }
  return seed;
}
function dayKey(date: Date) { const d=new Date(date); d.setHours(12,0,0,0); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function countCompleted(c: Course) { return c.completed.length; }
function progress(c: Course) { return c.videos.length ? Math.round(countCompleted(c)/c.videos.length*100) : 0; }
function streakStats(activity: AppData['activity']) {
  const days=Object.keys(activity).filter(k=>(activity[k]||[]).length>0).sort();
  let best=0,run=0,previous:Date|null=null;
  for(const key of days){const d=new Date(`${key}T12:00:00`);const gap=previous?Math.round((d.getTime()-previous.getTime())/86400000):0;run=gap===1?run+1:1;best=Math.max(best,run);previous=d;}
  let current=0; const today=dayKey(new Date()); const last=days.at(-1);
  if(last){const gap=Math.round((new Date(`${today}T12:00:00`).getTime()-new Date(`${last}T12:00:00`).getTime())/86400000);if(gap<=1){current=1;let cursor=new Date(`${last}T12:00:00`);while(true){cursor.setDate(cursor.getDate()-1);if(days.includes(dayKey(cursor)))current++;else break;}}}
  return {current,best};
}
function prettyDate(key:string) { return new Date(`${key}T12:00:00`).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}); }
function IconButton({children,onClick,label}:{children:ReactNode;onClick:()=>void;label:string}) { return <button className="icon-button" onClick={onClick} aria-label={label} title={label}>{children}</button>; }

export default function App() {
  const [data,setData]=useState<AppData>(readData);
  const [page,setPage]=useState<'overview'|'courses'|'tracker'|'settings'|'detail'>('overview');
  const [activeId,setActiveId]=useState(data.courses[0]?.id||'');
  const [selectedVideo,setSelectedVideo]=useState<string>('');
  const [filter,setFilter]=useState<'all'|'pending'|'completed'>('all');
  const [search,setSearch]=useState('');
  const [query,setQuery]=useState('');
  const [showAdd,setShowAdd]=useState(false);
  const [newTitle,setNewTitle]=useState('');
  const [newUrl,setNewUrl]=useState('');
  const [newDescription,setNewDescription]=useState('');
  const [importing,setImporting]=useState(false);
  const [importError,setImportError]=useState('');
  const [notice,setNotice]=useState('');
  const [selectedDay,setSelectedDay]=useState(dayKey(new Date()));
  const [mobileNav,setMobileNav]=useState(false);
  const fileInput=useRef<HTMLInputElement>(null);
  const activeCourse=data.courses.find(c=>c.id===activeId);
  const totalVideos=data.courses.reduce((n,c)=>n+c.videos.length,0);
  const totalDone=data.courses.reduce((n,c)=>n+c.completed.length,0);
  const streak=streakStats(data.activity);

  useEffect(()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));document.documentElement.dataset.theme=data.theme;},[data]);
  useEffect(()=>{if(notice){const t=window.setTimeout(()=>setNotice(''),3200);return()=>window.clearTimeout(t);}},[notice]);

  const goDetail=(id:string)=>{setActiveId(id);setSelectedVideo('');setSearch('');setFilter('all');setPage('detail');setMobileNav(false);};
  const navigate=(p:typeof page)=>{setPage(p);setMobileNav(false);};
  const updateCourse=(id:string,fn:(course:Course)=>Course)=>setData(d=>({...d,courses:d.courses.map(c=>c.id===id?fn(c):c)}));
  const toggleVideo=(course:Course,videoId:string)=>{
    const wasDone=course.completed.includes(videoId); const key=dayKey(new Date()); const tag=`${course.id}:${videoId}`;
    setData(d=>{const completed=wasDone?course.completed.filter(x=>x!==videoId):[...course.completed,videoId];const activity={...d.activity};const list=[...(activity[key]||[])];if(!wasDone&&!list.includes(tag))list.push(tag);if(wasDone){const filtered=list.filter(x=>x!==tag);if(filtered.length)activity[key]=filtered;else delete activity[key];}else activity[key]=list;return {...d,courses:d.courses.map(c=>c.id===course.id?{...c,completed}:c),activity};});
  };
  const refreshPlaylist=async(course:Course)=>{setImporting(true);setImportError('');try{const videos=await fetchPlaylistVideos(course.playlistId,import.meta.env.VITE_YOUTUBE_API_KEY||'');updateCourse(course.id,c=>({...c,videos}));setNotice(`Imported ${videos.length} videos successfully.`);}catch(e){setNotice(e instanceof Error?e.message:'Could not import this playlist.');}finally{setImporting(false);}};

  const addCourse=async()=>{
    const title=newTitle.trim(),url=newUrl.trim(); if(!title||!url){setImportError('Add a course name and a YouTube playlist URL.');return;}
    const playlistId=extractPlaylistId(url);if(!playlistId){setImportError('That does not look like a YouTube playlist URL. Make sure it contains a list= ID.');return;}
    setImporting(true);setImportError('');
    try{const videos=await fetchPlaylistVideos(playlistId,import.meta.env.VITE_YOUTUBE_API_KEY||'');const course:Course={id:crypto.randomUUID(),title,description:newDescription.trim()||'YouTube learning playlist',playlistId,playlistUrl:`https://www.youtube.com/playlist?list=${playlistId}`,videos,completed:[],color:PALETTE[data.courses.length%PALETTE.length],createdAt:new Date().toISOString()};setData(d=>({...d,courses:[...d.courses,course]}));setShowAdd(false);setNewTitle('');setNewUrl('');setNewDescription('');setNotice(`Imported ${videos.length} videos successfully.`);goDetail(course.id);}catch(e){setImportError(e instanceof Error?e.message:'Could not import this playlist.');}finally{setImporting(false);}
  };
  const deleteCourse=(id:string)=>{if(!confirm('Delete this course and its completion history?'))return;setData(d=>{const activity={...d.activity};for(const k of Object.keys(activity)){activity[k]=activity[k].filter(x=>!x.startsWith(`${id}:`));if(!activity[k].length)delete activity[k];}return {...d,courses:d.courses.filter(c=>c.id!==id),activity};});setPage('courses');setNotice('Course deleted.');};
  const exportData=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`learnspace-backup-${dayKey(new Date())}.json`;a.click();URL.revokeObjectURL(url);};
  const importBackup=(file?:File)=>{if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(String(reader.result)) as AppData;if(!Array.isArray(parsed.courses)||!parsed.activity)throw new Error();setData({...seed,...parsed});setNotice('Backup restored successfully.');}catch{setNotice('That backup file is not valid.');}};reader.readAsText(file);};
  const filteredVideos=useMemo(()=>{if(!activeCourse)return[];return activeCourse.videos.filter(v=>v.title.toLowerCase().includes(search.toLowerCase())&&(filter==='all'||(filter==='completed'?activeCourse.completed.includes(v.id):!activeCourse.completed.includes(v.id))));},[activeCourse,search,filter]);
  const playVideo=(video:Video)=>setSelectedVideo(video.id);

  const sidebar=<aside className={`sidebar ${mobileNav?'sidebar-open':''}`}>
    <div className="brand"><div className="brand-mark"><GraduationCap size={21}/></div><div><b>learnspace<span>.</span></b><small>YOUR LEARNING STUDIO</small></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X size={18}/></button></div>
    <div className="side-label">WORKSPACE</div>
    <button className={`side-link ${page==='overview'?'active':''}`} onClick={()=>navigate('overview')}><LayoutDashboard size={18}/>Overview</button>
    <button className={`side-link ${page==='courses'||page==='detail'?'active':''}`} onClick={()=>navigate('courses')}><BookOpen size={18}/>My courses <span className="side-count">{data.courses.length}</span></button>
    <button className={`side-link ${page==='tracker'?'active':''}`} onClick={()=>navigate('tracker')}><Activity size={18}/>Activity tracker</button>
    <div className="side-label side-label-spaced">YOUR LIBRARY</div>
    <div className="side-courses">{data.courses.slice(0,5).map(c=><button key={c.id} className={`library-link ${activeId===c.id&&page==='detail'?'selected':''}`} onClick={()=>goDetail(c.id)}><span className="course-dot" style={{background:c.color}}/><span>{c.title}</span></button>)}</div>
    <button className="add-sidebar" onClick={()=>setShowAdd(true)}><Plus size={16}/> Add a course</button>
    <div className="sidebar-bottom"><div className="sidebar-tip"><Sparkles size={16}/><b>Keep your momentum</b><p>One video a day is a great place to start.</p></div><button className={`side-link ${page==='settings'?'active':''}`} onClick={()=>navigate('settings')}><Settings2 size={18}/>Settings</button><div className="profile-row"><div className="avatar">L</div><div><b>My learning space</b><small>Personal workspace</small></div><MoreHorizontal size={17}/></div></div>
  </aside>;

  const courseCard=(c:Course)=><article className="course-card" key={c.id}>
    <div className="course-cover" style={{'--course-color':c.color} as CSSProperties & {'--course-color':string}}><div className="cover-top"><span className="cover-tag">LEARNING PATH</span><span className="cover-icon">{c.title.toLowerCase().includes('data')?'⌘':'✳'}</span></div><div className="cover-title">{c.title}</div><div className="cover-bottom"><span>{c.videos.length} lessons</span><span>{progress(c)}% complete</span></div></div>
    <div className="course-card-body"><p className="course-description">{c.description||'Your personal learning playlist'}</p><div className="progress-meta"><span>{countCompleted(c)} of {c.videos.length} videos completed</span><b>{progress(c)}%</b></div><div className="progress-track"><div style={{width:`${progress(c)}%`,background:`linear-gradient(90deg,${c.color},#d99acb)`}}/></div><div className="course-card-footer"><span className="muted-small"><Youtube size={14}/> YouTube playlist</span><button className="button button-dark button-small" onClick={()=>goDetail(c.id)}>Continue <ArrowUpRight size={14}/></button></div></div>
  </article>;

  // Render 26 complete Sunday-to-Saturday weeks, anchored to the current week.
  // This guarantees that TODAY is always included, including when today is Sunday.
  const heatDays=useMemo(()=>{
    const today=new Date(); today.setHours(12,0,0,0);
    const start=new Date(today); start.setDate(today.getDate()-today.getDay()-25*7);
    return Array.from({length:26*7},(_,i)=>{
      const d=new Date(start); d.setDate(start.getDate()+i);
      const key=dayKey(d);
      return {key,count:data.activity[key]?.length||0,date:d,isToday:key===dayKey(today),isFuture:d>today};
    });
  },[data.activity]);
  const heatMonthLabels=useMemo(()=>{
    const labels:{week:number;label:string}[]=[];
    for(let week=0;week<26;week++){
      const d=heatDays[week*7]?.date;
      if(d && (week===0 || d.getMonth()!==heatDays[(week-1)*7]?.date.getMonth()))
        labels.push({week:week+1,label:d.toLocaleDateString('en',{month:'short'})});
    }
    return labels;
  },[heatDays]);
  const heatmap=(compact=false)=><div className={`heatmap ${compact?'heatmap-compact':''}`}>
    <div className="heat-months">{heatMonthLabels.map(item=><span key={`${item.week}-${item.label}`} style={{gridColumnStart:item.week}}>{item.label}</span>)}</div>
    <div className="heat-grid">{heatDays.map(d=><button key={d.key} type="button" disabled={d.isFuture} className={`heat-cell level-${Math.min(d.count,4)} ${d.isToday?'heat-today':''} ${selectedDay===d.key&&!compact?'heat-selected':''}`} title={`${d.key}${d.isToday?' · Today':''}: ${d.count} completed ${d.count===1?'video':'videos'}${d.isFuture?' · Upcoming':''}`} onClick={()=>{setSelectedDay(d.key);if(compact)navigate('tracker');}} aria-label={`${d.key}${d.isToday?', today':''}: ${d.count} completed videos`}/>)}</div>
    <div className="heat-legend"><span>Less</span>{[0,1,2,3,4].map(n=><i key={n} className={`heat-cell level-${n}`}/>)}<span>More</span><span className="today-key"><i/> Today</span></div>
  </div>;

  return <div className="app-shell">
    {sidebar}{mobileNav&&<button className="mobile-backdrop" onClick={()=>setMobileNav(false)} aria-label="Close menu"/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <ChevronRight size={14}/><b>{page==='overview'?'Overview':page==='detail'?activeCourse?.title:page==='tracker'?'Activity tracker':page==='settings'?'Settings':'My courses'}</b></div></div><div className="topbar-actions"><div className="date-chip"><Clock3 size={15}/>{new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</div><button className="theme-toggle" onClick={()=>setData(d=>({...d,theme:d.theme==='light'?'dark':'light'}))} aria-label="Toggle theme">{data.theme==='light'?<Moon size={17}/>:<Sun size={17}/>}</button><div className="top-avatar">L</div></div></header>
      <div className="page-content">
        {page==='overview'&&<>
          <section className="welcome-banner"><div className="welcome-copy"><div className="eyebrow"><span/> YOUR PERSONAL LEARNING SPACE</div><h1>Make progress.<br/><span>At your own pace.</span></h1><p>A little learning every day adds up to something big.</p><button className="button button-white" onClick={()=>navigate('courses')}>Explore your courses <ArrowUpRight size={16}/></button></div><div className="banner-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-book"><BookOpen size={58}/><Sparkles className="art-spark" size={22}/></div><div className="art-pill">✦ Keep learning</div></div><div className="banner-glow"/></section>
          <div className="section-heading"><div><div className="eyebrow muted-eyebrow">YOUR WORKSPACE</div><h2>Pick up where you left off</h2><p>All your learning paths, in one place.</p></div><button className="button button-primary" onClick={()=>setShowAdd(true)}><Plus size={16}/> Add course</button></div>
          {data.courses.length?<div className="course-grid">{data.courses.slice(0,4).map(courseCard)}</div>:<EmptyCourses onAdd={()=>setShowAdd(true)}/>}
          <div className="overview-lower"><section className="surface activity-preview"><div className="section-title-row"><div><h3>Your consistency</h3><p>Every day you learn is a win.</p></div><button className="text-button" onClick={()=>navigate('tracker')}>Full tracker <ArrowUpRight size={14}/></button></div><div className="mini-stats"><div><span className="stat-icon purple"><Flame size={17}/></span><div><b>{streak.current} days</b><small>Current streak</small></div></div><div><span className="stat-icon pink"><CheckCircle2 size={17}/></span><div><b>{totalDone} videos</b><small>Completed overall</small></div></div></div>{heatmap(true)}</section>
            <section className="surface focus-card"><div className="focus-icon"><Target size={21}/></div><div className="eyebrow muted-eyebrow">A SMALL DAILY GOAL</div><h3>One video today.</h3><p>Build a routine that works for you. Complete a lesson and watch your streak grow.</p><div className="focus-progress"><div className="focus-progress-top"><span>Today's progress</span><b>{(data.activity[dayKey(new Date())]||[]).length} completed</b></div><div className="progress-track"><div style={{width:(data.activity[dayKey(new Date())]||[]).length?'100%':'0%'}}/></div></div><button className="text-button" onClick={()=>navigate('tracker')}>View daily activity <ArrowUpRight size={14}/></button></section></div>
        </>}
        {page==='courses'&&<><div className="page-intro"><div><div className="eyebrow muted-eyebrow">YOUR LIBRARY</div><h1>My courses<span className="heading-dot">.</span></h1><p>Organise every playlist into a learning path.</p></div><button className="button button-primary" onClick={()=>setShowAdd(true)}><Plus size={16}/> Add course</button></div>{data.courses.length?<div className="course-grid">{data.courses.map(courseCard)}</div>:<EmptyCourses onAdd={()=>setShowAdd(true)}/>}</>}
        {page==='detail'&&activeCourse&&<>
          <button className="back-link" onClick={()=>navigate('courses')}><ArrowLeft size={15}/> All courses</button>
          <section className="detail-hero" style={{'--course-color':activeCourse.color} as CSSProperties & {'--course-color':string}}><div className="detail-hero-top"><span className="cover-tag">YOUR LEARNING PATH</span><button className="detail-menu" onClick={()=>deleteCourse(activeCourse.id)} title="Delete course"><Trash2 size={16}/></button></div><h1>{activeCourse.title}</h1><p>{activeCourse.description}</p><div className="detail-progress-row"><div><b>{countCompleted(activeCourse)} <small>/ {activeCourse.videos.length}</small></b><span>lessons completed</span></div><div className="detail-percent">{progress(activeCourse)}%</div></div><div className="detail-track"><div style={{width:`${progress(activeCourse)}%`}}/></div><a className="playlist-link" href={activeCourse.playlistUrl} target="_blank" rel="noreferrer"><Youtube size={15}/> Open original playlist <ExternalLink size={13}/></a></section>
          <div className="lesson-layout"><section className="surface lessons-panel"><div className="section-title-row"><div><h3>Course content</h3><p>{activeCourse.videos.length} videos · Original playlist order</p></div><span className="lesson-count">{countCompleted(activeCourse)}/{activeCourse.videos.length}</span></div><div className="lesson-controls"><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search lessons..."/></div><div className="filter-tabs"><button className={filter==='all'?'selected':''} onClick={()=>setFilter('all')}>All <span>{activeCourse.videos.length}</span></button><button className={filter==='pending'?'selected':''} onClick={()=>setFilter('pending')}>To do</button><button className={filter==='completed'?'selected':''} onClick={()=>setFilter('completed')}>Done</button></div></div><div className="lesson-list">{filteredVideos.length?filteredVideos.map((v,i)=>{const done=activeCourse.completed.includes(v.id);return <div key={v.id} className={`lesson-row ${selectedVideo===v.id?'playing':''}`}><button className={`completion-check ${done?'checked':''}`} onClick={()=>toggleVideo(activeCourse,v.id)} aria-label={done?'Mark incomplete':'Mark complete'}>{done&&<Check size={14}/>}</button><button className="lesson-main" onClick={()=>playVideo(v)}><span className="lesson-number">{String(v.position+1).padStart(2,'0')}</span><span className="lesson-title-wrap"><b className={done?'is-done':''}>{v.title}</b><small>{done?'Completed':'Lesson'}{selectedVideo===v.id?' · Selected':''}</small></span></button><button className="play-lesson" onClick={()=>playVideo(v)} aria-label={`Play ${v.title}`}><Play size={14} fill="currentColor"/></button></div>}) : activeCourse.videos.length===0 ? <div className="empty-lessons"><Youtube size={23}/><b>Your playlist is ready to import</b><span>Add your YouTube API key to load all video titles and IDs.</span><button className="button button-primary button-small" disabled={importing} onClick={()=>refreshPlaylist(activeCourse)}>{importing?'Importing...':'Import playlist videos'}</button></div> : <div className="empty-lessons"><Search size={22}/><b>No lessons found</b><span>Try another search or filter.</span></div>}</div><div className="lesson-footnote"><CircleHelp size={14}/> Watch a lesson, then tick the circle to record it as complete.</div></section>
            <aside className="player-column"><section className="surface player-card"><div className="player-heading"><div><h3>Now learning</h3><p>{selectedVideo?activeCourse.videos.find(v=>v.id===selectedVideo)?.title:'Choose a lesson to begin'}</p></div><Youtube size={20}/></div><div className="video-frame">{selectedVideo?<iframe src={`https://www.youtube-nocookie.com/embed/${selectedVideo}?rel=0`} title="Course video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>:<div className="player-placeholder"><div className="placeholder-play"><Play size={24} fill="currentColor"/></div><b>Your next lesson awaits</b><span>Select a video from the course list.</span></div>}</div>{selectedVideo&&<div className="player-actions"><a href={`https://www.youtube.com/watch?v=${selectedVideo}`} target="_blank" rel="noreferrer">Open on YouTube <ArrowUpRight size={13}/></a><button onClick={()=>toggleVideo(activeCourse,selectedVideo)}>{activeCourse.completed.includes(selectedVideo)?<><CheckCircle2 size={14}/> Completed</>:<>Mark complete <Check size={14}/></>}</button></div>}</section><section className="surface course-summary"><div className="summary-heading"><span className="summary-icon"><Target size={17}/></span><b>Course progress</b></div><div className="summary-big">{progress(activeCourse)}<small>%</small></div><div className="progress-track"><div style={{width:`${progress(activeCourse)}%`}}/></div><div className="summary-split"><span>{countCompleted(activeCourse)} completed</span><span>{activeCourse.videos.length-countCompleted(activeCourse)} remaining</span></div><div className="summary-note"><Sparkles size={14}/> Keep going. Consistency beats intensity.</div></section></aside></div>
        </>}
        {page==='tracker'&&<><div className="page-intro"><div><div className="eyebrow muted-eyebrow">SHOW UP, EVERY DAY</div><h1>Activity tracker<span className="heading-dot">.</span></h1><p>Your learning history, one day at a time.</p></div><div className="streak-badge"><Flame size={19}/><div><b>{streak.current} day streak</b><small>Keep the momentum going</small></div></div></div><div className="tracker-stats"><div className="surface tracker-stat"><span className="stat-icon purple"><Flame size={18}/></span><div><small>CURRENT STREAK</small><b>{streak.current} days</b><span>Consecutive active days</span></div></div><div className="surface tracker-stat"><span className="stat-icon orange"><Sparkles size={18}/></span><div><small>LONGEST STREAK</small><b>{streak.best} days</b><span>Your personal best</span></div></div><div className="surface tracker-stat"><span className="stat-icon pink"><CheckCircle2 size={18}/></span><div><small>VIDEOS COMPLETED</small><b>{totalDone}</b><span>Across all courses</span></div></div></div><section className="surface full-heat-panel"><div className="section-title-row"><div><h3>Your learning activity</h3><p>Each square represents one day of learning.</p></div><span className="year-chip">Last 26 weeks</span></div>{heatmap()}<div className="heat-divider"/><div className="selected-day-detail"><div><small>SELECTED DAY</small><b>{prettyDate(selectedDay)}</b></div><div className="selected-day-count"><b>{(data.activity[selectedDay]||[]).length}</b><span>videos completed</span></div></div><div className="day-activity-list">{(data.activity[selectedDay]||[]).length?(data.activity[selectedDay]||[]).map(tag=>{const [cid,vid]=tag.split(':');const c=data.courses.find(x=>x.id===cid);const v=c?.videos.find(x=>x.id===vid);return c&&v?<div className="day-activity-item" key={tag}><span className="course-dot" style={{background:c.color}}/><div><b>{v.title}</b><small>{c.title}</small></div><CheckCircle2 size={17}/></div>:null;}):<div className="no-activity"><span>✦</span><b>No lessons recorded on this day</b><small>Complete a video and it will appear here.</small></div>}</div></section></>}
        {page==='settings'&&<><div className="page-intro"><div><div className="eyebrow muted-eyebrow">PREFERENCES</div><h1>Settings<span className="heading-dot">.</span></h1><p>Manage your learning space and your data.</p></div></div><div className="settings-grid"><section className="surface settings-card"><div className="settings-icon"><Download size={19}/></div><h3>Back up your learning data</h3><p>Export your courses, completed videos and activity history to a JSON file. Keep a backup before changing browsers or devices.</p><button className="button button-primary" onClick={exportData}><Download size={15}/> Export backup</button></section><section className="surface settings-card"><div className="settings-icon"><Upload size={19}/></div><h3>Restore a backup</h3><p>Import a previously exported Learnspace JSON backup. This replaces the data currently saved in this browser.</p><input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={e=>importBackup(e.target.files?.[0])}/><button className="button button-outline" onClick={()=>fileInput.current?.click()}><Upload size={15}/> Choose backup file</button></section><section className="surface settings-card wide"><div className="settings-icon"><Youtube size={19}/></div><h3>YouTube playlist importing</h3><p>To automatically import playlist titles, add a YouTube Data API v3 key to your local <code>.env</code> file as <code>VITE_YOUTUBE_API_KEY</code>. Restrict the key to YouTube Data API v3 and your website's domain in Google Cloud Console.</p><div className="api-note"><CircleHelp size={16}/> Your tracking data stays in this browser. The YouTube API is only used to fetch playlist metadata.</div></section></div></>}
      </div>
      <footer className="app-footer"><span>learnspace<span className="footer-dot">.</span></span><span>Built for focused learning <Sparkles size={12}/></span></footer>
    </main>
    {showAdd&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowAdd(false)}}><div className="modal"><div className="modal-head"><div><span className="eyebrow muted-eyebrow">EXPAND YOUR LIBRARY</span><h2>Add a course</h2></div><IconButton label="Close" onClick={()=>setShowAdd(false)}><X size={19}/></IconButton></div><p className="modal-description">Bring a YouTube playlist into your personal learning space.</p><label className="field-label">Course name</label><input className="text-input" value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="e.g. System Design Masterclass"/><label className="field-label">YouTube playlist URL</label><div className="input-with-icon"><Youtube size={17}/><input className="text-input" value={newUrl} onChange={e=>setNewUrl(e.target.value)} placeholder="https://youtube.com/playlist?list=..."/></div><label className="field-label">Short description <span>(optional)</span></label><input className="text-input" value={newDescription} onChange={e=>setNewDescription(e.target.value)} placeholder="What will you learn in this course?"/>{importError&&<div className="error-message">{importError}</div>}<div className="api-hint"><Sparkles size={15}/><span>Playlist videos are imported automatically using your YouTube Data API key. Public playlists are supported.</span></div><div className="modal-actions"><button className="button button-outline" onClick={()=>setShowAdd(false)}>Cancel</button><button className="button button-primary" disabled={importing} onClick={addCourse}>{importing?<><span className="spinner"/> Importing playlist...</>:<>Import playlist <ArrowUpRight size={15}/></>}</button></div></div></div>}
    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}</div>}
  </div>;
}
function EmptyCourses({onAdd}:{onAdd:()=>void}){return <div className="empty-courses"><div className="empty-icon"><FolderPlus size={26}/></div><h3>Your learning library starts here</h3><p>Add a YouTube playlist and turn it into a trackable course.</p><button className="button button-primary" onClick={onAdd}><Plus size={16}/> Add your first course</button></div>}
