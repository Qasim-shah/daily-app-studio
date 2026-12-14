import { bitmapBlob,openRaster } from './common.mjs';

export function alphaBounds(pixels,width,height,minimum) {
  let left = width, right = -1, top = height, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x)*4 + 3] <= minimum) continue;
      left = Math.min(left,x);
      right = Math.max(right,x);
      top = Math.min(top,y);
      bottom = Math.max(bottom,y);
    }
  }
  return right === -1 ? null : {left,top,width:right-left+1,height:bottom-top+1};
}

export async function solve({ files, padding, cutoff }) {
  if (files.length !== 1) throw new Error('Choose one PNG or WebP image.');
  const margin = Number(padding), alpha = Number(cutoff);
  if (!padding.trim() || !cutoff.trim() || !Number.isInteger(margin) || margin < 0 || margin > 256 ||
      !Number.isInteger(alpha) || alpha < 0 || alpha > 254) {
    throw new Error('Use 0 to 256 pixels of padding and an alpha cutoff from 0 to 254.');
  }
  if (!['image/png','image/webp'].includes(files[0].type)) throw new Error('Choose a PNG or WebP image.');
  const bitmap = await openRaster(files[0]);
  const {width,height} = bitmap;
  let bounds,output;
  try {
    const source = document.createElement('canvas');
    source.width = width;
    source.height = height;
    const context = source.getContext('2d',{willReadFrequently:true});
    context.drawImage(bitmap,0,0);
    bounds = alphaBounds(context.getImageData(0,0,width,height).data,width,height,alpha);
    if (!bounds) throw new Error('No pixel exceeds the chosen alpha cutoff.');
    output = document.createElement('canvas');
    output.width = bounds.width + 2 * margin;
    output.height = bounds.height + 2 * margin;
    if (output.width * output.height > 25_000_000) throw new Error('Choose an output under 25 million pixels.');
    const trimmed = output.getContext('2d');
    trimmed.drawImage(source,bounds.left,bounds.top,bounds.width,bounds.height,margin,margin,bounds.width,bounds.height);
  } finally {
    bitmap.close();
  }
  const blob = await bitmapBlob(output);
  return {
    summary: width + ' × ' + height + ' px → ' + output.width + ' × ' + output.height + ' px',
    note:'The alpha cutoff chooses the bounding box. Pixel transparency inside that box is preserved.',
    columns:['Original box left','Original box top','Content width','Content height','Output padding'],
    rows:[[bounds.left,bounds.top,bounds.width,bounds.height,margin]],
    image:{blob,alt:'Trimmed image with transparent padding'},
    artifact:{extension:'png',body:blob,type:blob.type}
  };
}

export const app = {
  slug:'transparent-trim',title:'Transparent Trim',theme:'green',layout:'wide',action:'Trim transparent border',
  description:'Crop an image to its visible bounds and add consistent transparent padding for a PNG handoff.',
  fields:[
    {id:'files',label:'Transparent image',kind:'files',types:'image/png,image/webp',wide:true},
    {id:'padding',label:'New border padding (px)',kind:'number',initial:'4'},
    {id:'cutoff',label:'Alpha cutoff (0 to 254)',kind:'number',initial:'0',help:'Zero keeps every pixel with any opacity.'}
  ],
  sample:{padding:'4',cutoff:'0',files:[['badge.png',{base64:'iVBORw0KGgoAAAANSUhEUgAAAFAAAAA8CAYAAADxJz2MAAAAcUlEQVR4nO3QQQmAABAAQTvZzABW1wgHfvaEGdgCexwAAAAAAB+d9/Vsrv4zqgcZaGA/yUAD91b/GdWDDDSwn2SggXur/4zqQQYa2E8y0MC91X9G9SADDewnGWjg3uo/o3qQgQb2k349EAAAAAAAYKEXpOL/6o6eiQMAAAAASUVORK5CYII=',type:'image/png'}]]},
  solve
};
