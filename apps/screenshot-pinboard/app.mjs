import { bitmapBlob,openRaster } from './common.mjs';
import { element,save } from './ui.mjs';

function baseCanvas(bitmap) {
  const scale = Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1,Math.round(bitmap.width*scale));
  canvas.height = Math.max(1,Math.round(bitmap.height*scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return canvas;
}

export function wrapNote(note,limit) {
  const words = note.match(/\S+/g) ?? [];
  const lines = [];
  let line = '';
  for (const word of words) {
    if (line && line.length+word.length+1>limit) {
      lines.push(line);
      line='';
    }
    const parts=Array.from(word);
    while (parts.length>limit) lines.push(parts.splice(0,limit).join(''));
    line+=(line?' ':'')+parts.join('');
  }
  if (line) lines.push(line);
  return lines;
}

function createBoard(root,source) {
  const drawing=element('canvas',root,{class:'pin-surface',role:'img','aria-label':'Screenshot preview with numbered annotations',
    width:String(source.width),height:String(source.height)});
  const noteStatus=element('p',root,{role:'status',class:'help',text:'0 annotations'});
  const panel=element('div',root,{class:'pin-fields'});
  const xField=element('div',panel);
  element('label',xField,{for:'pin-x',text:'Horizontal position (%)'});
  const x=element('input',xField,{id:'pin-x',type:'number',min:'0',max:'100',step:'.1',value:'50'});
  const yField=element('div',panel);
  element('label',yField,{for:'pin-y',text:'Vertical position (%)'});
  const y=element('input',yField,{id:'pin-y',type:'number',min:'0',max:'100',step:'.1',value:'50'});
  element('label',root,{for:'pin-text',text:'Annotation text'});
  const caption=element('input',root,{id:'pin-text',maxlength:'120'});
  const actions=element('div',root,{class:'actions'});
  const add=element('button',actions,{type:'button',class:'secondary',text:'Add annotation'});
  const download=element('button',actions,{type:'button',class:'secondary',text:'Download PNG',disabled:''});
  const listing=element('ul',root,{class:'pin-notes','aria-label':'Annotations'});
  const pins=[];
  let removed;
  const undo=element('button',actions,{type:'button',class:'secondary',text:'Restore removed note',disabled:''});
  undo.onclick=()=>{
    if(!removed||pins.length>=20)return;
    pins.splice(removed.index,0,removed.pin);
    removed=null;
    draw();
    caption.focus();
  };

  function draw() {
    const ctx=drawing.getContext('2d');
    ctx.drawImage(source,0,0);
    const radius=Math.max(5,Math.min(15,source.width/30,source.height/15));
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font='bold '+Math.round(radius)+'px system-ui';
    for (const [index,pin] of pins.entries()) {
      const left=Math.min(source.width-radius,Math.max(radius,source.width*pin.x/100));
      const top=Math.min(source.height-radius,Math.max(radius,source.height*pin.y/100));
      ctx.beginPath();
      ctx.arc(left,top,radius-1,0,Math.PI*2);
      ctx.fillStyle='#9d2f53';
      ctx.fill();
      ctx.strokeStyle='#fff';
      ctx.lineWidth=2;
      ctx.stroke();
      ctx.fillStyle='#fff';
      ctx.fillText(String(index+1),left,top);
    }
    listing.replaceChildren();
    for (const [index,pin] of pins.entries()) {
      const row=element('li',listing);
      element('span',row,{text:(index+1)+'. '+pin.note});
      const remove=element('button',row,{type:'button',class:'secondary','aria-label':'Remove annotation '+(index+1),text:'Remove'});
      remove.addEventListener('click',()=>{
        removed={index,pin:pins[index]};
        pins.splice(index,1);
        draw();
        add.focus();
      });
    }
    undo.disabled=!removed||pins.length>=20;
    download.disabled=!pins.length;
    noteStatus.textContent=pins.length+(pins.length===1?' annotation':' annotations');
  }

  drawing.addEventListener('click',event=>{
    const bounds=drawing.getBoundingClientRect();
    x.value=((event.clientX-bounds.left)/bounds.width*100).toFixed(1);
    y.value=((event.clientY-bounds.top)/bounds.height*100).toFixed(1);
    caption.focus();
  });
  add.addEventListener('click',()=>{
    const note=caption.value.trim();
    if (!note || !x.value || !y.value || !x.validity.valid || !y.validity.valid || pins.length>=20) {
      noteStatus.textContent='Use a note, positions from 0 to 100, and up to 20 annotations.';
      return;
    }
    pins.push({x:Number(x.value),y:Number(y.value),note});
    caption.value='';
    draw();
    caption.focus();
  });
  download.addEventListener('click',async ()=>{
    const output=document.createElement('canvas');
    output.width=Math.max(drawing.width,420);
    const wrap=Math.min(100,Math.floor((output.width-32)/10));
    const legend=pins.flatMap((pin,index)=>wrapNote((index+1)+'. '+pin.note,wrap));
    output.height=drawing.height+24+legend.length*22;
    const ctx=output.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,output.width,output.height);
    ctx.drawImage(drawing,0,0);
    ctx.fillStyle='#13263a';
    ctx.font='16px system-ui';
    for (const [index,line] of legend.entries()) ctx.fillText(line,16,drawing.height+22+index*22,output.width-32);
    try {
      const blob=await bitmapBlob(output);
      save('screenshot-pinboard.png',blob,'image/png');
    } catch (error) {
      noteStatus.textContent=error.message;
    }
  });
  draw();
}

