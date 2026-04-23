import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import * as Tone from "tone";
import * as d3 from "d3";

const TAU = 2 * Math.PI;

// --------------------
// Utilities
// --------------------
const utils = {
  calcVal: (pos, x, y) => {
    const raw = (pos * x / TAU) % y, int = Math.floor(raw);
    return { integer: int, decimal: raw - int, raw };
  },
  genBlocks: (start, len, x, y) => {
    const blocks = []; let id = 1, { integer: curr } = utils.calcVal(start, x, y), s = start, l = 1;
    for (let pos = start + 1; pos < start + len; pos++) {
      const { integer: v } = utils.calcVal(pos, x, y);
      if (v !== curr) { blocks.push({ id, value: curr, length: l, start: s, end: pos - 1, sum: curr * l, startMod9: s % 9, endMod9: (pos - 1) % 9 }); id++, curr = v, s = pos, l = 1; }
      else l++;
    }
    blocks.push({ id, value: curr, length: l, start: s, end: start + len - 1, sum: curr * l, startMod9: s % 9, endMod9: (start + len - 1) % 9 });
    return blocks;
  },
  calcTypeB: (pos, x, y, z) => {
    let a = pos, b = a * x, d = b / TAU, e = d % y, f = Math.floor(e), g = e - f, rem = g, res = f;
    if (z?.length) for (let zVal of z) { const h = rem * Math.pow(10, zVal), i = h % y, k = Math.floor(i); rem = i - k; res = k; }
    return { integer: res, decimal: rem, raw: e };
  },
  valToFreq: (v, y, base) => y === 1 ? base : base * ((v + 1) / y),
  freqToNote: (f) => {
    const notes = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"], a4 = 440,
      hs = Math.round(12 * Math.log2(f / a4)), oct = 4 + Math.floor((hs + 9) / 12),
      idx = (hs + 9) % 12;
    return idx < 0 || idx >= notes.length ? "Unknown" : `${notes[idx]}${oct}`;
  },
  simpleNote: (n) => n.replace(/\d+$/, ""),
};

