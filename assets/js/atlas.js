(() => {
  const dialog = document.querySelector('#research-atlas');
  const open = document.querySelector('.atlas-open');
  if (!open || !dialog?.showModal) return;
  const get = selector => dialog.querySelector(selector);
  const stage = get('.atlas-map'), select = get('select'), notice = get('.atlas-notice');
  const areas = dialog.querySelectorAll('[data-area]');
  const grids = {
    terrain: JSON.parse(document.querySelector('.estuary picture img').dataset.grid),
    satellite: JSON.parse(document.querySelector('.satellite-image').dataset.grid)
  };
  let map, grid, bounds, overlay, loading;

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
    map.invalidateSize({pan:false});
    map.setMinZoom(-6);
    const fit = map.getBoundsZoom(bounds);
    map.setMinZoom(fit);
    // Start narrow screens closer in, retaining the full extent on zoom-out.
    map.setView(bounds.getCenter(), Math.min(fit + 1, map.getBoundsZoom(bounds, true)), {animate:false});
    measure();
  }
  function layer() {
    const option = select.selectedOptions[0];
    const slope = select.value === 'slope';
    get('.atlas-key').hidden = !slope;
    const attribution = get('[data-attribution]');
    attribution.href = option.dataset.source || grid.source;
    attribution.textContent = option.dataset.credit || grid.credit + ' · ' +
      (slope ? 'Slope derived from elevation' : grid.detail);
    notice.textContent = 'Loading map…';
    overlay?.remove();
    const next = L.imageOverlay(option.dataset.src || grid.src, bounds, {
      alt: grid.place + ': ' + option.textContent
    });
    overlay = next;
    next.on('load', () => { if (overlay === next) notice.textContent = ''; });
    next.on('error', () => { if (overlay === next) notice.textContent = 'Map unavailable. See source below.'; });
    next.addTo(map);
  }
  function region(key) {
    grid = grids[key];
    for (const button of areas) button.setAttribute('aria-pressed', String(button.dataset.area === key));
    for (const option of select.options) {
      option.hidden = option.disabled = (option.value === 'satellite') !== (key === 'satellite');
    }
    select.value = key;
    select.disabled = key === 'satellite';
    const study = get('[data-study]');
    study.textContent = grid.label;
    study.href = '#' + grid.anchor;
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
      for (const button of areas) button.addEventListener('click', () => region(button.dataset.area));
      select.addEventListener('change', layer);
      window.addEventListener('resize', reset);
    }
    region(document.querySelector('.estuary').dataset.view);
  }
  get('[data-dismiss]').addEventListener('click', () => dialog.close());
  get('[data-study]').addEventListener('click', () => dialog.close());
  get('[data-reset]').addEventListener('click', reset);
  open.hidden = false;
  open.addEventListener('click', () => {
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
  });
})();
