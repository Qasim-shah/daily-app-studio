export function offsets(sheets,spread,anchor) {
  return Array.from({length:sheets},(_,index)=>{
    const relative=sheets===1?0:(anchor==='outer'?index:sheets-1-index)/(sheets-1);
    const total=relative*spread;
    return {sheet:index+1,total,perPage:total/2};
  });
}

export async function solve({ pages,spread,gutter,unit,anchor }) {
  const count=Number(pages),amount=Number(spread),space=Number(gutter);
  if (!Number.isInteger(count) || count<4 || count>200 || count%4 ||
      !spread.trim() || !gutter.trim() || ![amount,space].every(Number.isFinite) ||
      Math.min(amount,space)<0 || Math.max(amount,space)>300) {
    throw new Error('Use a booklet of 4 to 200 pages in multiples of four and measurements from 0 to 300.');
  }
  const outer=anchor==='outer';
  const measure=unit==='pt'?'pt':'mm';
  const positions=offsets(count/4,amount,anchor);
  const rows=positions.map(({sheet,total,perPage})=>
    [sheet,total.toFixed(3),perPage.toFixed(3),total?(outer?'Toward spine':'Away from spine'):'Fixed',
      (space+(outer?-total:total)).toFixed(3)]);
  const narrow=positions.filter(({total})=>outer&&space-total<-1e-8).length;
  const maximum=Math.max(...positions.map(position=>position.perPage));
  return {
    summary:positions.length+(positions.length===1?' sheet · ':' sheets · ')+maximum.toFixed(3)+' '+measure+' maximum per-page shift',
    note:narrow ? narrow+(narrow===1?' spread would':' spreads would')+' overlap at the planned gutter.' :
      'A single spread adjustment is divided evenly between its left and right pages.',
    columns:['Sheet, outer to inner','Spread adjustment ('+measure+')','Per-page shift ('+measure+')',
      'Page shift direction','Remaining gutter ('+measure+')'],
    rows
  };
}
export const app={
  slug:'booklet-creep',title:'Booklet Creep',theme:'green',layout:'wide',action:'Calculate page offsets',
  description:'Distribute a measured booklet creep adjustment across folded sheets and check the remaining gutter.',
  fields:[
    {id:'pages',label:'Page count including blanks',kind:'number',initial:'16'},
    {id:'spread',label:'Maximum spread adjustment',help:'Enter the full adjustment across both pages.'},
    {id:'gutter',label:'Starting gutter between pages'},
    {id:'unit',label:'Measurement unit',initial:'pt',options:[['pt','Points'],['mm','Millimeters']]},
    {id:'anchor',label:'Fixed sheet',initial:'outer',options:[['outer','Cover · inner pages shift toward the spine'],['inner','Centerfold · outer pages shift away from the spine']]}
  ],
  sample:{pages:'16',spread:'24',gutter:'25',unit:'pt',anchor:'outer'},solve
};
