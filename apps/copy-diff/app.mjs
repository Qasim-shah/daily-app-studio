const lines=text=>text===''?[]:text.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n');
export function solve({before,after,title,match="exact"}) {
  if (!title.trim()||title.length>120||/[\r\n]/.test(title)) throw new Error('Enter a short comparison title.');
  const left=lines(before),right=lines(after);
  if (!left.length&&!right.length||left.length>500||right.length>500) throw new Error('Provide one or two drafts, with up to 500 lines each.');
  const modes = ['exact', 'spacing', 'case', 'both'];
  if (!modes.includes(match)) throw new Error('Choose a comparison mode.');
  const key = line => {
    if (match === 'spacing' || match === 'both') line = line.trim().replace(/\s+/g, ' ');
    return match === 'case' || match === 'both' ? line.toLowerCase() : line;
  };
  const a = left.map(key), b = right.map(key);
  const locations = [];
  function offsets(lines) {
    let start = 0;
    return lines.map(line => {
      const range = {start, end: start + line.length};
      start = range.end + 1;
      return range;
    });
  }
  const original = offsets(left), revised = offsets(right);
  let ignored = 0;
  const width=right.length+1;
  const scores=new Uint16Array((left.length+1)*width);
  for (let l=left.length-1;l>=0;l--) for (let r=right.length-1;r>=0;r--) {
    const id=l*width+r;
    scores[id]=a[l]===b[r]?1+scores[id+width+1]:Math.max(scores[id+width],scores[id+1]);
  }
  const rows=[];
  const preview=[];
  let l=0,r=0,removed=0,added=0;
  while (l<left.length||r<right.length) {
    if (l<left.length&&r<right.length&&a[l]===b[r]) {
      if (left[l] !== right[r]) ignored++;
      preview.push('  '+right[r]);
      l++; r++;
    }
    else if (l<left.length&&(r===right.length||scores[(l+1)*width+r]>=scores[l*width+r+1])) {
      locations.push({field: 'before', label: 'Original line ' + (l+1), ...original[l]});
      rows.push(['Removed',l+1,left[l]]);preview.push('- '+left[l]);removed++;l++;
    } else {
      locations.push({field: 'after', label: 'Revised line ' + (r+1), ...revised[r]});
      rows.push(['Added',r+1,right[r]]);preview.push('+ '+right[r]);added++;r++;
    }
  }
  const body=title.trim()+(match==='exact'?'':'\nComparison mode: '+match+' · '+ignored+' differences ignored')+'\n\n'+preview.join('\n')+'\n';
  return {summary:added+(added===1?' addition':' additions')+' · '+removed+(removed===1?' removal':' removals'),
    locations,
    plan: {facts: [['Original lines',left.length],['Revised lines',right.length],['Ignored edits',ignored]],
      advice: ignored ? 'Ignored edits appear as unchanged lines using the revised text. Choose exact matching to inspect them.' :
        rows.length ? 'Step through each change to find its source line.' : 'No changes found in the compared lines.'},
    note:'Line positions refer to the source for removals and the revised draft for additions.',
    columns:['Change','Line','Text'],rows,artifact:{extension:'txt',body,type:'text/plain;charset=utf-8'}};
}

export const app = { ...{
  "slug": "copy-diff",
  "title": "Copy Diff",
  "theme": "berry",
  "action": "Compare draft lines",
  "description": "Review additions and removals between two text drafts, then save a line-by-line comparison.",
  "fields": [
    {
      "id": "before",
      "label": "Original draft",
      "kind": "area",
      "file": ".txt,.md"
    },
    {
      "id": "after",
      "label": "Revised draft",
      "kind": "area",
      "file": ".txt,.md"
    },
    {
      "id": "title",
      "label": "Comparison title",
      "initial": "Copy changes"
    },
    {
      "id": "match",
      "label": "Compare lines",
      "initial": "exact",
      "options": [
        [
          "exact",
          "Exact text"
        ],
        [
          "spacing",
          "Normalize spacing"
        ],
        [
          "case",
          "Ignore case"
        ],
        [
          "both",
          "Normalize spacing and ignore case"
        ]
      ]
    }
  ],
  "sample": {
    "before": "Spring schedule\nDoors at six.\nBring a notebook.",
    "after": "SPRING   schedule\nDoors at seven.\nBring a notebook.\nCheck the map.",
    "title": "Event notice edits",
    "match": "exact"
  },
  "layout": "wide"
}, solve };
