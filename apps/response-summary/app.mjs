import {table,columnIndex} from './common.mjs';
export function solve({input}) {
  const data=table(input,'Response CSV');
  const cols=['Route','Status','Duration ms'].map(name=>columnIndex(data.columns,name));
  const endpoints=new Map();
  for (const row of data.rows) {
    const [route,code,duration]=cols.map(index=>row[index].trim());
    const latency=Number(duration);
    if (!route||!/^[1-5]\d{2}$/.test(code)||!duration||!Number.isFinite(latency)||latency<0) throw new Error('Use a route label, an HTTP status and a nonnegative duration in milliseconds.');
    if (!endpoints.has(route)) endpoints.set(route,{errors:0,latencies:[]});
    const item=endpoints.get(route);
    if (Number(code)>=400) item.errors++;
    item.latencies.push(latency);
  }
  const rows=[...endpoints].map(([route,{errors,latencies}])=>{
    latencies.sort((a,b)=>a-b);
    const length=latencies.length,half=Math.floor(length/2);
    const median=length%2?latencies[half]:(latencies[half-1]+latencies[half])/2;
    return [route,length,errors,median,latencies[Math.ceil(length*.95)-1]];
  }).sort((a,b)=>b[1]-a[1]);
  return {summary:data.rows.length+' responses · '+rows.length+' routes',
    note:'Error counts include 4xx and 5xx responses. The 95th percentile uses nearest rank within each route.',
    columns:['Route','Responses','Errors','Median ms','P95 ms'],rows};
}

export const app = { ...{
  "slug": "response-summary",
  "title": "Response Summary",
  "theme": "blue",
  "action": "Summarize responses",
  "description": "Summarize request volume, error counts, and response duration per route from a local CSV.",
  "fields": [
    {
      "id": "input",
      "label": "Response CSV",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Use Route, Status, and Duration ms as the headers."
    }
  ],
  "sample": {
    "input": "Route,Status,Duration ms\n/search,200,20\n/search,503,120\n/about,200,45\n/search,404,30"
  }
}, solve };
