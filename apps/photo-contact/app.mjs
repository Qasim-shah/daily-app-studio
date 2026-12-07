import {openRaster,bitmapBlob} from './common.mjs';
export async function solve({files,columns}) {
  const cols=Number(columns);
  if (!files.length||files.length>24||!Number.isInteger(cols)||cols<1||cols>5) throw new Error('Choose 1 to 24 photos and 1 to 5 columns.');
  if (files.reduce((sum,file)=>sum+file.size,0)>100*1024*1024) throw new Error('Choose up to 100 MiB of photos.');
  const w=256,h=210;
  const canvas=document.createElement('canvas');
  canvas.width=Math.min(cols,files.length)*w;
  canvas.height=Math.ceil(files.length/cols)*h;
  const context=canvas.getContext('2d');
  context.fillStyle='#ebe5da';
  context.fillRect(0,0,canvas.width,canvas.height);
  const rows=[];
  for (const [index,file] of files.entries()) {
    const bitmap=await openRaster(file);
    try {
      const x=index%cols*w,y=Math.floor(index/cols)*h;
      const factor=Math.min((w-24)/bitmap.width,(h-44)/bitmap.height);
      const width=bitmap.width*factor,height=bitmap.height*factor;
      context.drawImage(bitmap,x+(w-width)/2,y+10+(h-44-height)/2,width,height);
      context.fillStyle='#243332';
      context.font='15px system-ui, sans-serif';
      context.fillText(index+1+'  '+file.name.slice(0,40),x+12,y+h-15,w-24);
      rows.push([index+1,file.name,bitmap.width+' × '+bitmap.height]);
    } finally { bitmap.close(); }
  }
  const blob=await bitmapBlob(canvas);
  return {summary:rows.length+' photos · '+canvas.width+' × '+canvas.height+' px',
    image:{blob,alt:'Contact sheet preview'},columns:['Position','File','Source pixels'],rows,
    artifact:{extension:'png',body:blob,type:blob.type}};
}

export const app = { ...{
  "slug": "photo-contact",
  "title": "Photo Contact",
  "theme": "earth",
  "action": "Build contact sheet",
  "description": "Lay out selected photos on one contact sheet with numbered filename captions.",
  "fields": [
    {
      "id": "files",
      "label": "Photos",
      "kind": "files",
      "wide": true,
      "types": "image/png,image/jpeg,image/webp"
    },
    {
      "id": "columns",
      "label": "Photos per row",
      "kind": "number",
      "initial": "3"
    }
  ],
  "sample": {
    "files": [
      [
        "light.png",
        {
          "type": "image/png",
          "base64": "iVBORw0KGgoAAAANSUhEUgAAAKAAAABkCAIAAACO1KzYAAABCElEQVR4nO3RUQnAMBTAwGdjimZhtupqjvZbFaMQDk5AIHPdD2FzvIBfGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHzfcuwgyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyO22ZWv4Mxma8dAAAAAElFTkSuQmCC"
        }
      ],
      [
        "portrait.png",
        {
          "type": "image/png",
          "base64": "iVBORw0KGgoAAAANSUhEUgAAAGQAAACWCAIAAACn2roRAAABCElEQVR4nO3QUQmAMAAA0VWyiH0sZhYDGMQK28c4hAcX4HjjOk5NNvKDHwULFqw8WLBg5cGCBSsPFixYebBgwcqDBQtWHixYsPJgwYKVBwsWrDxYsGDlwYIFKw8WLFh5sGDByoMFC1YeLFiw8mDBgpUHCxasPFiwYOXBggUrDxYsWHmwYMHKgwULVh4sWLDyYMGClQdrBet9bk0GCxasPFiwYOXBggUrDxYsWHmwYMHKgwULVh4sWLDyYMGClQcLFqw8WLBg5cGCBSsPFixYebBgwcqDBQtWHixYsPJgwYKVBwsWrDxYsGDlwYIFKw8WLFh5sGDByoMFC1YeLFiw8mDBgpUHC9aePhJqC1VKB+y7AAAAAElFTkSuQmCC"
        }
      ],
      [
        "garden.png",
        {
          "type": "image/png",
          "base64": "iVBORw0KGgoAAAANSUhEUgAAAJYAAAB4CAIAAACfLZxHAAABNUlEQVR4nO3RUQnAMBTAwCdoZmZjLjsv81ER+yiBgxMQyFzPTdocL+AnC/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszLMwz8I8C/MszJv1vaRZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5FuZZmGdhnoV5G42UWCWZMd50AAAAAElFTkSuQmCC"
        }
      ]
    ],
    "columns": "3"
  }
}, solve };
