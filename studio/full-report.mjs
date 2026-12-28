import { worklist } from './worklist.mjs';

const profiles = {
  'copy-diff': ['Draft changes', 0],
  'copy-limits': ['Fields by limit status', 3],
  'markdown-contents': ['Headings by level', 1],
  'placeholder-sweep': ['Findings by marker type', 2],
  'spaced-review-plan': ['Study plan by status', 4],
  'spoken-pace': ['Section timing', 0]
};

// Each run owns its own copy of the field values. A changed draft must not
// produce an export that appears to include edits made after the last run.
export function reportView(form, example, inputs, detail, slug, csv, save) {
  let snapshot;
  function current() {
    return snapshot && Array.from(inputs).every(([key,field])=>field.value===snapshot[key]);
  }
  function sync() {
    const changed = !current();
    const list = detail.querySelector('.worklist');
    const download = detail.querySelector('.download');
    if (list) list.hidden = changed;
    if (download) download.disabled = changed;
  }
  form.addEventListener('input',sync);
  form.addEventListener('change',sync);
  example.addEventListener('click',sync);
  return (result, values) => {
    snapshot = values;
    if (!result.columns || !result.rows.length) return;
    const [title,focus] = profiles[slug];
    worklist(detail, result, {title,focus}, rows=>{
      if (current()) save(slug+'-view.csv',csv(rows),'text/csv;charset=utf-8');
    });
    sync();
  };
}
