import {openRaster,bitmapBlob} from './common.mjs';
export async function solve({files,width,cutoff,mode}) {
  const limit=Number(width),threshold=Number(cutoff);
  if (files.length!==1||!Number.isInteger(limit)||limit<32||limit>1600||!Number.isInteger(threshold)||threshold<1||threshold>254) throw new Error('Choose one image, a width of 32 to 1,600 pixels and a threshold from 1 to 254.');
  const source=await openRaster(files[0]);
  const canvas=document.createElement('canvas');
  const factor=Math.min(1,limit/source.width,2400/source.height);
  canvas.width=Math.max(1,Math.round(source.width*factor));canvas.height=Math.max(1,Math.round(source.height*factor));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  try {
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(source,0,0,canvas.width,canvas.height);
  } finally {source.close();}
  const w=canvas.width,h=canvas.height;
  const pixels=ctx.getImageData(0,0,w,h);
  const grey=Float32Array.from({length:w*h},(_,i)=>.2126*pixels.data[i*4]+.7152*pixels.data[i*4+1]+.0722*pixels.data[i*4+2]);
  let dark=0;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const i=y*w+x,out=grey[i]<threshold?0:255,error=grey[i]-out;
    if (!out) dark++;
    if (mode==='dither') {
      if (x+1<w) grey[i+1]+=error*7/16;
      if (y+1<h) {
        if (x>0) grey[i+w-1]+=error*3/16;
        grey[i+w]+=error*5/16;
        if (x+1<w) grey[i+w+1]+=error/16;
      }
    }
    pixels.data[i*4]=out;pixels.data[i*4+1]=out;pixels.data[i*4+2]=out;
  }
  ctx.putImageData(pixels,0,0);
  const blob=await bitmapBlob(canvas);
  return {summary:w+' × '+h+' px · monochrome',image:{blob,alt:'Monochrome print preview'},
    columns:['Output','Black pixels'],rows:[[mode==='dither'?'Dithered':'Threshold',(100*dark/(w*h)).toFixed(1)+'%']],
    artifact:{extension:'png',body:blob,type:blob.type}};
}

export const app = { ...{
  "slug": "print-mono",
  "title": "Print Mono",
  "theme": "ink",
  "action": "Prepare monochrome image",
  "description": "Prepare a compact black-and-white image for a monochrome or thermal printer.",
  "fields": [
    {
      "id": "files",
      "label": "Source image",
      "kind": "files",
      "wide": true,
      "types": "image/png,image/jpeg,image/webp"
    },
    {
      "id": "width",
      "label": "Maximum width in pixels",
      "kind": "number",
      "initial": "384"
    },
    {
      "id": "cutoff",
      "label": "Black threshold",
      "kind": "number",
      "initial": "140"
    },
    {
      "id": "mode",
      "label": "Output",
      "initial": "dither",
      "options": [
        [
          "dither",
          "Dithered monochrome"
        ],
        [
          "threshold",
          "Flat monochrome"
        ]
      ]
    }
  ],
  "sample": {
    "files": [
      [
        "card.png",
        {
          "type": "image/png",
          "base64": "iVBORw0KGgoAAAANSUhEUgAAAKAAAABkCAIAAACO1KzYAAABCElEQVR4nO3RUQnAMBTAwGdjimZhtupqjvZbFaMQDk5AIHPdD2FzvIBfGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHzfcuwgyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyO22ZWv4Mxma8dAAAAAElFTkSuQmCC"
        }
      ]
    ],
    "width": "80",
    "cutoff": "140",
    "mode": "dither"
  }
}, solve };
