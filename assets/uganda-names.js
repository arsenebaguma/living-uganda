/* Match documented names only. Geography is never derived from language. */
window.UgandaNames = (() => {
  const regions = ['Acholi','Ankole','Buganda','Bugisu','Bukedi','Bunyoro','Busoga',
    'Kapchorwa','Karamoja','Kigezi','Lango','Madi','Rwenzururu','Teso','Toro','West Nile'];
  // Regional associations guide browsing. They do not establish where a name was recorded.
  const guide = {
    Buganda:['Luganda'], Bunyoro:['Runyoro'], Toro:['Rutooro'],
    Ankole:['Runyankole'], Rwenzururu:['Lhukonzo'], Kigezi:['Rukiga','Rufumbira'],
    Busoga:['Lusoga'], Bugisu:['Lugisu'], Bukedi:['Dhopadhola','Lugwere','Lunyole','Lusamia'],
    Teso:['Ateso','Kumam'], 'Kapchorwa / Sebei':['Kupsabiny'],
    Acholi:['Acholi'], Lango:['Lango'], Karamoja:['Ngakarimojong','Pokot'],
    'West Nile':['Lugbara','Alur','Kakwa','Aringa','Jonam'], 'Ma’di':['Ma’di']
  };
  const aliases = {Lunyoro:'Runyoro', Lunyankole:'Runyankole', Runyankore:'Runyankole', Ataeso:'Ateso', Madi:'Ma’di'};
  const key = value => String(value || '').trim().normalize('NFD').replace(/[\u0300-\u036f'’‘ʼ]/g,'').toLowerCase();
  function combine(record, account) {
    const names = new Map();
    for (const n of [...(account?.names || []), ...(record.localNames || [])]) {
      const spelling = (n.spelling || n.name || '').trim();
      if (!spelling || !n.language || !(n.sourceId || n.source || n.sourceUrl)) continue;
      const place = n.subregion || n.communityOrPlace || n.region || '';
      const region = regions.find(r => key(r) === key(place) || (r === 'Toro' && key(place)==='tooro'));
      const language = aliases[n.language] || n.language;
      const id = [key(spelling),key(language),region || ''].join('|');
      if (!names.has(id)) names.set(id,{...n,language,spelling,region:region || '',place});
    }
    return [...names.values()];
  }
  function preview(names, query) {
    const choices = new Map();
    for (const n of names) {
      const id = key(n.spelling);
      if (!choices.has(id)) choices.set(id,{spelling:n.spelling,languages:[]});
      const langs = choices.get(id).languages;
      if (!langs.includes(n.language)) langs.push(n.language);
    }
    const list = [...choices.values()];
    const picked = [];
    const add = n => { if (n && !picked.includes(n)) picked.push(n); };
    add(list.find(n=>key(n.spelling)===key(query)));
    for (const n of list) if (!picked.some(x=>x.languages.includes(n.languages[0]))) add(n);
    list.forEach(add);
    return picked.slice(0,3);
  }
  function heading(record, names, query) {
    const local = preview(names,query)[0];
    const common = record.commonName || (record.id==='gbif-3172574' ? 'African tulip tree' : '');
    return {title:local?.spelling || common || record.scientificName,
      common:local && key(local.spelling)!==key(common) ? common : '', local};
  }
  return {guide,regions,combine,preview,heading,key};
})();