(() => {
  const menu = document.querySelector('.citation-export');
  if (menu) {
    document.addEventListener('click', event => {
      if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    menu.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
  }
  for (const button of document.querySelectorAll('.copy-bib')) {
    const row = button.parentElement;
    const entry = row.querySelector('.bib-entry').content.textContent.trim();
    const status = row.querySelector('.bib-status');
    let timeout;
    button.hidden = false;
    button.addEventListener('click', async () => {
      clearTimeout(timeout);
      try {
        await navigator.clipboard.writeText(entry);
        row.querySelector('textarea')?.remove();
        button.lastChild.textContent = ' Copied';
        status.textContent = 'BibTeX copied';
        timeout = setTimeout(() => {
          button.lastChild.textContent = ' BibTeX';
          status.textContent = '';
        }, 1800);
      } catch {
        const field = row.querySelector('textarea') || document.createElement('textarea');
        field.value = entry;
        field.readOnly = true;
        field.rows = 6;
        field.setAttribute('aria-label', 'BibTeX citation');
        row.append(field);
        field.select();
        status.textContent = 'Select and copy the BibTeX citation.';
      }
    });
  }
  const papers = document.querySelector('#publications'), viewer = papers?.querySelector('.figure-viewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;
  const stage = viewer.querySelector('.figure-canvas'), img = stage.querySelector('img');
  const zoom = viewer.querySelector('[data-zoom]'), close = viewer.querySelector('[data-close]');
  const caption = viewer.querySelector('[data-figure-caption]');
  caption.setAttribute('aria-live', 'polite');
  let opener, inspected, figureCaption;

  function size(actual, x = .5, y = .5) {
    stage.classList.toggle('actual', actual);
    zoom.setAttribute('aria-pressed', String(actual));
    zoom.title = actual ? 'Fit to window' : 'Show actual size';
    zoom.setAttribute('aria-label', zoom.title);
    // Measure after switching sizes so scrollbars are included; the browser clamps at the edges.
    stage.scrollTo(actual ? x * img.clientWidth - stage.clientWidth / 2 : 0,
                   actual ? y * img.clientHeight - stage.clientHeight / 2 : 0);
  }
  img.addEventListener('load', () => {
    if (!viewer.open || !img.complete || !img.naturalWidth) return;
    zoom.disabled = false;
    inspected?.removeAttribute('data-inspected');
    inspected = opener;
    inspected.setAttribute('data-inspected', '');
  });
  img.addEventListener('error', () => {
    if (!viewer.open || !img.complete || img.naturalWidth) return;
    zoom.disabled = true;
    stage.hidden = true;
    caption.textContent = ('The original image could not be loaded. ' + figureCaption).trim();
  });
  for (const link of papers.querySelectorAll('.paper-original')) {
    link.setAttribute('aria-haspopup','dialog');
    link.setAttribute('aria-controls',viewer.id);
  }
  papers.addEventListener('click',e => {
    const link = e.target.closest('.paper-original');
    if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const figure = link.closest('figure'), record = link.closest('article');
    const thumbnail = link.querySelector('img');
    e.preventDefault();
    opener = link;
    viewer.querySelector('#figure-heading').textContent = link.querySelector('strong')?.textContent || 'Publication figure';
    viewer.querySelector('[data-figure-venue]').textContent = record.querySelector('.journal').textContent;
    figureCaption = figure.querySelector('figcaption p')?.textContent || '';
    caption.textContent = figureCaption;
    viewer.querySelector('[data-figure-file]').href = link.href;
    stage.hidden = false;
    zoom.disabled = true;
    size(false);
    img.alt = thumbnail.alt;
    viewer.showModal();
    img.src = link.href;
  });
  img.addEventListener('click', e => {
    if (zoom.disabled) return;
    const box = img.getBoundingClientRect();
    size(!stage.classList.contains('actual'), (e.clientX - box.left) / box.width,
         (e.clientY - box.top) / box.height);
    stage.focus({preventScroll: true});
  });
  zoom.addEventListener('click', () => {
    size(!stage.classList.contains('actual'));
    stage.focus({preventScroll: true});
  });
  close.addEventListener('click',() => viewer.close());
  viewer.addEventListener('click',e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    img.removeAttribute('src');
    opener?.focus({preventScroll: true});
  });
})();
