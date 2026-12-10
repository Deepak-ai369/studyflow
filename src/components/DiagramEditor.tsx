// Replaces the drawing canvas with touch-safe freehand drawing and semantic annotations.
import {useId,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import type {Drawing,Point} from '../types/activeTutor';

export const emptyDrawing=():Drawing=>({strokes:[],nodes:[],edges:[]});
const pathFor=(points:Point[])=>points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
const visibleStroke=(points:Point[])=>points.length>1&&points.some(p=>p[0]!==points[0][0]||p[1]!==points[0][1]);
export function drawingReady(d:Drawing){
  return d.strokes.some(visibleStroke)&&d.nodes.length>=2&&d.edges.length>=1;
}

type PreviewProps={
  drawing:Drawing;
  live?:Point[];
  onPointerDown?:(e:ReactPointerEvent<SVGSVGElement>)=>void;
  onPointerMove?:(e:ReactPointerEvent<SVGSVGElement>)=>void;
  onPointerUp?:(e:ReactPointerEvent<SVGSVGElement>)=>void;
  onPointerCancel?:(e:ReactPointerEvent<SVGSVGElement>)=>void;
  interactive?:boolean;
  mode?:'pen'|'label';
};

export function DrawingPreview({drawing,live=[],onPointerDown,onPointerMove,onPointerUp,onPointerCancel,interactive=false,mode='pen'}:PreviewProps){
  const uid=useId().replace(/[^\w-]/g,'');
  const nodes=new Map(drawing.nodes.map(n=>[n.id,n]));
  return <svg
    className={`sf-drawing ${interactive?'sf-drawing-interactive':''} sf-${mode}`}
    viewBox="0 0 1000 1000"
    role={interactive?'group':'img'}
    aria-label={interactive?'Freehand drawing area. Use pen mode to draw or label mode to attach a label.':'Your saved drawing with labels and arrows'}
    onPointerDown={onPointerDown}
    onPointerMove={onPointerMove}
    onPointerUp={onPointerUp}
    onPointerCancel={onPointerCancel}
    onLostPointerCapture={onPointerCancel}>
    <defs>
      <pattern id={`dots-${uid}`} width="40" height="40" patternUnits="userSpaceOnUse">
        <circle cx="20" cy="20" r="1.7" fill="#cdc9b6"/>
      </pattern>
      <marker id={`draw-arrow-${uid}`} markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">
        <path d="M1 1L8 4.5L1 8" stroke="#497d88" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
      </marker>
    </defs>
    <rect width="1000" height="1000" fill="#fcfaf1"/>
    <rect width="1000" height="1000" fill={`url(#dots-${uid})`}/>
    {drawing.strokes.map((points,i)=><path key={i} d={pathFor(points)} fill="none" stroke="#31594a" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/>)}
    {live.length>0&&<path d={pathFor(live)} fill="none" stroke="#31594a" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/>}
    {drawing.edges.map((edge,i)=>{
      const a=nodes.get(edge.from),b=nodes.get(edge.to);
      if(!a||!b)return null;
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if(!len)return null;
      const pad=Math.min(25,len*.25);
      const sx=a.x+dx/len*pad,sy=a.y+dy/len*pad;
      const ex=b.x-dx/len*pad,ey=b.y-dy/len*pad;
      return <g key={i}>
        <path d={`M${sx} ${sy}L${ex} ${ey}`} stroke="#497d88" strokeWidth="4" fill="none" markerEnd={`url(#draw-arrow-${uid})`}/>
        <text x={(sx+ex)/2} y={(sy+ey)/2-14} fontSize="25" textAnchor="middle" fill="#32636d" stroke="#fcfaf1" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">{edge.label}</text>
      </g>;
    })}
    {drawing.nodes.map((n,i)=><g key={n.id}>
      <circle cx={n.x} cy={n.y} r="18" fill="#fcfaf1" stroke="#a77a30" strokeWidth="4"/>
      <text x={n.x} y={n.y+8} textAnchor="middle" fontSize="22" fontWeight="600" fill="#805c24">{i+1}</text>
      <text x={Math.max(20,Math.min(980,n.x))} y={n.y<55?n.y+42:n.y-28} textAnchor={n.x<180?'start':n.x>820?'end':'middle'} fontSize="27" fill="#314f46" stroke="#fcfaf1" strokeWidth="7" paintOrder="stroke" strokeLinejoin="round">{n.label}</text>
    </g>)}
  </svg>;
}

export function DiagramEditor({drawing,onChange,onSubmit,disabled=false}:{drawing:Drawing;onChange:(drawing:Drawing)=>void;onSubmit:()=>void;disabled?:boolean}){
  const [mode,setMode]=useState<'pen'|'label'>('pen');
  const [live,setLive]=useState<Point[]>([]);
  const [label,setLabel]=useState('');
  const [from,setFrom]=useState(''),[to,setTo]=useState(''),[relation,setRelation]=useState('');
  const [notice,setNotice]=useState('');
  const points=useRef<Point[]>([]),pointer=useRef<number|null>(null);
  const [history,setHistory]=useState<Drawing[]>([]);

  function commit(next:Drawing){
    setHistory(h=>[...h.slice(-19),drawing]);
    onChange(next);setNotice('');
  }
  function locate(e:ReactPointerEvent<SVGSVGElement>):Point{
    const svg=e.currentTarget,m=svg.getScreenCTM();
    if(m){
      const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
      const q=p.matrixTransform(m.inverse());
      return [Math.round(Math.min(1000,Math.max(0,q.x))),Math.round(Math.min(1000,Math.max(0,q.y)))];
    }
    const r=svg.getBoundingClientRect();
    return [Math.round(Math.min(1000,Math.max(0,(e.clientX-r.left)/r.width*1000))),Math.round(Math.min(1000,Math.max(0,(e.clientY-r.top)/r.height*1000)))];
  }
  function down(e:ReactPointerEvent<SVGSVGElement>){
    if(disabled||pointer.current!==null||(e.pointerType==='mouse'&&e.button!==0))return;
    e.preventDefault();const p=locate(e);
    if(mode==='label'){
      if(!label.trim()){setNotice('Type a short label first, then tap your drawing.');return;}
      if(drawing.nodes.length>=12){setNotice('Use up to 12 labels.');return;}
      commit({...drawing,nodes:[...drawing.nodes,{id:crypto.randomUUID().slice(0,20),label:label.trim(),x:p[0],y:p[1]}]});
      setLabel('');return;
    }
    const total=drawing.strokes.reduce((n,s)=>n+s.length,0);
    if(drawing.strokes.length>=40||total>=2498){
      setNotice('Drawing limit reached. Undo a stroke or simplify the sketch.');return;
    }
    pointer.current=e.pointerId;points.current=[p];setLive([p]);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e:ReactPointerEvent<SVGSVGElement>){
    if(pointer.current!==e.pointerId)return;
    const p=locate(e),last=points.current[points.current.length-1];
    const remaining=2500-drawing.strokes.reduce((n,s)=>n+s.length,0);
    if(points.current.length>=Math.min(250,remaining)||Math.hypot(p[0]-last[0],p[1]-last[1])<3)return;
    points.current=[...points.current,p];setLive(points.current);
  }
  function finish(e:ReactPointerEvent<SVGSVGElement>,cancel=false){
    if(pointer.current!==e.pointerId)return;
    if(!cancel){
      const p=locate(e),remaining=2500-drawing.strokes.reduce((n,s)=>n+s.length,0);
      if(points.current.length<Math.min(250,remaining))points.current=[...points.current,p];
    }
    const stroke=points.current;
    pointer.current=null;points.current=[];setLive([]);
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
    if(!cancel&&visibleStroke(stroke))commit({...drawing,strokes:[...drawing.strokes,stroke]});
  }
  const labelExists=(id:string)=>drawing.nodes.some(n=>n.id===id);
  function addArrow(){
    if(!labelExists(from)||!labelExists(to)||from===to||!relation.trim())return;
    if(drawing.edges.length>=20){setNotice('Use up to 20 arrows.');return;}
    if(drawing.edges.some(e=>e.from===from&&e.to===to)){setNotice('That directed relationship already exists.');return;}
    commit({...drawing,edges:[...drawing.edges,{from,to,label:relation.trim()}]});
    setRelation('');
  }
  const undo=()=>{
    const previous=history[history.length-1];
    if(previous){onChange(previous);setHistory(h=>h.slice(0,-1));setNotice('');}
    else if(drawing.strokes.length){onChange({...drawing,strokes:drawing.strokes.slice(0,-1)});}
  };
  return <section className="sf-editor" aria-label="Drawing editor">
    <div className="sf-drawing-toolbar">
      <button type="button" className={mode==='pen'?'sf-chip sf-chip-active':'sf-chip'} onClick={()=>setMode('pen')} disabled={disabled} aria-pressed={mode==='pen'}>✎ Pen</button>
      <button type="button" className={mode==='label'?'sf-chip sf-chip-active':'sf-chip'} onClick={()=>setMode('label')} disabled={disabled} aria-pressed={mode==='label'}>Label</button>
      <span className="sf-grow"/>
      <button type="button" className="sf-quiet" disabled={disabled||(!history.length&&!drawing.strokes.length)} onClick={undo}>Undo</button>
      <button type="button" className="sf-quiet" disabled={disabled} onClick={()=>{if(window.confirm('Clear your drawing and labels?'))commit(emptyDrawing());}}>Clear</button>
    </div>
    {mode==='label'&&<label className="sf-field">Type a label, then tap its location
      <input value={label} maxLength={48} onChange={e=>setLabel(e.target.value)} placeholder="Part name" disabled={disabled}/>
    </label>}
    <DrawingPreview drawing={drawing} live={live} interactive mode={mode}
      onPointerDown={down} onPointerMove={move}
      onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)}/>
    <div className="sf-editor-tools">
      <h3>Label the relationships</h3>
      <span className="sf-muted">Draw freely, then mark parts and their arrow directions so the tutor can assess meaning.</span>
      {drawing.nodes.length>0&&<div className="sf-label-list">
        {drawing.nodes.map((n,i)=><button key={n.id} className="sf-chip" type="button" disabled={disabled} aria-label={`Remove label ${n.label}`} onClick={()=>commit({...drawing,nodes:drawing.nodes.filter(x=>x.id!==n.id),edges:drawing.edges.filter(x=>x.from!==n.id&&x.to!==n.id)})}>{i+1}. {n.label} ×</button>)}
      </div>}
      <div className="sf-relation-grid">
        <label className="sf-field">From
          <select value={labelExists(from)?from:''} onChange={e=>setFrom(e.target.value)} disabled={disabled}>
            <option value="">Choose part</option>
            {drawing.nodes.map(n=><option key={n.id} value={n.id}>{n.label}</option>)}
          </select>
        </label>
        <label className="sf-field">To
          <select value={labelExists(to)?to:''} onChange={e=>setTo(e.target.value)} disabled={disabled}>
            <option value="">Choose part</option>
            {drawing.nodes.filter(n=>n.id!==from).map(n=><option key={n.id} value={n.id}>{n.label}</option>)}
          </select>
        </label>
        <label className="sf-field sf-relation-label">Relationship
          <input value={relation} onChange={e=>setRelation(e.target.value)} maxLength={48} placeholder="e.g. flows into" disabled={disabled}/>
        </label>
        <button type="button" className="sf-secondary" onClick={addArrow} disabled={disabled||!labelExists(from)||!labelExists(to)||from===to||!relation.trim()}>Add arrow</button>
      </div>
      {drawing.edges.map((edge,i)=><div className="sf-relation-row" key={i}>
        <span>{drawing.nodes.find(n=>n.id===edge.from)?.label} → {drawing.nodes.find(n=>n.id===edge.to)?.label} · {edge.label}</span>
        <button type="button" className="sf-quiet" disabled={disabled} onClick={()=>commit({...drawing,edges:drawing.edges.filter((_,j)=>j!==i)})} aria-label="Remove relationship">×</button>
      </div>)}
    </div>
    {notice&&<div className="sf-note" role="status">{notice}</div>}
    <button type="button" className="sf-primary" disabled={disabled||!drawingReady(drawing)} onClick={onSubmit}>Submit my drawing</button>
  </section>;
}
export default DiagramEditor;
