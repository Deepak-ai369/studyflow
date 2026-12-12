// Replaces the session view, plan/progress display, question composer and navigation.
import {useState} from 'react';
import type {FormEvent} from 'react';
import type {Drawing,Input,Session} from '../types/activeTutor';
import {DiagramEditor,DrawingPreview,emptyDrawing} from './DiagramEditor';
import {MessageList,ScenePage,currentScene,isExploring} from './MessageList';

type Props={session:Session;busy:boolean;error:string;onSend:(input:Input)=>Promise<void>;onMove:(delta:number)=>void;onDrawing:(d:Drawing)=>void;onDescription:(text:string)=>void;onCloseHelp:()=>void;onNextTopic:(topic:string)=>void};

function AnswerComposer({questionKey,disabled,onSend}:{questionKey:string;disabled:boolean;onSend:(input:Input)=>Promise<void>}){
  const [answer,setAnswer]=useState('');
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(answer.trim()&&!disabled)void onSend({kind:'answer',text:answer.trim()});
  }
  return <form className="sf-composer" onSubmit={submit} key={questionKey}>
    <label htmlFor="sf-answer">Your explanation</label>
    <textarea id="sf-answer" value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Explain the relationship in your own words…" rows={3} maxLength={2000} disabled={disabled}/>
    <button type="submit" className="sf-primary" disabled={disabled||!answer.trim()}>Check my understanding <span aria-hidden="true">→</span></button>
  </form>;
}

function Plan({session}:{session:Session}){
  const {state:s,message:m,cursor}=session;
  let active=s.checkpoint===0?0:2;
  if(s.checkpoint===0&&(m.kind!=='batch'||cursor>=2))active=1;
  if(s.passed.every(Boolean))active=3;
  return <ol className="sf-plan" aria-label="Learning plan">{s.plan.map((p,i)=>{
    const done=i<2?s.passed[0]:s.passed[1];
    return <li key={i} className={done?'sf-step-done':i===active?'sf-step-current':''} aria-current={!done&&i===active?'step':undefined}>
      <span className="sf-step-line"/>
      <span className="sf-step-title"><span className="sf-step-number">{done?'✓':`0${i+1}`}</span>{p}</span>
    </li>;
  })}</ol>;
}

