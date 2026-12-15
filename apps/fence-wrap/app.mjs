function requireThat(ok,message) { if (!ok) throw new Error(message); }

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({content}) {
  requireThat(content.trim() && content.length<=100000 && !content.includes('\0'),'Enter 1 to 100000 characters of nonblank text with no null characters.');
  const body=content.replace(/\r\n?/g,'\n'),parts=body.split('\n');
  const picks=[String.fromCharCode(96),'~'].map(c=>{
    let size=3,count=0,line='—';
    for(const [i,s] of parts.entries()){
      const match=/^ {0,3}([\x60~]{3,})[ \t]*$/.exec(s);
      if(match && match[1]===c.repeat(match[1].length)){
        count++;if(match[1].length>=size){size=match[1].length+1;line=i+1;}
      }
    }
    return [c==='~'?'Tilde':'Backtick',size,count,line,c];
  }).sort((a,b)=>a[1]-b[1]);
  const fence=picks[0][4].repeat(picks[0][1]);
  const wrapped=fence+'\n'+body+(body.endsWith('\n')?'':'\n')+fence+'\n';
  return result(picks[0][0]+' fence of length '+fence.length+'.','Top-level block with no language tag. Line endings are normalized to LF. Preview is literal text. Check list or quote indentation separately.',['Delimiter','Length','Closer lines','Longest at line'],picks.map(r=>r.slice(0,4)),{preview:wrapped,artifact:{extension:'md',type:'text/plain;charset=utf-8',body:wrapped}});
}

export const app = {
  "slug": "fence-wrap",
  "title": "Fence wrap",
  "description": "Protect literal Markdown examples containing closing fences. Compare delimiter choices and download a wrapped snippet.",
  "action": "Wrap example",
  "theme": "earth",
  "fields": [
    {
      "id": "content",
      "label": "Literal example",
      "help": "Paste plain text for a top-level Markdown code block. Indentation and blank lines are retained.",
      "kind": "area",
      "rows": 6,
      "file": ".txt"
    }
  ],
  "sample": {
    "content": "```js\nlet note = \"demo\"\n```\n~~~\nexample\n~~~"
  },
  solve
};
