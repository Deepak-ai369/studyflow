// Replaces the chat-card list with one visual teaching page or assessment prompt.
import FlowchartSvg from './FlowchartSvg';
import type {Scene,Session} from '../types/activeTutor';

export function currentScene(session:Session):Scene|undefined{
  const m=session.message;
  if(m.kind==='batch')return m.scenes[Math.min(session.cursor,m.scenes.length-1)];
  if(m.kind==='reteach'||m.kind==='recap')return m.scene;
  return undefined;
}
export function isExploring(session:Session){
  return session.state.phase==='CHECKPOINT'&&((session.message.kind==='batch'&&session.cursor<session.message.scenes.length)||(session.message.kind==='reteach'&&session.cursor===0));
}
export function ScenePage({scene,pageKey}:{scene:Scene;pageKey:string}){
  return <>
    <figure className="sf-page" key={pageKey}><div className="sf-paper"><FlowchartSvg diagram={scene.diagram}/></div><figcaption>{scene.caption}</figcaption></figure>
    {scene.explain&&<div className="sf-explain">
      <p><b>The idea</b>{scene.explain.idea}</p>
      <p><b>Why it works</b>{scene.explain.why}</p>
      <p><b>Worked example</b>{scene.explain.example}</p>
      <p><b>Common mistake</b>{scene.explain.mistake}</p>
    </div>}
  </>;
}
export function MessageList({session}:{session:Session}){
  const m=session.message,s=session.state;const exploring=isExploring(session);const scene=currentScene(session);
  const feedback='feedback'in m?m.feedback:undefined;
  if(s.phase==='PAUSED')return <section className="sf-safety"><h2>Lesson paused</h2><div>{feedback}</div></section>;
  if(s.phase==='CHECKPOINT')return <>
    {feedback&&(m.kind==='reteach'||(m.kind==='batch'&&session.cursor===0))&&<div className="sf-feedback" role="status">{feedback}</div>}
    {exploring&&scene?<><div className="sf-kicker">{m.kind==='reteach'?'Another way to see it':`Illustration ${session.cursor+1} / ${m.kind==='batch'?m.scenes.length:1}`}</div><ScenePage scene={scene} pageKey={`${s.checkpoint}-${s.attempts}-${session.cursor}`}/></>:<section className="sf-question"><div className="sf-kicker">Checkpoint {s.checkpoint+1} of 2</div><h2>{s.lastQuestion}</h2><span className="sf-muted">Use your own words. The next part unlocks when the idea makes sense.</span></section>}
  </>;
  if(s.phase==='DRAW')return <section className="sf-task"><div className="sf-kicker">Your turn to draw</div>{feedback&&<div className="sf-feedback">{feedback}</div>}<h2>{s.drawingTask}</h2></section>;
  if(s.phase==='TRANSFER')return <section className="sf-question"><div className="sf-kicker">Apply the idea</div>{feedback&&<div className="sf-feedback">{feedback}</div>}<h2>{s.lastQuestion}</h2></section>;
  if(s.phase==='COMPLETE'&&m.kind==='recap')return <><div className="sf-kicker">Lesson complete · Visual recap</div><div className="sf-feedback">{feedback}</div><ScenePage scene={m.scene} pageKey="recap"/></>;
  return <div role="alert" className="sf-note">This saved lesson does not match its current stage. Start a new lesson.</div>;
}
export default MessageList;
