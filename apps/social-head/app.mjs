function webUrl(value,label) {
  let url;
  try { url = new URL(value.trim()); } catch { throw new Error(label + ' must be an absolute HTTP or HTTPS URL.'); }
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password) throw new Error(label + ' needs a public HTTP or HTTPS URL.');
  return url.href;
}
const attribute = value => value.replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export function solve(data) {
  const {title,description,url,image,imageAlt}=Object.fromEntries(Object.entries(data).map(([key,value])=>[key,value.trim()]));
  if (!title || !description || !imageAlt || title.length > 300 || description.length > 1000 || imageAlt.length > 1000) {
    throw new Error('Enter a title, description, and image description within 300, 1,000, and 1,000 characters.');
  }
  const canonical = webUrl(url,'Page address');
  const art = webUrl(image,'Image address');
  const tags = [
    ['property','og:type','website'],['property','og:title',title],['property','og:description',description],
    ['property','og:url',canonical],['property','og:image',art],['property','og:image:alt',imageAlt],
    ['name','twitter:card','summary_large_image'],['name','twitter:title',title],['name','twitter:description',description],
    ['name','twitter:image:alt',imageAlt]
  ];
  const withImage = tags.concat([['name','twitter:image',art]]);
  const html = withImage.map(([role,tag,text]) => '<meta ' + role + '="' + tag + '" content="' + attribute(text) + '">').join('\n') + '\n';
  return {summary:withImage.length+' social metadata tags ready.',note:'Preview text and URLs are provided for review. Each platform controls its own appearance.',
    columns:['Field','Preview'],rows:[['Title',title],['Description',description],['Page URL',canonical],['Image URL',art]],
    preview:html,artifact:{extension:'html',body:html,type:'text/html;charset=utf-8'}};
}

export const app = { ...{
  "slug": "social-head",
  "title": "Social Head",
  "theme": "plum",
  "action": "Build social tags",
  "description": "Draft Open Graph and X card tags with a text preview before sharing a page.",
  "fields": [
    {
      "id": "title",
      "label": "Share title"
    },
    {
      "id": "description",
      "label": "Share description",
      "kind": "area"
    },
    {
      "id": "url",
      "label": "Page URL"
    },
    {
      "id": "image",
      "label": "Image URL"
    },
    {
      "id": "imageAlt",
      "label": "Image description"
    }
  ],
  "sample": {
    "title": "Open Studio",
    "description": "A practical guide to <layout> & color.",
    "url": "https://example.test/studio",
    "image": "https://example.test/card.jpg",
    "imageAlt": "A sunny studio with two makers."
  }
}, solve };