export function TutorChat({session,busy,error,onSend,onMove,onDrawing,onDescription,onCloseHelp,onNextTopic}:Props){
  const {state:s,message:m}=session;const exploring=isExploring(session);
  const [doubt,setDoubt]=useState(''),[doubtOpen,setDoubtOpen]=useState(false),[descriptionMode,setDescriptionMode]=useState(false),[details,setDetails]=useState(false);
  const drawing=session.drawing||emptyDrawing();
  const stage=s.phase==='PAUSED'?'Paused':s.phase==='DRAW'?'Draw it yourself':s.phase==='TRANSFER'?'Apply it':s.phase==='COMPLETE'?'Complete':exploring?'Explore':'Checkpoint';
  const canBack=s.phase==='CHECKPOINT'&&session.cursor>0;
  function contextInput(kind:'help'|'doubt',text?:string):Input{
    const context=s.phase==='CHECKPOINT'&&exploring?currentScene(session):undefined;
    return kind==='help'?{kind,context}:{kind,text:text||'',context};
  }
  function ask(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(doubt.trim()&&!busy)void onSend(contextInput('doubt',doubt.trim()));
  }
  return <article className="sf-lesson">
    <header className="sf-lesson-header">
      <div className="sf-eyebrow"><span className="sf-stage-dot"/> {stage} <span aria-hidden="true">/</span> {s.level}</div>
      <h1>{s.topic}</h1>
      <div className="sf-goal">{s.goal}</div>
      <Plan session={session}/>
      <button type="button" className="sf-details-toggle" onClick={()=>setDetails(v=>!v)} aria-expanded={details}>Lesson progress {details?'−':'+'}</button>
      {details&&<div className="sf-progress-details">
        <span>Checkpoints: {s.passed.filter(Boolean).length}/2</span>
        <span>Representation: {s.representation==='sketch'?'Labelled sketch':s.representation==='description'?'Description':'Pending'}</span>
        <span>Application: {s.transfer?'Demonstrated':'Pending'}</span>
        <span>Provider: {session.provider.id} / {session.provider.model}</span>
      </div>}
    </header>
    {error&&<div className="sf-error" role="alert">{error} Your current lesson is kept.</div>}
    <main className="sf-lesson-body" aria-busy={busy}>
      <MessageList session={session}/>
      {s.phase==='CHECKPOINT'&&<>
        {exploring?<div className="sf-action-row">
          <button type="button" className="sf-secondary" onClick={()=>onMove(-1)} disabled={busy||!canBack}>← Back</button>
          <button type="button" className="sf-primary" disabled={busy} onClick={()=>onMove(1)}>{m.kind==='reteach'?'Try the checkpoint':m.kind==='batch'&&session.cursor===m.scenes.length-1?'Ready to connect it':'Continue'} <span aria-hidden="true">→</span></button>
        </div>:<>
          <AnswerComposer key={`check-${s.checkpoint}-${s.attempts}`} questionKey={`check-${s.checkpoint}-${s.attempts}`} disabled={busy} onSend={onSend}/>
          {canBack&&<button type="button" className="sf-quiet" onClick={()=>onMove(-1)} disabled={busy}>← Review the illustration</button>}
        </>}
      </>}
      {s.phase==='DRAW'&&<>
        {!descriptionMode?<DiagramEditor key={session.id} drawing={drawing} disabled={busy} onChange={onDrawing} onSubmit={()=>{void onSend({kind:'diagram',diagram:drawing});}}/>:
          <form className="sf-composer" onSubmit={e=>{e.preventDefault();if(session.description?.trim())void onSend({kind:'description',text:session.description.trim()});}}>
            <div className="sf-note">This alternative records understanding through a description, not drawing evidence.</div>
            <label htmlFor="sf-description">Describe the parts and arrow directions</label>
            <textarea id="sf-description" rows={5} maxLength={2000} value={session.description||''} onChange={e=>onDescription(e.target.value)} disabled={busy}/>
            <button className="sf-primary" disabled={busy||!session.description?.trim()} type="submit">Submit description</button>
          </form>}
        <button type="button" className="sf-quiet" onClick={()=>setDescriptionMode(v=>!v)} disabled={busy}>{descriptionMode?'Return to drawing':'Unable to draw? Use a description instead'}</button>
      </>}
      {s.phase==='TRANSFER'&&<>
        {s.representation==='sketch'&&session.drawing&&<details className="sf-drawing-review"><summary>Refer to your drawing</summary><DrawingPreview drawing={session.drawing}/></details>}
        {s.representation==='description'&&session.description&&<details className="sf-drawing-review"><summary>Your description</summary><div className="sf-note">{session.description}</div></details>}
        <AnswerComposer key={`transfer-${s.attempts}`} questionKey={`transfer-${s.attempts}`} disabled={busy} onSend={onSend}/>
      </>}
      {s.phase==='COMPLETE'&&m.kind==='recap'&&<section className="sf-next">
        <h2>What to learn next</h2>
        {m.nextSteps.map((t,i)=><button key={i} type="button" className="sf-next-topic" onClick={()=>onNextTopic(t)} disabled={busy}>{t}<span aria-hidden="true">↗</span></button>)}
      </section>}
      {(s.phase==='COMPLETE'||(s.phase==='CHECKPOINT'&&!exploring))&&!!session.notebook?.length&&<details className="sf-notebook-review">
        <summary>Review your visual notebook</summary>
        {session.notebook.map((page,i)=><ScenePage key={i} scene={page} pageKey={`notebook-${i}`}/>)}
      </details>}
      {s.phase!=='PAUSED'&&<section className="sf-help-area" aria-label="Optional help">
        <div className="sf-help-actions">
          <button type="button" className="sf-quiet" disabled={busy} onClick={()=>setDoubtOpen(v=>!v)} aria-expanded={doubtOpen}>Ask a doubt</button>
          {s.phase!=='COMPLETE'&&<button type="button" className="sf-quiet" disabled={busy} onClick={()=>{void onSend(contextInput('help'));}}>I need a hint</button>}
        </div>
        {doubtOpen&&<form className="sf-doubt-form" onSubmit={ask}>
          <label className="sf-field">What's unclear?
            <textarea value={doubt} onChange={e=>setDoubt(e.target.value)} rows={2} maxLength={1000} disabled={busy}/>
          </label>
          <button className="sf-secondary" disabled={busy||!doubt.trim()} type="submit">Explain this</button>
        </form>}
        {session.help&&<section className="sf-help-result">
          <div className="sf-help-result-header">
            <span className="sf-kicker">A little help</span>
            <button className="sf-quiet" type="button" onClick={onCloseHelp}>Close</button>
          </div>
          {session.help.answer&&<div className="sf-help-answer">{session.help.answer}</div>}
          {session.help.scene&&<ScenePage scene={session.help.scene} pageKey={`help-${s.revision}`}/>}
          {session.help.feedback&&<div className="sf-feedback">{session.help.feedback}</div>}
        </section>}
      </section>}
    </main>
    {busy&&<div className="sf-busy" role="status"><span className="sf-spinner"/> {s.phase==='CHECKPOINT'?'Preparing the next visual explanation…':'Reviewing your understanding…'}</div>}
  </article>;
}
export default TutorChat;
