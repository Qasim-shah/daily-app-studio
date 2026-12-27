import {table,columnIndex} from './common.mjs';
export function solve({input, threshold = '500', report = 'routes'}) {
  const data=table(input,'Response CSV');
  const cols=['Route','Status','Duration ms'].map(name=>columnIndex(data.columns,name));
  const limit = Number(threshold);
  if (!threshold.trim() || !Number.isFinite(limit) || limit < 0) throw new Error('Enter a nonnegative time limit in milliseconds.');
  const review = [];
  let slow = 0, failures = 0;
  const endpoints=new Map();
  for (const [index, row] of data.rows.entries()) {
    const [route,code,duration]=cols.map(index=>row[index].trim());
    const latency=Number(duration);
    if (!route||!/^[1-5]\d{2}$/.test(code)||!duration||!Number.isFinite(latency)||latency<0) throw new Error('Use a route label, an HTTP status and a nonnegative duration in milliseconds.');
    if (!endpoints.has(route)) endpoints.set(route,{errors:0,latencies:[]});
    const item=endpoints.get(route);
    const error = Number(code) >= 400;
    if (error) { item.errors++; failures++; }
    if (latency > limit) slow++;
    if (error || latency > limit) {
      const type = error ? code[0] + 'xx error' : '';
      review.push([index + 2, route, code, latency, Math.max(0, latency - limit),
        [type, latency > limit ? 'Slow' : ''].filter(Boolean).join(' · ')]);
    }
    item.latencies.push(latency);
  }
  const rows=[...endpoints].map(([route,{errors,latencies}])=>{
    latencies.sort((a,b)=>a-b);
    const length=latencies.length,half=Math.floor(length/2);
    const median=length%2?latencies[half]:latencies[half-1] + (latencies[half] - latencies[half-1])/2;
    return [route,length,errors,median,latencies[Math.ceil(length*.95)-1]];
  }).sort((a,b)=>b[1]-a[1]);
  const plan = {
    facts: [['HTTP errors', failures], ['Over limit', slow], ['Records to review', review.length]],
    gauge: data.rows.length ? [review.length + ' of ' + data.rows.length + ' responses need review', review.length, data.rows.length] : null,
    advice: !data.rows.length ? 'Add response rows below the header.'
      : !review.length ? 'All supplied responses are within the time limit and below HTTP 400.'
      : 'The review list includes each slow or failed response once, in original order. Record 1 is the header.'
  };
  if (report === 'review') return {
    summary: review.length + (review.length === 1 ? ' response' : ' responses') + ' with errors or above ' + limit + ' ms', plan,
    columns: ['CSV record','Route','HTTP status','Duration ms','Over by (ms)','Finding'], rows: review
  };
  return {plan, summary:data.rows.length+' responses · '+rows.length+' routes',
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
    },
    {id:'threshold',label:'Time limit (ms)',initial:'500'},
    {id:'report',label:'Report',initial:'routes',options:[['routes','Route statistics'],['review','Slow or failed responses']]}
  ],
  "sample": {
    "input": "Route,Status,Duration ms\n/search,200,20\n/search,503,120\n/about,200,45\n/search,404,30"
  }
}, solve };
