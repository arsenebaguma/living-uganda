(() => {
  const svg=document.querySelector('#bird-tree'), scene=document.querySelector('#bird-scene'), detail=document.querySelector('#bird-detail');
  const coverage=document.querySelector('#bird-coverage'), search=document.querySelector('#bird-search'), announcement=document.querySelector('#bird-announcement');
  const ns='http://www.w3.org/2000/svg', nodes=new Map(), expanded=new Set();
  let root, viewRoot, phylogeny, records=[], selected, visible=[], positions=new Map(), scale=1, tx=0, ty=0, dragging=null;
  const normalize=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function element(tag,text,cls){const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;}
  const recordHref = record => 'species-entry.html?id=' + encodeURIComponent(record.id);
  function recordLink(record, label = record.commonName || record.scientificName, cls) {
    const link = element('a', label, cls);
    link.href = recordHref(record);
    return link;
  }
  function vector(tag,attributes={}){const node=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);return node;}
  function sorted(node){return [...node.children.values()];}
  function build(data){
    const byId=new Map(data.map(r=>[r.id,r]));
    function hydrate(raw,parent=null){const n={...raw,parent,children:new Map()};nodes.set(n.key,n);
      for(const child of raw.children){const c=hydrate(child,n);n.children.set(c.key,c);}
      if(n.rank==='family')for(const id of n.ids){const r=byId.get(id);if(!r)continue;const genus=r.taxonomy?.genus||'Genus not recorded',key=n.key+'/'+genus;
        if(!n.children.has(key)){const g={key,label:genus,rank:'genus',classification:true,ids:[],parent:n,children:new Map()};n.children.set(key,g);nodes.set(key,g);}
        const g=n.children.get(key);g.ids.push(id);const leaf={key:key+'/'+id,label:r.commonName||r.scientificName,rank:'species',classification:true,record:r,ids:[id],parent:g,children:new Map()};g.children.set(leaf.key,leaf);nodes.set(leaf.key,leaf);
      }return n;
    }
    const result=hydrate(phylogeny.tree);
    for(const id of phylogeny.unplacedIds){const r=byId.get(id);if(r)nodes.set('pending/'+id,{key:'pending/'+id,label:r.commonName||r.scientificName,rank:'species',record:r,classification:true,ids:[id],parent:null,children:new Map()});}
    return result;
  }
  function layout(){let leaf=0;visible=[];positions=new Map();
    // Parent coordinates use the same world units as their children.
    function visitFixed(node,depth){const children=depth<2?sorted(node):[];let y;if(children.length){const ys=children.map(child=>visitFixed(child,depth+1));y=ys.reduce((a,b)=>a+b,0)/ys.length;}else y=40+leaf++*44;positions.set(node.key,{x:80+depth*300,y});visible.push(node);return y;}
    visitFixed(viewRoot,0);
  }
  function draw(){
    layout();scene.replaceChildren();
    for(const node of visible){if(!node.parent||!positions.has(node.parent.key))continue;const a=positions.get(node.parent.key),b=positions.get(node.key),mid=(a.x+b.x)/2;scene.append(vector('path',{d:`M ${a.x} ${a.y} C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`,class:'bird-tree-link','stroke-dasharray':node.classification?'4 4':''}));}
    for(const node of visible){const p=positions.get(node.key),group=vector(node.record ? 'a' : 'g',{class:'bird-node'+(expanded.has(node.key)?' expanded':'')+(selected?.key===node.key?' selected':''),transform:`translate(${p.x},${p.y})`,tabindex:'0',role:node.record ? 'link' : 'button','data-key':node.key,'aria-label':node.rank+': '+node.label+(node.record ? ', open full record' : node.children.size ? ', explore this branch' : '')});
      if (node.record) group.setAttribute('href', recordHref(node.record));
      if(node.children.size)group.setAttribute('aria-expanded',String(expanded.has(node.key)));
      const title=vector('title');title.textContent=node.label;group.append(title,vector('rect',{class:'node-label-bg',rx:3}),vector('circle',{class:'node-dot'}));
      const text=vector('text',{class:'node-label'});text.textContent=node.label.length>29?node.label.slice(0,27)+'…':node.label;group.append(text);
      const rank=vector('text',{class:'node-rank'});rank.textContent=node.rank;group.append(rank);
      if (!node.record) group.addEventListener('click',()=>activate(node));
     group.addEventListener('keydown',event=>{if (node.record && event.key === ' ') { event.preventDefault(); location.assign(recordHref(node.record)); } else if (!node.record && (event.key==='Enter'||event.key===' ')){event.preventDefault();activate(node);}else if(event.key==='ArrowRight'&&node.children.size){event.preventDefault();setView(node);}else if(event.key==='ArrowLeft'&&node.parent){event.preventDefault();setView(node.parent);}});scene.append(group);
    }transform();
  }
  function transform(){
    scene.setAttribute('transform',`translate(${tx},${ty}) scale(${scale})`);
    scene.querySelectorAll('.bird-tree-link').forEach(path=>path.setAttribute('stroke-width',1.2/scale));
    scene.querySelectorAll('.bird-node').forEach(group=>{
      const node=nodes.get(group.getAttribute('data-key')),left=node.children.size&&visible.some(n=>n.parent===node),offset=left?-13/scale:13/scale;
      const text=group.querySelector('.node-label'),rank=group.querySelector('.node-rank'),dot=group.querySelector('.node-dot'),bg=group.querySelector('.node-label-bg');
      const font=Math.min(14/scale,34),small=Math.min(9/scale,23);text.setAttribute('font-size',font);text.setAttribute('x',offset);text.setAttribute('y',4/scale);text.setAttribute('text-anchor',left?'end':'start');rank.setAttribute('font-size',small);rank.setAttribute('x',offset);rank.setAttribute('y',18/scale);rank.setAttribute('text-anchor',left?'end':'start');rank.style.display=selected?.key===node.key?'':'none';dot.setAttribute('r',5/scale);dot.setAttribute('stroke-width',1.5/scale);
      const box=text.getBBox();bg.setAttribute('x',box.x-4/scale);bg.setAttribute('y',box.y-2/scale);bg.setAttribute('width',box.width+8/scale);bg.setAttribute('height',box.height+17/scale);
    });
  }
  function fit(){if(!positions.size)return;const points=[...positions.values()],minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y)),maxX=Math.max(...points.map(p=>p.x));scale=Math.max(.2,Math.min(1.4,(svg.clientWidth-60)/(maxX+220),(svg.clientHeight-60)/(maxY-minY+60)));
    for(let i=0;i<8;i++){transform();const box=scene.getBBox(),factor=Math.min(1,(svg.clientWidth-36)/(box.width*scale),(svg.clientHeight-48)/(box.height*scale));if(factor>.99)break;scale=Math.max(.15,scale*factor);}
    transform();const box=scene.getBBox();tx=(svg.clientWidth-box.width*scale)/2-box.x*scale;ty=(svg.clientHeight-box.height*scale)/2-box.y*scale;transform();}
  function focus(node){const p=positions.get(node.key);if(!p)return;tx=svg.clientWidth*.38-p.x*scale;ty=svg.clientHeight*.5-p.y*scale;transform();const g=[...scene.querySelectorAll('.bird-node')].find(g=>g.getAttribute('data-key')===node.key);g?.focus({preventScroll:true});}
  function setView(node,historyMode='push'){viewRoot=node.record?(node.parent||root):node;selected=node;draw();inspect(node);fit();breadcrumbs();announcement.textContent=node.label+' selected.';
    if(historyMode){const url=new URL(location.href);if(node===root)url.searchParams.delete('branch');else url.searchParams.set('branch',node.key);if(historyMode==='replace'||url.href!==location.href)history[historyMode==='replace'?'replaceState':'pushState']({birdBranch:node.key},'',url);}
  }
  addEventListener('popstate',()=>{if(!root)return;const node=nodes.get(new URL(location.href).searchParams.get('branch'))||root;search.value=node.record?(node.record.commonName||node.record.scientificName):'';setView(node,false);});
  function activate(node){setView(node);}
  function reveal(node){setView(node);}
  function breadcrumbs(){const trail=[];let n=selected;while(n){trail.unshift(n);n=n.parent;}const nav=document.querySelector('#bird-breadcrumbs');nav.replaceChildren();if(!trail.includes(root))trail.unshift(root);for(const item of trail){const b=element('button',item.label==='Shared branch'?'Ancestor':item.label);b.type='button';b.addEventListener('click',()=>setView(item));if(item===selected)b.setAttribute('aria-current','location');nav.append(b);}document.querySelector('#bird-up').disabled=!(selected?.parent);}
  function inspect(node){
    document.querySelector('#bird-mode').textContent=node.classification||node.rank==='family'?'RECORDED CLASSIFICATION WITHIN THIS FAMILY':'PUBLISHED EVOLUTIONARY BRANCHING';document.querySelector('#bird-evidence').textContent=node.classification||node.rank==='family'?'Dashed connections below families show recorded classification. Within-family evolutionary relationships have not been added.':'Branching follows Stiller et al. (2024), pruned to matching families in our catalogue. Lengths show layout, not time or genetic distance.';detail.replaceChildren();detail.append(element('span',node.rank.toUpperCase(),'bird-kicker'),element('h2',node.label==='Shared branch'?'A shared ancestor':node.label));
    const path=[];let ancestor=node.parent;while(ancestor){path.unshift(ancestor.label);ancestor=ancestor.parent;}if(path.length)detail.append(element('p',path.join(' → '),'bird-path'));
    if(node.record){const r=node.record;if(r.commonName)detail.append(element('p',r.scientificName,'bird-path'));
      for(const [key,label] of [['description',''],['distribution','Recorded distribution'],['habitat','Habitat'],['feeding','Feeding'],['behaviour','Behaviour'],['breeding','Breeding'],['conservation','Conservation']])if(r[key])detail.append(element('p',(label?label+': ':'')+r[key]));
      if(!r.description)detail.append(element('p','Explore its recorded name and classification in the catalogue.'));
      for(const name of r.localNames||[])detail.append(element('p',name.name+' · '+name.language+(name.region?' · '+name.region:'')));
      detail.append(recordLink(r, 'Open full record ↗', 'bird-detail-link'));
    }else{
      detail.append(element('p',node.classification||node.rank==='family'?'Browse the recorded genera and species in this family.':'These branches share the ancestor shown at their junction. Choose a branch to look closer.'));if(node.orders?.length&&node.orders.length<=5)detail.append(element('p',node.orders.join(' · '),'bird-path'));
      const list = element('div', '', 'bird-child-list');
      for (const child of sorted(node)) {
        const label = child.label==='Shared branch'?'Shared branch — '+child.orders.slice(0,3).join(' / ')+(child.orders.length>3?' / related groups':''):child.label;
        if (child.record) {
          const link = recordLink(child.record, label);
          if (child.record.commonName) link.append(element('small', child.record.scientificName));
          list.append(link);
        } else {
          const button = element('button', label);
          button.type = 'button';
          button.addEventListener('click', () => reveal(child));
          list.append(button);
        }
      }
      detail.append(list);
    }
  }
  function zoom(factor,x=svg.clientWidth/2,y=svg.clientHeight/2){const next=Math.max(.15,Math.min(3.5,scale*factor));tx=x-(x-tx)*next/scale;ty=y-(y-ty)*next/scale;scale=next;transform();}
  document.querySelector('#bird-zoom-in').addEventListener('click',()=>zoom(1.25));document.querySelector('#bird-zoom-out').addEventListener('click',()=>zoom(.8));document.querySelector('#bird-fit').addEventListener('click',fit);
  document.querySelector('#bird-reset').addEventListener('click',()=>{search.value='';setView(root);});
  svg.addEventListener('wheel',event=>{if(!event.ctrlKey&&!event.metaKey)return;event.preventDefault();const rect=svg.getBoundingClientRect();zoom(event.deltaY<0?1.1:.9,event.clientX-rect.left,event.clientY-rect.top);},{passive:false});
  svg.addEventListener('pointerdown',event=>{if(event.target.closest('.bird-node'))return;dragging={x:event.clientX,y:event.clientY,tx,ty};svg.setPointerCapture(event.pointerId);});svg.addEventListener('pointermove',event=>{if(dragging){tx=dragging.tx+event.clientX-dragging.x;ty=dragging.ty+event.clientY-dragging.y;transform();}});for(const type of ['pointerup','pointercancel'])svg.addEventListener(type,()=>{dragging=null;});
  document.querySelector('#bird-search-form').addEventListener('submit',event=>{event.preventDefault();const query=normalize(search.value);if(!query)return;
    const exact=records.filter(r=>[r.scientificName,r.commonName,...(r.aliases||[]),...(r.localNames||[]).map(n=>n.name)].some(n=>normalize(n)===query));
    const matches=exact.length?exact:records.filter(r=>normalize([r.scientificName,r.commonName,...(r.aliases||[])].join(' ')).includes(query));
    if(matches.length===1){reveal([...nodes.values()].find(n=>n.record?.id===matches[0].id));announcement.textContent='Found '+matches[0].scientificName;}
    else{detail.replaceChildren();detail.append(element('span','FIND A BIRD','bird-kicker'),element('h2',matches.length?'Choose a name.':'No matching entry.'),element('p',matches.length?'Select a name to open its full record.':'Try another common or scientific name. This catalogue is still growing.'));const list=element('div','','bird-child-list');matches.slice(0,15).forEach(r => list.append(recordLink(r)));detail.append(list);}
  });
  let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(fit,120);});
  document.querySelector('#bird-up').addEventListener('click',()=>{if(selected.parent)setView(selected.parent);});
  document.querySelector('#bird-pending').addEventListener('click',()=>{detail.replaceChildren();detail.append(element('span','PLACEMENT PENDING','bird-kicker'),element('h2','Still to place.'),element('p','These catalogue families were not matched to a monophyletic sampled family in this source tree. Their entries remain available.'));const list=element('div','','bird-child-list');for(const id of phylogeny.unplacedIds){const n=nodes.get('pending/'+id);if(!n)continue;const b=recordLink(n.record, n.label);b.append(element('small',n.record.taxonomy.family));list.append(b);}detail.append(list);});
  Promise.all(['data/species.json?v=20261212-classification','data/birds-phylogeny.json?v=20261212-classification'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Data unavailable');return r.json();}))).then(([data,source])=>{
    phylogeny=source;records=data.records.filter(r=>r.group==='Birds');root=build(records);viewRoot=root;selected=root;coverage.textContent=records.length+' species currently in this catalogue';const names=document.querySelector('#bird-names');for(const record of records){const option=element('option');option.value=record.commonName||record.scientificName;names.append(option);}setView(nodes.get(new URL(location.href).searchParams.get('branch'))||root,'replace');
  }).catch(error=>{console.error(error);coverage.textContent='The tree could not load. Use the list browser or reload this page.';svg.setAttribute('aria-label','Bird catalogue unavailable');});
})();
