(() => {
  const root = document.querySelector('.fiestas-hero');
  const original = document.querySelector('#portada-original');
  const dialog = document.querySelector('#detalle-portada');
  if (!root || !original || typeof dialog?.showModal !== 'function') return;
  const stage = root.querySelector('.hero-stage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const all = [...stage.querySelectorAll('.hero-slide')];
  const inSeason = slide => {
    const bounds = document.getElementById(slide.dataset.season)?.dataset;
    const now = Date.now();
    return bounds && now >= Date.parse(bounds.offerStart) && now < Date.parse(bounds.offerEnd);
  };
  const slides = all.filter(inSeason);
  if (!slides.length) return;
  const dots = [...root.querySelectorAll('.hero-dots button')];
  const arrows = [...root.querySelectorAll('.hero-arrow')];
  const play = root.querySelector('.hero-play');
  const playLabel = play.querySelector('[data-hero-play-label]');
  const announcement = root.querySelector('[data-hero-status]');
  const close = dialog.querySelector('.hero-close');
  const detailLink = dialog.querySelector('.hero-detail-link');
  let i = 0, timer, paused = reduced.matches, hovering = false, touch, blockedUntil = 0, opener, transition = [];
  const mark = () => {
    const slide = slides[i];
    root.dataset.theme = slide.querySelector('.hero-cta').dataset.heroOpen;
    for (const dot of dots) dot.setAttribute('aria-current', String(dot.getAttribute('aria-controls') === slide.id));
  };
  const setPaused = () => {
    play.classList.toggle('is-paused', paused);
    playLabel.textContent = paused ? 'Reanudar' : 'Pausar';
    play.setAttribute('aria-label', paused ? 'Reanudar el avance automático' : 'Pausar el avance automático');
  };
  const clear = () => {
    for (const animation of transition) animation.cancel();
    transition = [];
    for (const slide of all) {
      slide.classList.remove('is-outgoing');
      slide.hidden = slide !== slides[i];
      slide.inert = slide.hidden;
    }
  };
  function schedule() {
    clearTimeout(timer);
    if (slides.length < 2 || paused || hovering || document.hidden || dialog.open || root.querySelector(':focus-visible')) return;
    timer = setTimeout(() => show(i + 1, 1), 6500);
  }
  function show(n, direction, announce = false) {
    const next = (n + slides.length) % slides.length;
    if (next !== i) {
      clear();
      const previous = slides[i];
      i = next;
      const incoming = slides[i];
      incoming.hidden = false;
      incoming.inert = false;
      previous.inert = true;
      mark();
      if (!reduced.matches && typeof incoming.animate === 'function') {
        previous.classList.add('is-outgoing');
        const options = {duration:370,easing:'cubic-bezier(.22,.64,.35,1)'};
        transition = [
          previous.animate([{transform:'translateX(0)'},{transform:`translateX(${-direction * 100}%)`}],options),
          incoming.animate([{transform:`translateX(${direction * 100}%)`},{transform:'translateX(0)'}],options),
        ];
        const end = transition[1];
        end.onfinish = () => { if (transition.includes(end)) clear(); };
      } else clear();
      if (announce) announcement.textContent = `${incoming.dataset.label}. Placa ${i + 1} de ${slides.length}.`;
    }
    schedule();
  }
  function offerRows(type, list) {
    const group = document.getElementById(type === 'pan' ? 'rubro-2' : 'rubro-3');
    const cards = [...(group?.querySelectorAll('.product-card') ?? [])];
    const names = type === 'pan' ? ['Pan de salvado','Mini Cremona','Pan de aceite'] : ['Cordero','Lechón'];
    for (const name of names) {
      const card = cards.find(c => c.querySelector('h3')?.textContent.trim() === name);
      const price = card?.querySelector('.product-price:not([hidden]) .amount')?.textContent.trim();
      if (!card || !price) continue;
      const photo = card.querySelector('.product-photo img');
      const row = document.createElement('div');
      row.className = 'hero-detail-row';
      const img = document.createElement('img');
      img.src = photo?.getAttribute('src') ?? '';
      img.alt = '';
      img.decoding = 'async';
      const description = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = name;
      const units = document.createElement('small');
      units.textContent = card.querySelector('.product-presentation')?.textContent.trim() ?? '';
      description.append(title, units);
      const amount = document.createElement('strong');
      amount.className = 'hero-detail-price';
      amount.textContent = '$' + price;
      row.append(img, description, amount);
      list.append(row);
    }
  }
  function openDetail(type, control) {
    opener = control;
    const list = dialog.querySelector('.hero-detail-list');
    const isDraw = type === 'sorteo';
    const sectionTitle = type === 'pan' ? 'Panadería' : type === 'carne' ? 'Carnicería' : 'Sorteo';
    dialog.querySelector('.hero-detail-tag').textContent = sectionTitle;
    dialog.querySelector('#hero-detail-title').textContent = slides[i].dataset.label;
    dialog.querySelector('.hero-detail-note').textContent = type === 'pan' ? 'Ofertas del 11 al 31 de diciembre' : type === 'carne' ? 'Cordero y lechón para tu mesa.' : 'Participá en todas nuestras sucursales y puntos de venta.';
    dialog.querySelector('.hero-detail-foot').hidden = isDraw;
    list.replaceChildren();
    if (isDraw) {
      const source = document.querySelector('#sorteo img');
      if (source) {
        const poster = source.cloneNode(false);
        poster.removeAttribute('style');
        poster.loading = 'eager';
        poster.className = 'hero-detail-poster';
        list.append(poster);
      }
      const rules = document.createElement('ul');
      rules.className = 'hero-detail-rules';
      for (const rule of ['Dejá tus datos en el ticket de compra y depositalo en la urna.', 'Participás sin mínimo de compra.', 'La fecha se anuncia en nuestras redes.']) {
        const li = document.createElement('li');
        li.textContent = rule;
        rules.append(li);
      }
      list.append(rules);
    } else offerRows(type, list);
    const groupId = type === 'pan' ? 'rubro-2' : 'rubro-3';
    detailLink.href = isDraw ? '#sorteo' : '#' + groupId;
    detailLink.dataset.heroGroup = isDraw ? '' : groupId;
    detailLink.textContent = isDraw ? 'Ver el afiche del sorteo ›' : `Ver todas las ofertas de ${sectionTitle} ›`;
    clearTimeout(timer);
    dialog.showModal();
  }
  for (const dot of dots) {
    const target = slides.findIndex(slide => slide.id === dot.getAttribute('aria-controls'));
    dot.hidden = target < 0 || slides.length < 2;
    if (target >= 0) dot.addEventListener('click', () => show(target, target < i ? -1 : 1, true));
  }
  for (const arrow of arrows) arrow.hidden = slides.length < 2;
  play.hidden = slides.length < 2;
  arrows[0].addEventListener('click', () => show(i - 1, -1, true));
  arrows[1].addEventListener('click', () => show(i + 1, 1, true));
  play.addEventListener('click', () => { paused = !paused; setPaused(); schedule(); });
  stage.addEventListener('click', event => {
    const link = event.target.closest('.hero-cta');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (Date.now() >= blockedUntil) openDetail(link.dataset.heroOpen, link);
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (opener && !dialog.dataset.followedLink) opener.focus({preventScroll:true});
    delete dialog.dataset.followedLink;
    schedule();
  });
  detailLink.addEventListener('click', () => {
    const id = detailLink.dataset.heroGroup;
    if (id) {
      const filter = document.querySelector(`.offer-nav button[aria-controls="${id}"]`);
      if (filter && filter.getAttribute('aria-pressed') !== 'true') filter.click();
    }
    dialog.dataset.followedLink = 'true';
    dialog.close();
  });
  root.addEventListener('keydown', event => {
    if (slides.length < 2 || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const d = event.key === 'ArrowLeft' ? -1 : 1;
    const onSlide = Boolean(event.target.closest('.hero-slide'));
    show(i + d, d, true);
    if (onSlide) slides[i].querySelector('.hero-cta').focus({preventScroll:true});
  });
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
  root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hovering = false; schedule(); } });
  root.addEventListener('focusin', schedule);
  root.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', e => { if (e.matches) { paused = true; setPaused(); } schedule(); });
  stage.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { touch = null; return; }
    touch = {x:e.touches[0].clientX,y:e.touches[0].clientY};
    clearTimeout(timer);
  }, {passive:true});
  stage.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (slides.length > 1 && Math.abs(dx) >= 42 && Math.abs(dx) > 1.25 * Math.abs(dy)) {
      blockedUntil = Date.now() + 450;
      const direction = dx < 0 ? 1 : -1;
      show(i + direction, direction, true);
    } else schedule();
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { touch = null; schedule(); }, {passive:true});
  clear();
  mark();
  setPaused();
  root.hidden = false;
  original.hidden = true;
  schedule();
})();
