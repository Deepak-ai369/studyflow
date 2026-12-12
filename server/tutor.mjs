// Replaces the tutor HTTP endpoint; keeps createTutor({providers, providerId}) -> {handle, routes}.
import {createState,validState,validInput,operation,suitableReply,transition,diagnose} from './learningState.mjs';
import {buildTurnPrompt} from './promptBuilder.mjs';
import {briefRequest,teachingBrief} from './brief.mjs';
import {SYSTEM_PROMPT} from './systemPrompt.mjs';
const BASE='/api/tutor';
// The client sends a bounded recent conversation; the prompt builder windows it again.
const HISTORY_MAX=12;
// The intent call is short and must never eat the lesson's budget.
const BRIEF_DEADLINE_MS=12000;
const historyEntry=e=>!!e&&typeof e==='object'&&!Array.isArray(e)&&['student','tutor'].includes(e.role)&&typeof e.text==='string'&&e.text.trim().length>0&&e.text.length<=800;
const json=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...extra}});
async function readBody(request) {
  const reader=request.body?.getReader();
  if (!reader) throw new Error('Missing body.');
  const decoder=new TextDecoder(); let size=0, value='';
  try {
    while(true){const {done,value:chunk}=await reader.read();if(done)break;size+=chunk.byteLength;if(size>100000){await reader.cancel();throw new Error('Request is too large.');}value+=decoder.decode(chunk,{stream:true});}
    value+=decoder.decode();return JSON.parse(value);
  } finally {reader.releaseLock();}
}
// The prompt layer: the learner's typed words become a brief before any lesson.
// One model, one short call, and a deterministic template if it fails, so a
// provider hiccup degrades to a plainer brief instead of blocking the lesson.
async function composeBrief(providers,setup) {
  try {
    const request=briefRequest(setup);
    const out=await providers.generate({providerId:'gemini',...request,deadline:Date.now()+BRIEF_DEADLINE_MS,limit:2});
    return teachingBrief(setup,out?.reply);
  } catch {return teachingBrief(setup,null);}
}
export function createTutor({providers,providerId='gemini'}) {
  if(typeof providers?.generate!=='function') throw new Error('Provider adapter must expose generate(options).');
  const routes=[`GET ${BASE}/health`,`GET ${BASE}/providers`,`POST ${BASE}/turn`];
  async function turn(body) {
    let state,input,op;
    try {
      if (!body || typeof body!=='object' || !validInput(body.input)) throw new Error('Invalid student input.');
      input=body.input;
      if (body.history!==undefined && (!Array.isArray(body.history)||body.history.length>HISTORY_MAX||!body.history.every(historyEntry))) throw new Error('Invalid history.');
      state=input.kind==='start' ? createState(body) : body.state;
      if(input.kind!=='start' && !validState(state)) throw new Error('Invalid or outdated lesson. Start a new lesson.');
      op=operation(state,input);
      if(body.providerId!==undefined && !['gemini','groq'].includes(body.providerId)) throw new Error('Unknown provider.');
    } catch(e){return json({error:e.message},400);}
    let brief=null;
    if (input.kind==='start') {
      // The form sends the learner's sentence as the topic. Replace it with the
      // brief's lesson name and goal before anything is taught.
      const composed=await composeBrief(providers,{topic:state.topic,goal:state.goal,level:state.level,language:state.language});
      brief=composed.brief;
      state={...state,topic:composed.lesson.topic,goal:composed.lesson.goal};
    }
    const deadline=Date.now()+40000;
    let result;
    try {
      for (let attempt=0;attempt<2;attempt++) {
        if(attempt && deadline-Date.now()<8000) break;
        // A retry carries the exact reason, not just "invalid".
        const repair=attempt>0?diagnose(op,result?.reply):false;
        const prompt=buildTurnPrompt({state,input,repair,history:body.history,brief});
        result=await providers.generate({providerId:body.providerId||providerId,system:`${SYSTEM_PROMPT}\n\n${prompt.phaseText}`,data:prompt.data,maxOutputTokens:prompt.maxOutputTokens,deadline});
        if(suitableReply(op,result.reply)) {
          const response=transition(state,input,op,result.reply);
          return json({...response,provider:result.provider});
        }
      }
    } catch {return json({error:'The tutor could not finish this turn. Your lesson is unchanged; please retry.'},502);}
    return json({error:'The tutor returned an invalid diagram or lesson response. Your lesson is unchanged; please retry.'},502);
  }
  async function handle(request) {
    const path=new URL(request.url).pathname;
    if(path===`${BASE}/health`&&request.method==='GET')return json({ok:true,version:2});
    if(path===`${BASE}/providers`&&request.method==='GET')return json({default:providerId,available:providers.available?.()||{}});
    if(path===`${BASE}/turn`&&request.method==='POST') {
      let body;try{body=await readBody(request);}catch{return json({error:'Invalid or oversized JSON body.'},400);}
      return turn(body);
    }
    return json({error:'Not found.'},404);
  }
  return {handle,routes};
}
