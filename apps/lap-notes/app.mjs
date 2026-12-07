export function solve({title}) {
  if (!title.trim()||title.length>120) throw new Error('Enter a short session title.');
  return {summary:'Stopwatch ready',note:'The stopwatch tracks elapsed time between starts and pauses. Download the lap log before closing the session.',laps:{title:title.trim()}};
}

export const app = { ...{
  "slug": "lap-notes",
  "title": "Lap Notes",
  "theme": "blue",
  "action": "Prepare stopwatch",
  "description": "Record labeled laps with split and total times, then download the session log.",
  "fields": [
    {
      "id": "title",
      "label": "Session title",
      "help": "Name the practice or observation session."
    }
  ],
  "sample": {
    "title": "Packing workflow rehearsal"
  }
}, solve };
