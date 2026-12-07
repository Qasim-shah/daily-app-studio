import {openRaster} from './common.mjs';
export async function solve({files,count}) {
  const wanted=Number(count);
  if (files.length!==1||!Number.isInteger(wanted)||wanted<2||wanted>12) throw new Error('Select one raster image and 2 to 12 colors.');
  const image=await openRaster(files[0]);
  const canvas=document.createElement('canvas');
  try {
    const ratio=Math.min(1,160/Math.max(image.width,image.height));
    canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
    canvas.getContext('2d',{willReadFrequently:true}).drawImage(image,0,0,canvas.width,canvas.height);
  } finally {image.close();}
  const data=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height).data;
  const bins=new Map();
  let total=0;
  for (let i=0;i<data.length;i+=4) {
    if (data[i+3]<128) continue;
    const [r,g,b]=data.subarray(i,i+3),id=(r>>4)*256+(g>>4)*16+(b>>4);
    if (!bins.has(id)) bins.set(id,{count:0,r:0,g:0,b:0});
    const cell=bins.get(id);
    cell.count++;cell.r+=r;cell.g+=g;cell.b+=b;total++;
  }
  if (!total) throw new Error('The sampled image contains no visible colors.');
  const palette=[...bins.values()].sort((a,b)=>b.count-a.count).slice(0,wanted).map(({count,r,g,b},i)=>{
    const code='#'+[r,g,b].map(channel=>Math.round(channel/count).toString(16).padStart(2,'0')).join('');
    return ['Color '+(i+1),code,(count*100/total).toFixed(1)+'%'];
  });
  const css=':root {\n'+palette.map(([,code],i)=>'  --color-'+(i+1)+': '+code+';').join('\n')+'\n}\n';
  return {summary:palette.length+' colors extracted',note:'Shares describe sampled pixels represented by each color cluster.',
    swatches:palette,columns:['Swatch','HEX','Sample share'],rows:palette,artifact:{extension:'css',body:css,type:'text/css;charset=utf-8'}};
}

export const app = { ...{
  "slug": "photo-palette",
  "title": "Photo Palette",
  "theme": "earth",
  "action": "Extract image colors",
  "description": "Sample the dominant colors of a local image and export them as CSS variables.",
  "fields": [
    {
      "id": "files",
      "label": "Image",
      "kind": "files",
      "wide": true,
      "types": "image/png,image/jpeg,image/webp"
    },
    {
      "id": "count",
      "label": "Palette colors",
      "kind": "number",
      "initial": "6"
    }
  ],
  "sample": {
    "files": [
      [
        "scene.png",
        {
          "type": "image/png",
          "base64": "iVBORw0KGgoAAAANSUhEUgAAAKAAAABkCAIAAACO1KzYAAABCElEQVR4nO3RUQnAMBTAwGdjimZhtupqjvZbFaMQDk5AIHPdD2FzvIBfGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHzfcuwgyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyO22ZWv4Mxma8dAAAAAElFTkSuQmCC"
        }
      ]
    ],
    "count": "2"
  }
}, solve };
