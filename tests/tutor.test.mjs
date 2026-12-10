// Dependency-free smoke tests. Run: node --test tests/tutor.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,validState,validDiagram,suitableReply,transition,operation,validInput} from '../server/learningState.mjs';
import {buildTurnPrompt} from '../server/promptBuilder.mjs';
import {createTutor} from '../server/tutor.mjs';
import {createProviders} from '../server/providers.mjs';
import worker from '../worker.mjs';

const diagram={layout:'focus',nodes:[{id:'leaf',kind:'leaf',label:'Leaf'},{id:'water',kind:'water',label:'Water'}],links:[{from:'water',to:'leaf',label:'enters'}]};
const scene={caption:'Water reaches the leaf.',diagram};
const startReply={plan:['Ingredients','Energy','Products'],criteria:['Explains inputs','Explains transformation'],scenes:[scene,scene,scene],question:'What enters the leaf?'};
const setup={topic:'Photosynthesis',goal:'Understand plant food',level:'New to this',language:'en'};
const answer={kind:'answer',text:'Water enters through the roots.'};
const pass1={assessment:'adequate',feedback:'Correct relationship.',scenes:[scene,scene],question:'How does light help the plant make food?',drawingTask:'Draw the plant food-making process.'};
const fail={assessment:'partial',feedback:'One relationship is missing.',scene,question:'Where does water enter?'};
const pass2={assessment:'adequate',feedback:'You connected the inputs and products.'};
const drawing={strokes:[[[10,10],[300,300]]],nodes:[{id:'a',label:'Water',x:10,y:10},{id:'b',label:'Leaf',x:300,y:300}],edges:[{from:'a',to:'b',label:'moves to'}]};
const sketch={kind:'diagram',diagram:drawing};

function first(){
  return transition(createState(setup),{kind:'start'},'start',startReply);
}
function next(s,i,r){
  return transition(s,i,operation(s,i),r);
}
function readyToDraw(){
  return next(next(first().state,answer,pass1).state,answer,pass2).state;
}
function readyToApply(){
  return next(readyToDraw(),sketch,{
    assessment:'adequate',
    feedback:'Your labels connect water to the leaf.',
    question:'What changes without light?'
  }).state;
}

test('start generates three question-free scenes; question lives in checkpoint state',()=>{
  const x=first();
  assert.ok(validState(x.state));
  assert.equal(x.message.kind,'batch');
  assert.equal(x.message.scenes.length,3);
  assert.equal(x.message.question,undefined);
  assert.equal(x.state.lastQuestion,startReply.question);
  assert.deepEqual(x.state.passed,[false,false]);
  assert.ok(!suitableReply('start',{...startReply,scenes:[{...scene,caption:'What is this?'},scene,scene]}));
  assert.ok(!suitableReply('start',{...startReply,scenes:[{...scene,question:'Quiz?'},scene,scene]}));
});

test('deterministic schema rejects coordinates, unknown kinds and bad focus links',()=>{
  assert.ok(validDiagram(diagram));
  assert.ok(!validDiagram({...diagram,nodes:[{...diagram.nodes[0],x:100},diagram.nodes[1]]}));
  assert.ok(!validDiagram({...diagram,nodes:[{...diagram.nodes[0],kind:'svg'},diagram.nodes[1]]}));
  assert.ok(!validDiagram({...diagram,links:[{from:'leaf',to:'missing'}]}));
  assert.ok(!validDiagram({...diagram,links:[]}));
  assert.ok(validDiagram({layout:'circuit',battery:'3 V',load:'bulb',loadLabel:'Lamp',switch:'open'}));
  assert.ok(validDiagram({layout:'plot',xLabel:'Time',yLabel:'Distance',points:[[0,0],[1,2]],mode:'line'}));
});
test('incorrect assessment never advances; help changes revision only',()=>{
  const s=first().state;
  const wrong=next(s,answer,fail);
  assert.deepEqual(wrong.state.passed,[false,false]);
  assert.equal(wrong.state.checkpoint,0);
  assert.equal(wrong.state.attempts,1);
  assert.equal(wrong.message.kind,'reteach');
  const hint=next(wrong.state,{kind:'help'},{scene});
  assert.equal(hint.state.revision,wrong.state.revision+1);
  assert.equal(hint.state.attempts,1);
  assert.equal(hint.state.lastQuestion,wrong.state.lastQuestion);
  assert.deepEqual(hint.state.passed,[false,false]);
  assert.throws(()=>operation(s,{kind:'skip'}));
  assert.throws(()=>operation(s,sketch));
});

test('first checkpoint advances only once; immutable plan, second opens DRAW',()=>{
  const s=first().state;
  assert.ok(!suitableReply('check1',{...pass1,plan:['Changed','Plan','Again']}));
  const x=next(s,answer,pass1);
  assert.deepEqual(x.state.plan,s.plan);
  assert.deepEqual(x.state.passed,[true,false]);
  assert.equal(x.state.checkpoint,1);
  assert.equal(x.message.scenes.length,2);
  const wrong=next(x.state,answer,fail);
  assert.equal(wrong.state.checkpoint,1);
  assert.deepEqual(wrong.state.passed,[true,false]);
  const draw=next(wrong.state,answer,pass2);
  assert.equal(draw.state.phase,'DRAW');
  assert.equal(draw.state.lastQuestion,'');
  assert.deepEqual(draw.state.passed,[true,true]);
  assert.ok(validState(draw.state));
});

