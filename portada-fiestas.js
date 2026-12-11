(() => {
  const root = document.querySelector('.fiestas-hero');
  const original = document.querySelector('#portada-original');
  if (!root || !original) return;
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
  let i = 0, timer, paused = reduced.matches, hovering = false, inView = true, touch, blockedUntil = 0, transition = [];
  const mark = () => {
    const slide = slides[i];
    root.dataset.theme = slide.querySelector('.hero-cta').dataset.heroKey;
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
    if (slides.length < 2 || paused || hovering || document.hidden || !inView || root.querySelector(':focus-visible')) return;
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
    if (event.target.closest('.hero-cta') && Date.now() < blockedUntil) event.preventDefault();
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
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }, {threshold:.1}).observe(root);
  }
  schedule();
})();
