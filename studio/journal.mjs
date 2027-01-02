export function journal({anchor,position='after',title='Scenario notebook',hint,fields=()=>[],read=()=>[],restore,rerun,style,css,review=false,dark=false,name,enabled=()=>true,init=()=>{},onSave=()=>{}}){
 if(!anchor)return;
 const host=document.createElement('run-journal');
 if(dark)host.setAttribute('dark','');
 const root=host.attachShadow({mode:'open'}),sheet=document.createElement(css?'link':'style');
 if(css){sheet.rel='stylesheet';sheet.href=css}else sheet.textContent=style;
 const ui=document.createElement('details');
 ui.innerHTML='<summary><b></b><span>0 / 8</span></summary><main><p class="intro"></p><label>Snapshot name<input maxlength="72" autocomplete="off"></label><label class="reflect">Observation<textarea maxlength="1200" rows="2" placeholder="What changed? What would you try next?"></textarea></label><label class="rating">Self-check<select><option>Practicing</option><option>Revisit</option><option>Confident</option></select></label><nav><button class="primary save">Capture snapshot</button><button class="export">Export JSON</button><button class="inspect" aria-controls="report-box" aria-expanded="false">Copy snapshots</button></nav><div id="report-box" hidden><label>Include<select class="include"><option value="pair">Selected comparison</option><option value="reference">Reference only</option><option value="all">All snapshots</option></select></label><label>Format<select class="format"><option value="text">Readable text</option><option value="json">JSON</option></select></label><label class="report-label">Snapshot preview<textarea class="report-text" readonly rows="6" spellcheck="false"></textarea></label><nav><button class="select-report">Select all text</button><button class="close-report">Close preview</button></nav><p role="status" class="report-status"></p></div><div class="feedback"><p class="notice" role="status"></p><button class="undo" type="button" hidden>Undo removal</button></div><section hidden><div class="line"><label>Reference<select class="left"></select></label><label>Compare with<select class="right"></select></label></div><nav><button class="repeat">Restore reference</button><button class="delta" aria-pressed="false">Changes only</button><button class="remove">Remove reference</button></nav><p class="total"></p><div class="output" role="region" aria-label="Snapshot comparison" tabindex="0"><table><thead></thead><tbody></tbody></table></div></section></main>';
 root.append(sheet,ui);anchor[position](host);
 const $=s=>ui.querySelector(s),note=$('textarea'),label=$('input'),rating=$('.rating select'),left=$('.left'),right=$('.right'),save=$('.save'),repeat=$('.repeat'),delta=$('.delta'),msg=$('.notice');
 const records=[],undo=$('.undo');
 let seq=0,changes=false,removed=null;
 function forgetRemoval(){removed=null;undo.hidden=true}
 $('b').textContent=title;
 $('.intro').textContent=hint+' Keep up to eight snapshots on this page until you leave. JSON includes entered values and result excerpts. File attachments are omitted.';
 $('.rating').hidden=!review;
 if(review)note.placeholder='What did you predict? Explain the result or flag a point to revisit.';
 if(rerun)repeat.textContent='Restore & run';
 const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
 const fieldName=(f,i)=>clean(f.getAttribute('aria-label')||f.labels?.[0]?.childNodes[0]?.textContent||f.placeholder||f.id||f.name).slice(0,70)||'Field '+(i+1);
 const create=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
 const option=t=>t.id+' · '+t.name;
 const view=$('.inspect'),report=$('#report-box'),output=$('.report-text'),scope=$('.include'),format=$('.format'),info=$('.report-status');
 const asJSON=records=>JSON.stringify({version:1,title:document.title,records},null,2);
 const fieldsOf=s=>[['Observation',s.note],...(review?[['Self-check',s.rating]]:[]),...s.inputs.map(x=>[x.label,x.display]),...s.results];
 function showReport(){
  if(report.hidden)return;
  const ref=records[left.selectedIndex],other=records[right.selectedIndex];
  scope.options[0].disabled=!other;
  if(!other&&scope.value==='pair')scope.value='reference';
  const selected=scope.value==='all'?records:scope.value==='pair'?[ref,other]:[ref];
  output.value=format.value==='json'?asJSON(selected):selected.map(r=>[
    option(r),...fieldsOf(r).map(([k,v])=>k+': '+(v===''?'(blank)':v))
  ].join('\n')).join('\n\n');
  info.textContent=selected.length+(selected.length===1?' snapshot.':' snapshots.')+' Includes inputs and results, even in Changes only mode. Review before copying.';
 }
 function closeReport(){
  report.hidden=true;output.value='';info.textContent='';
  view.setAttribute('aria-expanded','false');view.textContent='Copy snapshots';
 }
 function openReport(fallback=false){
  report.hidden=false;
  scope.value=fallback?'all':right.selectedIndex<0?'reference':'pair';
  format.value=fallback?'json':'text';
  view.setAttribute('aria-expanded','true');view.textContent='Hide preview';
  showReport();scope.focus();
 }
 scope.onchange=format.onchange=showReport;
 view.onclick=()=>{if(report.hidden)openReport();else closeReport()};
 $('.select-report').onclick=()=>{output.focus();output.select();info.textContent='Text selected. Use Copy to keep it.'};
 $('.close-report').onclick=()=>{closeReport();view.focus()};
 function display(){
   showReport();
   const a=records[left.selectedIndex],b=records[right.selectedIndex];
   if(!a)return;
   const rows=fieldsOf;
   function map(s){
     const data=new Map();
     for(const [key,value] of rows(s)){let k=key,i=1;while(data.has(k))k=key+' ('+(++i)+')';data.set(k,value)}
     return data
   }
   const aMap=map(a),bMap=b?map(b):new Map();
   const header=create('tr','');header.append(create('th','Field'),create('th',option(a)));if(b)header.append(create('th',option(b)));$('thead').replaceChildren(header);
   const body=$('tbody');body.replaceChildren();
   const keys=new Set([...aMap.keys(),...bMap.keys()]);let n=0;
   for(const k of keys){
    const diff=b&&aMap.get(k)!==bMap.get(k);if(diff)n++;else if(b&&changes)continue;
    const tr=create('tr',''),th=create('th',k);th.scope='row';tr.append(th);if(diff)tr.className='changed';
    for(const m of b?[aMap,bMap]:[aMap]){
      const td=create('td',''),v=m.get(k)??'—',block=create('div',v===''?'(blank)':String(v).length>4500?String(v).slice(0,4500)+'…':v);if(String(v).length>120)block.tabIndex=0;
      td.append(block);tr.append(td)
    }
    body.append(tr)
   }
   $('.total').textContent=b?n+' of '+keys.size+' fields changed · Δ marks differences':'Capture another snapshot to compare values.';
   delta.hidden=right.parentNode.hidden=!b;
   repeat.hidden=!restore&&!a.inputs.length;
 }
 function draw(reference=records[left.selectedIndex],comparison=records.at(-1)){
   $('summary span').textContent=records.length+' / 8';$('section').hidden=!records.length;
   view.disabled=!records.length;
   if(!records.length)closeReport();
   $('.export').disabled=!records.length;save.disabled=records.length>=8;
   label.placeholder=(name||'Run')+' '+(seq+1);
   for(const s of [left,right])s.replaceChildren(...records.map((r,i)=>new Option(option(r),i)));
   left.selectedIndex=reference?records.indexOf(reference):0;
   if(left.selectedIndex<0&&records.length)left.selectedIndex=0;
   right.selectedIndex=records.indexOf(comparison);
   if(right.selectedIndex<0||left.selectedIndex===right.selectedIndex){
    right.selectedIndex=records.findIndex((_,i)=>i!==left.selectedIndex);
   }
   if(records.length)display();else{$('tbody').replaceChildren();$('thead').replaceChildren()}
 }
 function clear(){forgetRemoval();changes=false;delta.setAttribute('aria-pressed','false');records.length=0;seq=0;draw();label.value=note.value=msg.textContent='';rating.selectedIndex=0}
 save.onclick=()=>{
  if(!enabled()){msg.textContent='Wait for the current calculation to finish.';return}
  const nodes=Array.from(fields()).filter(f=>!['password','hidden','submit','button'].includes(f.type));
  if(nodes.reduce((n,f)=>n+f.value.length,0)>500000){msg.textContent='Use a smaller input to capture this run (500,000 characters maximum).';return}
  const fileRefs=new Map();
  const inputs=nodes.map((f,i)=>{
   const choice=['radio','checkbox'].includes(f.type),file=f.type==='file';
   if(file)fileRefs.set(i,f.files);
   const value=file?f.files.length:choice?f.checked:f.value;
   const display=file?value+' selected':choice?(value?'On':'Off'):f.selectedOptions?.[0]?.textContent||value;
   return {label:fieldName(f,i),value,display}
  });
  const results=read().slice(0,90).map(([k,v])=>[clean(k).slice(0,100),String(v??'').trim().slice(0,4000)]);
  const record={id:++seq,name:label.value.trim()||label.placeholder,note:note.value.trim(),...(review?{rating:rating.value}:{}),time:new Date().toISOString(),inputs,results};
  Object.defineProperty(record,'apply',{value:()=>{
   nodes.forEach((f,i)=>{
    const v=inputs[i].value;
    if(f.type==='file')f.files=fileRefs.get(i);
    else if(['checkbox','radio'].includes(f.type))f.checked=v;
    else f.value=v;
   });
   for(const f of nodes){
     f.dispatchEvent(new Event('input',{bubbles:true}));
     f.dispatchEvent(new Event('change',{bubbles:true}));
   }
   if(restore)restore(record);if(rerun&&!rerun.disabled)rerun.click();
  }});
  forgetRemoval();records.push(record);label.value=note.value='';rating.selectedIndex=0;onSave(record);draw();msg.textContent='Captured '+option(record)+'.';
 };
 left.onchange=right.onchange=event=>{
  if(records.length>1&&left.selectedIndex===right.selectedIndex){
   const other=event.target===left?right:left;
   other.selectedIndex=records.findIndex((_,i)=>i!==event.target.selectedIndex);
   msg.textContent='Showing two different snapshots. '+(other===right?'Comparing with ':'Reference set to ')+option(records[other.selectedIndex])+'.';
  }
  display();
 };
 delta.onclick=()=>{changes=!changes;delta.setAttribute('aria-pressed',String(changes));display()};
 repeat.onclick=()=>{const r=records[+left.value];if(!enabled()){msg.textContent='Wait for the current calculation to finish.';return}r.apply();msg.textContent='Restored controls for '+option(r)+'.'};
 $('.remove').onclick=()=>{
  const index=left.selectedIndex;
  if(index<0)return;
  const comparison=records[right.selectedIndex];
  const [record]=records.splice(index,1);
  removed={index,record,comparison};
  draw(records.find(r=>r!==comparison)||records[0],comparison);
  msg.textContent='Removed '+option(record)+'. Undo before capturing or removing another snapshot.';
  undo.hidden=false;
  undo.focus();
 };
 undo.onclick=()=>{
  if(!removed)return;
  const {index,record,comparison}=removed;
  forgetRemoval();
  records.splice(index,0,record);
  draw(record,comparison);
  msg.textContent='Recovered '+option(record)+'.';
  left.focus();
 };
 $('.export').onclick=()=>{
  let url;
  try{
   const a=create('a','');
   url=URL.createObjectURL(new Blob([asJSON(records)],{type:'application/json'}));
   a.download=(document.title.replace(/[^a-z0-9]+/gi,'-').slice(0,50)||'lab')+'-snapshots.json';
   a.href=url;a.click();
  }catch{
   openReport(true);
   output.focus();output.select();
   info.textContent='Download unavailable. Copy the selected JSON to keep all snapshots.';
  }finally{if(url)setTimeout(()=>URL.revokeObjectURL(url),30000)}
 };
 ui.addEventListener('keydown',e=>e.stopPropagation());
 addEventListener('pagehide',clear);init(clear);draw();return host
}
