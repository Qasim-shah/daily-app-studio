import {insist,lines,pieces,unique,count,csvRow} from './common.mjs';
const spec={
 id:'tags',title:'Campaign labels',category:'Analytics',action:'Audit links',
 intro:'Catch duplicate tags, missing values and case changes before a campaign goes out.',
 fields:[
 ['registry','Approved combinations','Letter | email | Late June\nletter | email | Late June\nLetter | social | A+B & C','One source | medium | campaign per line. Use decoded, case-sensitive values.',4],
 ['urls','Links to check','https://example.invalid/?utm_source=Letter&utm_medium=email&utm_campaign=Late+June\nhttps://example.invalid/?utm_source=LETTER&utm_medium=email&utm_campaign=Late+June\nhttps://example.invalid/?utm_source=Letter&utm_medium=email&utm_medium=web&utm_campaign=June','Enter up to 500 links, one complete HTTP or HTTPS URL per line. Avoid private or signed URLs. Links are never opened.',6]
 ],
 method:'Each URL needs one nonblank utm_source, utm_medium and utm_campaign in its query. Exact matches take priority. Case hints use lowercase comparison and never merge approved codes. Redirects and actual attribution are outside this review. Reports use line numbers and diagnoses only. Blank lines are ignored.',
 run(v){
   const dict=lines(v.registry).map((s,i)=>{let p=pieces(s,'|');insist(p.length===3,'Approved row '+(i+1)+' needs three fields.');return p});
   const keys=['utm_source','utm_medium','utm_campaign'],known=new Set(dict.map(x=>JSON.stringify(x)));
   insist(known.size===dict.length,'Remove identical approved combinations.');
   const folded=new Set([...known].map(x=>x.toLowerCase()));
   function check(s){
     try{
       if(!/^https?:\/\/[^/]/i.test(s)||/[\\\\\s\x00-\x1f]/.test(s))return 'invalid URL';
       if(!/^https?:\/\/[^/?#@]+(?:[/?#]|$)/i.test(s))return 'invalid URL';const u=new URL(s);if(!u.hostname||u.username||u.password)return 'invalid URL';
       decodeURIComponent(u.search);
       const vals=[],trouble=[];
       for(const key of keys){
         const a=u.searchParams.getAll(key);
         if(a.length!==1||!a[0].trim())trouble.push((a.length>1?'repeated ':a.length?'empty ':'missing ')+key);
         else vals.push(a[0]);
       }
       if(trouble.length)return trouble.join(' · ');
       const label=JSON.stringify(vals);
       return known.has(label)?'exact':folded.has(label.toLowerCase())?'inspect case':'unknown combination';
     }catch{return 'invalid URL'}
   }
   // Keep the physical line numbers even when pasted lists contain gaps.
   const sourceLines = v.urls.split(/\r?\n/).flatMap((text,i)=>text.trim()?[i+1]:[]);
   const verdicts=lines(v.urls).map(check),issues=verdicts.flatMap((x,i)=>x!=='exact'?[i]:[]);
   return {title:issues.length?issues.length+' to review':'All labels match',
    detail:(verdicts.length-issues.length)+' of '+verdicts.length+' links match approved values exactly. No links were requested or modified.',
    columns:['Line','Finding','Action'],rows:verdicts.map((x,i)=>[sourceLines[i],x,x==='exact'?'Pass':'Review']),
    warnings:issues,data:{findings:verdicts.reduce((t,x)=>{t[x]=(t[x]||0)+1;return t},{}),checked:verdicts.length,review:issues.length}};
 }
};

export const app={...spec, slug:"campaign-labels", description:"Check campaign links against approved UTM labels without opening URLs or saving them in the report.",
  fields:spec.fields.map(([id,label,,help,rows])=>({id,label,help,rows,kind:rows?'area':'text',file:id===spec.file?'.csv,.txt':undefined})),
  sample:Object.fromEntries(spec.fields.map(([id,,value])=>[id,value])),
  solve:values=>spec.run(values)};
export {spec};
