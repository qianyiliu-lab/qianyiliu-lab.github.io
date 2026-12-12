(() => {
  const hero = document.querySelector('.estuary'), controls = hero?.querySelector('.view-switch');
  if (!controls) return;
  const satellite = hero.querySelector('.satellite-image'), terrain = hero.querySelector('picture img');
  const status = hero.querySelector('[data-view-status]'), scale = hero.querySelector('.view-scale');
  const coord = hero.querySelector('[data-coordinate]'), play = controls.querySelector('.view-play');
  const bounds = JSON.parse(satellite.dataset.bounds), motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mast = document.querySelector('.mast'), distance = scale.querySelector('[data-distance]');
  const station = hero.querySelector('.map-station');
  const buttons = controls.querySelectorAll('[data-view]'), credits = hero.querySelectorAll('[data-credit]');
  const dwell = 7000;
  let playing = !motion.matches && !navigator.connection?.saveData, visible = false, timer, frame;
  let base = 'terrain', loading = false, heldEdge = null, stickyHeight = 0;

  function position(fx,fy) {
    const lat = bounds.north - fy * (bounds.north-bounds.south);
    const lon = bounds.west + fx * (bounds.east-bounds.west);
    const label = lat.toFixed(3)+'\u00b0 N  '+Math.abs(lon).toFixed(3)+'\u00b0 W';
    if (coord.textContent !== label) coord.textContent = label;
  }
  function dimensions() {
    // Both rasters share one 1920 x 1080 grid, 10 m per original pixel.
    const box = terrain.getBoundingClientRect(), k = Math.max(box.width/1920,box.height/1080);
    return {box,k};
  }
  function sample(event) {
    if (event.target.closest('a,button,.view-strip') || (event.pointerType==='touch' && event.type==='pointermove')) return;
    const {box,k} = dimensions();
    position(.5+(event.clientX-box.left-box.width/2)/(1920*k), .5+(event.clientY-box.top-box.height/2)/(1080*k));
  }
  function measure() {
    const {box,k} = dimensions();
    if (!k) return;
    // Invert sample() using the same centre crop. Do not pin off-map points to the screen.
    const fx = (Number(station.dataset.lon)-bounds.west)/(bounds.east-bounds.west);
    const fy = (bounds.north-Number(station.dataset.lat))/(bounds.north-bounds.south);
    const x = box.width/2 + (fx-.5)*1920*k, y = box.height/2 + (fy-.5)*1080*k;
    station.hidden = !(box.width>=720 && x>410 && x+246<box.width && y>110 && y<box.height-90);
    station.style.left = x+'px'; station.style.top = y+'px';
    // Choose a 1/2/5 distance that fits within 92 CSS pixels at the map centre.
    const metresPerPixel = 10/k, limit = 92*metresPerPixel;
    const unit = 10**Math.floor(Math.log10(limit));
    const metres = [5,2,1].find(n=>n*unit<=limit)*unit;
    const label = metres>=1000 ? metres/1000+' km' : metres+' m';
    distance.textContent = label;
    scale.style.setProperty('--scale-width',metres/metresPerPixel+'px');
    scale.setAttribute('aria-label','North up. Approximate distance at map centre: 0 to '+label+'.');
    scale.hidden = false;
    stickyHeight = getComputedStyle(mast).position==='sticky' ? mast.offsetHeight : 0;
    queue();
  }
  const observer = new ResizeObserver(measure);
  observer.observe(hero); observer.observe(mast);
  hero.addEventListener('pointermove',sample,{passive:true});
  hero.addEventListener('pointerup',sample,{passive:true});
  hero.addEventListener('pointerleave',() => position(.5,.5));

  function playButton() {
    const label = playing ? 'Pause layer comparison' : 'Play layer comparison';
    play.title = label; play.setAttribute('aria-label',label);
    play.querySelector('[data-play-icon]').hidden = playing;
    play.querySelector('[data-pause-icon]').hidden = !playing;
    play.hidden = motion.matches;
  }
  async function prepareSatellite() {
    if (loading) return;
    loading = true;
    satellite.src = satellite.dataset.src;
    try {
      await satellite.decode();
      satellite.hidden = false;
      satellite.getBoundingClientRect(); // Establish the clipped starting frame.
    } catch {
      satellite.removeAttribute('src'); playing = false; base = 'terrain';
      status.textContent = 'Satellite imagery unavailable. The terrain map is still visible.';
      playButton();
    }
    loading = false; queue(); // Re-read the current scroll position and selection after I/O.
  }
  function queue() { if (!frame) frame = requestAnimationFrame(render); }
  function render() {
    frame = 0;
    const active = visible && !document.hidden && playing && !motion.matches;
    const box = active && hero.getBoundingClientRect();
    const fraction = box && box.bottom>stickyHeight && box.height>0
      ? Math.max(0, Math.min(1,(stickyHeight-box.top-8)/box.height)) : 0;
    let view = fraction || heldEdge!==null ? 'comparison' : base;
    if (view!=='terrain' && satellite.hidden) { prepareSatellite(); view = 'terrain'; }
    if (view==='comparison') {
      const edge = heldEdge ?? 100*(base==='terrain' ? 1-fraction : fraction);
      hero.style.setProperty('--edge',edge.toFixed(2)+'%');
    } else { hero.style.removeProperty('--edge'); }
    if (hero.dataset.view!==view) {
      hero.dataset.view = view;
      terrain.setAttribute('aria-hidden',String(view==='satellite')); satellite.setAttribute('aria-hidden',String(view==='terrain'));
      for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.view===view));
      for (const a of credits) a.hidden = view!=='comparison' && a.dataset.credit!==view;
      hero.dispatchEvent(new Event('landscapechange'));
    }
    if (!active || fraction || loading) { clearTimeout(timer); timer = null; }
    else if (!timer) timer = setTimeout(()=>{
      timer = null;
      if (!document.querySelector('dialog[open]')) base = base==='satellite' ? 'terrain' : 'satellite';
      render();
    },dwell);
  }
  function freeze() {
    // Read the painted boundary, even halfway through a timed CSS transition.
    const matrix = getComputedStyle(hero,'::after').transform;
    const edge = satellite.hidden || matrix==='none' ? 100 : new DOMMatrixReadOnly(matrix).m41/hero.clientWidth*100;
    heldEdge = edge>.1 && edge<99.9 ? edge : null;
    if (heldEdge===null) base = edge<=.1 ? 'satellite' : 'terrain';
    playing = false;
  }
  controls.addEventListener('click',e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b===play) { if (playing) freeze(); else { heldEdge = null; playing = !motion.matches; } }
    else {
      playing = false; heldEdge = null; base = b.dataset.view;
      status.textContent = base==='terrain' ? 'Shaded relief with 100 metre contours.' : 'Sentinel-2 satellite image, 19 July 2024.';
    }
    playButton(); queue();
  });
  hero.addEventListener('focusin',e => {
    if (playing && e.target!==play && e.target.matches(':focus-visible')) { freeze(); playButton(); queue(); }
  });
  motion.addEventListener('change',() => { freeze(); playButton(); queue(); });
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) { clearTimeout(timer); timer = null; } queue(); });
  window.addEventListener('scroll',()=>{ if (visible && playing) queue(); },{passive:true});
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting && entry.intersectionRatio>=.15; queue(); },
    {threshold:0.15}).observe(hero);
  controls.hidden = false; playButton(); measure();
})();
