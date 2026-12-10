// Replaces the application shell, topic setup and local conversation sidebar.
import {useState} from 'react';
import type {FormEvent} from 'react';
import TutorChat from './components/TutorChat';
import {useTutorSession} from './hooks/useTutorSession';
import type {Language,Level,Setup} from './types/activeTutor';
import './studyflow.css';

const LEVELS:Level[]=['New to this','Know the basics','Comfortable'];
const LANGUAGES:{value:Language;label:string}[]=[
  {value:'auto',label:'Automatic'},
  {value:'en',label:'English'},
  {value:'hi',label:'हिन्दी'},
  {value:'hinglish',label:'Hinglish'}
];
const EXAMPLES=['Photosynthesis','How a CPU works','Ohm’s law','Recursion'];

function LessonSetup({initialTopic,busy,error,onStart}:{initialTopic:string;busy:boolean;error:string;onStart:(setup:Setup)=>Promise<void>}){
  const [topic,setTopic]=useState(initialTopic);
  const [goal,setGoal]=useState('Understand the idea');
  const [level,setLevel]=useState<Level>('New to this');
  const [language,setLanguage]=useState<Language>('auto');

  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(topic.trim()&&goal.trim()&&!busy)
      void onStart({topic:topic.trim(),goal:goal.trim(),level,language});
  }

  return <section className="sf-setup">
    <div className="sf-setup-intro">
      <div className="sf-eyebrow">YOUR VISUAL NOTEBOOK</div>
      <h1>Learn it.<br/>See it. <span>Draw it.</span></h1>
      <div className="sf-setup-subtitle">One idea at a time. A picture before a question.</div>
    </div>
    <form className="sf-setup-form" onSubmit={submit}>
      <label className="sf-field">What would you like to learn?
        <input value={topic} onChange={e=>setTopic(e.target.value)} maxLength={200} placeholder="e.g. How a neural network learns" required autoComplete="off" disabled={busy}/>
      </label>
      <div className="sf-examples">
        {EXAMPLES.map(t=><button key={t} type="button" className="sf-chip" disabled={busy} onClick={()=>setTopic(t)}>{t}</button>)}
      </div>
      <label className="sf-field">Your goal
        <input value={goal} onChange={e=>setGoal(e.target.value)} maxLength={200} required placeholder="Understand, revise or apply…" disabled={busy}/>
      </label>
      <fieldset className="sf-level-field">
        <legend>How familiar is this?</legend>
        <div className="sf-level-options">
          {LEVELS.map(l=><label key={l} className={level===l?'sf-level-option sf-level-selected':'sf-level-option'}>
            <input type="radio" name="level" value={l} checked={level===l} onChange={()=>setLevel(l)} disabled={busy}/>{l}
          </label>)}
        </div>
      </fieldset>
      <label className="sf-field">Teaching language
        <select value={language} onChange={e=>setLanguage(e.target.value as Language)} disabled={busy}>
          {LANGUAGES.map(l=><option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
      </label>
      {error&&<div role="alert" className="sf-error">{error}</div>}
      <button className="sf-primary sf-start" disabled={busy||!topic.trim()||!goal.trim()} type="submit">
        {busy?<><span className="sf-spinner"/> Preparing your illustrations…</>:<>Start learning <span aria-hidden="true">→</span></>}
      </button>
    </form>
  </section>;
}

export default function App(){
  const tutor=useTutorSession();
  const [drawer,setDrawer]=useState(false);
  const [initialTopic,setInitialTopic]=useState('');
  const [setupKey,setSetupKey]=useState(0);

  function newLesson(topic=''){
    tutor.select(null);setInitialTopic(topic);
    setSetupKey(k=>k+1);setDrawer(false);
  }
  function open(id:string){tutor.select(id);setDrawer(false);}

  return <div className="sf-app">
    <header className="sf-mobile-header">
      <button type="button" className="sf-mobile-menu" aria-label={drawer?'Close lesson library':'Open lesson library'} aria-expanded={drawer} aria-controls="sf-library" onClick={()=>setDrawer(v=>!v)}>{drawer?'×':'☰'}</button>
      <div className="sf-brand"><span className="sf-brand-mark" aria-hidden="true">✳</span> StudyFlow</div>
      <button className="sf-quiet" type="button" onClick={()=>newLesson()}>+ New</button>
    </header>
    {drawer&&<button type="button" className="sf-overlay" aria-label="Close lesson library" onClick={()=>setDrawer(false)}/>}
    <aside id="sf-library" className={`sf-sidebar ${drawer?'sf-sidebar-open':''}`} aria-label="Lesson library">
      <div className="sf-brand sf-desktop-brand"><span className="sf-brand-mark" aria-hidden="true">✳</span> StudyFlow</div>
      <div className="sf-sidebar-subtitle">Your visual notebook</div>
      <button type="button" className="sf-new" onClick={()=>newLesson()}>＋ New lesson</button>
      <div className="sf-library-title">YOUR LESSONS</div>
      <nav className="sf-session-list">
        {tutor.sessions.length===0&&<div className="sf-sidebar-empty">Your lessons will appear here.</div>}
        {tutor.sessions.map(session=><div key={session.id} className={`sf-session-row ${tutor.session?.id===session.id?'sf-session-active':''}`}>
          <button type="button" className="sf-session-open" aria-current={tutor.session?.id===session.id?'page':undefined} onClick={()=>open(session.id)}>
            <span>{session.state.topic}</span>
            <small>{session.state.phase==='COMPLETE'?'Complete':session.state.phase==='PAUSED'?'Paused':'In progress'}</small>
          </button>
          <button type="button" className="sf-delete" aria-label={`Delete ${session.state.topic}`} onClick={()=>{if(window.confirm(`Delete the saved lesson “${session.state.topic}”?`))tutor.remove(session.id);}}>×</button>
        </div>)}
      </nav>
      <footer className="sf-sidebar-footer">Saved on this device.<br/>Pick up where you left off.</footer>
    </aside>
    <div className="sf-main">
      {tutor.storageError&&<div className="sf-error sf-storage-warning" role="alert">Local storage is unavailable or full. This lesson may not survive a reload.</div>}
      {tutor.session?
        <TutorChat
          key={tutor.session.id}
          session={tutor.session}
          busy={tutor.busy}
          error={tutor.error}
          onSend={tutor.send}
          onMove={tutor.move}
          onDrawing={tutor.saveDrawing}
          onDescription={tutor.saveDescription}
          onCloseHelp={tutor.closeHelp}
          onNextTopic={newLesson}
        />:
        <LessonSetup
          key={setupKey}
          initialTopic={initialTopic}
          busy={tutor.busy}
          error={tutor.error}
          onStart={tutor.start}
        />
      }
    </div>
  </div>;
}
