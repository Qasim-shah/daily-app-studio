export function solve({length,interval,square}) {
  const [distance,step,box]=[length,interval,square].map(Number);
  if (![distance,step,box].every(Number.isInteger)||distance<20||distance>175||box<10||box>160||step<1||step>50||distance%step!==0) throw new Error('Use a ruler of 20 to 175 mm, a square of 10 to 160 mm, and a tick step that divides the ruler.');
  const ticks=Array.from({length:distance/step+1},(_,i)=>{
    const position=i*step;
    return '<span class="tick" style="left:'+position+'mm">'+(i===0||i===distance/step?'<b>'+position+'</b>':'')+'</span>';
  }).join('');
  const css='@page{margin:12mm}*{box-sizing:border-box}body{font:12pt system-ui,sans-serif;color:#111;margin:0}.ruler{position:relative;width:'+distance+'mm;height:10mm;margin:10mm 0;border-top:.25mm solid}.tick{position:absolute;top:0;border-left:.25mm solid;height:5mm}.tick b{display:block;position:absolute;top:6mm;left:0;font-size:8pt}.check{width:'+box+'mm;height:'+box+'mm;border:.25mm solid;display:grid;place-items:center}@media screen{body{padding:1rem}}';
  const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>Print Calibrator</title><style>'+css+'</style><body><h1>Printer scale check</h1><p>Print at actual size. Measure from the zero tick to the final tick and check both sides of the square.</p><div class="ruler" aria-label="'+distance+' millimeter ruler">'+ticks+'</div><p>Reference square</p><div class="check">'+box+' × '+box+' mm</div></body></html>';
  return {summary:distance+' mm ruler · '+box+' mm square',columns:['Reference','Dimensions','Marks'],
    rows:[['Ruler',distance+' mm',distance/step+1+' ticks'],['Square',box+' × '+box+' mm','Four sides']],
    artifact:{extension:'html',body:html,type:'text/html;charset=utf-8'}};
}

export const app = { ...{
  "slug": "print-calibrator",
  "title": "Print Calibrator",
  "theme": "earth",
  "action": "Create calibration sheet",
  "description": "Generate a printable reference ruler and square for checking a printer’s output scale.",
  "fields": [
    {
      "id": "length",
      "label": "Ruler length in mm",
      "kind": "number",
      "initial": "100"
    },
    {
      "id": "interval",
      "label": "Tick spacing in mm",
      "kind": "number",
      "initial": "10"
    },
    {
      "id": "square",
      "label": "Check square in mm",
      "kind": "number",
      "initial": "50"
    }
  ],
  "sample": {
    "length": "100",
    "interval": "10",
    "square": "50"
  }
}, solve };
