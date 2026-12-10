// Replaces session persistence, requests and local scene navigation.
import {useCallback,useEffect,useRef,useState} from 'react';
import {tutorTurn,validSession} from '../lib/activeTutorApi';
import type {Session,Setup,Input,Drawing} from '../types/activeTutor';
const KEY='studyflow.visual.v2';
function load():{sessions:Session[];active:string|null}{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&Array.isArray(v.sessions)){const sessions=v.sessions.filter(validSession).slice(0,20);return {sessions,active:sessions.some((s:Session)=>s.id===v.active)?v.active:null};}}catch{/* storage unavailable */}return {sessions:[],active:null};}
export function useTutorSession(){
  const [store,setStore]=useState(load);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[storageError,setStorageError]=useState(false);
  const pending=useRef<AbortController|null>(null);
  const session=store.sessions.find(s=>s.id===store.active)||null;
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(store));setStorageError(false);}catch{setStorageError(true);}},[store]);
  useEffect(()=>()=>pending.current?.abort(),[]);
  const update=useCallback((id:string,fn:(s:Session)=>Session)=>setStore(old=>({...old,sessions:old.sessions.map(s=>s.id===id?fn(s):s)})),[]);
  const select=(id:string|null)=>{pending.current?.abort();pending.current=null;setBusy(false);setError('');setStore(old=>({...old,active:id}));};
  const remove=(id:string)=>{if(store.active===id)select(null);setStore(old=>({...old,sessions:old.sessions.filter(s=>s.id!==id)}));};
  async function start(setup:Setup){
    if(pending.current)return;
    const c=new AbortController();pending.current=c;setBusy(true);setError('');
    try{const r=await tutorTurn({input:{kind:'start'},setup},c.signal);if(pending.current!==c)return;if(r.message.kind==='help')throw new Error('Invalid initial lesson.');
      const s:Session={id:crypto.randomUUID(),state:r.state,message:r.message,provider:r.provider,cursor:0,notebook:r.message.kind==='batch'?r.message.scenes:[],updated:Date.now()};setStore(old=>({sessions:[s,...old.sessions].slice(0,20),active:s.id}));
    }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:'Unable to start.');}finally{if(pending.current===c){pending.current=null;setBusy(false);}}
  }
  async function send(input:Input){
    if(!session||pending.current)return;
    const source=session;
    // Navigation is local; don't submit an answer until the checkpoint is visible.
    if(input.kind==='answer'&&source.state.phase==='CHECKPOINT'&&((source.message.kind==='batch'&&source.cursor<source.message.scenes.length)||(source.message.kind==='reteach'&&source.cursor===0)))return;
    const c=new AbortController();pending.current=c;setBusy(true);setError('');
    try{const r=await tutorTurn({input,state:source.state},c.signal);if(pending.current!==c)return;update(source.id,old=>{
      if(old.state.revision!==source.state.revision)return old;
      if(r.message.kind==='help')return {...old,state:r.state,provider:r.provider,help:r.message,updated:Date.now()};
      const pages=r.message.kind==='batch'?r.message.scenes:r.message.kind==='reteach'||r.message.kind==='recap'?[r.message.scene]:[];
      return {...old,state:r.state,provider:r.provider,message:r.message,cursor:0,help:undefined,notebook:[...(old.notebook||[]),...pages].slice(-30),updated:Date.now()};
    });}catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:'Unable to continue.');}finally{if(pending.current===c){pending.current=null;setBusy(false);}}
  }
  const move=(delta:number)=>{if(!session||busy)return;update(session.id,s=>{const max=s.message.kind==='batch'?s.message.scenes.length:s.message.kind==='reteach'?1:0;return {...s,cursor:Math.max(0,Math.min(max,s.cursor+delta)),help:undefined};});};
  const saveDrawing=(drawing:Drawing)=>{if(session)update(session.id,s=>({...s,drawing}));};
  const saveDescription=(description:string)=>{if(session)update(session.id,s=>({...s,description}));};
  const closeHelp=()=>{if(session)update(session.id,s=>({...s,help:undefined}));};
  return {sessions:store.sessions,session,busy,error,storageError,select,remove,start,send,move,saveDrawing,saveDescription,closeHelp};
}
