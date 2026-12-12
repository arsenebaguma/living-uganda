(() => {
  const header = document.querySelector('header');
  const menu = document.querySelector('#site-index');
  const search = document.querySelector('#search');
  if (search) {
    const ranges = {all:[0,107],grass:[0,28],ferns:[28,53],lilies:[53,71],other:[71,107]};
    const keys = document.querySelectorAll('[data-part]');
    const dots = document.querySelectorAll('.marks i');
    keys.forEach(key => key.addEventListener('click', () => {
      const [start,end] = ranges[key.dataset.part];
      keys.forEach(item => item.setAttribute('aria-pressed',String(item === key)));
      dots.forEach((dot,i) => dot.classList.toggle('dim',i < start || i >= end));
    }));
    // Clearing a filtered query must restore the entire catalogue.
    document.querySelector('#search-reply-clear').addEventListener('click', () => {
      if (document.querySelector('.filter[aria-pressed=true]')?.dataset.filter !== 'All') {
        document.querySelector('[data-filter="All"]').click();
      }
      const url = new URL(location.href);
      url.searchParams.delete('q');
      url.searchParams.delete('group');
      url.hash = '';
      history.replaceState(null,'',url);
      refine.open = false;
      search.focus({preventScroll:true});
      search.scrollIntoView({block:'center',behavior:'instant'});
    });
    const refine = document.querySelector('.refine');
    function syncFilters() {
      const applied = document.querySelector('.filter[aria-pressed=true]')?.dataset.filter;
      refine.querySelector('summary').textContent = applied && applied !== 'All' ? 'Filter · ' + applied : 'Filter & display';
    }
    const filters = document.querySelector('.filters');
    new MutationObserver(syncFilters).observe(filters,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
    refine.addEventListener('click',event => {
      if(event.target.closest('.filter,#reset')) refine.open=false;
    });
    search.addEventListener('input', () => {
      if (search.value.trim() && search.getBoundingClientRect().top < 85) {
        window.scrollTo({top:0,behavior:'instant'});
      }
    });
    const update = () => header.classList.toggle('affix', scrollY > 40);
    update();
    addEventListener('scroll', update, {passive:true});
    function focusSearch() {
      if (location.hash === '#search') search.focus({preventScroll:true});
    }
    addEventListener('hashchange', focusSearch);
    document.querySelectorAll('a[href="#search"]').forEach(a => a.addEventListener('click',()=>search.focus({preventScroll:true})));
    focusSearch();
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      const reveal = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          entry.target.classList.add('arrive');
          reveal.unobserve(entry.target);
        }
      }, {threshold:0.12});
      document.querySelectorAll('.note,.trio article,.water-title h2,.ruler').forEach(node => reveal.observe(node));
    }
  }
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) menu.close();
  });
  const slides = [...document.querySelectorAll('.landscape')];
  if (!slides.length) return;
  let current = 0;
  const controls = document.querySelector('.land-controls');
  const link = controls.querySelector('a');
  function show(step) {
    current = (current + step + slides.length) % slides.length;
    const {place,credit,source} = slides[current].dataset;
    slides.forEach((slide,i) => slide.setAttribute('aria-hidden', String(i !== current)));
    controls.querySelector('strong').textContent = place;
    link.href = source;
    link.textContent = credit + ' · CC BY-SA 4.0';
    document.querySelector('.hero-place').textContent = '0' + (current+1) + ' / ' + place;
  }
  controls.querySelectorAll('button').forEach((btn,i) => btn.addEventListener('click', () => show(i ? 1 : -1)));
})();
