const sections = new Map([
  ['feat','Features'],['fix','Fixes'],['perf','Performance'],['docs','Documentation'],
  ['refactor','Refactoring'],['test','Tests'],['build','Build and maintenance'],['chore','Build and maintenance'],['ci','Build and maintenance']
]);
const clean = value => value.replace(/[\\\x60*_[\]<>]/g,'\\$&');
export function solve({input,heading}) {
  const subjects=input.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if (!subjects.length||subjects.length>500||!heading.trim()||heading.length>150) throw new Error('Enter a release title and 1 to 500 commit subjects.');
  const groups=new Map();
  const rows=[];
  let unknown=0;
  for (const [index,line] of subjects.entries()) {
    const subject=line.replace(/^[a-f\d]{7,40}\s+(?=[a-z])/i,'');
    const match=subject.match(/^([a-z][a-z0-9-]*)(?:\(([^()]+)\))?(!)?:\s+(.+)$/i);
    const category=match?.[3]?'Breaking changes':sections.get(match?.[1]?.toLowerCase())||'Review';
    if (category==='Review') unknown++;
    const entry=match?(match[2]?'**'+clean(match[2])+'** ':'')+clean(match[4]):clean(subject);
    if (!groups.has(category)) groups.set(category,[]);
    groups.get(category).push(entry);
    rows.push([index+1,category,subject]);
  }
  const categories=['Breaking changes',...new Set(sections.values()),'Review'];
  const markdown=['# '+clean(heading.trim()),...categories.filter(c=>groups.has(c)).map(c=>'## '+c+'\n\n'+groups.get(c).map(entry=>'- '+entry).join('\n'))].join('\n\n')+'\n';
  return {summary:rows.length+' changes grouped · '+unknown+' need review',columns:['Line','Category','Subject'],rows,
    preview:markdown,artifact:{extension:'md',body:markdown,type:'text/markdown;charset=utf-8'}};
}

export const app = { ...{
  "slug": "release-digest",
  "title": "Release Digest",
  "theme": "blue",
  "action": "Draft release notes",
  "description": "Group conventional commit subjects into a Markdown release draft for editing.",
  "fields": [
    {
      "id": "input",
      "label": "Commit subjects",
      "kind": "area",
      "file": ".txt",
      "help": "One conventional commit subject per line."
    },
    {
      "id": "heading",
      "label": "Release title",
      "initial": "Release notes"
    }
  ],
  "sample": {
    "input": "feat(search): add keyword filtering\nfix(export): keep delimiter settings\nfeat(api)!: remove obsolete key\nbuild: update pipeline",
    "heading": "April preview"
  }
}, solve };
