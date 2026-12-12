/* Show supplied brand assets only after they load. */
for (const image of document.querySelectorAll('.brand-image,.naranja-image')) { const show=()=>{image.hidden=false;if(image.classList.contains('brand-image'))image.nextElementSibling.hidden=true;};image.addEventListener('load',show);if(image.complete&&image.naturalWidth>0)show();}

/* Each catalog opens its own accessible product gallery. */
(() => {
  const groups = [...document.querySelectorAll('.product-grid,.basket-grid,.menu-dishes')];
  if (!groups.length) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'product-dialog';
  dialog.setAttribute('aria-labelledby', 'detail-title');
  dialog.innerHTML = `<div class="detail-layout">
    <div class="detail-visual"></div>
    <div class="detail-content">
      <button type="button" class="detail-close" aria-label="Cerrar detalle del producto" autofocus>×</button>
      <p class="eyebrow detail-category"></p>
      <h2 id="detail-title"></h2>
      <p class="detail-presentation"></p>
      <div class="detail-price"></div>
      <p class="detail-unit"></p>
      <div class="detail-description"></div>
      <p class="detail-status" role="status" aria-live="polite" aria-atomic="true"></p>
      <div class="detail-navigation">
        <button type="button" class="detail-prev"><span aria-hidden="true">‹</span> Anterior</button>
        <button type="button" class="detail-next">Siguiente <span aria-hidden="true">›</span></button>
      </div>
    </div>
  </div>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  let cards = [], index = 0, opener;
  const render = () => {
    const card = cards[index];
    const section = card.closest('section');
    const isDish = card.classList.contains('menu-dish');
    const title = card.querySelector('h3')?.textContent || card.querySelector('.menu-dish-open').dataset.dishName;
    dialog.classList.toggle('dish-dialog', isDish);
    find('#detail-title').textContent = title;
    find('.detail-category').textContent = section.querySelector('h2').textContent;
    const dishContent = card.querySelector('.menu-dish-content')?.content;
    const dishPhotos = dishContent?.querySelectorAll('.menu-dish-gallery img');
    const photo = card.querySelector('.product-photo img');
    const visual = find('.detail-visual');
    visual.replaceChildren();
    if (isDish) {
      if (dishPhotos.length) {
        const gallery = document.createElement('div');
        gallery.className = 'dish-detail-photos';
        for (const photo of dishPhotos) {
          const image = photo.cloneNode(true);
          image.loading = 'eager';
          if (!image.alt) image.alt = title;
          gallery.append(image);
        }
        visual.append(gallery);
      } else {
        const pending = document.createElement('p');
        pending.className = 'dish-photo-pending';
        pending.textContent = 'Próximamente, fotos de este plato.';
        visual.append(pending);
      }
    } else if (photo) {
      const image = photo.cloneNode(true);
      image.loading = 'eager';
      visual.append(image);
    } else {
      const illustration = card.querySelector('.basket-illustration');
      if (illustration) visual.append(illustration.cloneNode(true));
    }
    find('.detail-presentation').textContent = isDish ? 'Menú navideño · Rotisería Parada Canga' : (card.querySelector('.product-presentation')?.textContent || 'Canasta de 7 productos');
    const price = card.querySelector('.product-price:not([hidden])');
    find('.detail-price').replaceChildren(...(price ? [price.cloneNode(true)] : []));
    find('.detail-price').hidden = !price;
    find('.detail-unit').textContent = card.querySelector('.product-unit')?.textContent || '';
    find('.detail-unit').hidden = isDish;
    const description = find('.detail-description');
    description.replaceChildren();
    const reference = card.querySelector('.offer-photo-ref');
    if (reference) description.append(reference.cloneNode(true));
    if (isDish) {
      const recipe = dishContent.querySelector('.menu-dish-recipe');
      if (recipe?.textContent.trim()) {
        const heading = document.createElement('h3');
        heading.textContent = 'Ingredientes';
        description.append(heading, recipe.cloneNode(true));
      }
      const orders = document.createElement('p');
      orders.textContent = 'Tomamos pedidos hasta el 22 de diciembre. Consultá precios y disponibilidad en tu sucursal.';
      const orderLink = document.createElement('a');
      orderLink.className = 'button button-gold dish-order-link';
      orderLink.href = '#pedido-rotiseria';
      orderLink.textContent = 'Consultar y pedir por WhatsApp';
      orderLink.addEventListener('click', () => {
        dialog.close();
        document.querySelector('#pedido-rotiseria').open = true;
      });
      description.append(orders, orderLink);
    }
    const list = card.querySelector('.basket-content ul');
    if (list) {
      const heading = document.createElement('p');
      heading.textContent = 'Esta canasta incluye:';
      const contents = list.cloneNode(true);
      contents.hidden = false;
      description.append(heading, contents);
    }
    const note = section.querySelector('.catalog-note');
    if (note) {
      const paragraph = document.createElement('p');
      paragraph.className = 'note';
      paragraph.textContent = note.textContent;
      description.append(paragraph);
    }
    find('.detail-status').textContent = (index + 1) + ' de ' + cards.length + ' · ' + title;
    find('.detail-navigation').hidden = cards.length < 2;
  };
  const move = step => { index = (index + step + cards.length) % cards.length; render(); };
  for (const group of groups) {
    for (const card of group.querySelectorAll('.product-card,.basket-card,.menu-dish')) {
      const trigger = card.querySelector('.menu-dish-open') || document.createElement('button');
      trigger.type = 'button';
      const isDish = card.classList.contains('menu-dish');
      if (!isDish) trigger.className = 'product-open';
      trigger.setAttribute('aria-label', 'Ver detalle de ' + (card.querySelector('h3')?.textContent || trigger.dataset.dishName));
      trigger.setAttribute('aria-haspopup', 'dialog');
      if (!isDish) trigger.innerHTML = '<span>Ver detalles <span aria-hidden="true">↗</span></span>';
      if (!isDish) card.append(trigger);
      trigger.addEventListener('click', () => {
        cards = [...group.querySelectorAll('.product-card,.basket-card,.menu-dish')];
        index = cards.indexOf(card);
        opener = trigger;
        render();
        dialog.showModal();
        document.body.classList.add('detail-open');
      });
    }
  }
  find('.detail-close').addEventListener('click', () => dialog.close());
  find('.detail-prev').addEventListener('click', () => move(-1));
  find('.detail-next').addEventListener('click', () => move(1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('detail-open');
    opener?.focus({ preventScroll: true });
  });
})();

/* Accessible navigation disclosure on small screens. */
(() => {
 const header = document.querySelector('.header');
 const toggle = header?.querySelector('.nav-toggle');
 const nav = document.querySelector('#primary-navigation');
 if (!header || !toggle || !nav) return;
 const smallScreen = matchMedia('(max-width:850px)');
 const setOpen = open => {
   header.classList.toggle('menu-open', open);
   toggle.setAttribute('aria-expanded', String(open));
   toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
 };
 toggle.hidden = false;
 header.classList.add('nav-ready');
 toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
 nav.addEventListener('click', event => {
   if (event.target.closest('a')) setOpen(false);
 });
 header.addEventListener('keydown', event => {
   if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
     setOpen(false);
     toggle.focus();
   }
 });
 document.addEventListener('click', event => {
   if (smallScreen.matches && !header.contains(event.target)) setOpen(false);
 });
 smallScreen.addEventListener('change', () => setOpen(false));
})();

/* Keep the photo menu compact, with complete rows at each breakpoint. */
(() => {
 const list = document.querySelector('#christmas-dishes');
 const controls = document.querySelector('.menu-pagination');
 if (!list || !controls) return;
 const items = [...list.children];
 const button = controls.querySelector('.menu-more');
 const count = controls.querySelector('.menu-count');
 const mobile = matchMedia('(max-width:850px)');
 const batchSize = () => mobile.matches ? 6 : 9;
 let visible = batchSize();
 const render = () => {
   items.forEach((item, index) => {
     item.hidden = index >= visible;
     if (item.hidden) item.querySelector('details')?.removeAttribute('open');
   });
   controls.hidden = mobile.matches ? visible >= items.length : items.length <= batchSize();
   list.classList.add('is-paged');
   button.textContent = mobile.matches ? 'Ver más' : visible >= items.length ? 'Ver menos platos' : 'Ver más platos';
   button.setAttribute('aria-expanded', String(visible > batchSize()));
   count.textContent = 'Mostrando ' + Math.min(visible, items.length) + ' de ' + items.length + ' platos';
 };
 button.addEventListener('click', event => {
   const firstNew = items[visible];
   const collapsing = !mobile.matches && visible >= items.length;
   visible = collapsing ? batchSize() : Math.min(visible + batchSize(), items.length);
   render();
   if (mobile.matches && (event.detail === 0 || controls.hidden)) firstNew?.querySelector('.menu-dish-open')?.focus({preventScroll:true});
   if (collapsing) list.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 });
 mobile.addEventListener('change', () => { visible = batchSize(); render(); });
 render();
})();


(() => {
  const grids = Array.from(document.querySelectorAll('.basket-flyers, .payment-flyers, #sorteo'));
  if (!grids.length || typeof HTMLDialogElement === 'undefined' ||
      typeof HTMLDialogElement.prototype.showModal !== 'function') return;

  const dialog = document.createElement('dialog');
  dialog.className = 'poster-dialog';
  dialog.setAttribute('aria-labelledby', 'poster-dialog-title');
  dialog.innerHTML = `<div class="poster-viewer">
    <header class="poster-toolbar"><h2 id="poster-dialog-title"></h2>
      <button type="button" class="poster-close" aria-label="Cerrar galería">×</button>
    </header>
    <div class="poster-stage"><img class="poster-expanded" alt="" draggable="false"></div>
    <div class="poster-terms" hidden></div>
    <div class="poster-controls">
      <button type="button" class="poster-prev" aria-label="Imagen anterior">‹</button>
      <span class="poster-count" aria-live="polite" aria-atomic="true"></span>
      <button type="button" class="poster-next" aria-label="Imagen siguiente">›</button>
    </div>
  </div>`;
  document.body.append(dialog);
  const get = cls => dialog.querySelector('.poster-' + cls);
  const stage = get('stage'), expanded = get('expanded'), close = get('close');
  const count = get('count');
  let slides = [], current = 0, opener = null, touch = null;

  function show(offset = 0) {
    if (!slides.length) return;
    current = (current + offset + slides.length) % slides.length;
    const link = slides[current], thumb = link.querySelector('img');
    expanded.alt = thumb.alt;
    expanded.src = link.href;
    const terms = link.closest('section').querySelector('.poster-terms-template');
    const content = get('terms');
    content.replaceChildren(...(terms ? [terms.content.cloneNode(true)] : []));
    content.hidden = !terms;
    dialog.querySelector('.poster-controls').hidden = slides.length < 2;
    dialog.scrollTop = 0;
    count.innerHTML = '';
    count.append(document.createTextNode((current + 1) + ' de ' + slides.length));
    const description = document.createElement('span');
    description.className = 'poster-sr';
    description.textContent = '. ' + thumb.alt;
    count.append(description);
  }

  for (const grid of grids) {
    const links = Array.from(grid.children).filter(a => a.matches('a[href]') && a.querySelector('img'));
    if (!links.length) continue;
    const sectionTitle = grid.closest('section').querySelector('h2');
    links.forEach((link, index) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
            event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        slides = links; current = index; opener = link; touch = null;
        dialog.querySelector('h2').textContent = sectionTitle?.textContent || grid.getAttribute('aria-label');
        show();
        dialog.showModal();
        document.body.classList.add('poster-open');
        close.focus({preventScroll: true});
      });
    });
  }
  get('prev').addEventListener('click', () => show(-1));
  get('next').addEventListener('click', () => show(1));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(event.key === 'ArrowLeft' ? -1 : 1);
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('poster-open');
    expanded.removeAttribute('src');
    touch = null;
    if (opener) opener.focus({preventScroll: true});
    opener = null;
  });
  stage.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  stage.addEventListener('touchmove', event => {
    if (event.touches.length !== 1) touch = null;
  }, {passive: true});
  stage.addEventListener('touchcancel', () => { touch = null; }, {passive: true});
  stage.addEventListener('touchend', event => {
    const start = touch; touch = null;
    if (!start || event.touches.length) return;
    const end = Array.from(event.changedTouches).find(t => t.identifier === start.identifier);
    if (!end) return;
    const dx = end.clientX - start.clientX, dy = end.clientY - start.clientY;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.3) show(dx < 0 ? 1 : -1);
  }, {passive: true});
})();

