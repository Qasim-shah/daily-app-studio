import { bitmapBlob,openRaster } from './common.mjs';

export function changeMap(base, revision, width, height, tolerance) {
  let count = 0, left = width, top = height, right = -1, bottom = -1;
  const pixels = new Uint8ClampedArray(base.length);
  for (let i = 0; i < base.length; i += 4) {
    const a = base[i+3] / 255, b = revision[i+3] / 255;
    const shift = (b-a) * 255;
    let difference = 0;
    for (let channel = 0; channel < 3; channel++) {
      const dark = base[i+channel] * a - revision[i+channel] * b;
      difference = Math.max(difference,Math.abs(dark),Math.abs(dark + shift));
    }
    if (difference > tolerance + 1e-7) {
      const x = (i / 4) % width, y = Math.floor(i / 4 / width);
      count++;
      left = Math.min(left,x);
      top = Math.min(top,y);
      right = Math.max(right,x);
      bottom = Math.max(bottom,y);
      pixels[i] = 205;
      pixels[i+1] = 33;
      pixels[i+2] = 72;
    } else {
      const gray = 245 - (255 - a * (base[i] + base[i+1] + base[i+2])/3 - (1-a)*255) * .34;
      pixels[i] = pixels[i+1] = pixels[i+2] = gray;
    }
    pixels[i+3] = 255;
  }
  return {pixels,count,bounds:count ? [left,top,right-left+1,bottom-top+1] : []};
}

export async function solve({ baseline, revised, tolerance }) {
  if (baseline.length !== 1 || revised.length !== 1) throw new Error('Choose one baseline and one revised image.');
  const threshold = Number(tolerance);
  if (!tolerance.trim() || !Number.isInteger(threshold) || threshold < 0 || threshold > 255) {
    throw new Error('Use a whole tolerance from 0 to 255.');
  }
  const first = await openRaster(baseline[0]);
  let second, result, canvas;
  try {
    second = await openRaster(revised[0]);
    const {width,height} = first;
    if (width !== second.width || height !== second.height) throw new Error('The two images need the same pixel dimensions.');
    if (width * height > 8_000_000) throw new Error('Use image pairs up to 8 million pixels.');
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const drawing = canvas.getContext('2d',{willReadFrequently:true});
    drawing.drawImage(first,0,0);
    const original = drawing.getImageData(0,0,width,height).data;
    drawing.clearRect(0,0,width,height);
    drawing.drawImage(second,0,0);
    const next = drawing.getImageData(0,0,width,height).data;
    result = changeMap(original,next,width,height,threshold);
    drawing.putImageData(new ImageData(result.pixels,width,height),0,0);
  } finally {
    first.close();
    second?.close();
  }
  const blob = await bitmapBlob(canvas);
  const percent = result.count / (canvas.width * canvas.height) * 100;
  return {
    summary: result.count.toLocaleString('en-US') + (result.count === 1 ? ' changed pixel · ' : ' changed pixels · ') +
      percent.toFixed(2) + '% of image',
    note:'Pink marks pixels above tolerance when composited on black or white. Coordinates start at the upper-left corner.',
    columns:['Left','Top','Change width','Change height'],
    rows:result.count ? [result.bounds] : [],
    image:{blob,alt:'Pixel difference map with highlighted changes'},
    artifact:{extension:'png',body:blob,type:blob.type}
  };
}

export const app = {
  slug:'pixel-change-map',title:'Pixel Change Map',theme:'plum',layout:'wide',action:'Compare pixels',
  description:'Find the visible differences between aligned images and download a highlighted pixel map.',
  fields:[
    {id:'baseline',label:'Baseline image',kind:'files',types:'image/png,image/jpeg,image/webp',wide:true},
    {id:'revised',label:'Revised image',kind:'files',types:'image/png,image/jpeg,image/webp',wide:true},
    {id:'tolerance',label:'Pixel tolerance (0 to 255)',kind:'number',initial:'3',help:'Use zero for exact pixel comparison.'}
  ],
  sample:{tolerance:'3',baseline:[['baseline.png',{base64:'iVBORw0KGgoAAAANSUhEUgAAAFAAAAA8CAYAAADxJz2MAAAAnklEQVR4nO3QsQ2CAAAAQQZxC1u3cQMHsHAGRmA3Ggs3kN5KMYQ8ueL7zw3z8/XW+oa9B+oBBAgwHcAtAE+Xqz4CCBBgOoAAAaYDCBBgup8A9X0AAQJMB3ArwMc4HTKAAAGmA1gBFECAhQACBJgOIECA6QACBJguCXi+3/4KIECAAAECBAgQIECAANsBBAgwHUCAANMBBAgwHUCA+7YApz3kFUcc+UsAAAAASUVORK5CYII=',type:'image/png'}]],
    revised:[['revision.png',{base64:'iVBORw0KGgoAAAANSUhEUgAAAFAAAAA8CAYAAADxJz2MAAAAnklEQVR4nO3QsQ2CAAAAQQZxFNdwAjcxcQNHoGcsGgs3kN5KMYQ8ueL7zw3z8/XW+oa9B+oBBAgwHcAtAE/nqz4CCBBgOoAAAaYDCBBgup8A9X0AAQJMB3ArwNtjPGQAAQJMB7ACKIAACwEECDAdQIAA0wEECDBdEvByn/4KIECAAAECBAgQIECAANsBBAgwHUCAANMBBAgwHUCA+7YA/dsj5L4OiMAAAAAASUVORK5CYII=',type:'image/png'}]]},
  solve
};
