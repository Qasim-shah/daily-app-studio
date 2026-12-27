import { columnIndex, csv, table } from './common.mjs';

const categories = new Set(['zero','one','two','few','many','other']);

export function solve({ source, type, report = "findings" }) {
  const data = table(source, 'The plural forms CSV');
  const columns = ['Locale','Message','Category','Text'].map(name => columnIndex(data.columns,name));
  if (!data.rows.length || data.rows.length>2000) throw new Error('Enter 1 to 2,000 plural form rows.');
  const locales = new Map(), groups = new Map();
  const findings = [], coverage = [];
  const examples = new Map();
  let missing = 0;
  const valid = new Set();
  for (const [index,row] of data.rows.entries()) {
    const record = index+2;
    const [locale,key,category,text] = columns.map(column => row[column].trim());
    if (!locale || !key || !category) throw new Error('Enter a locale, message key and category on record '+record+'.');
    let canonical;
    try {
      canonical = Intl.getCanonicalLocales(locale)[0];
      if (!canonical || !Intl.PluralRules.supportedLocalesOf(canonical).length) throw new Error();
    } catch {
      throw new Error('Use a plural locale supported by this browser on record '+record+'.');
    }
    if (!locales.has(canonical)) {
      const rule = new Intl.PluralRules(canonical,{type:type==='ordinal'?'ordinal':'cardinal'});
      locales.set(canonical,rule.resolvedOptions().pluralCategories);
      const sample = new Map();
      for (const n of [...Array(201).keys(), 1000, 1000000, 0.1, 1.1, 2.5]) {
        const category = rule.select(n);
        if (!sample.has(category)) sample.set(category, n);
      }
      examples.set(canonical, sample);
    }
    const expected = locales.get(canonical);
    const id = JSON.stringify([canonical,key]);
    if (!groups.has(id)) groups.set(id,{canonical,key,categories:new Set()});
    const group=groups.get(id);
    if (!categories.has(category) || !expected.includes(category)) findings.push([canonical,key,category,record,'Category unused for locale']);
    if (group.categories.has(category)) findings.push([canonical,key,category,record,'Repeated category']);
    if (!text) findings.push([canonical,key,category,record,'Blank translation']);
    if (text) valid.add(JSON.stringify([canonical, key, category]));
    group.categories.add(category);
  }
  for (const {canonical,key,categories:seen} of groups.values()) {
    for (const category of locales.get(canonical)) {
      const present = seen.has(category);
      if (!present) missing++;
      coverage.push([canonical, key, category, examples.get(canonical).get(category) ?? '—',
        !present ? 'Missing' : valid.has(JSON.stringify([canonical, key, category])) ? 'Text supplied' : 'Blank']);
      if (!present) findings.push([canonical,key,category,'—','Missing category']);
    }
  }
  const plan = {
    facts: [['Locales', locales.size], ['Expected forms', coverage.length], ['Missing forms', missing]],
    advice: 'The examples report shows one sample number for each required form when found. Use findings to check duplicates and unused categories.'
  };
  if (report === 'examples') {
    const columns = ['Locale','Message','Category','Example number','Availability'];
    return {
      plan, columns, rows: coverage, summary: coverage.length + ' expected forms · ' + missing + ' missing',
      note: 'A dash means no example was found in the sample range. Text supplied does not establish translation quality.',
      artifact: { extension: 'csv', body: csv([columns, ...coverage]), type: 'text/csv;charset=utf-8' }
    };
  }
  const columnsOut=['Locale','Message','Category','CSV record','Finding'];
  return {
    plan, summary:groups.size+(groups.size===1?' message group · ':' message groups · ')+findings.length+(findings.length===1?' finding':' findings'),
    note:'Expected categories come from this browser’s plural rules for each locale and the selected number type.',
    columns:columnsOut,rows:findings,artifact:{extension:'csv',body:csv([columnsOut,...findings]),type:'text/csv;charset=utf-8'}
  };
}
export const app={
  slug:'plural-forms-check',title:'Plural Forms Check',theme:'blue',layout:'wide',action:'Check plural forms',
  description:'Find missing, repeated or unused plural categories in a translation handoff.',
  fields:[
    {id:'source',label:'Plural message CSV',kind:'area',rows:9,file:'.csv',help:'Provide Locale, Message, Category, and Text columns.'},
    {id:'type',label:'Number type',initial:'cardinal',options:[['cardinal','Cardinal counts'],['ordinal','Ordinal ranks']]},
    {id:'report',label:'Report',initial:'findings',options:[['findings','Findings'],['examples','Forms and examples']]}
  ],
  sample:{source:'Locale,Message,Category,Text\nen,cart,one,one item\nen,cart,other,multiple items\nar,cart,one,عنصر واحد\nar,cart,other,عناصر',type:'cardinal'},
  solve
};
