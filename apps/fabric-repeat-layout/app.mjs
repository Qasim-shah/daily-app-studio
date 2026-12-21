import { columnIndex, table } from './common.mjs';

function scaled(value) {
  const text=value.trim();
  if (!/^\d{1,6}(?:\.\d{1,3})?$/.test(text)) return NaN;
  return Math.round(Number(text)*1000);
}

export function solve({ source, repeat, origin, unit }) {
  const spacing=scaled(repeat), start=scaled(origin);
  if (!Number.isFinite(spacing) || spacing<=0 || !Number.isFinite(start) || start>=spacing) {
    throw new Error('Enter a positive repeat and a starting phase from zero up to the repeat.');
  }
  const data=table(source,'The cut list');
  const columns=['Piece','Length','Phase'].map(name=>columnIndex(data.columns,name));
  const count=data.columns.indexOf('Quantity');
  if (!data.rows.length || data.rows.length>400) throw new Error('Enter 1 to 400 rows of pieces.');
  let cursor=0, waste=0;
  const rows=[];
  for (const [index,row] of data.rows.entries()) {
    const [label,length,phase]=columns.map(column=>row[column].trim());
    const cut=scaled(length), alignment=scaled(phase);
    const copies=count===-1?1:Number(row[count]);
    if (!label || !Number.isFinite(cut) || cut<=0 || !Number.isFinite(alignment) || alignment>=spacing ||
        !Number.isInteger(copies) || copies<1 || copies>200 || rows.length+copies>1000) {
      throw new Error('Check the cut length, phase and quantity on record '+(index+2)+'.');
    }
    for (let i=0;i<copies;i++) {
      const pad=(alignment-(start+cursor)%spacing+spacing)%spacing;
      const left=cursor+pad;
      cursor=left+cut;
      waste+=pad;
      rows.push([copies===1?label:label+' '+(i+1),pad/1000,left/1000,cursor/1000,alignment/1000]);
    }
  }
  const measure=unit==='in'?'in':'cm';
  return {
    summary:rows.length+(rows.length===1?' cut · ':' cuts · ')+cursor/1000+' '+measure+' required',
    note:'The cuts run one after another along a single length of fabric. Pattern alignment adds '+waste/1000+' '+measure+'.',
    columns:['Piece','Advance to match','Cut from','Cut to','Pattern phase'].map((label,index)=>index?label+' ('+measure+')':label),
    rows
  };
}
export const app={
  slug:'fabric-repeat-layout',title:'Fabric Repeat Layout',theme:'earth',layout:'wide',action:'Plan aligned cuts',
  description:'Plan a single run of fabric cuts so each piece starts at the intended point in a repeating print.',
  fields:[
    {id:'source',label:'Fabric cuts CSV',kind:'area',rows:7,file:'.csv',help:'Use Piece, Length, Phase, and optional Quantity. Include seam allowances in Length.'},
    {id:'repeat',label:'Pattern repeat length'},
    {id:'origin',label:'Pattern phase at fabric edge',initial:'0'},
    {id:'unit',label:'Unit for all measurements',initial:'cm',options:[['cm','Centimeters'],['in','Inches']]}
  ],
  sample:{source:'Piece,Length,Phase,Quantity\nCurtain panel,58,0,2\nTrim,12,5,1',repeat:'20',origin:'0',unit:'cm'},
  solve
};
