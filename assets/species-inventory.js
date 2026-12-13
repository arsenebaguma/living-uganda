(() => {
  const route=new URL(location.href);if(route.searchParams.has('group')&&!route.searchParams.get('q')){const next=new URL('phylogeny.html',location.href);next.searchParams.set('group',route.searchParams.get('group'));location.replace(next);return;}
  const search=document.querySelector('#search'), results=document.querySelector('#species-results');
  const form=document.querySelector('#search-form'), reply=document.querySelector('#search-reply'), replyStatus=document.querySelector('#search-reply-status'), replyResults=document.querySelector('#search-results'), replyEmpty=document.querySelector('#search-empty'), replyMore=document.querySelector('#search-more');
  const filters=[...document.querySelectorAll('.filter')], count=document.querySelector('#count'), empty=document.querySelector('#empty');
  const treeHost=document.querySelector('#classification-tree'), branchLabel=document.querySelector('#classification-selection');
  let records=[], group='All', selected=null, ready=false, limit=24, searching=false, hierarchy;
  const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
  const normalise=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const groupAnchor=value=>'group-'+value.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  const more=el('div','','inventory-pagination');results.after(more);
  const queryText=()=>search.value.trim();
  const perPage=()=>queryText()?4:24;
  const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  function entryCard(r){
    const card=el('article','','inventory-card name-card');
    const {title,common,local}=UgandaNames.heading(r,r.names,queryText());
    const item=r.supplement;
    if(item?.photo){
      const photo=item.photo;
      const figure=el('figure','','match-photo');
      const img=el('img');
      img.src=photo.src;img.alt=photo.alt;img.loading='lazy';
      if(photo.position)img.style.objectPosition=photo.position;
      img.addEventListener('error',()=>figure.remove(),{once:true});
      figure.append(img,el('figcaption',[photo.credit,photo.license].filter(Boolean).join(' · ')));
      card.append(figure);
    }
    const copy=el('div','','match-copy');
    const label=[local?.languages.join(' / ') || r.group,item?.draft?'Draft':''].filter(Boolean).join(' · ');
    copy.append(el('span',label,'eyebrow'),el('h3',title));
    if(common)copy.append(el('p',common,'match-common'));
    if(title!==r.scientificName)copy.append(el('p',r.scientificName,'inventory-name'));
    const link=el('a','Full record ↗','inventory-open');
    link.href='species-entry.html?id='+encodeURIComponent(r.id);
    if(local && UgandaNames.key(local.spelling)===UgandaNames.key(queryText()))link.href+='&name='+encodeURIComponent(local.spelling);
    copy.append(link);
    card.append(copy);
    return card;
  }
  // The answer belongs under the search field: scroll only when it is not already in reach.
  function revealReply(){const top=form.getBoundingClientRect().top;if(top>=100&&innerHeight-top>360)return;form.scrollIntoView({block:'start',behavior:motion()});}
  function choose(node) {selected=node;limit=perPage();render();(queryText()?reply:results).scrollIntoView({block:'start',behavior:motion()});}
  function branch(node, autoOpen=false) {
    if(node.rank==='species') {
      const button=el('button',node.label,'classification-species');button.type='button';
      if(node.label!==node.scientificName)button.append(el('small',node.scientificName));
      button.addEventListener('click',()=>choose(node));return button;
    }
    const details=el('details','','classification-branch');
    if(node.rank==='group')details.id=groupAnchor(node.label);
    const summary=el('summary');summary.append(el('span',node.label),el('small',node.rank==='group'?'Group':node.rank));details.append(summary);
    let populated=false;
    details.addEventListener('toggle',()=>{
      if(!details.open||populated)return;populated=true;
      const body=el('div','','classification-children');
      if(node.rank==='group'||(['order','family','genus'].includes(node.rank)&&node.children.size>1)){
        const view=el('button','See species','classification-view');view.type='button';view.setAttribute('aria-label','See species in '+node.label);view.addEventListener('click',()=>choose(node));body.append(view);
      }
      ClassificationTree.children(node).forEach(child=>body.append(branch(child,autoOpen&&node.children.size===1)));details.append(body);
    });if(autoOpen)details.open=true;return details;
  }
  function drawTree() {
    document.querySelector('#classification-title').textContent=group==='All'?'Find your branch.':'Explore '+group.toLowerCase()+'.';
    document.querySelector('#birds-tree-preview').hidden=true;treeHost.replaceChildren();
    const grid=el('div','','classification-group-links');
    const groups=['Birds','Mammals','Plants','Fish','Reptiles','Amphibians','Insects','Fungi','Other invertebrates','Other organisms'];
    groups.filter(g=>group==='All'||g===group).forEach(g=>{const link=el('a',g,'classification-group-link');link.href='phylogeny.html?group='+encodeURIComponent(g);link.append(el('small','Explore its branches →'));grid.append(link);});treeHost.append(grid);
  }
  function render() {
    if(!ready)return;
    const answer=Boolean(queryText());
    if(answer!==searching){searching=answer;limit=perPage();}
    const query=normalise(search.value), tokens=query.split(' ').filter(Boolean), ids=selected?new Set(selected.ids):null;
    const eligible=records.filter(r=>(group==='All'||r.group===group)&&(!ids||ids.has(r.id)));
    const exact=query?eligible.filter(r=>[r.scientificName,r.commonName,...(r.aliases||[]),...r.names.map(n=>n.spelling)].some(name=>normalise(name)===query)):[];
    const matches=exact.length?exact:eligible.filter(r=>tokens.every(t=>r.searchText.includes(t)));
    const browsing=!query&&!selected, total=matches.length, host=searching?replyResults:results, pager=searching?replyMore:more;
    reply.hidden=!searching;
    count.setAttribute('aria-live',searching?'off':'polite');
    if(searching){
      const asked=queryText().slice(0,80);
      replyStatus.textContent=(total===1?'1 record matches':total===0?'No records match':total+' records match')+` “${asked}”`+(total>limit?` · showing ${limit}`:'');
      count.textContent='Your search results are shown above ↑';
    }else{
      replyStatus.textContent='';
      count.textContent=total+' '+(query?'matching ':'')+'species currently in this catalogue';
    }
    branchLabel.textContent=selected?'Selected: '+selected.path.map(p=>p[0]==='species'?selected.scientificName:(p[1]||p[0]+' not recorded')).join(' → '):'Choose a group to explore its branches, or search directly for a name.';
    results.replaceChildren();replyResults.replaceChildren();more.replaceChildren();replyMore.replaceChildren();
    empty.hidden=searching||browsing||total!==0;
    replyEmpty.hidden=!searching||total!==0;
    if(browsing)results.append(el('p','Open a group to explore its relationships, or search for a common or scientific name.','classification-guide'));
    else matches.slice(0,limit).forEach(r=>host.append(entryCard(r)));
    if(!browsing&&total>limit){const button=el('button','Show more species');button.type='button';button.addEventListener('click',()=>{limit+=searching?4:24;render();});pager.append(button);}
    filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===group)));
  }
  search.addEventListener('input',()=>{selected=null;limit=perPage();render();});
  form.addEventListener('submit',event=>{event.preventDefault();render();if(searching)revealReply();else document.querySelector('#browse').scrollIntoView({block:'start',behavior:motion()});});
  document.querySelector('#search-reply-clear').addEventListener('click',()=>{search.value='';selected=null;limit=24;render();search.focus();});
  function syncGroupRoute(){const url=new URL(location.href);if(group==='All')url.searchParams.delete('group');else url.searchParams.set('group',group);url.hash=group==='All'?'browse':groupAnchor(group);history.replaceState(null,'',url);}
  function bindFilter(button){button.addEventListener('click',()=>{if(button.dataset.filter!=='All'&&!search.value.trim()){location.href='phylogeny.html?group='+encodeURIComponent(button.dataset.filter);return;}group=button.dataset.filter;selected=null;limit=perPage();syncGroupRoute();drawTree();render();if(searching)revealReply();});}
  filters.forEach(bindFilter);
  document.querySelector('#classification-clear').addEventListener('click',()=>{selected=null;limit=perPage();render();});
  document.querySelector('#reset').addEventListener('click',()=>{search.value='';group='All';selected=null;limit=24;syncGroupRoute();drawTree();render();search.focus();});
  // Restore a group anchor after the asynchronous inventory changes page height.
  // Stop correcting once the visitor starts interacting with this page.
  let anchorInterrupted=false;
  for(const event of ['wheel','touchstart','pointerdown','keydown'])
    addEventListener(event,()=>{anchorInterrupted=true;},{passive:true});
  function alignInitialGroupAnchor(){
    if(anchorInterrupted||!ready||search.value.trim())return;
    const id=location.hash.slice(1);
    if(!document.getElementById(id)?.matches('[id^="group-"]')&&!['browse','species-results','plants-world','birds-world','mammals-world','small-world','fungi-world','fish-world','amphibians-world','reptiles-world'].includes(id))return;
    requestAnimationFrame(()=>{if(!anchorInterrupted)document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'});});
  }
  addEventListener('load',alignInitialGroupAnchor);
  addEventListener('hashchange',()=>{anchorInterrupted=false;alignInitialGroupAnchor();});
  count.textContent='Loading species inventory…';
  Promise.all([fetch('data/species.json?v=20261212-classification').then(response=>{if(!response.ok)throw Error('Inventory unavailable');return response.json();}),
    fetch('data/name-index.json?v=languages3').then(res=>res.ok?res.json():{}).catch(()=>({}))
  ]).then(([data,index])=>{
    if(data.schemaVersion!==1||!Array.isArray(data.records))throw Error('Invalid inventory');
    records=data.records.map(r=>{
      const supplement=index[r.id];
      const names=UgandaNames.combine(r,supplement);
      const searchText=normalise([r.scientificName,r.commonName,UgandaNames.heading(r,names).common,r.group,...Object.values(r.taxonomy||{}),...(r.aliases||[]),...names.flatMap(n=>[n.spelling,n.language,n.region])].join(' '));
      return {...r,names,supplement,searchText};
    });
    hierarchy=ClassificationTree.build(records);
    [...new Set(records.map(r=>r.group))].filter(g=>!filters.some(b=>b.dataset.filter===g)).forEach(g=>{const button=el('button',g,'filter');button.type='button';button.dataset.filter=g;document.querySelector('.filters').append(button);filters.push(button);bindFilter(button);});
    const requestedGroup=new URLSearchParams(location.search).get('group');
    if(requestedGroup&&filters.some(button=>button.dataset.filter===requestedGroup))group=requestedGroup;
    const requestedName=new URLSearchParams(location.search).get('q');
    if(requestedName)search.value=requestedName.slice(0,256);
    ready=true;drawTree();render();if(searching)revealReply();alignInitialGroupAnchor();
  }).catch(()=>{count.textContent='The inventory could not load. Reload the page or download the inventory below.';treeHost.replaceChildren();results.replaceChildren();replyResults.replaceChildren();reply.hidden=true;empty.hidden=true;});
})();
