import { columnIndex, csv, table } from './common.mjs';

const categories = new Set(['zero','one','two','few','many','other']);

export function solve({ source, type }) {
  const data = table(source, 'The plural forms CSV');
  const columns = ['Locale','Message','Category','Text'].map(name => columnIndex(data.columns,name));
  if (!data.rows.length || data.rows.length>2000) throw new Error('Enter 1 to 2,000 plural form rows.');
  const locales = new Map(), groups = new Map();
  const findings = [];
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
    }
    const expected = locales.get(canonical);
    const id = JSON.stringify([canonical,key]);
    if (!groups.has(id)) groups.set(id,{canonical,key,categories:new Set()});
    const group=groups.get(id);
    if (!categories.has(category) || !expected.includes(category)) findings.push([canonical,key,category,record,'Category unused for locale']);
    if (group.categories.has(category)) findings.push([canonical,key,category,record,'Repeated category']);
    if (!text) findings.push([canonical,key,category,record,'Blank translation']);
    group.categories.add(category);
  }
  for (const {canonical,key,categories:seen} of groups.values()) {
    for (const category of locales.get(canonical)) {
      if (!seen.has(category)) findings.push([canonical,key,category,'—','Missing category']);
    }
  }
  const columnsOut=['Locale','Message','Category','CSV record','Finding'];
  return {
    summary:groups.size+(groups.size===1?' message group · ':' message groups · ')+findings.length+(findings.length===1?' finding':' findings'),
    note:'Expected categories come from this browser’s plural rules for each locale and the selected number type.',
    columns:columnsOut,rows:findings,artifact:{extension:'csv',body:csv([columnsOut,...findings]),type:'text/csv;charset=utf-8'}
  };
}
export const app={
  slug:'plural-forms-check',title:'Plural Forms Check',theme:'blue',layout:'wide',action:'Check plural forms',
  description:'Find missing, repeated or unused plural categories in a translation handoff.',
  fields:[
    {id:'source',label:'Plural message CSV',kind:'area',rows:9,file:'.csv',help:'Provide Locale, Message, Category, and Text columns.'},
    {id:'type',label:'Number type',initial:'cardinal',options:[['cardinal','Cardinal counts'],['ordinal','Ordinal ranks']]}
  ],
  sample:{source:'Locale,Message,Category,Text\nen,cart,one,one item\nen,cart,other,multiple items\nar,cart,one,عنصر واحد\nar,cart,other,عناصر',type:'cardinal'},
  solve
};
