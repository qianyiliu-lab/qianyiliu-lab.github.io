(() => {
  const dialog = document.querySelector('#research-atlas');
  const launchers = document.querySelectorAll('.atlas-open, .cover-map, [data-atlas-area]');
  if (!launchers.length || !dialog?.showModal) return;
  const get = selector => dialog.querySelector(selector);
  const stage = get('.atlas-map'), select = get('select'), notice = get('.atlas-notice');
  const compare = get('[data-compare]'), split = get('.atlas-split'), slider = split.querySelector('input');
  const compareKey = get('#atlas-compare-key');
  const areas = dialog.querySelectorAll('[data-area]');
  const grids = {
    terrain: JSON.parse(document.querySelector('.estuary picture img').dataset.grid),
    satellite: JSON.parse(document.querySelector('.satellite-image').dataset.grid)
  };
  let map, grid, bounds, overlay, reference, loading, opener, singleLayer;

  // The divider belongs to the viewport. Recompute its image pixel after map movement.
  function clip() {
    if (split.hidden || !overlay) return;
    const image = overlay.getElement();
    const x = map.getSize().x * slider.valueAsNumber / 100;
    const inset = map.containerPointToLayerPoint([x,0]).x - map.latLngToLayerPoint(bounds.getNorthWest()).x;
    image.style.clipPath = 'inset(0 0 0 ' + Math.max(0,inset) + 'px)';
  }
  function adjust() {
    const percent = slider.valueAsNumber;
    split.style.setProperty('--divider',percent+'%');
    slider.setAttribute('aria-valuetext',percent+'% shaded relief, '+(100-percent)+'% '+select.selectedOptions[0].textContent);
    clip();
  }
  function comparison(on) {
    if (on) singleLayer = select.value;
    compare.setAttribute('aria-pressed',String(on));
    split.hidden = compareKey.hidden = !on;
    const relief = select.querySelector('[value=terrain]');
    relief.hidden = relief.disabled = on || grid !== grids.terrain;
    if (on) {
      if (singleLayer === 'terrain') select.value = 'slope';
    } else if (singleLayer) {
      select.value = singleLayer;
      singleLayer = null;
    }
  }

  function showPosition(point) {
    const x = point.lng / grid.width, y = point.lat / grid.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    const lon = grid.west + x * (grid.east - grid.west);
    const lat = grid.south + y * (grid.north - grid.south);
    get('[data-position]').textContent = lat.toFixed(4) + '° N   ' +
      Math.abs(lon).toFixed(4) + (lon < 0 ? '° W' : '° E');
  }
  function measure() {
    const metres = grid.step / Math.pow(2, map.getZoom());
    const size = [10000,5000,2000,1000,500,200,100,50].find(x => x <= 110*metres) || 50;
    const bar = get('.atlas-scale');
    bar.style.width = size / metres + 'px';
    bar.textContent = size >= 1000 ? size/1000 + ' km' : size + ' m';
    showPosition(map.getCenter());
  }
  function reset() {
    if (!map || !dialog.open) return;
    slider.value = '50';
    map.invalidateSize({pan:false});
    map.setMinZoom(-6);
    const fit = map.getBoundsZoom(bounds);
    map.setMinZoom(fit);
    // Start narrow screens closer in, retaining the full extent on zoom-out.
    map.setView(bounds.getCenter(), Math.min(fit + 1, map.getBoundsZoom(bounds, true)), {animate:false});
    measure();
    if (!split.hidden) adjust();
  }
  function layer() {
    const option = select.selectedOptions[0];
    const slope = select.value === 'slope';
    get('.atlas-key').hidden = !slope;
    get('[data-relief-source]').hidden = split.hidden || slope;
    get('[data-compared-layer]').textContent = 'Right: ' + option.textContent;
    const attribution = get('[data-attribution]');
    attribution.href = option.dataset.source || grid.source;
    attribution.textContent = option.dataset.credit || grid.credit + ' · ' +
      (slope ? 'Slope derived from elevation' : grid.detail);
    notice.textContent = 'Loading map…';
    overlay?.remove();
    reference?.remove();
    reference = null;
    // Only layers registered to the Hudson grid can share this map.
    if (!split.hidden) {
      reference = L.imageOverlay(grids.terrain.src, bounds, {alt: grids.terrain.alt});
      reference.on('error',event=>{
        if (reference !== event.target) return;
        singleLayer = select.value;
        comparison(false);
        layer();
        notice.textContent = 'Relief unavailable. Showing one layer.';
      });
      reference.addTo(map);
    }
    const next = L.imageOverlay(option.dataset.src || grid.src, bounds, {
      alt: grid.place + ': ' + option.textContent
    });
    overlay = next;
    next.on('load', () => { if (overlay === next && notice.textContent==='Loading map…') notice.textContent = ''; });
    next.on('error', () => {
      if (overlay !== next) return;
      if (reference) {
        singleLayer = 'terrain';
        comparison(false);
        layer();
        notice.textContent = 'Comparison unavailable. Showing shaded relief.';
      } else notice.textContent = 'Map unavailable. See source below.';
    });
    next.addTo(map);
    if (reference) adjust();
  }
  function region(key) {
    grid = grids[key];
    comparison(false);
    compare.hidden = key !== 'terrain';
    for (const button of areas) button.setAttribute('aria-pressed', String(button.dataset.area === key));
    for (const option of select.options) {
      option.hidden = option.disabled = (option.value === 'satellite') !== (key === 'satellite');
    }
    select.value = key;
    select.disabled = key === 'satellite';
    const study = get('[data-study]');
    const paper = opener.dataset.atlasArea === key && opener.closest('.paper[id]');
    study.textContent = paper ? 'Back to paper' : grid.label;
    study.href = '#' + (paper ? paper.id : grid.anchor);
    bounds = L.latLngBounds([[0,0], [grid.height, grid.width]]);
    map.setMaxBounds(bounds);
    reset();
    layer();
  }
  function start() {
    if (!dialog.open) return;
    if (!map) {
      // One grid unit is a source pixel, not a Web Mercator metre.
      map = L.map(stage, {crs:L.CRS.Simple, zoomSnap:0, zoomDelta:0.5, minZoom:-6, maxZoom:2,
        attributionControl:false, maxBoundsViscosity:1, zoomAnimation:false});
      map.on('moveend mouseout', measure).on('mousemove click', e => showPosition(e.latlng));
      map.on('move zoom resize',clip);
      slider.addEventListener('input',adjust);
      compare.addEventListener('click',()=>{
        if (grid !== grids.terrain) return;
        comparison(split.hidden);
        layer();
      });
      for (const button of areas) button.addEventListener('click', () => region(button.dataset.area));
      select.addEventListener('change', layer);
      window.addEventListener('resize', reset);
    }
    region(opener.dataset.atlasArea || document.querySelector('.estuary').dataset.view);
  }
  get('[data-dismiss]').addEventListener('click', () => dialog.close());
  get('[data-study]').addEventListener('click', () => dialog.close());
  get('[data-reset]').addEventListener('click', reset);
  function openMap(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = event.currentTarget;
    dialog.showModal();
    if (window.L) return start();
    if (loading) return;
    loading = document.createElement('script');
    loading.src = dialog.dataset.library;
    loading.onload = start;
    loading.onerror = () => {
      notice.textContent = 'Map unavailable. Close and reopen to retry.';
      loading.remove();
      loading = null;
    };
    document.head.append(loading);
  }
  for (const trigger of launchers) {
    trigger.hidden = false;
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls',dialog.id);
    trigger.addEventListener('click',openMap);
  }
})();
