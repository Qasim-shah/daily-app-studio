import { mount as mountTable } from './datadesk.mjs';
import { showPlan } from './study.mjs';

export function mount(app, csv) {
  let plan;
  mountTable({
    ...app,
    solve(values) {
      plan = null;
      const result = app.solve(values);
      plan = result.plan;
      return result;
    }
  }, csv);
  // Insert the decision summary only after a successful synchronous calculation.
  const form = document.querySelector('main form');
  form.addEventListener('submit', () => {
    const output = document.querySelector('.results');
    if (!plan || output.classList.contains('error')) return;
    const panel = document.createElement('div');
    panel.className = 'planning';
    showPlan(panel, plan);
    output.querySelector('#summary').nextElementSibling.prepend(panel);
    plan = null;
  });
}
