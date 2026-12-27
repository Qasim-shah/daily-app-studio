const selector = 'a[href],area[href],input,button,select,textarea,iframe,object,embed,audio[controls],video[controls],summary,[tabindex],[contenteditable]';

function inClosedDisclosure(element) {
  let details = element.parentElement?.closest('details:not([open])');
  while (details) {
    const summary = Array.from(details.children).find(child=>child.localName==='summary');
    if (!summary?.contains(element)) return true;
    details = details.parentElement?.closest('details:not([open])');
  }
  return false;
}

function describe(element) {
  const kind = element.localName;
  const id = element.id ? '#' + element.id : '';
  const label = (element.getAttribute('aria-label') || element.getAttribute('placeholder') ||
    element.getAttribute('title') || element.textContent || '').trim().replace(/\s+/g,' ').slice(0,100);
  return kind + id + (label ? ' · ' + label : '');
}

export function solve({ source,show,report }) {
  if (!source.trim()) throw new Error('Paste a page fragment or choose an HTML file.');
  const frame = document.createElement('template');
  frame.innerHTML = source;
  const elements = [...frame.content.querySelectorAll(selector)];
  if (!elements.length) throw new Error('The HTML contains no declared keyboard focus candidates.');
  if (elements.length>2000) throw new Error('Use an HTML fragment with up to 2,000 focus candidates.');
  const items = elements.map((element,index)=>{
    const raw = element.getAttribute('tabindex')?.trim();
    let reason = '';
    const explicit = raw!==undefined && /^[+-]?\d+$/.test(raw);
    const tab = explicit ? Number(raw) : element.tabIndex;
    const styleHidden = node=>node.style?.display==='none' || node.style?.visibility==='hidden';
    const editing = element.matches('[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"]') &&
      !element.parentElement?.closest('[contenteditable="true"],[contenteditable=""],[contenteditable="plaintext-only"]');
    for (let node=element;node;node=node.parentElement) {
      if (styleHidden(node)) { reason = 'Hidden by an inline style'; break; }
    }
    if (element.closest('[hidden],[inert]') || element.matches(':disabled,input[type="hidden"]')) {
      reason = 'Hidden, inert or disabled';
    } else if (inClosedDisclosure(element)) {
      reason = 'Inside a closed disclosure';
    } else if (!reason && tab<0 && (explicit || !editing)) {
      reason = explicit ? 'Programmatic focus only' : 'Outside the static tab sequence';
    }
    const rec = {element,index,tab:editing && !explicit ? 0 : tab,reason,
      flags:[...(tab>0 ? ['Positive tabindex'] : []),
        ...(element.closest('[aria-hidden="true"]') ? ['Inside aria-hidden'] : []),
        ...(raw!==undefined && !explicit ? ['Invalid tabindex value'] : [])]};
    return rec;
  });
  const forms = new Map();
  for (const item of items) {
    const {element,reason} = item;
    if (reason || !element.matches('input[type="radio"][name]') || !element.name) continue;
    if (!forms.has(element.form)) forms.set(element.form,new Map());
    const groups = forms.get(element.form);
    if (!groups.has(element.name)) groups.set(element.name,[]);
    groups.get(element.name).push(item);
  }
  for (const groups of forms.values()) for (const group of groups.values()) {
    const active = group.find(item=>item.element.checked) ?? group[0];
    for (const item of group) if (item!==active) item.reason='Other radio option in this group';
  }
  const eligible = items.filter(item=>!item.reason).sort((a,b)=>
    (a.tab || Infinity) - (b.tab || Infinity) || a.index-b.index);
  const queue = new Map(eligible.map((item,index)=>[item,index+1]));
  const positives = eligible.filter(item=>item.tab>0).length;
  const displayed = show==='all' ? [...eligible,...items.filter(item=>item.reason)] : eligible;
  const natural = items.filter(item=>!item.reason);
  const actions = natural.map((item,index)=>{
    const change = queue.get(item)-(index+1);
    const step = item.flags.includes('Inside aria-hidden') ? 'Remove the hidden focus stop or expose the control.' :
      item.tab>0 ? 'Review positive tabindex and prefer logical markup order.' :
      item.flags.length ? 'Use a valid integer tabindex.' : change ? 'Verify the shifted position with a keyboard.' : 'Confirm visible focus.';
    return [describe(item.element),queue.get(item),index+1,change,step];
  });
  const plan = {
    facts:[['Tab stops',eligible.length],['Moved',actions.filter(r=>r[3]).length],['Inside aria-hidden',natural.filter(i=>i.flags.includes('Inside aria-hidden')).length]],
    advice:'Compare current positions with markup order among the same eligible controls. Test forward and reverse navigation.'
  };
  if (report === 'actions') return {plan,summary:'Tab sequence comparison',
    note:'Shift equals current position minus markup position. Excluded candidates stay excluded.',
    columns:['Element','Current stop','Markup stop','Shift','Next step'],rows:actions};
  return {
    plan,
    summary: eligible.length + (eligible.length===1?' tab stop · ':' tab stops · ') + positives + ' with positive tabindex',
    note:'This estimates forward tab order from static markup and inline attributes. Test the running page for styles, scripting, and browser behavior.',
    columns:['Tab position','Element','DOM candidate','Tab index','Finding'],
    rows:displayed.map(item=>[queue.get(item)??'—',describe(item.element),item.index+1,item.tab,
      [item.reason,...item.flags].filter(Boolean).join(' · ') || 'Normal order'])
  };
}

export const app = {
  slug:'focus-order-review',title:'Focus Order Review',theme:'ink',layout:'wide',action:'Review tab order',
  description:'Preview a static HTML fragment’s keyboard tab order and identify markup that changes it.',
  fields:[
    {id:'source',label:'HTML markup',kind:'area',rows:8,file:'.html,.htm'},
    {id:'show',label:'Elements to show',initial:'all',options:[['all','Tab stops and excluded candidates'],['stops','Tab stops only']]}
  ],
  sample:{source:'<a href="#menu">Menu</a>\n<button tabindex="2">Confirm</button>\n<button hidden>Hidden action</button>\n<input aria-label="Name">\n<button tabindex="1" aria-hidden="true">Jump</button>',
    show:'all'},solve
};
