function teeth(raw) {
  const values=raw.split(',').map(value=>Number(value.trim()));
  if (values.length>20||new Set(values).size!==values.length||values.some(value=>!Number.isInteger(value)||value<1||value>150)) throw new Error('Use up to 20 unique positive tooth counts per list.');
  return values;
}
export function solve({front,rear,rollout,cadence}) {
  const rings=teeth(front),cassette=teeth(rear);
  const mm=Number(rollout),rpm=Number(cadence);
  if (!Number.isFinite(mm)||mm<100||mm>5000||!Number.isFinite(rpm)||rpm<1||rpm>300) throw new Error('Enter a wheel circumference from 100 to 5,000 mm and a cadence from 1 to 300 RPM.');
  const precision=number=>Number(number.toFixed(3));
  const rows=rings.flatMap(a=>cassette.map(b=>{
    const ratio=a/b,distance=ratio*mm/1000;
    return [a,b,precision(ratio),precision(distance),precision(distance*rpm*60/1000)];
  }));
  return {summary:rows.length+' gear pairs · '+rpm+' RPM',note:'The speed column is calculated from the stated inputs.',
    columns:['Chainring','Sprocket','Ratio','Meters per pedal turn','Speed in km/h'],rows};
}

export const app = { ...{
  "slug": "gear-table",
  "title": "Gear Table",
  "theme": "blue",
  "action": "Compare gear pairs",
  "description": "Compare drivetrain gear pairs by distance per pedal turn and speed at a chosen cadence.",
  "fields": [
    {
      "id": "front",
      "label": "Chainring teeth",
      "help": "Comma-separated tooth counts."
    },
    {
      "id": "rear",
      "label": "Sprocket teeth",
      "help": "Comma-separated tooth counts."
    },
    {
      "id": "rollout",
      "label": "Wheel circumference in mm",
      "kind": "number",
      "initial": "2100"
    },
    {
      "id": "cadence",
      "label": "Cadence in RPM",
      "kind": "number",
      "initial": "80"
    }
  ],
  "sample": {
    "front": "40,32",
    "rear": "20,16",
    "rollout": "2100",
    "cadence": "80"
  }
}, solve };
