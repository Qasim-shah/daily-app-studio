import {insist,lines,pieces,unique,count,csvRow} from './common.mjs';
const spec={
 id:'demand',title:'Peak demand',category:'Facilities',action:'Compare windows',file:'readings',
 intro:'Find the highest quarter hour of electrical demand and see how the window changes the result.',
 fields:[['readings','Day of five-minute intervals','minute,Wh\n'+Array.from({length:288},(_,i)=>i*5+','+(i>=118&&i<=120?620:60+Math.round(20*Math.cos(i/9)))).join('\n'),'Use minute of day or HH:MM, then whole watt-hours consumed during the next five minutes. Provide all 288 intervals in order, starting at midnight. Header optional.',9]],
 method:'Every three readings cover 15 minutes. Multiply their sum in watt-hours by four to get average watts. Fixed windows start every 15 minutes, rolling windows every five. Ties use the earliest start. Use one complete 24-hour day only. Clock changes, cumulative meter readings, missing intervals and export credits need separate preparation. Confirm the actual meter convention before use. This does not estimate a bill.',
 run(v){
   const raw=lines(v.readings,289);
   if(/^(minute|time)\s*,\s*wh$/i.test(raw[0]))raw.shift();
   insist(raw.length===288,'Expected 288 intervals. Found '+raw.length+'. Check the header, missing readings and day length.');
   const input=raw.map((s,i)=>{
     const [time,n]=csvRow(s,2,i);
     const minute=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)?+time.slice(0,2)*60+(+time.slice(3)):count(time,'Minute',1435);
     insist(minute===5*i,'Reading '+(i+1)+' must start at minute '+(i*5)+'. Check for duplicate or skipped intervals.');
     return count(n,'Watt-hours at minute '+minute,100000000);
   });
   const series=input.slice(2).map((x,i)=>4*(input[i]+input[i+1]+x));
   const rolling=Math.max(...series),fixed=Math.max(...series.filter((x,i)=>i%3===0));
   const ir=series.indexOf(rolling),ix=series.findIndex((x,i)=>i%3===0&&x===fixed);
   const total=input.reduce((a,b)=>a+b,0);
   const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
   return {title:rolling.toLocaleString('en-US')+' W rolling peak',
    detail:'Daily energy '+(total/1000).toFixed(3)+' kWh. '+(rolling===fixed?'Both window conventions give the same peak.':'The rolling peak is '+(rolling-fixed)+' W higher than the fixed peak.'),
    columns:['Window','Start','End','Peak (W)'],
    rows:[['Fixed',fmt(ix*5),fmt(ix*5+15),fixed],['Rolling',fmt(ir*5),fmt(ir*5+15),rolling]],
    data:{tiedRolling:series.filter(x=>x===rolling).length,tiedFixed:series.filter((x,i)=>i%3===0&&x===fixed).length,windows:series.map((w,i)=>[fmt(5*i),w]),fixed:[total,fixed,5*ix],rolling:[total,rolling,5*ir]},series};
 },
 draw(r,box){
   const h=Math.max(...r.series,1),start=r.data.rolling[2]/5;
   const xy=(x,i)=>(20+i*500/285).toFixed(1)+','+(122-106*x/h).toFixed(1);
   const [x,y]=xy(r.series[start],start).split(',');
   box.innerHTML='<svg viewBox="0 0 540 152" role="img" aria-label="Rolling demand profile, midnight through the last start at 23:45"><path d="M20 122H520 M20 69H520 M20 16H520" stroke="#d4e2d8"/><polyline points="'+r.series.map(xy).join(' ')+'" stroke="#176457" stroke-width="2.3" fill="none"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#b54620"/><g fill="#405953" font-size="13"><text x="18" y="144">00:00</text><text x="254" y="144">12:00</text><text x="484" y="144">23:45</text></g></svg>';
 }
};

export const app={...spec, slug:"peak-demand", description:"Compare fixed and rolling 15-minute peaks from a complete day of five-minute energy readings.",
  fields:spec.fields.map(([id,label,,help,rows])=>({id,label,help,rows,kind:rows?'area':'text',file:id===spec.file?'.csv,.txt':undefined})),
  sample:Object.fromEntries(spec.fields.map(([id,,value])=>[id,value])),
  solve:values=>spec.run(values)};
export {spec};