// --------------------
// Higher-Order Input Component
// --------------------
const withLabel = (Component) => ({ label, ...props }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <Component {...props} />
  </div>
);
const InputField = withLabel((props) => 
  props.type === "select" ? (
    <select {...props} className="w-full px-2 py-1 border rounded">
      {props.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  ) : (
    <input {...props} className="w-full px-2 py-1 border rounded" />
  )
);
const Checkbox = withLabel(({ checked, onChange, ...rest }) => (
  <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 text-blue-600 rounded border-gray-300" {...rest} />
));
const Value = ({ label, value, bg = "bg-blue-50" }) => (
  <div className={`${bg} p-1 rounded`}><span className="font-semibold">{label}:</span> {value}</div>
);

// --------------------
// Synth Manager Hook
// --------------------
const useSynthManager = () => {
  const synthRefs = useRef({}),
    seqRefs = useRef({}),
    timeouts = useRef({});
  const updateVolumes = useCallback(() => {
    const cnt = Object.keys(synthRefs.current).length;
    Object.entries(synthRefs.current).forEach(([id, s]) => {
      if (s) s.volume.value = (id==="parent" ? -12 : -18 - (parseInt(id.split("-")[1]) * 2)) - Math.min(6, cnt * 0.8);
    });
  }, []);
  const initSynth = useCallback((id, type, childIdx = 0) => {
    if (synthRefs.current[id]) try { synthRefs.current[id].dispose(); } catch {}
    const osc = type==="parent" ? "sine" : type==="A" ? ["sine","triangle","sine4","sine8","triangle8"][childIdx % 5] : ["sawtooth","square","sawtooth3","pulse","square4"][childIdx % 5];
    const synth = new Tone.Synth({ oscillator: { type: osc }, envelope: { attack: type==="parent" ? 0.02 : 0.03 + childIdx * 0.01, decay: 0.1, sustain: 0.3, release: type==="parent" ? 1.0 : 0.8 - childIdx * 0.05 } }).toDestination();
    synth.volume.value = type==="parent" ? -12 : -18 - childIdx * 2;
    return synthRefs.current[id] = synth;
  }, []);
  const startPlayback = useCallback((id, voice, childIdx = 0) => {
    if (!voice.sequence?.length) return; if (Tone.context.state !== "running") Tone.start();
    const synth = synthRefs.current[id] || initSynth(id, voice.type, childIdx); updateVolumes();
    if (seqRefs.current[id]) { seqRefs.current[id].stop(); seqRefs.current[id].dispose(); delete seqRefs.current[id]; }
    const expanded = [];
    if (voice.type==="B" && voice.zFactors?.length) {
      const total = voice.sequence.reduce((sum, b) => sum + b.length, 0), s = voice.sequence[0].start;
      for (let pos = s; pos < s + Math.min(total,10000); pos++) {
        const block = voice.sequence.find((b) => pos >= b.start && pos <= b.end);
        if (block) { const res = utils.calcTypeB(pos, voice.x, voice.y, voice.zFactors); expanded.push({ value: res.integer, position: pos, blockIndex: voice.sequence.indexOf(block) }); }
      }
    } else voice.sequence.forEach((b, bi) => { for (let i = 0; i < Math.min(b.length,1000); i++) expanded.push({ value: b.value, position: b.start+i, blockIndex: bi }); });
    const noteDur = 60/(voice.tempo*4);
    const seq = new Tone.Sequence((time, idx) => {
      if (idx >= expanded.length) return;
      const note = expanded[idx], freq = utils.valToFreq(note.value, voice.y, voice.baseFrequency);
      synth.triggerAttackRelease(freq, noteDur * 0.8, time);
      setTimeout(() => id==="parent" ? voice.updateVoice({ currentIndex: note.blockIndex, currentPosition: note.position }) : voice.updateChild(parseInt(id.split("-")[1]), note), 0);
    }, Array.from({ length: Math.min(expanded.length,2000) }, (_, i) => i), "16n");
    seqRefs.current[id] = seq; seq.start(0); if (Tone.Transport.state!=="started") Tone.Transport.start();
  }, [initSynth, updateVolumes]);
  const stopPlayback = useCallback((id) => {
    if (seqRefs.current[id]) { seqRefs.current[id].stop(); seqRefs.current[id].dispose(); delete seqRefs.current[id]; }
    if (synthRefs.current[id]) { synthRefs.current[id].triggerRelease();
      timeouts.current[id] = window.setTimeout(() => { synthRefs.current[id]?.dispose(); delete synthRefs.current[id]; }, 1000);
    }
  }, []);
  return { startPlayback, stopPlayback };
};

// --------------------
// D3 Visualizer
// --------------------
const D3Visualizer = ({ actives, history, childCount }) => {
  const svgRef = useRef(null);
  useEffect(() => {
    if (!svgRef.current) return;
    const w=600, h=600, cx=w/2, cy=h/2, outer=Math.min(w,h)/2-40, ringSpace=40,
      circleOrder=["C","G","D","A","E","B","F#","C#","G#","D#","A#","F"],
      getAngle = (n)=> { const idx=circleOrder.indexOf(utils.simpleNote(n)); return idx===-1?0:(idx*30)*Math.PI/180; },
      getPos = (ang, r)=>({x:cx+r*Math.cos(ang-Math.PI/2), y:cy+r*Math.sin(ang-Math.PI/2)});
    const svg = d3.select(svgRef.current).attr("width",w).attr("height",h).attr("viewBox",`0 0 ${w} ${h}`).style("max-width","100%");
    svg.selectAll("*").remove();
    svg.append("circle").attr("cx",cx).attr("cy",cy).attr("r",outer).attr("fill","none").attr("stroke","#CBD5E1").attr("stroke-width",2);
    for(let i=0;i<childCount;i++) svg.append("circle").attr("cx",cx).attr("cy",cy).attr("r",outer-((i+1)*ringSpace)).attr("fill","none").attr("stroke","#CBD5E1").attr("stroke-width",1.5).attr("stroke-opacity",0.7);
    circleOrder.forEach((note,i)=>{
      const ang=(i*30)*Math.PI/180, tPos=getPos(ang,outer+20), lStart=getPos(ang,outer-childCount*ringSpace-20), lEnd=getPos(ang,outer+5);
      svg.append("line").attr("x1",lStart.x).attr("y1",lStart.y).attr("x2",lEnd.x).attr("y2",lEnd.y).attr("stroke","#94A3B8").attr("stroke-width",1).attr("stroke-opacity",0.5);
      svg.append("text").attr("x",tPos.x).attr("y",tPos.y).attr("font-size","12px").attr("text-anchor","middle").attr("dominant-baseline","middle").attr("fill","#475569").text(note);
    });
    const pColor="#1E40AF", cColors=["#DC2626","#047857","#7C3AED","#EA580C","#0284C7"];
    actives.forEach(nData=>{
      const ring = nData.voiceId==="parent" ? outer : outer - ((parseInt(nData.voiceId.split("-")[1])+1)*ringSpace),
            color = nData.voiceId==="parent" ? pColor : cColors[parseInt(nData.voiceId.split("-")[1]) % cColors.length],
            ang=getAngle(nData.note), pos=getPos(ang,ring);
      svg.append("circle").attr("cx",pos.x).attr("cy",pos.y).attr("r",8).attr("fill",color).attr("fill-opacity",0.7).attr("stroke",color).attr("stroke-width",2);
      svg.append("text").attr("x",pos.x).attr("y",pos.y+20).attr("font-size","10px").attr("text-anchor","middle").attr("fill",color).text(nData.note);
    });
    const recent = history.filter(n=>Date.now()-n.time<1000 && actives.some(a=>a.voiceId===n.voiceId));
    for(let i=0;i<recent.length;i++) for(let j=i+1;j<recent.length;j++){
      if(recent[i].voiceId===recent[j].voiceId) continue;
      const n1 = recent[i], n2 = recent[j],
            r1 = n1.voiceId==="parent" ? outer : outer - ((parseInt(n1.voiceId.split("-")[1])+1)*ringSpace),
            r2 = n2.voiceId==="parent" ? outer : outer - ((parseInt(n2.voiceId.split("-")[1])+1)*ringSpace),
            p1 = getPos(getAngle(n1.note), r1), p2 = getPos(getAngle(n2.note), r2),
            gradId = `grad-${n1.id}-${n2.id}`,
            grad = svg.append("defs").append("linearGradient").attr("id",gradId).attr("x1","0%").attr("y1","0%").attr("x2","100%").attr("y2","0%");
      grad.append("stop").attr("offset","0%").attr("stop-color",n1.voiceId==="parent"?pColor:cColors[parseInt(n1.voiceId.split("-")[1]) % cColors.length]);
      grad.append("stop").attr("offset","100%").attr("stop-color",n2.voiceId==="parent"?pColor:cColors[parseInt(n2.voiceId.split("-")[1]) % cColors.length]);
      svg.append("line").attr("x1",p1.x).attr("y1",p1.y).attr("x2",p2.x).attr("y2",p2.y).attr("stroke",`url(#${gradId})`).attr("stroke-width",2).attr("stroke-opacity",0.5);
    }
  }, [actives, history, childCount]);
  return <svg ref={svgRef} />;
};

// --------------------
// Pagination & Table
// --------------------
const Pagination = ({ cp, tp, onPageChange, ipp, onIppChange }) => (
  <div className="flex flex-wrap items-center justify-between mt-4 mb-2">
    <div className="flex items-center">
      <span className="text-sm text-gray-700 mr-2">Page {cp} of {tp}</span>
      <div className="flex space-x-1">
        {["«","‹"].map((s,i)=><button key={s} onClick={()=>onPageChange(i===0?1:cp-1)} disabled={cp===1} className={`px-2 py-1 text-sm rounded ${cp===1?"bg-gray-200 text-gray-400":"bg-blue-500 text-white hover:bg-blue-600"}`}>{s}</button>)}
        {Array.from({ length: Math.min(5,tp) }, (_,i)=>{
          const p = tp<=5 ? i+1 : cp<=3 ? i+1 : cp>=tp-2 ? tp-4+i : cp-2+i;
          return p<1||p>tp?null:<button key={p} onClick={()=>onPageChange(p)} className={`px-3 py-1 text-sm rounded ${cp===p?"bg-blue-600 text-white":"bg-gray-200 text-gray-700 hover:bg-gray-300"}`}>{p}</button>;
        })}
        {["›","»"].map((s,i)=><button key={s} onClick={()=>onPageChange(i===0?cp+1:tp)} disabled={cp===tp} className={`px-2 py-1 text-sm rounded ${cp===tp?"bg-gray-200 text-gray-400":"bg-blue-500 text-white hover:bg-blue-600"}`}>{s}</button>)}
      </div>
    </div>
    <div className="flex items-center mt-2 sm:mt-0">
      <label className="text-sm text-gray-700 mr-2">Rows per page:</label>
      <select value={ipp} onChange={e=>onIppChange(Number(e.target.value))} className="px-2 py-1 text-sm border rounded">
        {[10,20,50,100].map(v=><option key={v} value={v}>{v}</option>)}
      </select>
      <div className="ml-4 flex items-center">
        <label className="text-sm text-gray-700 mr-2">Go to:</label>
        <input type="number" min="1" max={tp} value={cp} onChange={e=>{const p=Number(e.target.value); if(p>=1&&p<=tp) onPageChange(p);}} className="w-12 px-2 py-1 text-sm border rounded" />
      </div>
    </div>
  </div>
);
const SequenceTable = ({ seq, curr, params, pag, onPageChange, onIppChange }) => {
  const start = (pag.currentPage-1)*pag.itemsPerPage, current = seq.slice(start, start+pag.itemsPerPage),
        total = Math.ceil(seq.length/pag.itemsPerPage);
  return (
    <div className="p-4 border rounded-lg mb-6 bg-white overflow-x-auto">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-lg font-semibold">Parent Voice Block Sequence</h2>
        {curr!==undefined && <span className="text-blue-600 font-medium">Playing Block: {curr+1}</span>}
      </div>
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          {["Block","Value","Length","Start","End","Sum","Start Mod 9","End Mod 9","Frequency","Note"].map(h=><th key={h} className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>)}
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {current.map((b,i)=>{
            const freq = utils.valToFreq(b.value, params.y, params.baseFrequency);
            return (
              <tr key={i} className={(start+i)===curr?"bg-blue-100":""}>
                {[
                  b.id, b.value, b.length, b.start, b.end, b.sum, b.startMod9, b.endMod9, `${freq.toFixed(2)} Hz`, utils.freqToNote(freq)
                ].map((d,j)=><td key={j} className={`px-2 py-2 whitespace-nowrap text-sm ${j===1||j===8||j===9?"text-gray-900":"text-gray-500"}`}>{d}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination cp={pag.currentPage} tp={total} onPageChange={onPageChange} ipp={pag.itemsPerPage} onIppChange={onIppChange} />
    </div>
  );
};

// --------------------
// Voice Panels
// --------------------
const VoicePanel = ({ id, title, playing, onToggle, children }) => (
  <div className="p-4 border rounded-lg bg-white mb-6">
    <div className="flex justify-between items-center mb-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      <button onClick={onToggle} className={`px-4 py-2 rounded text-lg font-bold ${playing?"bg-red-600":"bg-green-600"} text-white`}>
        {playing?"⏹️ Stop": "▶️ Play"} {id==="parent"?"Parent Voice":""}
      </button>
    </div>
    {children}
  </div>
);
const RealTime = ({ voice, bg = "bg-blue-50" }) => {
  const { x, y, currentPosition, currentIndex, sequence, baseFrequency, type, zFactors } = voice,
        block = sequence[currentIndex],
        val = type==="B" && zFactors ? utils.calcTypeB(currentPosition, x, y, zFactors).integer : block?.value,
        freq = val!=null ? utils.valToFreq(val, y, baseFrequency) : null;
  return (
    <div className="mt-4 border-t pt-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">Real-time Values:</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
        <Value label="Position" value={currentPosition} bg={bg} />
        <Value label="Block" value={currentIndex+1} bg={bg} />
        <Value label="Value" value={val ?? "N/A"} bg={bg} />
        {freq && <Value label="Frequency" value={`${freq.toFixed(1)} Hz`} bg={bg} />}
        <Value label="n·x/τ" value={(currentPosition*x/TAU).toFixed(6)} bg={bg} />
        <Value label="Decimal" value={utils.calcVal(currentPosition, x, y).decimal.toFixed(6)} bg={bg} />
        {type==="B" && zFactors && zFactors.map((z,i)=><Value key={i} label={`Decimal × 10^${z}`} value={(utils.calcVal(currentPosition,x,y).decimal*Math.pow(10,z)).toFixed(3)} bg={bg} />)}
      </div>
    </div>
  );
};

// --------------------
// Main Component
// --------------------
const TauMusicalPatterns = () => {
  const [params, setParams] = useState({ n:0, length:25560, tempo:113, baseFrequency:100*TAU, x:710, y:9, oscillatorType:"sine" });
  const [childParams, setChildParams] = useState({ childType:"A", childCount:3, scaleFactor:10, zFactor:5, zLevels:1 });
  const [scaling, setScaling] = useState({ frequency:true, bpm:true, length:true });
  const [pag, setPag] = useState({ itemsPerPage:20, currentPage:1 });
  const [parentVoice, setParentVoice] = useState({ playing:false, sequence:[], currentIndex:0, currentPosition:0, ...params, updateVoice: (upd)=>setParentVoice(p=>({...p,...upd})) });
  const [childVoices, setChildVoices] = useState([]);
  const [actives, setActives] = useState([]);
  const [history, setHistory] = useState([]);
  const fadeTimeouts = useRef({});
  const { startPlayback, stopPlayback } = useSynthManager();

  // Initialize audio context
  useEffect(() => {
    Tone.start().then(() => {
      if (Tone.context.state !== "running") Tone.start();
      Tone.Transport.bpm.value = params.tempo;
    });
    return () => Tone.Transport.stop();
  }, []);

  // Update parent voice when params change
  useEffect(() => { 
    try { 
      const blocks = utils.genBlocks(params.n, params.length, params.x, params.y); 
      setParentVoice(p=>({ ...p, sequence:blocks, ...params })); 
      setPag(p=>({...p, currentPage:1})); 
    } catch(e){
      console.error(e);
    } 
  }, [params]);
  
  // Generate child voices
  useEffect(() => {
    if(childParams.childCount<=0){ setChildVoices([]); return; }
    const children = []; 
    for(let i=0;i<childParams.childCount;i++){
      let cx=params.x, cy=params.y, cb=params.baseFrequency, ct=params.tempo, cl=params.length, cz = [];
      const scaleIdx = i+1;
      if(childParams.childType==="A"){
        const divisor = Math.pow(childParams.scaleFactor, scaleIdx);
        cx = params.x/divisor;
        if(scaling.frequency) cb = params.baseFrequency*(params.x/cx);
        if(scaling.bpm) ct = Math.max(1, Math.min(300, params.tempo*(cx/params.x)));
        if(scaling.length) cl = Math.min(100000, Math.floor(params.length*(params.x/cx)));
      } else {
        for(let j=0;j<childParams.zLevels;j++) cz.push((i+1)*childParams.zFactor+j*2);
        if(cz.length){
          if(scaling.frequency) cb = params.baseFrequency/Math.pow(10, cz[0]/10);
          if(scaling.bpm) ct = Math.max(1, Math.min(300, params.tempo/Math.pow(10, cz[0]/20)));
          if(scaling.length) cl = Math.min(100000, Math.floor(params.length*Math.pow(10, cz[0]/30)));
        }
      }
      const blocks = utils.genBlocks(params.n, cl, cx, cy);
      children.push({ 
        id:`child-${i}`, 
        type:childParams.childType, 
        x:cx, 
        y:cy, 
        baseFrequency:cb, 
        tempo:ct, 
        length:cl, 
        zFactors:cz, 
        playing:false, 
        sequence:blocks, 
        currentIndex:0, 
        currentPosition:0, 
        scaleIndex:scaleIdx, 
        updateChild: (idx, note)=>setChildVoices(prev=>{ 
          const upd=[...prev]; 
          if(upd[idx]) upd[idx]={...upd[idx], currentIndex:note.blockIndex, currentPosition:note.position}; 
          return upd; 
        }) 
      });
    }
    setChildVoices(children);
  }, [childParams, params, scaling]);
  
  // Auto-pagination
  useEffect(() => { 
    if(parentVoice.playing){ 
      const t = Math.floor(parentVoice.currentIndex/pag.itemsPerPage)+1; 
      if(t!==pag.currentPage) setPag(p=>({...p,currentPage:t})); 
    } 
  }, [parentVoice.currentIndex, parentVoice.playing, pag.itemsPerPage, pag.currentPage]);
  
  // Note tracking
  const addNote = useCallback((note, vid, freq)=>{
    const t=Date.now(), id=`${vid}-${t}`;
    if(fadeTimeouts.current[vid]) clearTimeout(fadeTimeouts.current[vid]);
    setActives(prev=>[...prev.filter((n)=>n.voiceId!==vid), { note, voiceId:vid, frequency:freq, time:t, id }]);
    setHistory(prev=>{ const nH=[...prev, { note, voiceId:vid, frequency:freq, time:t, id }]; return nH.length>100?nH.slice(-100):nH; });
    fadeTimeouts.current[vid]=window.setTimeout(()=>setActives(prev=>prev.filter((n)=>n.voiceId!==vid)),5000);
  }, []);
  
  // Track parent notes
  useEffect(()=>{ 
    if(!parentVoice.playing)return; 
    const b = parentVoice.sequence[parentVoice.currentIndex]; 
    if(b){ 
      const f = utils.valToFreq(b.value, parentVoice.y, parentVoice.baseFrequency); 
      addNote(utils.freqToNote(f), "parent", f); 
    } 
  }, [parentVoice.currentIndex, parentVoice.playing, parentVoice, addNote]);
  
  // Track child notes
  useEffect(()=>{ 
    childVoices.forEach(child=>{ 
      if(!child.playing)return; 
      let f; 
      if(child.type==="A"){ 
        const b = child.sequence[child.currentIndex]; 
        if(!b)return; 
        f = utils.valToFreq(b.value, child.y, child.baseFrequency); 
      } else { 
        const r = utils.calcTypeB(child.currentPosition, child.x, child.y, child.zFactors); 
        f = utils.valToFreq(r.integer, child.y, child.baseFrequency); 
      } 
      addNote(utils.freqToNote(f), child.id, f); 
    }); 
  }, [childVoices, addNote]);
  
  // Calculate pagination
  const totalPages = useMemo(()=>Math.ceil(parentVoice.sequence.length/pag.itemsPerPage), [parentVoice.sequence, pag.itemsPerPage]);
  const goToPage = (p)=> setPag(prev=>({...prev, currentPage: Math.max(1, Math.min(p, totalPages))}));
  
  return (
    <div className="max-w-6xl mx-auto p-4 bg-gray-50 rounded-lg shadow-lg">
      {/* Header & Controls */}
      <div className="text-center mb-4">
        <h1 className="text-3xl font-bold mb-2">Tau Musical Pattern Explorer</h1>
        <p className="text-gray-600">Explore the musical properties of the tau block pattern</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <button onClick={()=>{
            if(!parentVoice.playing){ 
              setParentVoice(p=>({...p, playing:true})); 
              startPlayback("parent", parentVoice); 
            }
            childVoices.forEach((_,i)=>{ 
              if(!childVoices[i].playing){ 
                setTimeout(()=>{ 
                  setChildVoices(prev=>{ 
                    const u=[...prev]; 
                    u[i].playing=true; 
                    return u; 
                  }); 
                  startPlayback(`child-${i}`, childVoices[i], i); 
                }, i*100); 
              } 
            });
          }} className="bg-green-600 text-white px-4 py-2 rounded font-bold">
            ▶️ Play All Voices
          </button>
          <button onClick={()=>{
            if(parentVoice.playing){ 
              stopPlayback("parent"); 
              setParentVoice(p=>({...p, playing:false, currentIndex:0})); 
            }
            childVoices.forEach((child, i)=>{ 
              if(child.playing){ 
                stopPlayback(child.id); 
                setChildVoices(prev=>{ 
                  const u=[...prev]; 
                  u[i].playing=false; 
                  return u; 
                }); 
              } 
            });
            Tone.Transport.stop();
          }} className="bg-red-600 text-white px-4 py-2 rounded font-bold">
            ⏹️ Stop All Voices
          </button>
          <button onClick={()=>{
            if(parentVoice.playing){ 
              stopPlayback("parent"); 
              setParentVoice(p=>({...p, playing:false, currentIndex:0})); 
            }
            childVoices.forEach((child, i)=> child.playing && stopPlayback(child.id));
            Tone.Transport.stop();
            setParams({ n:0, length:25560, tempo:113, baseFrequency:100*TAU, x:710, y:9, oscillatorType:"sine" });
            setChildParams(childParams.childType==="A" 
              ? { childType:"A", childCount:3, scaleFactor:10, zFactor:5, zLevels:1 } 
              : { childType:"B", childCount:3, scaleFactor:10, zFactor:5, zLevels:1 });
            setScaling({ frequency:true, bpm:true, length:true });
            setPag({ itemsPerPage:20, currentPage:1 });
          }} className="bg-blue-600 text-white px-4 py-2 rounded font-bold">
            ↻ Reset to Tau Defaults
          </button>
        </div>
      </div>

      {/* Parent Voice Panel */}
      <VoicePanel 
        id="parent" 
        title="Parent Voice" 
        playing={parentVoice.playing} 
        onToggle={()=>{
          if(parentVoice.playing) {
            stopPlayback("parent");
            setParentVoice(p=>({...p, playing:false, currentIndex:0}));
          } else {
            setParentVoice(p=>({...p, playing:true}));
            startPlayback("parent", parentVoice);
          }
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2">
          <InputField 
            label="Starting Position (n)" 
            type="number" 
            value={params.n} 
            onChange={(e)=>setParams(p=>({...p, n:Number(e.target.value)}))} 
          />
          <InputField 
            label="Sequence Length" 
            type="number" 
            min={1} 
            value={params.length} 
            onChange={(e)=>setParams(p=>({...p, length:Number(e.target.value)}))} 
          />
          <InputField 
            label="Frequency Parameter (x)" 
            type="number" 
            step="0.00001" 
            value={params.x} 
            onChange={(e)=>setParams(p=>({...p, x:Number(e.target.value)}))} 
          />
          <InputField 
            label="Modulation (y)" 
            type="number" 
            min={1} 
            value={params.y} 
            onChange={(e)=>setParams(p=>({...p, y:Number(e.target.value)}))} 
          />
          <InputField 
            label="Tempo (BPM)" 
            type="number" 
            min={20} 
            max={300} 
            value={params.tempo} 
            onChange={(e)=>setParams(p=>({...p, tempo:Number(e.target.value)}))} 
          />
          <InputField 
            label="Base Frequency (Hz)" 
            type="number" 
            min={20} 
            max={2000} 
            step="0.01" 
            value={params.baseFrequency} 
            onChange={(e)=>setParams(p=>({...p, baseFrequency:Number(e.target.value)}))} 
          />
          <InputField 
            label="Oscillator Type" 
            type="select" 
            value={params.oscillatorType} 
            onChange={(e)=>setParams(p=>({...p, oscillatorType:e.target.value}))}
            options={[
              { value:"sine", label:"Sine (Smooth)" },
              { value:"triangle", label:"Triangle (Warmer)" },
              { value:"sawtooth", label:"Sawtooth (Bright)" },
              { value:"square", label:"Square (Electronic)" },
            ]}
          />
          <div className="flex items-end mt-2">
            <div className="ml-4 text-sm text-gray-600">
              Blocks: {parentVoice.sequence.length} {parentVoice.sequence.reduce((s,b)=>s+b.length,0)>=710 && <span className="ml-2 text-green-600">(Contains 710-cycle)</span>}
            </div>
          </div>
        </div>
        {parentVoice.playing && <RealTime voice={parentVoice} />}
      </VoicePanel>

      {/* Child Voice Settings */}
      <div className="mb-6 p-4 border rounded-lg bg-white">
        <h2 className="text-xl font-semibold mb-4">Child Voices</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2">
          <InputField 
            label="Child Type" 
            type="select" 
            value={childParams.childType} 
            onChange={(e) => setChildParams((prev) => ({ ...prev, childType: e.target.value }))} 
            options={[
              { value:"A", label:"Type A: Frequency Division" },
              { value:"B", label:"Type B: Remainder Scaling" },
            ]} 
          />
          <InputField 
            label="Number of Child Voices" 
            type="number" 
            min={0} 
            max={10} 
            value={childParams.childCount} 
            onChange={(e) => setChildParams((prev) => ({ ...prev, childCount: Number(e.target.value) }))} 
          />
          {childParams.childType==="A" ? (
            <InputField 
              label="Scale Factor" 
              type="number" 
              min={2} 
              value={childParams.scaleFactor} 
              onChange={(e) => setChildParams((prev) => ({ ...prev, scaleFactor: Number(e.target.value) }))} 
            />
          ) : (
            <>
              <InputField 
                label="Z Factor" 
                type="number" 
                min={1} 
                value={childParams.zFactor} 
                onChange={(e) => setChildParams((prev) => ({ ...prev, zFactor: Number(e.target.value) }))} 
              />
              <InputField 
                label="Z Levels" 
                type="number" 
                min={1} 
                max={5} 
                value={childParams.zLevels} 
                onChange={(e) => setChildParams((prev) => ({ ...prev, zLevels: Number(e.target.value) }))} 
              />
            </>
          )}
          <div className="col-span-2 mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Child Scaling Options</label>
            <div className="ml-1 grid grid-cols-1 md:grid-cols-4 gap-2">
              <Checkbox 
                label="All" 
                checked={Object.values(scaling).every(Boolean)} 
                onChange={()=>setScaling({ 
                  frequency: !Object.values(scaling).every(Boolean), 
                  bpm: !Object.values(scaling).every(Boolean), 
                  length: !Object.values(scaling).every(Boolean) 
                })} 
              />
              <Checkbox 
                label="Frequency" 
                checked={scaling.frequency} 
                onChange={()=>setScaling(s=>({...s, frequency:!s.frequency}))} 
              />
              <Checkbox 
                label="Tempo" 
                checked={scaling.bpm} 
                onChange={()=>setScaling(s=>({...s, bpm:!s.bpm}))} 
              />
              <Checkbox 
                label="Length" 
                checked={scaling.length} 
                onChange={()=>setScaling(s=>({...s, length:!s.length}))} 
              />
            </div>
          </div>
        </div>
      </div>

      {/* Child Voice Cards */}
      {childVoices.length>0 && (
        <div className="space-y-4 mb-6">
          {childVoices.map((child,i)=>(
            <VoicePanel 
              key={child.id} 
              id={child.id} 
              title={`Child Voice ${i+1}`} 
              playing={child.playing} 
              onToggle={()=>{
                if(child.playing) {
                  stopPlayback(child.id);
                  setChildVoices(prev=>{ 
                    const u=[...prev]; 
                    u[i].playing=false; 
                    return u; 
                  });
                } else {
                  setChildVoices(prev=>{ 
                    const u=[...prev]; 
                    u[i].playing=true; 
                    return u; 
                  });
                  startPlayback(child.id, child, i);
                }
              }}
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                <div><span className="font-medium">x:</span> {child.x.toFixed(6)}</div>
                <div><span className="font-medium">y:</span> {child.y}</div>
                <div><span className="font-medium">Base Freq:</span> {child.baseFrequency.toFixed(2)} Hz ({utils.freqToNote(child.baseFrequency)})</div>
                {scaling.bpm && <div><span className="font-medium">Tempo:</span> {child.tempo.toFixed(1)} BPM</div>}
                {scaling.length && <div><span className="font-medium">Length:</span> {child.length}</div>}
                <div><span className="font-medium">Blocks:</span> {child.sequence.length}</div>
              </div>
              {child.playing && <RealTime voice={child} bg="bg-green-50" />}
            </VoicePanel>
          ))}
        </div>
      )}

      {/* Circle Visualization */}
      <div className="flex flex-col items-center mb-6">
        <h2 className="text-xl font-semibold mb-4">Circle of Fifths Visualization</h2>
        <div className="border rounded-lg bg-white p-4 flex justify-center">
          <D3Visualizer actives={actives} history={history} childCount={childVoices.length} />
        </div>
        <div className="mt-4 text-sm text-gray-600">
          Notes appear on the circle as they're played. Connections show harmonies between voices.
        </div>
      </div>

      {/* Block Table with Pagination */}
      {parentVoice.sequence.length>0 && (
        <SequenceTable 
          seq={parentVoice.sequence} 
          curr={parentVoice.playing ? parentVoice.currentIndex : undefined} 
          params={params} 
          pag={pag} 
          onPageChange={goToPage} 
          onIppChange={(v)=>setPag(p=>({...p, itemsPerPage:v}))} 
        />
      )}
    </div>
  );
};

export default TauMusicalPatterns;