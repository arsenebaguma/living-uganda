/* The full record page: one species, rendered from the catalogue record plus
   an optional curated account in data/accounts/<id>.json. */
(() => {
  const $ = s => document.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const setRich = (node, html) => { node.innerHTML = String(html || '').replace(/<(?!\/?(em|br)\b)[^>]*>/gi, ''); };
  const params = new URLSearchParams(location.search);
  const id = params.get('id') || 'gbif-5219404';
  const SOURCES = { nbdb: 'NBDB', griis: 'GRIIS', mukono: 'Mukono', 'ayago-2016': 'Ayago 2016' };
  const ANIMAL_LABELS = {
    Amphibians: 'The amphibian',
    Birds: 'The bird',
    Fish: 'The fish',
    Insects: 'The insect',
    Reptiles: 'The reptile'
  };
  const ANIMAL_FACTS = [['feeding', 'Feeding'], ['behaviour', 'Behaviour'], ['breeding', 'Breeding']];
  const SPECIES_COPY = {
    animal: {
      label: 'The animal',
      head: 'HOW IT <em>LIVES.</em>',
      missing: 'A description of its appearance, diet and behaviour in Uganda is still to be added.',
      facts: ANIMAL_FACTS,
      photo: 'Species photograph'
    },
    plant: {
      label: 'The plant',
      head: 'RECOGNISING<br><em>THE PLANT.</em>',
      missing: 'Field notes on how to recognise this plant, where it grows and how it reproduces are still to be added.',
      facts: [['identification', 'Identification'], ['growthForm', 'Growth form'], ['reproduction', 'Reproduction'], ['seasonality', 'Seasonality'], ['relationships', 'Ecological relationships']],
      photo: 'Plant photograph'
    },
    fungus: {
      label: 'The fungus',
      head: 'RECOGNISING<br><em>THE FUNGUS.</em>',
      missing: 'Field notes on how to recognise this fungus, what it grows on or lives with, and how it reproduces are still to be added.',
      facts: [['identification', 'Identification'], ['substrate', 'What it grows on'], ['hosts', 'Hosts or partners'], ['fruiting', 'Fruiting'], ['reproduction', 'Reproduction']],
      photo: 'Fungus photograph'
    },
    species: {
      label: 'The species',
      head: 'WHAT <em>IT IS.</em>',
      missing: 'A sourced description of this species and the conditions where it occurs is still to be added.',
      facts: [['identification', 'Identification'], ['reproduction', 'Reproduction'], ['relationships', 'Ecological relationships']],
      photo: 'Species photograph'
    }
  };

  function speciesKind(record) {
    const kingdom = record.taxonomy?.kingdom;
    if (kingdom === 'Plantae') return 'plant';
    if (kingdom === 'Fungi') return 'fungus';
    if (kingdom === 'Animalia') return 'animal';
    if (kingdom) return 'species';
    if (record.group === 'Plants') return 'plant';
    if (record.group === 'Fungi') return 'fungus';
    if (Object.hasOwn(ANIMAL_LABELS, record.group) || ['Mammals', 'Other invertebrates'].includes(record.group)) return 'animal';
    return 'species';
  }

  /* Reference illustrations belong in The group, with their subject named. */
  const GROUP_ART = {
    Mammals: [{src:'assets/images/atlas-mammal-plate.jpg',alt:'Historical plate showing different mammals',label:'Mammals · comparative illustration',credit:'Adolphe Millot · public domain',kind:'historical',source:'catalogue-credits.html#mammal-plate'}],
    Birds: [{src:'assets/images/atlas-bird-plate.jpg',alt:'Historical illustration of African starlings',label:'African starlings',credit:'Henrik Grønvold · public domain',kind:'historical',source:'catalogue-credits.html#bird-plate'}],
    Fish: [{src:'assets/images/atlas-fish-drawing.jpg',alt:'Haplochromis argens specimen',label:'Haplochromis argens · fish specimen',credit:'de Zeeuw and colleagues · CC BY 3.0',source:'catalogue-credits.html#fish-drawing'}],
    Insects: [{src:'assets/images/atlas-butterfly.jpg',alt:'Butterfly on an orange flower',label:'Butterfly · Uganda',credit:'Ssemmanda will · CC BY-SA 4.0',source:'catalogue-credits.html#butterfly'}],
    Reptiles: [{src:'assets/images/collection-chameleon.jpg',alt:'A chameleon in vegetation',label:'Chameleon',credit:'Samson Ssemakadde · CC0',source:'collection-credits.html#chameleon'}],
    Amphibians: [{src:'assets/images/collection-frog-reference.jpg',alt:'Tree frog from Lubumbashi',label:'Tree frog · DR Congo',credit:'Nick Hobgood · CC BY-SA 3.0',source:'collection-credits.html#frog-reference'}],
    plant: [
      { src: 'assets/images/atlas-orchid-plate.jpg', alt: 'Botanical plate of Eulophia speciosa', label: 'Eulophia speciosa · orchid', credit: 'Curtis’s Botanical Magazine · public domain', kind: 'historical', source: 'catalogue-credits.html#orchid-plate' },
      { src: 'assets/images/atlas-flower-plate.jpg', alt: 'Botanical plate of Cyrtanthus sanguineus', label: 'Cyrtanthus sanguineus · flowering plant', credit: 'Curtis’s Botanical Magazine · public domain', kind: 'historical', source: 'catalogue-credits.html#flower-plate' },
      { src: 'assets/images/atlas-fern-plate.jpg', alt: 'Botanical plate of Pteris cretica', label: 'Pteris cretica · fern', credit: 'Curtis’s Botanical Magazine · public domain', kind: 'historical', source: 'catalogue-credits.html#fern-plate' }
    ],
    fungus: [
      { src: 'assets/images/fungi.jpg', alt: 'Fungi growing on dead wood in Kibale', label: 'Fungi on dead wood · Kibale', credit: 'Bernard DUPONT · CC BY-SA 2.0', source: 'credits.html#library-fungi' }
    ]
  };
  const imageFlag = item => {
    if (item.kind === 'species') return '';
    if (item.kind === 'historical') return 'Historical illustration';
    if (item.kind === 'context') return 'Cultural context';
    if (item.kind === 'habitat') return 'Habitat image';
    return 'Group reference';
  };
  const imageLabel = (image, photo) => {
    if (image.kind === 'historical' || image.kind === 'illustration') return 'Illustration';
    if (image.kind === 'specimen') return 'Specimen image';
    return photo;
  };

  /* Responsive derivatives: originals stay for archive and licence; the page
     serves the WebP from data/webp.json when one exists. */
  let WEBP = {};
  const applySources = (img, src) => {
    img.src = src;
    const set = WEBP[src];
    if (!set || !set.length) return;
    img.srcset = set.map(e => e.src + ' ' + e.w + 'w').join(', ');
    img.sizes = img.id === 'hero-photo' ? '100vw' : '(max-width: 700px) 100vw, 55vw';
  };

  const sourceName = k => SOURCES[k] || String(k || '').replace(/[-_]+/g, ' ').replace(/(^|\s)[a-z]/g, c => c.toUpperCase());

  /* A small gazetteer: named Ugandan places the catalogue mentions, with
     approximate centroids. Only the names listed here are ever plotted, so the
     map can serve any organism without inventing coordinates. */
  const PLACES = [
    ['murchison falls', 2.25, 31.80, 'Murchison Falls'],
    ['queen elizabeth', -0.20, 30.00, 'Queen Elizabeth'],
    ['kidepo', 3.90, 33.75, 'Kidepo Valley'],
    ['bwindi', -1.06, 29.66, 'Bwindi'],
    ['kibale', 0.49, 30.39, 'Kibale'],
    ['budongo', 1.75, 31.55, 'Budongo'],
    ['lake mburo', -0.63, 30.95, 'Lake Mburo'],
    ['rwenzori', 0.39, 29.87, 'Rwenzori'],
    ['semuliki', 0.83, 30.05, 'Semuliki'],
    ['mgahinga', -1.37, 29.64, 'Mgahinga'],
    ['ajai', 2.42, 31.42, 'Ajai'],
    ['kyambura', -0.20, 30.13, 'Kyambura'],
    ['elgon', 1.13, 34.55, 'Mount Elgon'],
    ['katonga', 0.24, 30.78, 'Katonga Wildlife Reserve'],
    ['mayanja river wetlands', 1.24, 31.88, 'Mayanja River wetlands'],
    ['rushebeya–kanyabaha', -1.10, 30.05, 'Rushebeya–Kanyabaha'],
    ['mabamba', 0.05, 32.35, 'Mabamba'],
    ['entebbe', 0.05, 32.46, 'Entebbe'],
    ['kampala', 0.35, 32.58, 'Kampala'],
    ['kabanyolo', 0.46, 32.61, 'Kabanyolo']
  ];
  let OUTLINE = null;
  const mapPoints = places => {
    const text = places.join(' | ').toLowerCase();
    const found = [];
    PLACES.forEach(([key, lat, lon, label]) => {
      if (text.includes(key) && !found.some(f => f.label === label)) found.push({ label, lat, lon });
    });
    return found;
  };
  async function outline() {
    if (!OUTLINE) {
      try { OUTLINE = await fetch('data/uganda-outline.json').then(r => r.json()); } catch { OUTLINE = null; }
    }
    return OUTLINE;
  }
  function mapSvg(o, points) {
    const { w, h, path, proj } = o;
    const at = (lon, lat) => [
      (proj.pad + (lon * proj.k - proj.x0) * proj.scale).toFixed(1),
      (proj.pad + (proj.y1 - lat) * proj.scale).toFixed(1)
    ];
    const dots = points.map(p => {
      const [x, y] = at(p.lon, p.lat);
      return '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="#a88700"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="10" fill="none" stroke="#a88700" stroke-width=".8" opacity=".55"/>';
    }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<path d="' + path + '" fill="#e8e1d2" stroke="#15140f" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<g>' + dots + '</g></svg>';
  }
  const CODE_LIKE = s => /^[A-Z]{1,4}\s?\d/i.test(s) || /^\d/.test(s);
  const rawPlaces = r => String(r.distribution || '').replace(/^Uganda:\s*/, '').split(/\.\s/)[0].split(',').map(s => s.trim()).filter(s => s && !/^uganda$/i.test(s));
  /* 'Murchison Falls NP' and 'Murchison Falls National Park' are one place. */
  const placesOf = r => {
    const list = rawPlaces(r).slice().sort((a, b) => b.length - a.length);
    const kept = [];
    list.forEach(s => {
      const low = s.toLowerCase().replace(/\s+(np|national park|game reserve|forest reserve|fr|wildlife reserve)$/i, '');
      if (!kept.some(k => k.low === low || k.low.includes(low) || low.includes(k.low))) kept.push({ low, s });
    });
    return kept.map(k => k.s);
  };
  const placeOf = r => String(r.distribution || '').replace(/^Uganda:\s*/, '').split(/\.\s/)[0]
    .split(',').map(s => s.trim()).filter(s => s && !/^uganda$/i.test(s)).join(', ');
  const tailOf = r => String(r.distribution || '').split(/\.\s/).slice(1).join('. ').trim();

  function evidenceLine(e) {
    const bits = [e.sourceLabel || sourceName(e.sourceId)];
    if (e.observationRows) bits.push(e.observationRows + (e.observationRows === 1 ? ' observation' : ' observations'));
    if (e.yearRange?.length) bits.push([...new Set(e.yearRange)].join('–'));
    if (e.localities?.length) bits.push(e.localities.slice(0, 5).join(', ') + (e.localities.length > 5 ? ' and ' + (e.localities.length - 5) + ' more' : ''));
    if (e.printedPage) bits.push('p. ' + e.printedPage);
    return bits.join(' · ');
  }
  const catalogueStats = r => {
    const ev = r.evidence || [], years = [], tax = r.taxonomy || {};
    ev.forEach(e => (e.yearRange || []).forEach(y => years.push(y)));
    const rows = ev.reduce((n, e) => n + (e.observationRows || 0), 0);
    if (rows) {
      const span = years.length ? (Math.min(...years) === Math.max(...years) ? String(Math.min(...years)) : Math.min(...years) + '–' + Math.max(...years)) : '—';
      return [
        { label: 'Observations', value: rows },
        { label: 'Years recorded', value: span },
        { label: 'Sources', value: [...new Set(ev.map(e => sourceName(e.sourceId)))].join(' · ') || '—' }
      ];
    }
    return [
      { label: 'Family', value: tax.family || '—' },
      { label: 'Order', value: tax.order || (tax.series ? 'Unresolved within ' + tax.series : '—') },
      { label: 'Occurrence', value: (r.establishment || []).join(' / ') || 'Not stated' }
    ];
  };  function creditNode(parent, img) {
    if (img.caption) parent.append(document.createTextNode(img.caption + ' · '));
    const credits = el('details','photo-info');
    credits.append(el('summary',null,'Image credit'));
    parent.append(credits);
    parent = credits;
    if (img.credit) parent.append(document.createTextNode(img.credit + ' · '));
    if (img.license) {
      const a = el('a', null, img.license);
      a.href = img.licenseUrl || img.source || '#'; a.rel = 'noopener';
      parent.append(a);
    }
    if (img.source) {
      parent.append(document.createTextNode(' · '));
      const a = el('a', null, 'Source'); a.href = img.source; a.rel = 'noopener';
      parent.append(a);
    }
  }
  const factRow = (label, text) => { const d = el('div'); d.append(el('dt', null, label), el('dd', null, text)); return d; };

  function illustrateRecord(account) {
    const image = $('#record-image');
    if (account?.hero?.src && !image.hidden && image.hasAttribute('src')) {
      const opening = el('img','visual-dissolve');
      opening.alt = '';
      opening.loading = 'lazy';
      applySources(opening, account.hero.src);
      const frame = el('div','visual-frame');
      image.before(frame);
      frame.append(image,opening);
    }
    const art = account?.storyPlate;
    if (art?.src && !$('#stories').hidden) {
      const archive = el('figure','visual-print');
      const print = el('img');
      print.alt = art.alt;
      print.loading = 'lazy';
      applySources(print,art.src);
      archive.append(print,el('figcaption',null,art.caption));
      $('#stories-head').after(archive);
    }
    const rows = $('.qa-estimates');
    if (rows) surveyBoard(rows, account.status.uganda.population, account.map?.places || []);
  }

  function surveyBoard(rows, population, places) {
    const estimates = population.estimates;
    const original = [...rows.children];
    const board = el('div','visual-board');
    const controls = el('div','visual-controls');
    const panel = el('div','visual-reading');
    const heading = population.heading || 'Survey results';
    controls.append(el('h3',null,heading));
    if (population.legend) controls.append(el('p',null,population.legend));
    const buttons = [];
    const peak = Math.max(...estimates.map(e => e.value));
    const comparable = population.compare === true && peak > 0;
    board.classList.toggle('distinct-methods',!comparable);
    const points = estimates.map(e => mapPoints([e.area])[0]);
    let active = 0;
    let draw;
    function select(index) {
      active = index;
      buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i === index)));
      panel.replaceChildren(original[index].lastElementChild.cloneNode(true));
      if (draw) draw();
    }
    estimates.forEach((estimate,i) => {
      const multiple = estimates.length > 1;
      const row = el(multiple ? 'button' : 'div','visual-choice');
      const info = el('span',null,estimate.area);
      const amount = el('b',null,estimate.value.toLocaleString('en-UG'));
      if (estimate.unit) amount.append(el('small',null,estimate.unit));
      info.append(el('small',null,[estimate.period,estimate.measure].filter(Boolean).join(' · ')));
      row.append(info,amount);
      if (comparable) row.style.setProperty('--share',(100*estimate.value/peak)+'%');
      if (multiple) {
        row.type = 'button';
        row.addEventListener('click',() => select(i));
        buttons.push(row);
      }
      controls.append(row);
    });
    panel.setAttribute('aria-live','polite');
    controls.append(panel);
    board.append(controls);
    rows.closest('.qa').classList.add('visual-surveys');
    rows.before(board);
    rows.classList.add('visual-paper');
    select(0);
    if (!points.every(Boolean)) return;
    const map = el('figure','visual-map');
    const plot = el('div','visual-plot');
    const marker = el('span','visual-marker');
    const mapImage = el('img');
    const caption = el('figcaption');
    plot.append(mapImage,marker);
    map.append(plot,caption);
    board.prepend(map);
    board.classList.add('mapped');
    outline().then(o => {
      if (!o) {
        map.remove();
        board.classList.remove('mapped');
        return;
      }
      const unique = [...new Map(points.map(p=>[p.label,p])).values()];
      mapImage.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(mapSvg(o,unique));
      const {proj,w,h} = o;
      draw = () => {
        const p = points[active];
        marker.style.left = (100*(proj.pad+(p.lon*proj.k-proj.x0)*proj.scale)/w)+'%';
        marker.style.top = (100*(proj.pad+(proj.y1-p.lat)*proj.scale)/h)+'%';
        mapImage.alt = 'Uganda · '+p.label+' highlighted';
        caption.textContent = p.label+' · approximate location';
      };
      draw();
      const otherPlaces = mapPoints(places).some(p => !unique.some(u=>u.label===p.label));
      if (!otherPlaces) $('#map-inset').hidden = true;
    });
  }

  function arrangeChapters() {
    const questions = $('#status-qa');
    const gaps = [...questions.querySelectorAll('.qa')].filter(row => row.querySelector('.qa-empty'));
    if (gaps.length) {
      const more = el('details', 'chapter-fold gaps');
      more.append(el('summary', null, 'Gaps in the Uganda record'));
      for (const row of gaps) {
        row.removeAttribute('data-reveal');
        more.append(row);
      }
      questions.append(more);
    }
    for (const [section, content] of [['stories','stories-list'], ['group','group-wall']]) {
      if (!document.getElementById(content).childElementCount) {
        document.getElementById(section).hidden = true;
        document.querySelector('[data-rail="' + section + '"]').hidden = true;
      }
    }
    const first = $('#status-qa > .qa:first-child .qa-word--bad');
    if (first) first.closest('.qa').after($('#iucn-scale'));
    const references = $('#sources-list');
    if (!references.children.length) references.closest('details').hidden = true;
    if (location.hash === '#sources-list') references.closest('details').open = true;
  }

  function paint(r, account, all) {
    const names=UgandaNames.combine(r,account);
    const query=params.get('name');
    const {title, common, local}=UgandaNames.heading(r,names,query);
    const name = common || title;
    const t = r.taxonomy || {};
    const kind = speciesKind(r);
    const copy = SPECIES_COPY[kind];
    const displayGroup = t.class === 'Dipneusti' ? 'Fish' : r.group;
    const sectionName = kind === 'animal' && Object.hasOwn(ANIMAL_LABELS, displayGroup) ? ANIMAL_LABELS[displayGroup] : copy.label;
    $('#record-section-name').textContent = sectionName;
    $('#record').dataset.section = '01 · ' + sectionName;
    $('[data-rail="record"] span').textContent = '01 · ' + sectionName;
    const sources = account?.sources?.length ? account.sources : (r.evidence || []).map(e => ({ label: evidenceLine(e) }));
    const sourcesById = new Map(sources.filter(s => s.id).map(s => [s.id, s]));
    const sourceLink = (source, reference) => {
      const label = [source.label, reference].filter(Boolean).join(' · ');
      if (!source.url) return document.createTextNode(label);
      const link = el('a', null, label);
      link.href = source.url;
      return link;
    };
    const appendSource = (parent, entry) => {
      const source = sourcesById.get(entry.sourceId) || (entry.source ? { label: entry.source } : null);
      if (!source) return;
      const number = sources.indexOf(source) + 1;
      const line = el('details', 'inline-reference');
      const toggle = el('summary', null, number ? 'Source ' + number : 'Source');
      toggle.setAttribute('aria-label', toggle.textContent + ' — ' + source.label);
      const citation = el('div');
      citation.append(sourceLink(source, entry.reference));
      line.append(toggle, citation);
      parent.append(line);
    };
    /* The final template carries no placeholder photography. Images come only
       from the record's own cleared material. */
    const figures = (account?.figures || []).filter(f => f && f.src);

    document.title = name + (name===r.scientificName?'':' (' + r.scientificName + ')') + ' | Living Uganda';
    const self = location.origin + location.pathname + '?id=' + encodeURIComponent(id);
    const canon = document.querySelector('link[rel="canonical"]'); if (canon) canon.href = self;
    const ogUrl = document.querySelector('meta[property="og:url"]'); if (ogUrl) ogUrl.content = self;
    const ogTitle = document.querySelector('meta[property="og:title"]'); if (ogTitle) ogTitle.content = document.title;

    /* ------------------------------------------------------------- opening */
    $('#hero-group').textContent = [t.class === 'Dipneusti' ? 'Lungfish' : displayGroup, t.family].filter(Boolean).join(' / ');
    const heroPlace = account?.hero?.place ?? placesOf(r).find(s => !CODE_LIKE(s));
    $('#hero-place').textContent = heroPlace ? 'Uganda · ' + heroPlace : 'Uganda';
    const heroName = $('#hero-name');
    heroName.textContent = name;
    if (name.length > 15) heroName.closest('.hero-title').classList.add('is-long');
    const scientific=$('#hero-scientific');
    scientific.textContent=name!==r.scientificName ? r.scientificName : '';
    if(local){
      heroName.dataset.local='';
      heroName.style.setProperty('--fit', (138 / name.length)+'cqw');
      scientific.classList.add('hero-scientific');
      const strip=el('a','familiar-names');
      strip.href='#names';
      for(const n of UgandaNames.preview(names,query)){
        const line=el('span','local-pair');
        line.append(el('b',null,n.spelling),el('small',null,n.languages.join(' / ')));
        strip.append(line);
      }
      strip.append(el('small','name-arrow','All names ↓'));
      scientific.after(strip);
    }

    const standfirst = $('#hero-standfirst');
    standfirst.textContent = account?.standfirst || '';
    standfirst.hidden = !account?.standfirst;

    if (account?.hero?.src) {
      const img = $('#hero-photo');
      applySources(img, account.hero.src); img.alt = account.hero.alt || name;
     if (account.hero.position) img.style.objectPosition = account.hero.position;
      creditNode($('#hero-credit'), account.hero);
    } else {
      document.body.classList.add('no-image');
      $('#hero-credit').textContent = 'No ' + copy.photo.toLowerCase() + ' yet.';
    }

    const evidence = r.evidence || [];
    const observationCount = evidence.reduce((total, entry) => total + (entry.observationRows || 0), 0);
    const places = placesOf(r).filter(place => !CODE_LIKE(place));
    const lede = $('#hero-lede');
    if (account?.standfirst) {
      lede.hidden = true;
    } else {
      const first = places[0];
      const location = first ? ' at ' + first + (places.length > 1 ? ' and ' + (places.length - 1) + ' other ' + (places.length === 2 ? 'site' : 'sites') : '') : '';
      const recorded = observationCount === 1 ? 'One Uganda observation' : observationCount + ' Uganda observations';
      lede.textContent = observationCount ? recorded + location + '.'
        : first ? 'Listed in Uganda from ' + first + '.'
        : 'A catalogue entry with no named Uganda locality yet.';
      lede.hidden = false;
    }

    const stats = account?.facts?.length ? account.facts : catalogueStats(r);
    const heroStats = $('#hero-stats');
    heroStats.replaceChildren();
    stats.slice(0, 3).forEach(f => {
      const d = el('div');
      d.append(el('dt', null, f.label), el('dd', null, f.value));
      heroStats.append(d);
    });

    /* ------------------------------------------------------------ 01 · status
       Uganda first. The question is what is known and assessed in Uganda; a
       global IUCN category is context, never a Ugandan verdict. */
    const st = account?.status || {};
    const ug = st.uganda || {};
    const gl = st.global || {};
    const isPublished = layer => layer && layer.state === 'published';
    const GLOSS = {
      LC: 'Not at risk in Uganda on present evidence.',
      NT: 'Close to the line in Uganda. It could qualify as threatened before long.',
      VU: 'At high risk of disappearing from Uganda in the wild.',
      EN: 'At very high risk of disappearing from Uganda in the wild.',
      CR: 'At extremely high risk of disappearing from Uganda in the wild.',
      EW: 'Gone from the wild in Uganda; survives only in captivity or cultivation.',
      EX: 'Gone from Uganda. No living individuals remain.'
    };
    const ugAssess = ug.assessment || { state: 'not_recorded' };
    const ugPop = ug.population || { state: 'not_recorded' };
    const estimates = isPublished(ugPop) && Array.isArray(ugPop.estimates) ? ugPop.estimates : [];
    const survey = isPublished(ugPop) ? ugPop.survey : null;
    const ugTrend = ug.trend || { state: 'not_recorded' };
    const ugThreats = ug.threats || { state: 'not_recorded' };
    const glAssess = gl.assessment || { state: 'not_recorded' };

    setRich($('#status-head'), 'IN <em>UGANDA.</em>');
    document.getElementById('status-meta').textContent = '';

    const qa = $('#status-qa');
    qa.replaceChildren();
    const qaBlock = (question, body) => {
      const d = el('div', 'qa'); d.dataset.reveal = '';
      d.append(el('span', 'qa-q', question));
      const a = el('div', 'qa-a');
      a.append(body);
      d.append(a);
      qa.append(d);
    };
    const word = (text, cls) => el('p', 'qa-word' + (cls ? ' ' + cls : ''), text);
    const empty = (text, gloss) => {
      const wrap = el('div', 'qa-empty');
      wrap.append(el('p', 'qa-empty-word', text));
      if (gloss) wrap.append(el('p', 'qa-gloss', gloss));
      return wrap;
    };

    /* 1 · how close, in Uganda */
    if (isPublished(ugAssess) && ugAssess.code) {
      const wrap = el('div');
      wrap.append(word(ugAssess.label || ugAssess.code, 'qa-word--bad'));
      const gloss = el('p', 'qa-gloss', GLOSS[ugAssess.code] || '');
      if (ugAssess.year) gloss.append(el('span', 'qa-gloss-year', ' Assessed ' + ugAssess.year + '.'));
      wrap.append(gloss);
      if (ugAssess.note) wrap.append(el('p', 'qa-gloss', ugAssess.note));
      appendSource(wrap, ugAssess);
      qaBlock('Risk of extinction', wrap);
    } else {
      qaBlock('Risk of extinction',
        empty('No Uganda assessment recorded yet.',
          'No Living Uganda source has been added for a Ugandan assessment of this species.'));
    }

    /* 2 · survey evidence and estimates, within their reported scope */
    const populationQuestion = kind === 'animal' ? 'Population surveys' : 'What have surveys found in Uganda?';
    if (estimates.length || survey) {
      const wrap = el('div');
      if (survey) wrap.classList.add('field-survey');
      if (survey) {
        wrap.append(el('h3', 'qa-area', survey.heading), el('p', 'qa-gloss', survey.text));
        appendSource(wrap, survey);
      }
      if (estimates.length) {
        wrap.append(el('p', 'qa-unit', ugPop.heading || 'Survey estimates by area'));
        const rows = el('ul', 'qa-estimates');
        for (const estimate of estimates) {
          const row = el('li', 'qa-estimate');
          const details = el('div');
          details.append(el('h3', 'qa-area', estimate.area), el('p', 'qa-meta', estimate.period));
          if (estimate.scope) details.append(el('p', 'qa-scope', estimate.scope));
          appendSource(details, estimate);
          const measure = el('div', 'qa-measure');
          measure.append(el('strong', 'qa-big', estimate.value.toLocaleString('en-UG')));
          if (estimate.unit) measure.append(el('span', 'qa-measure-unit', estimate.unit));
          row.append(measure, details);
          rows.append(row);
        }
        wrap.append(rows);
        if (ugPop.method) wrap.append(el('p', 'qa-gloss', ugPop.method));
      }
      if (ugPop.monitoring) {
        const update = el('div', 'qa-monitoring');
        update.append(el('h3', 'qa-area', ugPop.monitoring.heading), el('p', 'qa-gloss', ugPop.monitoring.text));
        appendSource(update, ugPop.monitoring);
        wrap.append(update);
      }
      qaBlock(populationQuestion, wrap);
    } else {
      qaBlock(populationQuestion, kind === 'animal'
        ? empty('No Uganda population estimate recorded yet.', 'The catalogue may contain observations from individual sites.')
        : empty('No Uganda survey summary yet.', 'See The record for the observations and locations currently documented.'));
    }

    /* 3 · direction, in Uganda */
    const trendQuestion = kind === 'animal' ? 'Are numbers changing in Uganda?' : 'Is it becoming more or less common in Uganda?';
    if (isPublished(ugTrend) && ugTrend.direction) {
      const down = /decreas|declin/i.test(ugTrend.direction);
      const up = /increas|rising/i.test(ugTrend.direction);
      const wrap = el('div');
      wrap.append(word((down ? '↓ ' : up ? '↑ ' : '') + ugTrend.direction, 'qa-word--trend'));
      if (ugTrend.text) wrap.append(el('p', 'qa-gloss', ugTrend.text));
      if (ugTrend.period) wrap.append(el('p', 'qa-meta', ugTrend.period));
      appendSource(wrap, ugTrend);
      qaBlock(trendQuestion, wrap);
    } else {
      qaBlock(trendQuestion, empty('No Uganda trend has been documented yet.'));
    }

    /* 4 · pressure, in Uganda */
    if (isPublished(ugThreats) && ugThreats.text) {
      const wrap = el('div');
      wrap.append(el('p', 'qa-text', ugThreats.text));
      appendSource(wrap, ugThreats);
      qaBlock('Threats', wrap);
    } else {
      qaBlock('Threats',
        empty('No Uganda-specific pressures have been added yet.',
          'No sourced account of the pressures on this species in Uganda has been added.'));
    }

    /* the scale: a Ugandan frame, always drawn */
    const SCALE = [['LC', 'Least concern'], ['NT', 'Near threatened'], ['VU', 'Vulnerable'], ['EN', 'Endangered'], ['CR', 'Critically endangered'], ['EW', 'Extinct in the wild'], ['EX', 'Extinct']];
    const scaleEl = $('#iucn-scale');
    const ugCode = isPublished(ugAssess) ? (ugAssess.code || '') : '';
    const track = $('#iucn-track');
    track.replaceChildren();
    SCALE.forEach(([code, label]) => {
      const seg = el('div', 'iucn-seg iucn-' + code.toLowerCase() + (code === ugCode ? ' on' : ''));
      seg.append(el('span', 'iucn-code', code), el('span', 'iucn-word', label));
      track.append(seg);
    });
    document.getElementById('iucn-source').textContent = ugCode
      ? (sourcesById.get(ugAssess.sourceId)?.label || ugAssess.source || 'Uganda assessment') + (ugAssess.year ? ', ' + ugAssess.year : '')
      : 'No Uganda conservation assessment is recorded in this catalogue yet.';
    scaleEl.classList.toggle('is-unassessed', !ugCode);

    /* global context, in its own smaller line, never as a Ugandan verdict */
    const gc = document.getElementById('global-context');
    if (isPublished(glAssess) && glAssess.code) {
      gc.textContent = 'Global IUCN Red List assessment: ' + (glAssess.label || glAssess.code) +
        (glAssess.year ? ', assessed ' + glAssess.year : '') +
        '.';
      const source = sourcesById.get(glAssess.sourceId);
      if (source) gc.append(document.createTextNode(' '), sourceLink({ ...source, label: 'Read assessment' }));
      gc.hidden = false;
    } else {
      gc.hidden = true;
    }

    /* ----------------------------------------------------------- 02 · species */
    document.getElementById('record-meta').textContent = '';
    setRich($('#record-head'), account?.heads?.record || copy.head);
    const habitat = account?.habitat || r.habitat;
    $('#record-lead').textContent = account?.description || r.description || copy.missing;
    $('#record-status').textContent = r.review === 'GBIF strict name match'
      ? 'Name matched in GBIF · not yet reviewed'
      : (r.review || 'Unreviewed');

    const facts = $('#record-facts');
    facts.replaceChildren();
    if (r.establishment?.length) facts.append(factRow('Occurrence', r.establishment.join(' / ')));
    facts.append(factRow('Habitat', habitat || 'Not recorded yet'));
    if (r.nameReference && !account?.description) {
      const ref = el('p', 'qa-source');
      ref.append(sourceLink(r.nameReference));
      $('#record-lead').after(ref);
    }
    if (account?.ecologySourceId) appendSource($('#record-lead').parentNode, { sourceId: account.ecologySourceId });
    for (const [field, label] of copy.facts) {
      const value = account?.[field] || r[field];
      if (value) facts.append(factRow(label, value));
    }
    facts.append(factRow('Account', account?.description ? (account.draft ? 'Draft account, sourced' : 'Account written') : 'Description in development'));

    /* Placement is always shown; the links are real records, not decoration. */
    const kinEl = $('#record-kin');
    const kinText = $('#record-kin-text');
    const kinLinks = $('#record-kin-links');
    kinLinks.replaceChildren();
    if (t.family) {
      kinText.textContent = r.scientificName + ' belongs to ' + t.family + '.';
      const kin = all ? all.filter(x => x.taxonomy?.family === t.family && x.id !== r.id) : [];
      if (kin.length) {
        kin.append ? null : null;
        kinLinks.append(document.createTextNode(kin.length + ' other ' + t.family + ' catalogue ' + (kin.length === 1 ? 'record' : 'records') + ': '));
        kin.slice(0, 6).forEach((x, i) => {
          if (i) kinLinks.append(document.createTextNode(' · '));
          const a = el('a', null, x.commonName || x.scientificName);
          a.href = 'species-entry.html?id=' + encodeURIComponent(x.id);
          kinLinks.append(a);
        });
        if (kin.length > 6) kinLinks.append(document.createTextNode(' and ' + (kin.length - 6) + ' more'));
      } else {
        kinLinks.textContent = 'No other ' + t.family + ' records are linked in this catalogue yet.';
      }
    } else {
      kinText.textContent = 'The catalogue does not yet place this name in a family.';
      kinLinks.textContent = '';
    }

    const portrait = figures[0] || null;
    const visualEmpty = $('#record-empty');
    if (portrait?.src) {
      const img = $('#record-image');
      applySources(img, portrait.src); img.alt = portrait.alt || name;
      const capText = $('#record-caption-text');
      if (portrait.label) {
        capText.textContent = portrait.label + ' · ' + portrait.credit;
      } else {
        creditNode(capText, portrait);
      }
      const figEl = img.closest('figure');
      const label = ['habitat', 'group', 'context'].includes(portrait.kind) ? imageFlag(portrait) : imageLabel(portrait, copy.photo);
      figEl.prepend(el('span', 'img-flag', label));
      visualEmpty.hidden = true;
    } else {
      $('#record-image').hidden = true;
      if (account?.hero?.src) {
        const label = imageLabel(account.hero, copy.photo);
        const imageLink = el('a', null, 'See the ' + label.toLowerCase() + ' at the top of this record');
        imageLink.href = '#overview';
        visualEmpty.lastElementChild.replaceChildren(imageLink);
        visualEmpty.querySelector('.k').textContent = label;
      }
      visualEmpty.hidden = false;
    }

    /* ------------------------------------------------------------ 03 · group */
    const accountWall = figures.slice(2, 5);
    const wall = accountWall.length ? accountWall : (GROUP_ART[displayGroup] || GROUP_ART[kind] || []);
    const groupEmpty = $('#group-empty');
    const groupWall = $('#group-wall');
    setRich($('#group-head'), kind === 'plant' ? 'THE WIDER<br><em>PLANT WORLD.</em>'
      : kind === 'fungus' ? 'THE WIDER<br><em>FUNGAL WORLD.</em>' : 'IN THE GROUP<br><em>' + displayGroup.toUpperCase() + '.</em>');
    if (wall.length) {
      $('#group-meta').textContent = 'Group references';
      groupWall.classList.add(wall.length === 1 ? 'group-single' : 'plate-wall');
      wall.forEach((item, i) => {
        const fig = el('figure', 'wall-item'); fig.dataset.reveal = '';
        fig.classList.toggle('wall-illustration', item.kind === 'historical' || item.kind === 'illustration'); fig.style.setProperty('--d', (i * 80) + 'ms');
        const img = el('img'); applySources(img, item.src); img.alt = item.alt || ''; img.loading = 'lazy';
        const cap = el('figcaption');
        const caption = el('span', 'wall-tag', item.label || item.caption || '');
        const credit = el('span', 'wall-credit', item.credit || '');
        if (item.source) {
          const source = el('a', null, 'Image credit');
          source.href = item.source;
          credit.append(document.createTextNode(' · '), source);
        }
        cap.append(caption, credit);
        const flag = imageFlag(item);
        if (flag) fig.append(el('span', 'img-flag', flag));
        fig.append(img, cap);
        groupWall.append(fig);
      });
      groupEmpty.hidden = true;
    } else {
      groupEmpty.hidden = false;
    }

    /* ---------------------------------------------------------- 05 · stories */
    const stories = account?.stories || [];
    const storiesList = $('#stories-list');
    const storiesEmpty = $('#stories-empty');
    setRich($('#stories-head'), account?.heads?.stories || 'STORIES, WHEN THERE ARE ANY.');
    if (!stories.length) {
      storiesList.hidden = true;
      storiesEmpty.hidden = false;
      $('#stories-meta').textContent = 'None written yet';
    } else {
      storiesEmpty.hidden = true;
      $('#stories-meta').textContent = stories.length + (stories.length === 1 ? ' story' : ' stories');
      storiesList.replaceChildren();
      if (account?.history?.figures?.length) {
        const history = el('div','record-history');
        history.id = 'history';
        history.append(el('h3',null,account.history.title));
        const timeline = el('ol');
        for (const [date,number,scope] of account.history.figures) {
          const item = el('li');
          item.append(el('span',null,date),el('strong',null,number),el('small',null,scope));
          timeline.append(item);
        }
        history.append(timeline);
        if (account.history.baseline) appendSource(history,account.history.baseline);
        appendSource(history,account.history);
        storiesList.append(history);
      }
      stories.forEach((story, i) => {
        const art = el('article', 'entry-story'); art.dataset.reveal = '';
        art.append(el('span', 'entry-story-no', String(i + 1).padStart(2, '0')));
        const body = el('details', 'chapter-story');
        body.open = i === 0;
        body.append(el('summary', null, story.title || 'Story ' + (i + 1)));
        (story.text || '').split('\n\n').filter(Boolean).forEach(p => body.append(el('p', null, p)));
        appendSource(body, story);
        art.append(body);
        storiesList.append(art);
        const fig = figures[story.figureIndex];
        if (fig?.src) {
          const figure = el('figure', 'entry-inline'); figure.dataset.reveal = '';
          const img = el('img'); applySources(img, fig.src); img.alt = fig.alt || ''; img.loading = 'lazy';
          const cap = el('figcaption');
          figure.append(img, cap);
          creditNode(cap, fig);
          storiesList.append(figure);
        }
      });
    }

    /* ------------------------------------------------------- the map, always
       A Uganda record without a mappable place keeps the map and says why. */
    const surveyMap = account?.map;
    const plotted = mapPoints(surveyMap?.places || placesOf(r));
    const mapImg = $('#map-image');
    const mapNote = $('#map-note');
    if (surveyMap?.src) {
      mapImg.src = surveyMap.src;
      mapImg.alt = surveyMap.alt || 'Map of Uganda';
      $('#map-caption').textContent = surveyMap.caption || '';
    } else outline().then(o => {
      if (!o) { $('#map-inset').hidden = true; return; }
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(mapSvg(o, plotted));
      mapImg.src = src;
      if (plotted.length) {
        mapImg.alt = 'Map of Uganda showing ' + plotted.map(point => point.label).join(', ');
        $('#map-caption').textContent = surveyMap?.caption || 'Approximate positions · not survey boundaries';
        mapNote.textContent = surveyMap?.note || '';
      } else {
        mapImg.alt = 'Outline map of Uganda';
        $('#map-caption').textContent = 'Uganda';
        const codes = placesOf(r).filter(CODE_LIKE);
        mapNote.textContent = codes.length
          ? 'A Uganda record is held under locality reference ' + codes[0] + '. The source does not provide a mappable place name or coordinates.'
          : 'No Uganda locality has been recorded for this entry yet.';
      }
    });

    /* --------------------------------------------------------------- names */
    setRich($('#names-head'),'NAMES ACROSS UGANDA.');
    const languageCount=new Set(names.map(n=>n.language)).size;
    $('#names-meta').textContent=languageCount ? languageCount+(languageCount===1?' language':' languages') : 'Local names';
    $('#names-lead').textContent=names.length ? '' : 'No local name recorded here yet.';
    const namesGrid=$('#names-list');
    namesGrid.replaceChildren();

    function addName(parent,n){
      const details=el('details','name-proof');
      const summary=el('summary');
      summary.append(el('b',null,n.spelling));
      const citation=el('p');
      const source=sourcesById.get(n.sourceId);
      if(source) citation.append(sourceLink(source,n.reference));
      else if(n.sourceUrl && /^https?:/.test(n.sourceUrl)) citation.append(sourceLink({url:n.sourceUrl,label:n.source || 'Source'}));
      else citation.textContent=n.source || 'Source in record';
      details.append(summary,citation);
      for(const text of [n.notes,n.uncertainty,n.permission]){
        if(text)details.append(el('p',null,text));
      }
      parent.append(details);
    }
    const directory = new Map();
    for (const [area, languages] of Object.entries(UgandaNames.guide)) {
      for (const language of languages) directory.set(language, area);
    }
    for (const n of names) if (!directory.has(n.language)) directory.set(n.language, '');
    const languages = el('div','name-regions');
    // Show documented entries first, preserving the regional order within each set.
    const ordered = [...directory].sort(([a],[b]) =>
      Number(names.some(n => n.language === b)) - Number(names.some(n => n.language === a)));
    for (const [language,area] of ordered) {
      const block = el('div','name-region');
      const entries = names.filter(n => n.language === language);
      const title = el('h4',null,language);
      if (area && area !== language) title.append(el('small','language-area',area));
      block.append(title);
      if (entries.length) entries.forEach(n => addName(block,n));
      else block.append(el('span','name-gap','—'));
      languages.append(block);
    }
    const known = el('div','name-regions documented');
    for (const item of [...languages.children]) {
      if (item.querySelector('.name-proof')) known.append(item);
    }
    if (known.children.length) namesGrid.append(known);
    if (languages.children.length) {
      languages.classList.add('pending');
      namesGrid.append(el('h3','names-label',known.children.length ? 'Other languages' : 'By language'),languages);
    }
    $('#names-note').textContent = 'A dash marks a name still to be documented. Languages can span several regions.';
    $('#names-meta').textContent = languageCount ? 'Names recorded in ' + languageCount + (languageCount === 1 ? ' language' : ' languages') : 'Local names';
    
    /* ------------------------------------------------------------- sources */
    $('#sources-meta').textContent = sources.length + (sources.length === 1 ? ' source' : ' sources');
    setRich($('#sources-head'), 'THE <em>EVIDENCE.</em>');
    const srcList = $('#sources-list');
    srcList.replaceChildren();
    sources.forEach((s, index) => {
      const li = el('li');
      li.dataset.number = index + 1;
      li.append(sourceLink(s));
      if (s.note) li.append(el('span', 'note', s.note));
      srcList.append(li);
    });
    srcList.closest('details').querySelector('summary').textContent = 'Sources (' + sources.length + ')';
    const rows = $('#sources-rows');
    rows.replaceChildren();
    rows.append(factRow('Classification', ['kingdom', 'phylum', 'class', 'order', 'family', 'genus'].map(k => t[k]).filter(Boolean).join(' · ')));
    if (tailOf(r)) rows.append(factRow('Record note', tailOf(r)));
    (r.evidence || []).forEach(e => rows.append(factRow('Evidence', evidenceLine(e))));
    rows.append(factRow('Catalogue status', r.review === 'Provisional identification' ? 'Identification uncertain' : (r.review || 'Unreviewed')));

    /* completeness: one honest line, derived from what this record actually holds */
    const obsCount = (r.evidence || []).reduce((n, e) => n + (e.observationRows || 0), 0);
    const held = [r.review === 'GBIF strict name match' ? 'a name matched to GBIF' : 'a catalogue name'];
    if (obsCount) held.push(obsCount + ' historical observation' + (obsCount === 1 ? '' : 's'));
    if (names.length) held.push(names.length + ' local name' + (names.length === 1 ? '' : 's'));
    if (habitat) held.push('habitat notes');
    if (account?.stories?.length) held.push(account.stories.length + ' stor' + (account.stories.length === 1 ? 'y' : 'ies'));
    if (ugCode) held.push('a Uganda assessment');
    if (estimates.length) held.push(ugPop.summaryLabel || 'Uganda survey estimates');
    else if (survey) held.push('a survey summary');
    if (plotted.length || surveyMap?.src) held.push('mapped locations');

    const missing = [];
    if (!ugCode) missing.push('a Uganda assessment');
    if (!estimates.length && !survey) missing.push(kind === 'animal' ? 'a population estimate' : 'a survey summary');
    if (!names.length) missing.push('local names');
    if (!habitat) missing.push('habitat notes');
    if (!account?.stories?.length) missing.push('stories');
    if (!plotted.length && !surveyMap?.src) missing.push('a mappable locality');

    const list = arr => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
    const completeness = document.getElementById('completeness');
    if (completeness) {
      const missingWord = missing.length === 1 ? 'is still awaiting' : 'are still awaiting';
      completeness.textContent = missing.length
        ? 'This ' + (obsCount ? 'early' : 'new') + ' Uganda record currently holds ' + list(held) + '. ' +
          list(missing).charAt(0).toUpperCase() + list(missing).slice(1) + ' ' + missingWord + ' sourced material.'
        : 'This Uganda record holds ' + list(held) + '.';
    }

    /* print keeps a citable record: URL, version, access date */
    const url = location.origin + location.pathname + '?id=' + encodeURIComponent(r.id);
    const access = new Date().toISOString().slice(0, 10);
    const version = account?.updated || 'template';
    const setPrint = (id, text) => { const n = document.getElementById(id); if (n) n.textContent = text; };
    setPrint('print-title', name);
    setPrint('print-sci', r.scientificName || '');
    setPrint('print-url', url);
    setPrint('print-version', 'Record version: ' + version);
    setPrint('print-access', 'Accessed ' + access);

    const next = $('#entry-next');
    next.replaceChildren();
    const link = (href, label) => { const a = el('a', 'pill pill--lt'); a.href = href; a.append(el('span', null, label), el('i', null, '↗')); return a; };
    next.append(
      link('phylogeny.html?group=' + encodeURIComponent(r.group), displayGroup !== r.group ? 'Find this species in the tree' : 'Explore the ' + r.group.toLowerCase() + ' phylogeny'),
      link('species.html#browse', 'All records in the catalogue'),
      link('species.html#search-form', 'Search the catalogue')
    );
  }

  /* The reveal layer in story.js runs before this page's record arrives, so the
     sections built here are observed on their own. */
  function revealNew() {
    const nodes = [...document.querySelectorAll('[data-reveal]:not(.in)')];
    if (!('IntersectionObserver' in window)) { nodes.forEach(n => n.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    nodes.forEach(n => io.observe(n));
    requestAnimationFrame(() => nodes.forEach(n => { if (n.getBoundingClientRect().top < innerHeight * 0.94) n.classList.add('in'); }));
  }
  function fail(message) {
    const hero = $('#overview');
    hero.classList.add('no-photo');
    $('#hero-name').textContent = 'Record unavailable';
    $('#hero-scientific').textContent = '';
    $('#hero-standfirst').textContent = message;
    ['record', 'numbers', 'stories', 'names', 'sources'].forEach(s => { const n = document.getElementById(s); if (n) n.hidden = true; });
    document.querySelectorAll('.rail a').forEach(a => { a.hidden = true; });
  }

  Promise.all([
    fetch('data/species.json?v=20261212-classification').then(r => { if (!r.ok) throw new Error('species'); return r.json(); }),
    fetch('data/webp.json?v=20261212-accounts-wetlands').then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(m => { WEBP = m; }),
    fetch('data/accounts/index.json?v=20261212-accounts-wetlands').then(r => (r.ok ? r.json() : { accounts: [] })).catch(() => ({ accounts: [] }))
      .then(idx => (idx.accounts || []).includes(id)
        ? fetch('data/accounts/' + id + '.json?v=history6').then(r => (r.ok ? r.json() : null)).catch(() => null)
        : null)
  ]).then(([spec, , account]) => {
    const record = (spec.records || []).find(x => x.id === id);
    if (!record) return fail('There is no record with that identifier in the catalogue. It may have been renamed; search the catalogue for the species instead.');
    paint(record, account, spec.records);
    arrangeChapters();
    illustrateRecord(account);
    revealNew();
    if (location.hash === "#history" && account?.history) {
      document.querySelector(".record-history")?.scrollIntoView({block:"center", behavior:"instant"});
    }
  }).catch(() => fail('The catalogue could not be loaded. Reload the page, or open the species catalogue to search again.'));
})();
