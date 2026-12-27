export function solve({markup,report}) {
  if (!markup.trim()) throw new Error('Paste HTML containing form fields.');
  const root=document.createElement('template');
  root.innerHTML=markup;
  const dom=root.content;
  const ids=new Map();
  for (const item of dom.querySelectorAll('[id]')) {
    const id=item.getAttribute('id');
    if (!ids.has(id)) ids.set(id,[]);
    ids.get(id).push(item);
  }
  const labels=new Map();
  for (const item of dom.querySelectorAll('label[for]')) {
    const target=item.getAttribute('for');
    if (!labels.has(target)) labels.set(target,[]);
    labels.get(target).push(item);
  }
  const text=item=>{
    const copy=item.cloneNode(true);
    for (const field of copy.querySelectorAll('input,select,textarea,[hidden],[aria-hidden="true"]')) field.remove();
    return copy.textContent.trim().replace(/\s+/g,' ');
  };
  const fields=[...dom.querySelectorAll('input,select,textarea')].filter(field=>
    !field.closest('[hidden],[aria-hidden="true"],[inert]') &&
    !['hidden','submit','image','reset','button'].includes(field.getAttribute('type')?.toLowerCase()));
  const actions=[];
  for (const [id,items] of labels) {
    const matches=ids.get(id) || [];
    if (!id || matches.length!==1 || !matches[0].matches('input:not([type="hidden"]),select,textarea,button,meter,output,progress')) {
      actions.push(['—',id || '(blank)',items.length+' label(s) without a unique control','Point the for attribute to one labelable control.']);
    }
  }
  let warnings=0;
  const rows=fields.map((field,index)=>{
    const id=field.getAttribute('id')||'';
    const key=field.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean)||[];
    const wrapping=field.closest('label:not([for])');
    const linked=key.flatMap(token=>ids.get(token)?.length===1?[text(ids.get(token)[0])]:[]);
    const name=linked.filter(Boolean).join(' ')||field.getAttribute('aria-label')?.trim()||
      ((id?labels.get(id):null)||[]).map(text).filter(Boolean).join(' ')||(wrapping?text(wrapping):'')||'';
    const check=key.some(token=>ids.get(token)?.length!==1)?'Broken or ambiguous label reference':
      id&&ids.get(id)?.length>1?'Repeated field ID':!name?'Missing field label':'Named field';
    if (check!=='Named field') {
      warnings++;
      const broken=key.filter(token=>ids.get(token)?.length!==1);
      const tip=broken.length ? 'Resolve referenced IDs: '+broken.join(', ') : check==='Repeated field ID' ?
        'Use a unique ID and update its label.' : 'Add a visible label. A placeholder alone is insufficient.';
      actions.push([index+1,id||field.localName,check,tip]);
    } else if (!wrapping && !labels.get(id)?.some(label=>text(label))) {
      actions.push([index+1,id||field.localName,'Programmatic name','Check that the visible prompt matches “'+name+'”.']);
    }
    return [index+1,id||field.getAttribute('name')||'',field.localName,name,check];
  });
  const plan={
    facts:[['Fields',rows.length],['Name warnings',warnings],['Review tasks',actions.length]],
    advice:actions.length?'Check each label association and its visible wording.':'Check input names again with the page rendered.'
  };
  if(report==='actions') return {plan,summary:'Label association review',columns:['Field','Identifier','Issue','Next step'],rows:actions};
  return {plan,summary:rows.length+' fields · '+warnings+(warnings===1?' needs review':' need review'),
    note:'Review visible labels and the accessibility tree on the rendered page as well.',columns:['Field','Identifier','Element','Name found','Result'],rows};
}

export const app = { ...{
  "slug": "form-labels",
  "title": "Form Labels",
  "theme": "ink",
  "action": "Review field labels",
  "description": "Check pasted HTML form fields for visible or programmatic naming and broken label references.",
  "fields": [
    {
      "id": "markup",
      "label": "Form HTML",
      "kind": "area",
      "file": ".html,.htm,.txt"
    }
  ],
  "sample": {
    "markup": "<label for=\"email\">Email address</label><input id=\"email\"><input id=\"phone\" placeholder=\"Phone\"><select aria-label=\"Size\"><option>S</option></select>"
  }
}, solve };
