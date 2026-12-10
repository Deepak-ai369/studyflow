// Replaces the root Worker entry, using the existing assets and per-IP rate-limit bindings.
import {createTutor} from './server/tutor.mjs';
import {createProviders} from './server/providers.mjs';
const response=(error,status,headers={})=>new Response(JSON.stringify({error}),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
function binding(env,method,preferred) {
  for(const name of preferred) if(typeof env[name]?.[method]==='function')return env[name];
  const matches=Object.values(env).filter(v=>typeof v?.[method]==='function');
  return matches.length===1?matches[0]:null;
}
export default {async fetch(request,env) {
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/tutor/')) {
    if(path==='/api/tutor/turn'&&request.method==='POST') {
      // Fail closed: do not silently remove the existing per-IP limit.
      const limiter=binding(env,'limit',['TUTOR_LIMITER','RATE_LIMITER','RATE_LIMIT','TUTOR_RATE_LIMIT']);
      if(!limiter)return response('Rate-limit binding unavailable.',503);
      try {
        const {success}=await limiter.limit({key:request.headers.get('CF-Connecting-IP')||'unknown'});
        if(!success)return response('Too many requests. Try again shortly.',429,{'retry-after':'60'});
      } catch{return response('Rate limiter unavailable.',503);}
    }
    return createTutor({providers:createProviders(env)}).handle(request);
  }
  const assets=binding(env,'fetch',['ASSETS']);
  return assets?assets.fetch(request):response('Asset binding unavailable.',503);
}};
