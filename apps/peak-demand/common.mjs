'use strict';
function insist(ok,message){if(!ok)throw new Error(message)}
function lines(text,max=500){
  const a=text.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  insist(a.length && a.length<=max,'Enter between 1 and '+max+' nonblank lines.');
  return a;
}
function pieces(s,sep=','){
  const a=s.split(sep).map(x=>x.trim());
  insist(a.every(Boolean),'Fill each value and remove any trailing separators.');
  return a;
}
function unique(a){return new Set(a).size===a.length}
function count(n,label,max=1000000){
  const x=String(n).trim();
  insist(/^[0-9]+$/.test(x)&&Number(x)<=max,label+' must be a whole number from 0 to '+max+'.');
  return Number(x);
}
function csvRow(s,width,i){
  const a=pieces(s);
  insist(a.length===width,'Line '+(i+1)+' needs '+width+' comma-separated fields.');
  return a;
}

export {insist,lines,pieces,unique,count,csvRow};
