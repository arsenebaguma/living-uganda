/* The full record page: one species, rendered from the catalogue record plus
   an optional curated account in data/accounts/<id>.json. */
(() => {
  const $ = s => document.querySelector(s);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const setRich = (node, html) => { node.innerHTML = String(html || '').replace(/<(?!\/?(em|br)\b)[^>]*>/gi, ''); };
  const params = new URLSearchParams(location.search);
  const id = params.get('id') || 'gbif-5219404';
  const SOURCES = { nbdb: 'NBDB', griis: 'GRIIS', mukono: 'Mukono', 'ayago-2016': 'Ayago 2016' };
  /* Group material for records that have no photograph of their own: a plate or
     an image of the group, always captioned as the group's, never as the species. */
  /* Group material for records with no photograph of their own. Every entry is
     captioned with what it shows and who made it; never presented as the species. */
  const GROUP_ART = {
    Birds: [
      { src: 'assets/images/atlas-bird-plate.jpg', alt: 'Historical plate of African starlings', label: 'AFRICAN STARLINGS · PLATE', credit: 'Henrik Grønvold · public domain' },
      { src: 'assets/images/atlas-lark-plate.jpg', alt: 'Historical plate of African larks', label: 'AFRICAN LARKS · PLATE', credit: 'Henrik Grønvold · public domain' },
      { src: 'assets/images/atlas-sunbird.jpg', alt: 'Olive-bellied sunbird in flight at Kibale', label: 'OLIVE-BELLIED SUNBIRD · KIBALE', credit: 'Giles Laurent · CC BY-SA 4.0' },
      { src: 'assets/images/atlas-flycatcher.jpg', alt: 'African blue flycatcher at Kibale', label: 'AFRICAN BLUE FLYCATCHER · KIBALE', credit: 'Giles Laurent · CC BY-SA 4.0' },
      { src: 'assets/images/atlas-weaver.jpg', alt: 'Black-headed weaver building a nest', label: 'BLACK-HEADED WEAVER', credit: 'Charles J. Sharp · CC BY-SA 4.0' },
      { src: 'assets/images/shoebill-portrait.jpg', alt: 'Portrait of a shoebill', label: 'SHOEBILL · UGANDA', credit: 'Jameswasswa · CC BY-SA 4.0' }
    ],
    Mammals: [
      { src: 'assets/images/atlas-mammal-plate.jpg', alt: 'Historical plate of mammals', label: 'MAMMALS · MILLOT PLATE', credit: 'Adolphe Millot · public domain' },
      { src: 'assets/images/atlas-gorilla.jpg', alt: 'Mountain gorilla in Bwindi forest', label: 'MOUNTAIN GORILLA · BWINDI', credit: 'Diego Delso · CC BY-SA 4.0' },
      { src: 'assets/images/atlas-kob.jpg', alt: 'Male Ugandan kob at Queen Elizabeth', label: 'UGANDAN KOB · QUEEN ELIZABETH', credit: 'Giles Laurent · CC BY-SA 4.0' },
      { src: 'assets/images/atlas-waterbuck.jpg', alt: 'Defassa waterbuck at Lake Mburo', label: 'DEFASSA WATERBUCK · LAKE MBURO', credit: 'Diego Delso · CC BY-SA 4.0' },
      { src: 'assets/images/kidepo-lion-portrait.jpg', alt: 'Male lion at Kidepo Valley', label: 'MALE LION · KIDEPO', credit: 'Rod Waddington · CC BY-SA 2.0' },
      { src: 'assets/images/kidepo-giraffe.jpg', alt: 'Giraffe grazing at Kidepo Valley', label: 'GIRAFFE · KIDEPO', credit: 'EO3669 · CC BY-SA 4.0' }
    ],
    Plants: [
      { src: 'assets/images/atlas-orchid-plate.jpg', alt: 'Botanical plate of Eulophia speciosa', label: 'EULOPHIA SPECIOSA · PLATE', credit: 'Curtis’s Botanical Magazine · public domain' },
      { src: 'assets/images/atlas-flower-plate.jpg', alt: 'Botanical plate of Cyrtanthus sanguineus', label: 'CYRTANTHUS SANGUINEUS · PLATE', credit: 'Curtis’s Botanical Magazine · public domain' },
      { src: 'assets/images/atlas-fern-plate.jpg', alt: 'Botanical plate of Pteris cretica', label: 'PTERIS CRETICA · PLATE', credit: 'Curtis’s Botanical Magazine · public domain' },
      { src: 'assets/images/atlas-leaves.jpg', alt: 'Guava leaves in Uganda', label: 'GUAVA LEAVES · UGANDA', credit: 'Denis kasozi · CC BY-SA 4.0' },
      { src: 'assets/images/flower.jpg', alt: 'A red flower photographed in Uganda', label: 'FLOWER · UGANDA', credit: 'Thomas Fuhrmann · CC BY-SA 4.0' },
      { src: 'assets/images/coffee-harvest.jpg', alt: 'Coffee harvesting in Uganda', label: 'COFFEE HARVEST · UGANDA', credit: 'Denis kasozi · CC BY-SA 4.0' }
    ],
    Insects: [
      { src: 'assets/images/atlas-grass-blue.jpg', alt: 'Grass blue butterfly on a grass blade', label: 'GRASS BLUE · UGANDA', credit: 'Ssemmanda will · CC BY-SA 4.0' },
      { src: 'assets/images/atlas-butterfly.jpg', alt: 'Butterfly on an orange flower', label: 'BUTTERFLY · UGANDA', credit: 'Ssemmanda will · CC BY-SA 4.0' },
      { src: 'assets/images/ruspolia-differens.jpg', alt: 'Ruspolia differens, nsenene, on grass', label: 'RUSPOLIA DIFFERENS · NSENENE', credit: 'Anu Valtonen · CC BY 4.0' },
      { src: 'assets/images/butterflies.jpg', alt: 'African leopard fritillaries', label: 'LEOPARD FRITILLARIES', credit: 'Charles J. Sharp · CC BY-SA 4.0' }
    ],
    Fish: [
      { src: 'assets/images/collection-fish-drawing.jpg', alt: 'Scientific drawing of Haplochromis goldschmidti', label: 'HAPLOCHROMIS · DRAWING', credit: 'de Zeeuw et al. · CC BY 3.0' },
      { src: 'assets/images/atlas-fish-drawing.jpg', alt: 'Scientific drawing of a cichlid', label: 'CICHLID · DRAWING', credit: 'de Zeeuw et al. · CC BY 3.0' }
    ],
    Reptiles: [
      { src: 'assets/images/collection-chameleon.jpg', alt: 'A chameleon among branches', label: 'CHAMELEON · UGANDA', credit: 'Samson Ssemakadde · CC0' }
    ],
    Amphibians: [
      { src: 'assets/images/collection-frog-reference.jpg', alt: 'Tree frog photographed near Lubumbashi', label: 'TREE FROG · DR CONGO REFERENCE', credit: 'Nick Hobgood · CC BY-SA 3.0' }
    ],
    Fungi: [
      { src: 'assets/images/fungi.jpg', alt: 'Fungi growing on dead wood at Kibale', label: 'FUNGI · KIBALE', credit: 'Bernard DUPONT · CC BY-SA 2.0' }
    ]
  };
  /* What an image actually is. A group picture must never pass for the species. */
  const imageKind = item => (/plate/i.test(item.label || '') ? 'historical'
    : /habitat|landscape|savannah/i.test(item.label || '') ? 'habitat'
    : item.kind || 'group');
  const imageFlag = (item, animal) => {
    const kind = imageKind(item);
    if (kind === 'species') return '';
    const what = kind === 'historical' ? 'Historical illustration'
      : kind === 'habitat' ? 'Habitat image' : 'Group material';
    return what + ' — not a ' + animal + ' photograph';
  };

  /* Responsive derivatives: originals stay for archive and licence; the page
     serves the WebP from data/webp.json when one exists. */
  let WEBP = {};
  const applySources = (img, src) => {
    img.src = src;
    const set = WEBP[src];
    if (!set || !set.length) return;
    img.srcset = set.map(e => e.src + ' ' + e.w + 'w').join(', ');
    img.sizes = '(max-width: 700px) 100vw, 55vw';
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
    ['katonga', 0.30, 30.95, 'Katonga'],
    ['mabamba', 0.05, 32.35, 'Mabamba'],
    ['entebbe', 0.05, 32.46, 'Entebbe'],
    ['kampala', 0.35, 32.58, 'Kampala']
  ];
  let OUTLINE = null;
  const mapPoints = r => {
    const text = placesOf(r).join(' | ').toLowerCase();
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
    const bits = [sourceName(e.sourceId)];
    if (e.observationRows) bits.push(e.observationRows + (e.observationRows === 1 ? ' observation' : ' observations'));
    if (e.yearRange?.length) bits.push(e.yearRange.join('–'));
    if (e.localities?.length) bits.push(e.localities.slice(0, 5).join(', ') + (e.localities.length > 5 ? ' and ' + (e.localities.length - 5) + ' more' : ''));
    if (e.printedPage) bits.push('p. ' + e.printedPage);
    return bits.join(' · ');
  }
  function provenance(r) {
    const ev = r.evidence || [], rows = ev.reduce((n, e) => n + (e.observationRows || 0), 0), years = [];
    ev.forEach(e => (e.yearRange || []).forEach(y => years.push(y)));
    const span = years.length ? (Math.min(...years) === Math.max(...years) ? String(Math.min(...years)) : Math.min(...years) + '–' + Math.max(...years)) : '';
    const bits = [];
    if (rows) bits.push(rows + (rows === 1 ? ' observation' : ' observations'));
    if (span) bits.push(span);
    const names = [...new Set(ev.map(e => sourceName(e.sourceId)))];
    if (names.length) bits.push(names.join(' · '));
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
      { label: 'Order', value: tax.order || tax.class || '—' },
      { label: 'Occurrence', value: (r.establishment || []).join(' / ') || 'Not stated' }
    ];
  };  function creditNode(parent, img) {
    parent.append(document.createTextNode((img.caption ? img.caption + ' · ' : '') + 'Photograph: '));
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

  function paint(r, account, all) {
    const name = r.commonName || r.scientificName;
    const t = r.taxonomy || {};
    const localities = placeOf(r);
    const prov = provenance(r);
    /* The final template carries no placeholder photography. Images come only
       from the record's own cleared material. */
    const figures = (account?.figures || []).filter(f => f && f.src);
    const pool = figures;
    const pick = i => (pool.length ? pool[i % pool.length] : null);

    document.title = name + ' (' + r.scientificName + ') | Living Uganda';
    const self = location.origin + location.pathname + '?id=' + encodeURIComponent(id);
    const canon = document.querySelector('link[rel="canonical"]'); if (canon) canon.href = self;
    const ogUrl = document.querySelector('meta[property="og:url"]'); if (ogUrl) ogUrl.content = self;
    const ogTitle = document.querySelector('meta[property="og:title"]'); if (ogTitle) ogTitle.content = document.title;

    /* ------------------------------------------------------------- opening */
    $('#hero-group').textContent = [r.group, t.family].filter(Boolean).join(' / ');
    $('#hero-place').textContent = localities ? 'Uganda · ' + localities.split(',')[0] : 'Uganda';
    const heroName = $('#hero-name');
    heroName.textContent = name;
    if (name.length > 15) heroName.closest('.hero-title').classList.add('is-long');
    $('#hero-scientific').textContent = r.commonName ? r.scientificName : '';

    /* The first line a visitor reads is where the animal stands. */
    const heroStatus = $('#hero-status');
    if (heroStatus) {
      const hs = account?.status || {};
      if (hs.iucn) {
        heroStatus.append(el('span', 'chip iucn-' + hs.iucn.toLowerCase(), (hs.iucnLabel || hs.iucn) + (hs.iucnYear ? ' · ' + hs.iucnYear : '')));
        if (hs.trend) {
          const arrow = /decreas|declin/i.test(hs.trend) ? '↓ ' : /increas|rising/i.test(hs.trend) ? '↑ ' : '';
          heroStatus.append(document.createTextNode(arrow + hs.trend));
        }
      } else {
        heroStatus.append(el('span', 'muted', 'No conservation assessment yet'));
      }
    }

    const standfirst = account?.standfirst
      || (prov && /\d/.test(prov) ? prov + '.' : localities ? 'Recorded in Uganda at ' + localities + '.' : 'A catalogue record in the ' + r.group + ' group.');
    $('#hero-standfirst').textContent = standfirst;

    if (account?.hero?.src) {
      const img = $('#hero-photo');
      applySources(img, account.hero.src); img.alt = account.hero.alt || name;
      const credit = $('#hero-credit');
      credit.append(document.createTextNode((account.hero.caption ? account.hero.caption + ' · ' : '')));
      const a = el('a', null, [account.hero.credit, account.hero.license].filter(Boolean).join(' · '));
      a.href = account.hero.source || account.hero.licenseUrl || '#'; a.rel = 'noopener';
      credit.append(a);
    } else {
      /* Clean slot: the page says what is missing and leaves the space for the
         photograph that will one day fill it. No stand-in image. */
      document.body.classList.add('no-image');
      $('#hero-credit').textContent = 'No species photograph yet.';
      $('#hero-standfirst').hidden = true;
      $('#hero-labels').hidden = true;
    }

      /* The copy: one true sentence built from the record itself. */
      const ev = r.evidence || [], obsRows = ev.reduce((n, e) => n + (e.observationRows || 0), 0), years = [];
      ev.forEach(e => (e.yearRange || []).forEach(y => years.push(y)));
      const span = years.length ? (Math.min(...years) === Math.max(...years) ? String(Math.min(...years)) : Math.min(...years) + '–' + Math.max(...years)) : '';
      const places = placesOf(r);
      /* NBDB localities include grid codes (A103B, QSD 21C). Keep those out of prose. */
      const named = places.filter(s => !CODE_LIKE(s));
      const first = named[0] || '';
      const siteWord = places.length === 1 ? 'a single site' : places.length + ' sites';
      const where = first ? ', at ' + first : (places.length ? ', at ' + siteWord : '');
      let lede;
      if (obsRows === 0) {
        lede = places.length
          ? 'A name in the catalogue, filed from ' + (first || siteWord) + ', with no observation counts beside it.'
          : 'A name in the catalogue, with no place and no observation count beside it yet.';
      } else if (obsRows === 1) {
        lede = 'One record of this animal' + (span ? ', from ' + span : '') + where + '.';
      } else if (places.length <= 1) {
        lede = obsRows + ' records' + (span ? ', all from ' + span : '') + where + '.';
      } else {
        lede = obsRows + ' records' + (span ? ', ' + span : '') + ', across ' + places.length + ' places.';
      }
      const ledeEl = $('#hero-lede');
      ledeEl.textContent = lede;
      ledeEl.hidden = false;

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
    const ugTrend = ug.trend || { state: 'not_recorded' };
    const ugThreats = ug.threats || { state: 'not_recorded' };
    const glAssess = gl.assessment || { state: 'not_recorded' };

    setRich($('#status-head'), account?.heads?.status || 'WHERE IT STANDS.');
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
      if (ugAssess.source) wrap.append(el('p', 'qa-source', ugAssess.source));
      qaBlock('How close is it to disappearing in Uganda?', wrap);
    } else {
      qaBlock('How close is it to disappearing in Uganda?',
        empty('No Uganda assessment recorded yet.',
          'No Living Uganda source has been added for a Ugandan assessment of this species.'));
    }

    /* 2 · how many, in Uganda — only from a dedicated population estimate */
    if (isPublished(ugPop) && Array.isArray(ugPop.counts) && ugPop.counts.length) {
      const total = ugPop.counts.reduce((n, c) => n + Number(c.value), 0);
      const wrap = el('div');
      const line = el('p', 'qa-number');
      line.append(el('span', 'qa-big', String(total)));
      line.append(el('span', 'qa-unit', total === 1 ? 'animal counted' : 'animals counted'));
      wrap.append(line);
      if (ugPop.note) wrap.append(el('p', 'qa-meta', ugPop.note));
      const parts = el('p', 'qa-parts');
      ugPop.counts.forEach((c, i) => {
        if (i) parts.append(el('span', 'qa-sep', ' · '));
        parts.append(el('span', 'qa-part', c.value + (c.area ? ' ' + c.area : '')));
      });
      wrap.append(parts);
      wrap.append(el('p', 'qa-gloss', 'Counted in surveys; this is not the whole population of Uganda.'));
      if (ugPop.source) wrap.append(el('p', 'qa-source', ugPop.source));
      qaBlock('How many are known in Uganda?', wrap);
    } else {
      qaBlock('How many are known in Uganda?',
        empty('No Uganda population estimate recorded yet.',
          'A historical observation is not a population estimate. No sourced estimate for Uganda has been added.'));
    }

    /* 3 · direction, in Uganda */
    if (isPublished(ugTrend) && ugTrend.direction) {
      const down = /decreas|declin/i.test(ugTrend.direction);
      const up = /increas|rising/i.test(ugTrend.direction);
      const wrap = el('div');
      wrap.append(word((down ? '↓ ' : up ? '↑ ' : '→ ') + ugTrend.direction, 'qa-word--trend'));
      wrap.append(el('p', 'qa-gloss', down ? 'The number is falling.' : up ? 'The number is rising.' : 'The number is holding.'));
      if (ugTrend.period) wrap.append(el('p', 'qa-meta', ugTrend.period));
      if (ugTrend.source) wrap.append(el('p', 'qa-source', ugTrend.source));
      qaBlock('Are numbers changing in Uganda?', wrap);
    } else {
      qaBlock('Are numbers changing in Uganda?',
        empty('No Uganda trend has been documented yet.',
          'No sourced series of counts shows whether the number is rising or falling here.'));
    }

    /* 4 · pressure, in Uganda */
    if (isPublished(ugThreats) && ugThreats.text) {
      const wrap = el('div');
      wrap.append(el('p', 'qa-text', ugThreats.text));
      if (ugThreats.source) wrap.append(el('p', 'qa-source', ugThreats.source));
      qaBlock('What pressures have been documented in Uganda?', wrap);
    } else {
      qaBlock('What pressures have been documented in Uganda?',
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
      ? (ugAssess.source || 'Uganda assessment') + (ugAssess.year ? ', ' + ugAssess.year : '')
      : 'No Uganda conservation assessment is recorded in this catalogue yet.';
    scaleEl.classList.toggle('is-unassessed', !ugCode);

    /* global context, in its own smaller line, never as a Ugandan verdict */
    const gc = document.getElementById('global-context');
    if (isPublished(glAssess) && glAssess.code) {
      gc.textContent = 'Global IUCN Red List assessment: ' + (glAssess.label || glAssess.code) +
        (glAssess.year ? ', assessed ' + glAssess.year : '') +
        '. This is a global assessment, not a Uganda-specific category.';
      gc.hidden = false;
    } else {
      gc.hidden = true;
    }

    /* ----------------------------------------------------------- 02 · animal */
    document.getElementById('record-meta').textContent = '';
    setRich($('#record-head'), account?.heads?.record || 'WHAT IT IS.');
    $('#record-lead').textContent = r.description
      || 'This life has not been written here yet. The catalogue holds a name and a record; a sourced account of how this animal lives, feeds, moves and uses its habitat has not yet been added.';
    $('#record-status').textContent = r.review === 'GBIF strict name match'
      ? 'Name matched in GBIF · not yet reviewed'
      : (r.review || 'Unreviewed');

    const facts = $('#record-facts');
    facts.replaceChildren();
    if (r.establishment?.length) facts.append(factRow('Occurrence', r.establishment.join(' / ')));
    facts.append(factRow('Habitat', r.habitat || 'Not recorded yet'));
    for (const field of ['feeding', 'behaviour', 'breeding']) {
      if (r[field]) facts.append(factRow(field[0].toUpperCase() + field.slice(1), r[field]));
    }
    facts.append(factRow('Status', account ? (account.draft ? 'Draft account, sourced' : 'Account written') : 'No account yet'));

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
      /* a stand-in picture must say so, on the picture */
      const figEl = img.closest('figure');
      if (!account?.figures?.length) {
        if (figEl && !figEl.querySelector('.img-flag')) {
          const text = imageFlag(portrait, name);
          if (text) figEl.prepend(el('span', 'img-flag', text));
        }
      } else if (figEl) {
        const exact = el('span', 'img-flag', 'Species portrait');
        figEl.prepend(exact);
      }
      visualEmpty.hidden = true;
    } else {
      $('#record-image').hidden = true;
      visualEmpty.hidden = false;
    }

    /* ------------------------------------------------------------ 03 · group */
    const wall = figures.slice(2, 5);
    const groupEmpty = $('#group-empty');
    if (wall.length) {
      setRich($('#group-head'), 'AROUND IT.');
      document.getElementById('group-meta').textContent = 'group material';
      const list = $('#group-wall');
      list.replaceChildren();
      list.classList.add('plate-wall');
      wall.forEach((item, i) => {
        const fig = el('figure', 'wall-item'); fig.dataset.reveal = ''; fig.style.setProperty('--d', (i * 80) + 'ms');
        const img = el('img'); applySources(img, item.src); img.alt = item.alt || ''; img.loading = 'lazy';
        const cap = el('figcaption');
        cap.append(el('span', 'wall-tag', item.label || ''), el('span', 'wall-credit', item.credit || ''));
        const text = imageFlag(item, name);
        if (text) fig.append(el('span', 'img-flag', text));
        fig.append(img, cap);
        list.append(fig);
      });
      groupEmpty.hidden = true;
    } else {
      setRich($('#group-head'), 'AROUND IT.');
      document.getElementById('group-meta').textContent = '';
      $('#group-wall').replaceChildren();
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
      stories.forEach((story, i) => {
        const art = el('article', 'entry-story'); art.dataset.reveal = '';
        art.append(el('span', 'entry-story-no', String(i + 1).padStart(2, '0')));
        const body = el('div');
        body.append(el('h3', null, story.title || ''));
        (story.text || '').split('\n\n').filter(Boolean).forEach(p => body.append(el('p', null, p)));
        if (story.source) body.append(el('p', 'src', 'Source: ' + story.source));
        art.append(body);
        storiesList.append(art);
        const fig = account?.figures?.[i + 1];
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
    const plotted = mapPoints(r);
    const mapImg = $('#map-image');
    const mapNote = $('#map-note');
    outline().then(o => {
      if (!o) { $('#map-inset').hidden = true; return; }
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(mapSvg(o, plotted));
      mapImg.src = src;
      if (plotted.length) {
        mapImg.alt = 'Uganda, with approximate positions of the places recorded for ' + name;
        $('#map-caption').textContent = 'Approximate positions · not survey boundaries';
        mapNote.textContent = '';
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
    const names = account?.names || [];
    const pending = account?.pending || [];
    setRich($('#names-head'), account?.heads?.names || 'WHAT IT IS CALLED.');
    $('#names-lead').textContent = account?.namesLead
      || (names.length
        ? 'A name is published only with its language, its place and its source.'
        : 'No local name has been added to this record yet.');
    $('#names-meta').textContent = names.length
      ? names.length + (names.length === 1 ? ' language' : ' languages') + ' sourced'
      : 'Awaiting a sourced name';
    const nameList = $('#names-list');
    nameList.replaceChildren();
    const row = (display, language, source, cls) => {
      const d = el('div', 'entry-name-row' + (cls ? ' ' + cls : ''));
      d.append(el('span', 'name', display), el('span', 'lang', language), el('span', 'src', source || '—'));
      return d;
    };
    if (r.commonName) nameList.append(row(r.commonName, 'English · catalogue', 'GBIF vernacular name'));
    /* Local names follow the standard schema: language, spelling, community or
       place, source, uncertainty, notes, permission. Nothing is inferred. */
    names.forEach(n => {
      const display = n.spelling || n.name || '';
      const where = [n.language, n.communityOrPlace || n.region].filter(Boolean).join(' · ');
      const bits = [];
      if (n.source) bits.push(n.source);
      if (n.uncertainty) bits.push('uncertainty: ' + n.uncertainty);
      if (n.notes) bits.push(n.notes);
      if (n.permission) bits.push('permission: ' + n.permission);
      nameList.append(row(display, where, bits.join(' — ') || '—'));
    });
    pending.forEach(lang => nameList.append(row('not yet sourced', lang, '—', 'pending')));
    document.getElementById('names-note').textContent = account?.namesNote
      || 'Names will appear here only with their language, place and source.';

    /* ------------------------------------------------------------- sources */
    $('#sources-meta').textContent = (account?.sources?.length || r.evidence?.length || 0) + ' sources';
    setRich($('#sources-head'), account?.heads?.sources || 'WHERE THIS COMES FROM.');
    const srcList = $('#sources-list');
    srcList.replaceChildren();
    const sources = account?.sources?.length ? account.sources : (r.evidence || []).map(e => ({ label: evidenceLine(e) }));
    sources.forEach(s => {
      const li = el('li');
      li.append(document.createTextNode(s.label));
      if (s.note) li.append(el('span', 'note', s.note));
      srcList.append(li);
    });
    const rows = $('#sources-rows');
    rows.replaceChildren();
    rows.append(factRow('Classification', ['kingdom', 'phylum', 'class', 'order', 'family', 'genus'].map(k => t[k]).filter(Boolean).join(' · ')));
    if (tailOf(r)) rows.append(factRow('Record note', tailOf(r)));
    (r.evidence || []).forEach(e => rows.append(factRow('Evidence', evidenceLine(e))));
    rows.append(factRow('Catalogue status', r.review === 'Provisional identification' ? 'Identification uncertain' : (r.review || 'Unreviewed')));

    /* completeness: one honest line, derived from what this record actually holds */
    const obsCount = (r.evidence || []).reduce((n, e) => n + (e.observationRows || 0), 0);
    const held = ['a verified name'];
    if (obsCount) held.push(obsCount + ' historical observation' + (obsCount === 1 ? '' : 's'));
    if (account?.names?.length) held.push(account.names.length + ' local name' + (account.names.length === 1 ? '' : 's'));
    if (r.habitat) held.push('habitat notes');
    if (account?.stories?.length) held.push(account.stories.length + ' stor' + (account.stories.length === 1 ? 'y' : 'ies'));
    if (ugCode) held.push('a Uganda assessment');
    if (isPublished(ugPop)) held.push('a Uganda population estimate');
    if (plotted.length) held.push('a mappable locality');

    const missing = [];
    if (!ugCode) missing.push('a Uganda assessment');
    if (!isPublished(ugPop)) missing.push('a population estimate');
    if (!account?.names?.length) missing.push('local names');
    if (!r.habitat) missing.push('habitat notes');
    if (!account?.stories?.length) missing.push('stories');
    if (!plotted.length) missing.push('a mappable locality');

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
      link('phylogeny.html?group=' + encodeURIComponent(r.group), 'Explore the ' + r.group.toLowerCase() + ' phylogeny'),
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
    fetch('data/species.json').then(r => { if (!r.ok) throw new Error('species'); return r.json(); }),
    fetch('data/webp.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(m => { WEBP = m; }),
    fetch('data/accounts/index.json').then(r => (r.ok ? r.json() : { accounts: [] })).catch(() => ({ accounts: [] }))
      .then(idx => (idx.accounts || []).includes(id)
        ? fetch('data/accounts/' + id + '.json?v=20261120a').then(r => (r.ok ? r.json() : null)).catch(() => null)
        : null)
  ]).then(([spec, , account]) => {
    const record = (spec.records || []).find(x => x.id === id);
    if (!record) return fail('There is no record with that identifier in the catalogue. It may have been renamed; search the catalogue for the species instead.');
    paint(record, account, spec.records);
    revealNew();
  }).catch(() => fail('The catalogue could not be loaded. Reload the page, or open the species catalogue to search again.'));
})();
