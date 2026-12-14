import { isObject,json,pointer } from './common.mjs';

function validate(value) {
  const stack = [[value,0]];
  let visited = 0;
  while (stack.length) {
    const [item,depth] = stack.pop();
    if (++visited > 30_000 || depth > 60) throw new Error('Use JSON with up to 30,000 values and 60 levels.');
    if (typeof item === 'number' && (!Number.isFinite(item) || Number.isInteger(item) && !Number.isSafeInteger(item))) {
      throw new Error('Use finite JSON numbers and integers within JavaScript’s safe range.');
    }
    if (item !== null && typeof item==='object') {
      for (const child of Object.values(item)) stack.push([child,depth+1]);
    }
  }
}

export function createPatch(before,after) {
  const changes = [];
  function log(op,path,value) {
    if (changes.length>=5000) throw new Error('Compare a smaller section with up to 5,000 operations.');
    const location = path.length ? pointer(path) : '';
    changes.push(op==='remove' ? {op,path:location} : {op,path:location,value});
  }
  function compare(a,b,path) {
    if (a===b) return;
    if (Array.isArray(a) && Array.isArray(b) && a.length===b.length) {
      for (let index=0;index<a.length;index++) compare(a[index],b[index],[...path,String(index)]);
    } else if (isObject(a) && isObject(b)) {
      for (const key of Object.keys(a).sort()) {
        if (!Object.hasOwn(b,key)) log('remove',[...path,key]);
      }
      for (const key of Object.keys(b).sort()) {
        if (Object.hasOwn(a,key)) compare(a[key],b[key],[...path,key]);
        else log('add',[...path,key],b[key]);
      }
    } else {
      log('replace',path,b);
    }
  }
  validate(before);
  validate(after);
  compare(before,after,[]);
  return changes;
}

export function solve({ before,after }) {
  const patch = createPatch(json(before,'Original document'),json(after,'Edited document'));
  const body = JSON.stringify(patch,null,2) + '\n';
  const rows = patch.map(({op,path,value})=>{
    const preview = op==='remove' ? '' : JSON.stringify(value);
    return [op,path || '(root)',preview.length>180 ? preview.slice(0,177)+'…' : preview];
  });
  return {
    summary: patch.length + (patch.length===1?' patch operation':' patch operations'),
    note:'The patch transforms the original into the edited JSON. Arrays that change length are replaced at their path.',
    columns:['Operation','JSON Pointer','Value'],
    rows,
    preview:body,
    artifact:{extension:'json',body,type:'application/json-patch+json'}
  };
}

export const app={
  slug:'json-patch-review',title:'JSON Patch Review',theme:'ink',layout:'wide',action:'Generate patch',
  description:'Compare two JSON documents and export the add, remove, and replace operations as an RFC 6902 patch.',
  fields:[{id:'before',label:'Original JSON',kind:'area',rows:8,file:'.json'},
    {id:'after',label:'Edited JSON',kind:'area',rows:8,file:'.json'}],
  sample:{before:'{"layout":{"title":"Draft","a/b":false},"obsolete":1,"limits":[3,4]}',
    after:'{"layout":{"title":"Published","a/b":true},"limits":[3,5],"status":"ready"}'},solve
};
