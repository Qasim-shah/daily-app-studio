import {openRaster,bitmapBlob} from './common.mjs';
export async function solve({files,width,height,format}) {
  if (files.length!==1) throw new Error('Choose exactly one image.');
  const max=[Number(width),Number(height)];
  if (max.some(n=>!Number.isInteger(n)||n<1||n>4096)||!['png','jpeg','webp'].includes(format)) throw new Error('Use pixel dimensions from 1 to 4,096.');
  const source=await openRaster(files[0]);
  const canvas=document.createElement('canvas');
  const original=source.width+' × '+source.height+' px';
  try {
    const scale=Math.min(1,max[0]/source.width,max[1]/source.height);
    canvas.width=Math.max(1,Math.round(source.width*scale));
    canvas.height=Math.max(1,Math.round(source.height*scale));
    const context=canvas.getContext('2d');
    if (format==='jpeg') {context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);}
    context.imageSmoothingQuality='high';
    context.drawImage(source,0,0,canvas.width,canvas.height);
  } finally {source.close();}
  const blob=await bitmapBlob(canvas,'image/'+format,0.9);
  return {summary:canvas.width+' × '+canvas.height+' px · '+format.toUpperCase(),
    note:'The original aspect ratio is preserved. The new file is encoded from the rendered pixels.',
    image:{blob,alt:'Resized image preview'},columns:['File','Original','Export bytes'],
    rows:[[files[0].name,original,blob.size]],artifact:{extension:format==='jpeg'?'jpg':format,body:blob,type:blob.type}};
}

export const app = { ...{
  "slug": "image-export",
  "title": "Image Export",
  "theme": "blue",
  "action": "Resize and export",
  "description": "Resize a local image to fit a pixel limit and export a fresh PNG or JPEG.",
  "fields": [
    {
      "id": "files",
      "label": "Image file",
      "kind": "files",
      "wide": true,
      "types": "image/png,image/jpeg,image/webp"
    },
    {
      "id": "width",
      "label": "Maximum width",
      "kind": "number",
      "initial": "1200"
    },
    {
      "id": "height",
      "label": "Maximum height",
      "kind": "number",
      "initial": "1200"
    },
    {
      "id": "format",
      "label": "Export format",
      "initial": "png",
      "options": [
        [
          "png",
          "PNG"
        ],
        [
          "jpeg",
          "JPEG"
        ],
        [
          "webp",
          "WebP"
        ]
      ]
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
      ]
    ],
    "width": "80",
    "height": "80",
    "format": "png"
  }
}, solve };
