export function solve({small,large,gap,breakpoint}) {
  const [a,b,g,width]=[small,large,gap,breakpoint].map(Number);
  if (!gap.trim()||![a,b,g,width].every(Number.isInteger)||a<1||a>12||b<1||b>12||g<0||g>80||width<240||width>2500) {
    throw new Error('Use 1 to 12 columns, a gap from 0 to 80 px, and a breakpoint from 240 to 2,500 px.');
  }
  const body='.grid {\n  display: grid;\n  grid-template-columns: repeat('+a+', minmax(0, 1fr));\n  gap: '+g+'px;\n}\n\n@media (min-width: '+width+'px) {\n  .grid {\n    grid-template-columns: repeat('+b+', minmax(0, 1fr));\n  }\n}\n';
  return {summary:a+' → '+b+' columns at '+width+' px',gridDemo:{columns:b,gap:g},
    note:'The illustration shows the larger grid. The exported CSS includes the exact spacing and breakpoint.',
    columns:['Layout','Columns','Gap'],rows:[['Smaller viewport',a,g+' px'],['Larger viewport',b,g+' px']],preview:body,
    artifact:{extension:'css',body,type:'text/css;charset=utf-8'}};
}

export const app = { ...{
  "slug": "grid-layout",
  "title": "Grid Layout",
  "theme": "ink",
  "action": "Generate responsive grid",
  "description": "Preview a column layout and generate CSS for smaller and larger viewports.",
  "fields": [
    {
      "id": "small",
      "label": "Small-screen columns",
      "kind": "number",
      "initial": "1"
    },
    {
      "id": "large",
      "label": "Large-screen columns",
      "kind": "number",
      "initial": "3"
    },
    {
      "id": "gap",
      "label": "Gap in pixels",
      "kind": "number",
      "initial": "16"
    },
    {
      "id": "breakpoint",
      "label": "Breakpoint in pixels",
      "kind": "number",
      "initial": "720"
    }
  ],
  "sample": {
    "small": "1",
    "large": "3",
    "gap": "16",
    "breakpoint": "720"
  }
}, solve };