test('drawing validation and assessment; raw strokes omitted from model payload',()=>{
  const s=readyToDraw();
  assert.ok(validInput(sketch));
  assert.ok(!validInput({kind:'diagram',diagram:{...drawing,strokes:[]}}));
  const p=buildTurnPrompt({state:s,input:sketch});
  assert.equal(p.data.studentInput.strokes,undefined);
  assert.equal(p.data.studentInput.nodes[0].label,'Water');
  const x=next(s,sketch,{assessment:'incorrect',feedback:'Revise the relationship.'});
  assert.equal(x.state.phase,'DRAW');
  assert.equal(x.state.representation,null);
  const apply=readyToApply();
  assert.equal(apply.phase,'TRANSFER');
  assert.equal(apply.representation,'sketch');
});
test('description is distinguished from drawing, and application must pass',()=>{
  const description=next(
    readyToDraw(),
    {kind:'description',text:'Water enters the leaf through roots and stem.'},
    {
      assessment:'adequate',
      feedback:'Your description connects the parts.',
      question:'What changes without light?'
    }
  );
  assert.equal(description.state.representation,'description');
  const s=readyToApply();
  const wrong=next(s,answer,{
    assessment:'partial',
    feedback:'Consider the energy source.',
    question:'What happens without light?'
  });
  assert.equal(wrong.state.phase,'TRANSFER');
  assert.equal(wrong.state.transfer,false);
  const done=next(wrong.state,answer,{
    assessment:'adequate',
    feedback:'You understood the energy relationship.',
    scene,
    nextSteps:['Chloroplast structure','Cell respiration','Plant transport']
  });
  assert.equal(done.state.phase,'COMPLETE');
  assert.equal(done.state.transfer,true);
  assert.ok(validState(done.state));
  assert.ok(!validState({...done.state,passed:[false,true]}));
});

test('serious safety pause is valid even before a plan exists',()=>{
  const x=transition(createState(setup),{kind:'start'},'start',{
    safetyPause:true,
    feedback:'Please reach out to someone you trust now.'
  });
  assert.equal(x.state.phase,'PAUSED');
  assert.ok(validState(x.state));
  assert.throws(()=>operation(x.state,answer));
});
test('HTTP endpoint repairs malformed model reply and does not mutate rejected state',async()=>{
  let calls=0;
  const provider={id:'gemini',model:'mock'};
  const tutor=createTutor({
    providers:{
      generate:async()=>({
        reply:++calls===1?{bad:true}:startReply,
        provider
      })
    }
  });
  const req=new Request('https://example.test/api/tutor/turn',{
    method:'POST',
    body:JSON.stringify({...setup,input:{kind:'start'}})
  });
  const res=await tutor.handle(req);
  assert.equal(res.status,200);
  const data=await res.json();
  assert.equal(calls,2);
  assert.ok(validState(data.state));
  assert.equal(data.message.scenes.length,3);
  const rejected=await tutor.handle(
    new Request('https://example.test/api/tutor/turn',{
      method:'POST',
      body:JSON.stringify({state:data.state,input:sketch})
    })
  );
  assert.equal(rejected.status,400);
  assert.equal(calls,2);
});

test('provider fallback uses JSON mode and server-side headers',async()=>{
  const seen=[];
  const providers=createProviders(
    {GEMINI_API_KEY:'test-google',GROQ_API_KEY:'test-groq'},
    async(url,opts)=>{
      seen.push([url,JSON.parse(opts.body),opts.headers]);
      if(url.includes('googleapis'))return new Response('{}',{status:429});
      return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(startReply)}}]}));
    }
  );
  const r=await providers.generate({
    providerId:'gemini',
    system:'test',
    data:{},
    maxOutputTokens:1600,
    deadline:Date.now()+25000
  });
  assert.equal(r.provider.id,'groq');
  assert.equal(seen.length,4);
  assert.equal(seen[0][1].generationConfig.responseMimeType,'application/json');
  assert.equal(seen[3][1].response_format.type,'json_object');
  assert.ok(seen[0][2]['x-goog-api-key']);
  assert.ok(!JSON.stringify(r).includes('test-google'));
  assert.ok(!JSON.stringify(r).includes('test-groq'));
});
test('Worker rate limiter uses IP, returns 429 or fails closed',async()=>{
  let key;
  const req=new Request('https://example.test/api/tutor/turn',{
    method:'POST',
    headers:{'CF-Connecting-IP':'203.0.113.1'}
  });
  const r=await worker.fetch(req,{
    RATE_LIMITER:{
      limit:async args=>{
        key=args.key;
        return {success:false};
      }
    }
  });
  assert.equal(key,'203.0.113.1');
  assert.equal(r.status,429);
  assert.equal((await worker.fetch(req,{})).status,503);
  const assets=await worker.fetch(
    new Request('https://example.test/'),
    {ASSETS:{fetch:async()=>new Response('app')}}
  );
  assert.equal(await assets.text(),'app');
});
