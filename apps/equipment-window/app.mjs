import {csvRows} from './common.mjs';
function time(value,end=false) {
  if (end&&value==='24:00') return 1440;
  const match=value?.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) throw new Error('Use same-day times in HH:mm format.');
  return Number(match[1])*60+Number(match[2]);
}
const display=minute=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
export function solve({stock,bookings,view}) {
  const resources=new Map();
  for (const [raw,amount,...extra] of csvRows(stock)) {
    const name=raw.trim(),available=Number(amount);
    if (!name||!amount?.trim()||resources.has(name)||extra.length||!Number.isInteger(available)||available<0||available>100000) throw new Error('Use unique equipment names and whole available quantities.');
    resources.set(name,{available,changes:new Map()});
  }
  const requested=csvRows(bookings);
  if (requested.length>1200) throw new Error('Use up to 1,200 reservations.');
  for (const [equipment,from,until,number,label,...extra] of requested) {
    const resource=resources.get(equipment.trim());
    const start=time(from?.trim()),end=time(until?.trim(),true),qty=Number(number);
    if (!resource||extra.length||!label?.trim()||end<=start||!Number.isInteger(qty)||qty<1||qty>100000) throw new Error('Check equipment, times, quantity and label on each booking.');
    const add=(moment,change)=>resource.changes.set(moment,(resource.changes.get(moment)||0)+change);
    add(start,qty);add(end,-qty);
  }
  const rows=[],peaks=[];
  for (const [name,{available,changes}] of resources) {
    const points=[...changes.keys()].sort((a,b)=>a-b);
    let demand=0, peak=0, firstPeak=null;
    for (let i=0;i<points.length-1;i++) {
      demand+=changes.get(points[i]);
      if (demand > peak) {
        peak=demand;
        firstPeak=points[i];
      }
      if (demand>available) rows.push([name,display(points[i])+'–'+display(points[i+1]),demand,available,demand-available]);
    }
    peaks.push([name,firstPeak===null?'Unused':display(firstPeak),peak,available,Math.max(0,peak-available),Math.max(0,available-peak)]);
  }
  peaks.sort((a,b)=>b[4]-a[4] || b[2]-a[2]);
  const affected = peaks.filter(r=>r[4]>0);
  const plan = {
    facts:[['Equipment types',peaks.length],['Overbooked',affected.length],['Unused',peaks.filter(r=>!r[2]).length]],
    advice:affected.length ? 'Check ' + peaks[0][0] + ' at ' + peaks[0][1] + '. Peak demand exceeds stock by ' + peaks[0][4] + '.' : 'Every reservation fits available stock.'
  };
  if (view==='detail') return {
    plan,summary:'Peak demand by equipment type',
    note:'The extra units needed cover the largest simultaneous shortfall. Consecutive bookings can reuse equipment at the end time.',
    columns:['Equipment','First peak','Peak demand','Stock','Extra needed','Spare at peak'],rows:peaks
  };
  return {plan,summary:requested.length+' reservations · '+rows.length+(rows.length===1?' shortage window':' shortage windows'),
    columns:['Equipment','Time window','Reserved','Available','Shortfall'],rows};
}

export const app = { ...{
  "slug": "equipment-window",
  "title": "Equipment Window",
  "theme": "ink",
  "action": "Check reservations",
  "description": "Find times when simultaneous reservations exceed the equipment on hand.",
  "fields": [
    {
      "id": "stock",
      "label": "Equipment stock",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One equipment name and available count per line."
    },
    {
      "id": "bookings",
      "label": "Reservations",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Enter equipment, HH:mm start, HH:mm end, quantity, and label."
    },
    {id:'view',label:'Reservation report',initial:'all',options:[['all','Shortage windows'],['detail','Peak demand and spare stock']]}
  ],
  "sample": {
    "stock": "Projector,4\nTripod,6",
    "bookings": "Projector,09:00,10:00,3,Workshop\nProjector,09:30,10:30,2,Talk\nTripod,09:30,10:00,3,Video"
  },
  "layout": "wide"
}, solve };
