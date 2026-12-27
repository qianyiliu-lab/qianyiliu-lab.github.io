(() => {
  const hero = document.querySelector('.estuary'), controls = hero?.querySelector('.view-switch');
  if (!controls) return;
  const terrain = hero.querySelector('picture img'), satellite = hero.querySelector('.satellite-image');
  const compact = hero.querySelector('.satellite-cover source');
  const grids = {terrain: JSON.parse(terrain.dataset.grid), satellite: JSON.parse(satellite.dataset.grid)};
  const buttons = controls.querySelectorAll('[data-view]'), credits = hero.querySelectorAll('[data-credit]');
  const play = controls.querySelector('.view-play'), status = hero.querySelector('[data-view-status]');
  const coord = hero.querySelector('[data-coordinate]'), scale = hero.querySelector('.view-scale');
  const distance = scale.querySelector('[data-distance]'), motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !motion.matches && !navigator.connection?.saveData, visible = false;
  let timer, loading = false, wanted = 'terrain', inspecting = false, scrolled = false;

  // Each region has its own north-up grid, georeferencing and centre scale.
  function geometry() {
    const grid = grids[hero.dataset.view], rect = terrain.getBoundingClientRect();
    const k = Math.max(rect.width/grid.width, rect.height/grid.height);
    return {grid,rect,k};
  }
  function position(event) {
    const {grid,rect,k} = geometry();
    if (!k) return;
    const fx = .5 + (event ? (event.clientX-rect.left-rect.width/2)/(k*grid.width) : 0);
    const fy = .5 + (event ? (event.clientY-rect.top-rect.height/2)/(k*grid.height) : 0);
    const lat = grid.north - fy*(grid.north-grid.south), lon = grid.west + fx*(grid.east-grid.west);
    const text = Math.abs(lat).toFixed(3)+'\u00b0 '+(lat<0?'S':'N')+'  '+Math.abs(lon).toFixed(3)+'\u00b0 '+(lon<0?'W':'E');
    if (coord.textContent!==text) coord.textContent = text;
  }
  function measure() {
    const {grid,k} = geometry();
    if (!k) return;
    const metresPerPixel = grid.step/k, limit = (hero.clientWidth<400?70:92)*metresPerPixel;
    const unit = 10**Math.floor(Math.log10(limit));
    const metres = [5,2,1].find(n=>n*unit<=limit)*unit;
    const label = metres>=1000 ? metres/1000+' km' : metres+' m';
    distance.textContent = label;
    scale.style.setProperty('--scale-width',metres/metresPerPixel+'px');
    scale.setAttribute('aria-label','North up. Approximate distance at map centre: 0 to '+label+'.');
    scale.hidden = false;
    position();
  }
  new ResizeObserver(measure).observe(hero);
  hero.addEventListener('pointermove',e=>{
    if (e.pointerType==='mouse' && !e.target.closest('.view-strip,a,button')) position(e);
  },{passive:true});
  hero.addEventListener('pointerleave',()=>position());

  function schedule() {
    clearTimeout(timer);
    const action = playing ? 'Pause' : 'Play';
    play.title = action+' region slideshow'; play.setAttribute('aria-label',play.title);
    play.querySelector('[data-play-icon]').hidden = playing;
    play.querySelector('[data-pause-icon]').hidden = !playing;
    play.hidden = motion.matches;
    if (playing && visible && !document.hidden && !inspecting && !loading && !scrolled) {
      timer = setTimeout(()=>{
        if (document.querySelector('dialog[open]')) schedule();
        else select(hero.dataset.view==='terrain'?'satellite':'terrain');
      },8500);
    }
  }
  async function select(view, announce=false) {
    wanted = view;
    if (view==='satellite' && satellite.hidden) {
      if (loading) return;
      loading = true; schedule();
      compact.srcset = compact.dataset.srcset;
      satellite.srcset = satellite.dataset.srcset;
      satellite.src = satellite.dataset.src;
      try {
        await satellite.decode();
        satellite.hidden = false;
        satellite.getBoundingClientRect(); // Establish opacity before the first fade.
      } catch {
        compact.removeAttribute('srcset');
        satellite.removeAttribute('src');
        satellite.removeAttribute('srcset');
        if (wanted==='satellite') {
          playing = false; wanted = 'terrain';
          status.textContent = 'Pearl River imagery unavailable. The New York terrain is still visible.';
        }
      } finally { loading = false; }
      if (view!==wanted) { schedule(); return; }
    }
    hero.dataset.view = view;
    terrain.setAttribute('aria-hidden',String(view!=='terrain'));
    satellite.setAttribute('aria-hidden',String(view!=='satellite'));
    for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.view===view));
    for (const el of credits) el.hidden = el.dataset.credit!==view;
    if (announce) status.textContent = grids[view].alt;
    measure();
    hero.dispatchEvent(new Event('landscapechange'));
    schedule();
  }
  function pause() { playing = false; wanted = hero.dataset.view; schedule(); }
  controls.addEventListener('click',e=>{
    const button = e.target.closest('button');
    if (!button) return;
    if (button===play) {
      if (playing) pause();
      else { playing = !motion.matches; schedule(); }
    } else {
      playing = false;
      select(button.dataset.view,true);
    }
  });
  hero.addEventListener('focusin',e=>{
    if (playing && e.target!==play && e.target.matches(':focus-visible')) pause();
  });
  // Keep the study link steady while it is being read, not while the pointer rests on Play.
  const caption = hero.querySelector('.view-site');
  caption.addEventListener('pointerenter',e=>{ if (e.pointerType==='mouse') { inspecting = true; schedule(); } });
  caption.addEventListener('pointerleave',()=>{ inspecting = false; schedule(); });
  motion.addEventListener('change',pause);
  document.addEventListener('visibilitychange',schedule);
  // A full-scene fade, never a swipe between unrelated geographic extents.
  window.addEventListener('scroll',()=>{
    if (!visible) return;
    const rect = hero.getBoundingClientRect();
    const away = rect.top < -rect.height*.13;
    if (away===scrolled) return;
    scrolled = away;
    if (playing && !inspecting && rect.bottom>0) select(away?'satellite':'terrain');
  },{passive:true});
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting && entry.intersectionRatio>=.15;
    schedule();
  },{threshold:.15}).observe(hero);
  controls.hidden = false;
  measure(); schedule();
})();
