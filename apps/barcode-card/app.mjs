import {bitmapBlob} from './common.mjs';
// Code 39 width masks, in alphabet order, following the published symbology.
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
const masks='034 121 061 160 031 130 070 025 124 064 109 049 148 019 118 058 00d 10c 04c 01c 103 043 142 013 112 052 007 106 046 016 181 0c1 1c0 091 190 0d0 085 184 0c4 0a8 0a2 08a 02a'.split(' ').map(word=>parseInt(word,16));
export async function solve({value,scale}) {
  const unit=Number(scale);
  if (!value.length||value.length>26||[...value].some(char=>!alphabet.includes(char))||!Number.isInteger(unit)||unit<2||unit>8) throw new Error('Use 1 to 26 supported Code 39 characters and a bar width from 2 to 8 pixels.');
  const bits=[0x094,...[...value].map(char=>masks[alphabet.indexOf(char)]),0x094];
  const canvas=document.createElement('canvas');
  canvas.width=(bits.length*15+(bits.length-1)+20)*unit;
  canvas.height=150;
  const context=canvas.getContext('2d');
  context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
  context.fillStyle='#000';
  let position=10*unit;
  bits.forEach((pattern,index)=>{
    for (let bit=0;bit<9;bit++) {
      const width=(pattern&(1<<(8-bit))?3:1)*unit;
      if (bit%2===0) context.fillRect(position,10,width,105);
      position+=width;
    }
    if (index<bits.length-1) position+=unit;
  });
  context.font='18px monospace';context.textAlign='center';context.fillText(value,canvas.width/2,138);
  const blob=await bitmapBlob(canvas);
  return {summary:'Code 39 · '+value.length+' characters',note:'Includes start and stop patterns and clear margins. Confirm scan quality at the final print size.',
    columns:['Encoding','Identifier','Image width'],rows:[['Code 39',value,canvas.width+' px']],
    image:{blob,alt:'Code 39 barcode'},artifact:{extension:'png',body:blob,type:blob.type}};
}

export const app = { ...{
  "slug": "barcode-card",
  "title": "Barcode Card",
  "theme": "earth",
  "action": "Render Code 39",
  "description": "Generate a local Code 39 PNG with a human-readable identifier below the bars.",
  "fields": [
    {
      "id": "value",
      "label": "Barcode text",
      "help": "Use uppercase letters, digits, spaces, or the symbols - . $ / + %."
    },
    {
      "id": "scale",
      "label": "Narrow bar width in pixels",
      "kind": "number",
      "initial": "3"
    }
  ],
  "sample": {
    "value": "SKU-1",
    "scale": "3"
  }
}, solve };