export async function solve({ files }) {
  if (files.length!==1) throw new Error('Choose one image for markup.');
  const bitmap=await openRaster(files[0]);
  let source;
  try {
    if (bitmap.width<16 || bitmap.height<16) throw new Error('Choose an image at least 16 pixels wide and high.');
    source=baseCanvas(bitmap);
  } finally {
    bitmap.close();
  }
  return { summary:'Screenshot ready for annotations',
    note:'Click the preview or use the position fields to place a marker. The PNG includes numbered notes below the screenshot.',
    render:root=>createBoard(root,source) };
}

export const app={
  slug:'screenshot-pinboard',title:'Screenshot Pinboard',theme:'berry',layout:'wide',action:'Open screenshot',
  description:'Place numbered notes on a screenshot and export a single annotated image for a client or QA handoff.',
  fields:[{id:'files',label:'Screenshot image',kind:'files',types:'image/png,image/jpeg,image/webp',wide:true}],
  sample:{files:[['example-board.png',{base64:'iVBORw0KGgoAAAANSUhEUgAAAUAAAACqCAIAAABTWgGtAAAC50lEQVR4nO3ToU1EYRBG0S2DDqiASpDUgENRBBaLoQNCEVsKBkEDuDUTzAv7fu5yklPAJN/cw8fnFxB1WH4BsJmAIUzAECZgCBMwhAkYwgQMYQKGMAFDmIAhbHvAVzd3wK8QMIQJGMIEDGEChjABQ5iAIUzAECZgCBMwhAkYwgQMYQKGMAFDmIAhTMAQJmAIEzCECRjCBAxhAoYwAUOYgCFMwBAmYAgTMIQJGMIWBAwsJ2AIEzCECRjCBAxhAoYwAUOYgCFMwBAmYAjbHvD1/cP/tHwzOBHwHgE/vbzBTwQsYMIELGDCBCxgwgQsYMIELGDCBCxgwgQsYMIELGDCBPzXA4YzEbCACROwgAkTsIAJE7CACROwgAkTsIAJE7CACRPwHgE/v75z2QScIWAmAWcImEnAGQJmEnCGgJkEnCFgJgFnCJhJwBkCZhJwhoCZBJwhYCYBZ6yaCiYBC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDABC5gwAQuYMAELmDAB7xHw8fGWk+VPf0kELGABhwlYwAIOE7CABRwmYAELOEzAAhZwmIAFLOAwAQtYwGECFrCAwwQsYAGHCVjAAg4TsIAFHCZgAQs4TMACFnCYgAUs4DABC1jAYQIWsIDDBCxgAYcJWMACDhOwgAUcJmABCzhMwAIWcJiABSzgMAELWMBhAhawgMMELGABhwlYwAIOE/AeAcOZCFjAhAlYwIQJWMCECVjAhAlYwIRtDxhYTsAQJmAIEzCECRjCBAxhAoYwAUOYgCFMwBAmYAgTMIQJGMIEDGEChrBvZ3Xjy7vVjH0AAAAASUVORK5CYII=',type:'image/png'}]]},solve
};
