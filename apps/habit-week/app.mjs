import {csvRows} from './common.mjs';
const day=86_400_000;
export async function solve({week,habits}) {
  const stamp=Date.parse(week+'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)||!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==week||new Date(stamp).getUTCDay()!==1) throw new Error('Choose a Monday date.');
  const input=csvRows(habits),seen=new Set();
  if (input.length>25) throw new Error('Track up to 25 habits in one week.');
  const records=input.map(([raw,goal,...extra],i)=>{
    const name=raw.trim(),target=Number(goal);
    if (!name||seen.has(name)||extra.length||!Number.isInteger(target)||target<1||target>7) throw new Error('Enter each habit once with a goal of 1 to 7.');
    seen.add(name);
    return [i+1,name,target];
  });
  const labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const days=labels.map((label,i)=>label+' '+new Date(stamp+i*day).toISOString().slice(5,10).replace('-','/'));
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([week,records])));
  const key='app-studio.habit-week.'+Array.from(new Uint8Array(hash),part=>part.toString(16).padStart(2,'0')).join('');
  return {summary:records.length+' habits · week of '+week,note:'Use the same Monday and list to resume. Filter by goal progress or export the visible habits.',
    checkGrid:{records,days,key,label:'Weekly habits',progressMode:'habit'}};
}

export const app = { ...{
  "slug": "habit-week",
  "title": "Habit Week",
  "theme": "green",
  "action": "Open weekly tracker",
  "description": "Track weekly habits in your browser and export the checked days.",
  "fields": [
    {
      "id": "week",
      "label": "Week starting Monday",
      "kind": "date"
    },
    {
      "id": "habits",
      "label": "Habits and goals",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One habit name and target from 1 to 7 per line."
    }
  ],
  "sample": {
    "week": "2026-12-07",
    "habits": "Walk,4\nSketch,3"
  }
}, solve };
