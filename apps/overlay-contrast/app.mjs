import { columnIndex, table } from './common.mjs';

function hex(value) {
  let text=value.trim().replace(/^#/,'');
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text)) {
    throw new Error('Use hex colors such as #fff, #112233, or #11223380.');
  }
  if (text.length<5) text=[...text].map(digit=>digit+digit).join('');
  if (text.length===6) text+='ff';
  return text.match(/../g).map(pair=>parseInt(pair,16)/255);
}
function compose(front,back) {
  return back.map((channel,i)=>front[i]*front[3]+channel*(1-front[3]));
}
function luminance(rgb) {
  const factors=[.2126,.7152,.0722];
  return rgb.reduce((sum,value,index)=>sum+factors[index]*(value<=.04045?value/12.92:((value+.055)/1.055)**2.4),0);
}
function swatch(rgb) {
  return '#' + rgb.map(value=>Math.round(value*255).toString(16).padStart(2,'0')).join('');
}
export function solve({ foreground, overlay, surfaces, threshold }) {
  const text=hex(foreground), layer=hex(overlay);
  const target=Number(threshold);
  if (!threshold.trim() || !Number.isFinite(target) || target<1 || target>21) throw new Error('Use a contrast target from 1 to 21.');
  const input=table(surfaces,'The backdrop CSV');
  const name=columnIndex(input.columns,'Backdrop'), color=columnIndex(input.columns,'Hex');
  if (!input.rows.length || input.rows.length>40) throw new Error('Provide 1 to 40 backdrop colors.');
  let passing=0;
  const previews=[];
  const rows=input.rows.map(row=>{
    const label=row[name].trim(), base=hex(row[color]);
    if (!label || base[3]!==1) throw new Error('Give each backdrop a name and a solid hex color.');
    const panel=compose(layer,base.slice(0,3));
    const ink=compose(text,panel);
    const a=luminance(panel),b=luminance(ink);
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    if (ratio>=target) passing++;
    previews.push([label+' surface',swatch(panel)],[label+' text',swatch(ink)]);
    return [label,swatch(base.slice(0,3)),swatch(panel),swatch(ink),ratio.toFixed(2)+':1',ratio>=target?'Meets target':'Below target'];
  });
  return {
    summary:passing+' of '+rows.length+' backdrops meet '+target+':1',
    note:'The tool composites the overlay onto each solid backdrop and the foreground onto that result before comparing relative luminance.',
    columns:['Backdrop','Base color','Composited surface','Composited text','Contrast','Finding'],
    rows,swatches:previews.slice(0,16)
  };
}
export const app={
  slug:'overlay-contrast',title:'Overlay Contrast',theme:'plum',layout:'wide',action:'Check composited contrast',
  description:'Check the contrast of text on a translucent layer over several candidate backdrop colors.',
  fields:[
    {id:'foreground',label:'Text hex color',initial:'#000000'},
    {id:'overlay',label:'Overlay hex color with alpha',initial:'#ffffff80'},
    {id:'surfaces',label:'Backdrop colors CSV',kind:'area',rows:5,file:'.csv',help:'Use Backdrop and Hex columns. Each base color must be opaque.'},
    {id:'threshold',label:'Minimum contrast ratio',initial:'4.5'}
  ],
  sample:{foreground:'#000000',overlay:'#ffffff80',surfaces:'Backdrop,Hex\nDark,#000\nLight,#fff',threshold:'7'},solve
};
