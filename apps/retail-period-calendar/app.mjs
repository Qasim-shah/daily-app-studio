const day = 86400000;
const formats = {454:[4,5,4],445:[4,4,5],544:[5,4,4]};
const asDate = value => new Date(value).toISOString().slice(0,10);

export function solve({ start, pattern, year, weeks, find = '' }) {
  const first=Date.parse(start + 'T00:00:00Z');
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(start) || !Number.isFinite(first) || asDate(first)!==start ||
      !Object.hasOwn(formats,pattern) || !['52','53'].includes(weeks) || !year.trim() || year.length>80 ||
      new Date(first+(Number(weeks)*7-1)*day).getUTCFullYear()>9999) {
    throw new Error('Choose a valid start date, a 52- or 53-week year, and a short year label.');
  }
  let time=first, week=1;
  const rows=[];
  for (let period=0;period<12;period++) {
    const length=formats[pattern][period%3]+(period===11 && weeks==='53'?1:0);
    const ending=time+length*7*day;
    rows.push([year.trim(),Math.floor(period/3)+1,period+1,asDate(time),asDate(ending-day),week,week+length-1,length]);
    time=ending;
    week+=length;
  }
  let lookup = '';
  if (find) {
    const date = Date.parse(find+'T00:00:00Z');
    if (!Number.isFinite(date) || asDate(date)!==find || date<first || date>=time) {
      throw new Error('Choose a lookup date between '+start+' and '+asDate(time-day)+'.');
    }
    const number = Math.floor((date-first)/(7*day))+1;
    const row = rows.find(record=>record[6]>=number);
    lookup = find+' falls in quarter '+row[1]+', period '+row[2]+', week '+number+'. ';
  }
  return {
    summary:'12 retail periods · ' + weeks + ' weeks',
    note:lookup+'Dates are inclusive. A selected 53rd week extends the final period.',
    columns:['Calendar','Quarter','Period','Start date','End date','First week','Last week','Weeks'],rows
  };
}
export const app = {
  slug:'retail-period-calendar',title:'Retail Period Calendar',theme:'earth',layout:'wide',action:'Build retail periods',
  description:'Build a 4-5-4, 4-4-5, or 5-4-4 planning calendar from a chosen start date and year length.',
  fields:[
    {id:'year',label:'Calendar label'},
    {id:'start',label:'First day of week 1',kind:'date'},
    {id:'pattern',label:'Quarter pattern',initial:'454',options:[['454','4-5-4'],['445','4-4-5'],['544','5-4-4']]},
    {id:'weeks',label:'Weeks in the year',initial:'52',options:[['52','52 weeks'],['53','53 weeks']]},
    {id:'find',label:'Find a date in this calendar',kind:'date',help:'Optional. See its quarter, period and fiscal week.'}
  ],
  sample:{find:'',year:'Merchandise plan',start:'2027-01-31',pattern:'454',weeks:'53'},
  solve
};
