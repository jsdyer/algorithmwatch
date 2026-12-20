const id = name => document.getElementById(name);
const make = (tag, text, css = '') => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (css) el.className = css;
  return el;
};
const strip = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const english = organization => organization.split(' / ')[0];
const link = (url, text) => {
  const element = make('a', text);
  element.href = url;
  return element;
};
const roman = ['', 'I', 'II', 'III', 'IV'];
const perPage = 14;
const filters = ['query', 'organization', 'status', 'personal', 'impact'];
let records = [];
let results = [];
let catalogue = '';
let page = 0;
let selection;

const focusSection = element => {
  element.focus({preventScroll: true});
  element.scrollIntoView({block:'start'});
};
const statusName = record => record.status || 'Not reported';
const fmt = n => n.toLocaleString('en-CA');
const compact = () => matchMedia('(max-width: 760px)').matches;
const chart = new Map();
const statuses = new Map([
  ['In development', 'development'], ['In production', 'production'],
  ['Retired', 'retired'], ['Not reported', 'unreported']
]);
const category = name => statuses.get(name) || 'other';
function prepareOverview() {
  const order = [...statuses.keys()];
  const stats = [...new Set(records.map(statusName))].sort((a,b) =>
    (order.includes(a) ? order.indexOf(a) : order.length) - (order.includes(b) ? order.indexOf(b) : order.length));
  for (const name of stats) {
    const button = make('button', undefined, 'band');
    button.type = 'button';
    const segment = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for(const [key,value] of Object.entries({cx:260,cy:102,r:59,pathLength:100}))segment.setAttribute(key,value);
    button.dataset.category = segment.dataset.category = category(name);
    id('segments').append(segment);
    const n = make('strong');
    const label=make('span', name);
    const swatch=make('i');
    swatch.setAttribute('aria-hidden','true');
    button.append(swatch,label,n);
    button.onfocus=button.onmouseenter=()=>segment.classList.add('highlight');
    button.onblur=button.onmouseleave=()=>segment.classList.remove('highlight');
    button.addEventListener('click', () => {
      id('status').value = id('status').value === name ? '' : name;
      search(null);
    });
    chart.set(name,{button,segment,n});
    id('chart').append(button);
  }
  id('examples').append(make('span','Try'));
  for(const example of ['CanChat','Facial recognition','Visa','Westlaw']) {
    if(!records.some(r => r.search.includes(strip(example))))continue;
    const b = make('button', example);
    b.type='button';
    b.addEventListener('click', () => {
      clearFilters();
      id('query').value=example;
      search(null);
      focusSection(id('results-label'));
    });
    id('examples').append(b);
  }
}
function overview(base) {
  const selected = id('status').value;
  const institutions = new Set(base.map(r => english(r.organization))).size;
  id('base-count').textContent = fmt(base.length)+' '+(base.length===1?'system':'systems')+' · '+fmt(institutions)+' '+(institutions===1?'institution':'institutions');
  // The iris compares the same group of systems before the status filter.
  id('pupil').textContent=fmt(base.length);
  id('unit').textContent=base.length===1?'SYSTEM':'SYSTEMS';
  // Place development and production on either side of twelve o’clock, beside their labels.
  const counts = new Map();
  for (const record of base) {
    const name = statusName(record);
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const clockwise = ['In development', 'In production', 'Not reported', 'Retired'];
  let start = -100 * (counts.get('In development') || 0) / (base.length || 1);
  for (const name of new Set([...clockwise, ...chart.keys()])) {
    if (!chart.has(name)) continue;
    const {button,segment,n} = chart.get(name);
    const count = counts.get(name) || 0;
    n.textContent = fmt(count);
    button.setAttribute('aria-pressed', String(name===selected));
    const percent=100 * count / (base.length || 1);
    segment.setAttribute('stroke-dasharray',percent+' '+(100-percent));
    segment.setAttribute('stroke-dashoffset',-start);
    segment.classList.toggle('active',name===selected);
    segment.setAttribute('visibility',count?'visible':'hidden');
    start+=percent;
  }
  id('chart-help').textContent = selected
    ? 'Select “'+selected+'” again to clear the filter.'
    : 'Select a status to filter the register.';
  for (const [key,field,target] of [['assessed','impact','linked'],['pi','personal','Yes']]) {
    id(key).setAttribute('aria-pressed', String(id(field).value===target));
  }
}
function clearFilters() {
  for (const name of filters) id(name).value = '';
}
function show(record, focus = false) {
  selection = record;
  const detail = id('detail');
  if (!record) {
    history.replaceState(null, '', location.pathname + location.search);
    detail.replaceChildren(make('p', 'No systems match the current filters.', 'muted'));
    return;
  }
  history.replaceState(null, '', '#' + encodeURIComponent(record.id));
  const fields = [
    ['Reported status', record.status], ['Status date in register', record.statusDate],
    ['Primary users', record.users], ['Developed by', record.developer], ['Vendor', record.vendor],
    ['Personal information involved', record.personal || 'Not reported'],
    ['Users notified of AI', record.notice || 'Not reported'], ['Personal Information Banks', record.banks],
  ];
  const list = make('dl');
  for (const [label, value] of fields) {
    if (value) list.append(make('dt', label), make('dd', value));
  }
  const bar = make('div', undefined, 'record-bar');
  const direct = link('#'+encodeURIComponent(record.id), 'Link to system');
  direct.setAttribute('aria-live','polite');
  direct.title='Copy this link to share the selected register entry';
  direct.addEventListener('click', async event => {
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    try{
      await navigator.clipboard.writeText(direct.href);
      direct.textContent='Link copied';
      setTimeout(()=>{direct.textContent='Link to system';},2200);
    } catch {
      const field=make('input');
      field.readOnly=true;
      field.value=direct.href;
      field.setAttribute('aria-label','Copy the link to this system');
      direct.replaceWith(field);
      field.select();
    }
  });
  bar.append(make('span', record.id), direct);
  const tags=make('div', undefined, 'tags');
  tags.append(make('span',statusName(record),'pill'),make('span','Personal information · '+(record.personal || 'Not reported'),'pill'));
  tags.firstElementChild.dataset.category=category(statusName(record));
  detail.replaceChildren(bar, make('h2', record.name), make('p', english(record.organization), 'meta'), tags);
  if (record.description) detail.append(make('h3','Description','sr'),make('p',record.description,'description'));
  const facts = make('section',undefined,'data-block');
  facts.append(make('h3','Register fields'),list);
  detail.append(facts);
  for (const [title, value] of [['Capabilities', record.capabilities],
    ['Data sources', record.sources], ['Reported results', record.results]]) {
    if (value) {
      const block = make('section', undefined, 'data-block');
      block.append(make('h3', title), make('p', value));
      detail.append(block);
    }
  }
  const assessment = make('section', undefined, 'data-block');
  assessment.append(make('h3', 'Published assessment'));
  if (record.assessment) {
    assessment.append(make('p', 'Reported impact level ' + roman[record.assessment.level], 'pill'));
    const paths = make('p');
    paths.append(link(record.assessment.record, 'Assessment and attachments'), ' · ',
      link(record.assessment.evidence, 'Official assessment PDF'));
    assessment.append(paths);
  } else {
    assessment.append(make('p', 'No verified assessment is linked for this register entry. Its impact level is unknown in this tool.', 'muted'));
  }
  if(record.assessment) tags.after(assessment);
  else detail.append(assessment);
  const bottom=make('div',undefined,'detail-links');
  bottom.append(link(catalogue, 'Official register source'));
  const back=make('button','Back to systems');
  const returnToList = () => focusSection(id('results-label'));
  back.onclick = returnToList;
  bottom.append(back);
  detail.append(bottom);
  const up=make('button','Back to systems','up');
  up.onclick=returnToList;
  bar.prepend(up);
  if (focus) focusSection(detail);
}

function render() {
  const list = id('results');
  list.replaceChildren();
  for (const record of results.slice(page * perPage, (page + 1) * perPage)) {
    const button = make('button', undefined, 'result');
    button.dataset.category=category(statusName(record));
    button.append(make('strong', record.name));
    button.type = 'button';
    button.setAttribute('aria-current', String(record === selection));
    button.append(make('span', [english(record.organization), record.status, record.assessment && `Level ${roman[record.assessment.level]}`].filter(Boolean).join(' · ')));
    button.addEventListener('click', () => {
      show(record, compact());
      if (!compact() && id('detail').getBoundingClientRect().top < 0) id('detail').scrollIntoView({block:'start'});
      for (const item of list.querySelectorAll('button')) item.setAttribute('aria-current', String(item === button));
    });
    const item = make('li');
    item.append(button);
    list.append(item);
  }
  if (!results.length) list.append(make('li','No matching systems. Try fewer filters or reset your search.', 'empty'));
  list.scrollTop=0;
  const pages = Math.ceil(results.length / perPage);
  id('previous').disabled = page === 0;
  id('next').disabled = page + 1 >= pages;
  id('page').textContent = pages ? `Page ${page + 1} / ${pages}` : 'No matches';
  id('count').textContent = results.length.toLocaleString();
  id('export').disabled = !results.length;
}

function search(preferred = selection) {
  const words = strip(id('query').value).trim().split(/\s+/).filter(Boolean);
  const organization = id('organization').value;
  const status = id('status').value;
  const personal = id('personal').value;
  const impact = id('impact').value;
  const base = records.filter(record => {
    const level = record.assessment?.level;
    return (!organization || english(record.organization) === organization)
      && (!personal || (record.personal || 'unknown') === personal)
      && (!impact || impact === String(level) || impact === (level ? 'linked' : 'unknown'))
      && words.every(word => record.search.includes(word));
  });
  overview(base);
  results = status ? base.filter(record => statusName(record)===status) : base;
  const match = results.indexOf(preferred);
  page = match < 0 ? 0 : Math.floor(match / perPage);
  show(results[match < 0 ? 0 : match]);
  id('message').textContent = `${results.length.toLocaleString()} of ${records.length.toLocaleString()} systems · ${results.filter(record => record.assessment).length} with a verified assessment link`;
  render();
}

const csv = value => {
  const cell = String(value ?? '');
  const safe = /^[\t\r\n]|^\s*[=+@-]/.test(cell) ? "'" + cell : cell;
  return '"' + safe.replace(/"/g, '""') + '"';
};
id('export').addEventListener('click', () => {
  const fields = ['id', 'name', 'organization', 'status', 'statusDate', 'personal', 'notice', 'vendor'];
  const header = [...fields, 'verified_impact_level', 'assessment_url', 'register_source'].map(csv).join(',');
  const lines = results.map(record => [...fields.map(key => record[key]), record.assessment?.level,
    record.assessment?.record, catalogue].map(csv).join(','));
  const url = URL.createObjectURL(new Blob([[header, ...lines].join('\r\n')], {type: 'text/csv;charset=utf-8'}));
  const item = link(url, '');
  item.download = 'algorithm-watch.csv';
  item.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
for (const name of filters) id(name).addEventListener('input', () => search());
id('search').addEventListener('submit', event => {
  event.preventDefault();
  focusSection(id('results-label'));
});
for (const [key,field,value] of [['assessed','impact','linked'],['pi','personal','Yes']]) {
  id(key).onclick=()=>{
    const active=id(field).value===value;
    if(key==='assessed'&&!active) clearFilters();
    id(field).value=active?'':value;
    search(null);
    focusSection(id('results-label'));
  };
}
id('reset').addEventListener('click', () => {
  clearFilters();
  search(null);
  id('query').focus();
});
function turnPage(delta){
  page+=delta;
  show(results[page*perPage]);
  render();
  focusSection(id('results-label'));
}
id('previous').onclick = () => turnPage(-1);
id('next').onclick = () => turnPage(1);
for (const a of document.querySelectorAll('a[href^="#"]')) {
  a.addEventListener('click', e => {
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    focusSection(id(a.hash.slice(1)));
  });
}
function fromLink() {
  let initial;
  try { initial = decodeURIComponent(location.hash.slice(1)); } catch { /* Malformed URL */ }
  const linked=records.find(record => record.id === initial);
  if(linked)clearFilters();
  search(linked);
  if(linked)focusSection(id('detail'));
  else if (['sources','controls','detail','query'].includes(initial))focusSection(id(initial));
}

try {
  const response = await fetch('./register.json');
  if (!response.ok) throw Error('Unable to load register');
  const data = await response.json();
  catalogue = data.catalogue;
  records = data.records.map(record => ({...record, search: strip(Object.values(record).filter(value => typeof value === 'string').join(' '))}));
  records.sort((a, b) => a.name.localeCompare(b.name, 'en-CA'));
  for (const [select, options] of [['organization', records.map(record => english(record.organization))],
    ['status', records.map(record => record.status || 'Not reported')]]) {
    for (const option of [...new Set(options)].filter(Boolean).sort()) id(select).append(new Option(option, option));
  }
  id('source-date').textContent += (data.updated ? ` · source updated ${data.updated}` : '') + ` · index built ${data.built}`;
  id('edition').textContent = data.updated ? 'Register updated '+data.updated : 'Index built '+data.built;
  id('assessed').textContent = 'Verified assessments · '+fmt(records.filter(r=>r.assessment).length);
  id('assessed').title = 'Show all systems with a verified impact assessment link and clear other filters';
  id('controls').disabled = false;
  id('query').disabled = false;
  id('search').querySelector('button').disabled=false;
  prepareOverview();
  fromLink();
  window.addEventListener('hashchange', fromLink);
} catch {
  id('message').textContent = 'The register could not be loaded. Reload to retry, or use the official source linked below.';
}
