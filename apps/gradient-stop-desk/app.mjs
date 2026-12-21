import { columnIndex, table } from './common.mjs';
import { element } from './ui.mjs';

export function solve({ source, angle, token }) {
  const direction=Number(angle);
  const name=token.trim();
  if (!angle.trim() || !Number.isFinite(direction) || Math.abs(direction)>3600 || !/^[a-z][a-z0-9-]{0,47}$/.test(name)) {
    throw new Error('Enter a numeric angle and a lowercase CSS token name.');
  }
  const data=table(source,'The gradient stops');
  const positions=columnIndex(data.columns,'Position');
  const colors=columnIndex(data.columns,'Color');
  if (data.rows.length<2 || data.rows.length>40) throw new Error('Provide 2 to 40 gradient stops.');
  let previous=-1, edges=0;
  const rows=data.rows.map((row,index)=>{
    const raw=row[positions].trim().replace(/%$/,'');
    const position=Number(raw);
    const color=row[colors].trim().toLowerCase();
    if (!raw || !Number.isFinite(position) || position<previous || position<0 || position>100 ||
        !/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(color)) {
      throw new Error('Check ordered percentages and hex colors on stop record '+(index+2)+'.');
    }
    if (position===previous) edges++;
    previous=position;
    return [index+1,position+'%',color];
  });
  const body='linear-gradient('+direction+'deg, '+rows.map(([,position,color])=>color+' '+position).join(', ')+')';
  const css=':root {\n  --'+name+': '+body+';\n}\n';
  return {
    summary:rows.length+' stops · '+edges+(edges===1?' repeated position':' repeated positions'),
    note:'Consecutive stops at the same percentage create a hard edge.',
    columns:['Stop','Position','Color'],rows,preview:css,
    render:root=>{
      const panel=element('div',root,{role:'img','aria-label':'Rendered CSS gradient',class:'result-image',
        style:'min-height:10rem;width:100%'});
      panel.style.backgroundImage=body;
    },
    artifact:{extension:'css',body:css,type:'text/css;charset=utf-8'}
  };
}
export const app={
  slug:'gradient-stop-desk',title:'Gradient Stop Desk',theme:'plum',layout:'wide',action:'Preview gradient',
  description:'Build a CSS gradient from a list of stops, preview sharp transitions and export a reusable theme variable.',
  fields:[
    {id:'source',label:'Color stops CSV',kind:'area',rows:7,file:'.csv',help:'Use Position and Color columns with ordered percentages and hex colors.'},
    {id:'angle',label:'Gradient angle (degrees)',initial:'90'},
    {id:'token',label:'CSS token name',initial:'banner'}
  ],
  sample:{source:'Position,Color\n0,#15486b\n45,#55a8a4\n45,#e8ae81\n100,#f7daba',angle:'90',token:'banner'},solve
};
