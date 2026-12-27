import{pack as w,example as L,maxFile as T}from"./app.mjs";import{download as S,archive as B}from"./common.mjs";function P(){const n=e=>document.getElementById(e);let a=[],d=0;const h=n("list"),u=n("all"),l=n("source"),f=n("limit"),p=n("alert");function r(e){d++,a=[],h.replaceChildren(),p.hidden=!0,u.disabled=!0,n("count").textContent="0 files",n("feedback").textContent="Split the chat to see file sizes and pair ranges here.",e&&(n("origin").textContent=e)}function m(e){p.textContent=e,p.hidden=!1}function s(e,i,t){let o=document.createElement(e);return t&&(o.className=t),o.textContent=i,o}function v(){r();const e=Number(f.value);try{a=w(l.value,e)}catch(t){m(t.message);return}const i=a.at(-1).end;n("count").textContent=a.length+(a.length===1?" file":" files"),n("feedback").textContent=i+(i===1?" complete pair":" complete pairs")+" \xB7 "+a.reduce((t,o)=>t+o.bytes,0).toLocaleString("en-US")+" bytes of JSON",h.replaceChildren(...a.map((t,o)=>{const y=s("div","","part"),E=s("div",""),g=s("button","Save"),C=s("span","","bar"),c=document.createElement("meter");c.min=0,c.max=e,c.value=t.bytes,c.setAttribute("aria-label","Bytes used in "+t.name),C.append(c);const k=t.start===t.end?"Pair "+t.start:"Pairs "+t.start+"\u2013"+t.end;return E.append(s("b",t.name),s("small",k+" \xB7 "+t.bytes.toLocaleString("en-US")+" bytes")),g.setAttribute("aria-label","Save "+t.name),g.addEventListener("click",()=>S(new Blob([t.json],{type:"application/json"}),t.name)),y.append(s("span",String(o+1).padStart(2,"0"),"number"),E,g,C),y})),u.disabled=!1}function b(){r("Example chat"),l.value=JSON.stringify(L,null,2),f.value="380",v()}async function x(e){if(!e)return;r("Selecting file");const i=d;try{if(e.size>T)throw Error();const t=new TextDecoder("utf-8",{fatal:!0}).decode(await e.arrayBuffer());if(i!==d)return;l.value=t,n("origin").textContent=e.name,v()}catch{if(i!==d)return;n("origin").textContent="Previous input",m("Choose a valid UTF-8 file up to 4 MB. Your previous input is still here.")}}l.addEventListener("input",()=>r("Edited text")),f.addEventListener("input",()=>r()),n("split").onclick=v,n("sample").onclick=b,n("clear").onclick=()=>{r("Empty"),l.value="",n("file").value="",l.focus()},n("open").onclick=()=>n("file").click(),n("file").onchange=e=>{const i=e.target.files[0];e.target.value="",x(i)},window.addEventListener("dragover",e=>{e.dataTransfer.types.includes("Files")&&e.preventDefault()}),window.addEventListener("drop",e=>{e.dataTransfer.files.length&&(e.preventDefault(),e.dataTransfer.files.length===1?x(e.dataTransfer.files[0]):(r("Previous input"),m("Drop one chat at a time.")))}),u.onclick=()=>{a.length&&S(B(a),"chat-parts.zip")},window.addEventListener("pagehide",()=>{l.value="",r("Empty")}),b()}export{P as mount};


// Find a safe minimum by measuring each intact pair through the existing packer.
const source = document.getElementById('source');
const limit = document.getElementById('limit');
const fit = document.createElement('button');
fit.type = 'button';
fit.className = 'secondary';
fit.textContent = 'Fit largest pair';
const panel = document.createElement('div');
panel.className = 'session-extra';
const note = document.createElement('p');
note.setAttribute('role','status');
panel.append(fit,note);
limit.closest('.actions').after(panel);
for (const field of [source,limit]) field.addEventListener('input',()=>{note.textContent='';});
for (const id of ['sample','clear','open']) document.getElementById(id).addEventListener('click',()=>{note.textContent='';});
fit.onclick = () => {
  try {
    const chunks = w(source.value,1000000);
    let minimum = 0;
    for (const chunk of chunks) {
      const messages = JSON.parse(chunk.json);
      for (let i=0;i<messages.length;i+=2) {
        const size = new TextEncoder().encode(JSON.stringify(messages.slice(i,i+2))).length;
        minimum = Math.max(minimum,size);
      }
    }
    limit.value = minimum;
    limit.dispatchEvent(new Event('input',{bubbles:true}));
    note.textContent = 'Smallest safe limit — '+minimum+' bytes. Split again to refresh the files.';
    limit.focus();
  } catch(error) { note.textContent = error.message; }
};
