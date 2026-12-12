// Replaces provider transport with the supplied Gemini model chain and Groq fallback; keys stay in Worker secrets.
const GEMINI = ['gemini-3.5-flash-lite','gemini-flash-lite-latest','gemini-4-hydrogen'];
const GROQ = 'openai/gpt-oss-120b';
export function createProviders(env, fetcher = fetch) {
  const googleKey = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
  const groqKey = env.GROQ_API_KEY;
  const available = () => ({gemini:!!googleKey,groq:!!groqKey});
  async function generate({providerId='gemini',system,data,maxOutputTokens,deadline=Date.now()+25000,limit=0}) {
    const google = googleKey ? GEMINI.map(model=>({id:'gemini',model,key:googleKey})) : [];
    const groq = groqKey ? [{id:'groq',model:GROQ,key:groqKey}] : [];
    const chain = providerId === 'groq' ? [...groq,...google] : [...google,...groq];
    // A short call (the intent brief) tries one model and leaves the budget to the lesson.
    const candidates = limit > 0 ? chain.slice(0, limit) : chain;
    // Why each candidate was skipped, kept for the debug flag only. Never sent
    // to the browser, never logged with prompts, keys or upstream bodies.
    const failures = [];
    for (let index=0;index<candidates.length;index++) {
      const p=candidates[index], remaining=deadline-Date.now();
      if (remaining < 500) break;
      // Leave some time for the remaining fallbacks, without extending the turn.
      const timeout=Math.min(remaining,Math.max(1000,remaining-6000*(candidates.length-index-1)),index===0?22000:9000);
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),timeout);
      try {
        const isGoogle=p.id==='gemini';
        const url=isGoogle ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(p.model)}:generateContent` : 'https://api.groq.com/openai/v1/chat/completions';
        const headers={'Content-Type':'application/json',...(isGoogle?{'x-goog-api-key':p.key}:{Authorization:`Bearer ${p.key}`})};
        const body=isGoogle ? {systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:JSON.stringify(data)}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens,temperature:0.3}} : {model:p.model,messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(data)}],response_format:{type:'json_object'},max_completion_tokens:maxOutputTokens,temperature:0.3};
        const res=await fetcher(url,{method:'POST',headers,body:JSON.stringify(body),signal:controller.signal});
        if (!res.ok) { failures.push(`${p.id}:http_${res.status}`); continue; }
        const payload=await res.json();
        const raw=isGoogle ? payload.candidates?.[0]?.content?.parts?.filter(x=>!x.thought).map(x=>x.text||'').join('') : payload.choices?.[0]?.message?.content;
        if (typeof raw!=='string' || !raw.trim()) { failures.push(`${p.id}:empty`); continue; }
        let reply;
        try { reply=JSON.parse(raw); } catch { failures.push(`${p.id}:unparseable`); continue; }
        if (!reply || typeof reply!=='object' || Array.isArray(reply)) { failures.push(`${p.id}:not_object`); continue; }
        return {reply,provider:{id:p.id,model:p.model}};
      } catch (e) { /* fail over without exposing keys, prompts or upstream errors */
        failures.push(`${p.id}:${e?.name==='AbortError'?'timeout':'error'}`);
      }
      finally {clearTimeout(timer);}
    }
    throw Object.assign(new Error('No configured tutor provider returned a usable response.'),{failures});
  }
  return {generate,available};
}
