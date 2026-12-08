const menuButton = document.querySelector('.menu-toggle');
const siteNav = document.getElementById('site-nav');
function closeMenu() { menuButton.setAttribute('aria-expanded', 'false'); }
menuButton.hidden = false;
menuButton.addEventListener('click', () => {
  menuButton.setAttribute('aria-expanded', String(menuButton.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('click', event => {
  if (event.target.closest('#site-nav a') || !event.target.closest('.site-header')) closeMenu();
});
document.querySelector('.site-header').addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});
window.matchMedia('(max-width: 620px)').addEventListener('change', closeMenu);

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-start]');
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const player = link.closest('[data-movie]').querySelector('video');
  event.preventDefault();
  player.currentTime = Number(link.dataset.start);
  player.play().catch(() => player.focus());
});

function setPractice(practice, choice = 'reset') {
  const pending = choice === 'reset';
  practice.querySelector('[data-count]').textContent = choice === 'accept' ? '21문항' : '20문항';
  const messages = {
    reset: '학생의 선택을 기다립니다.',
    accept: '531번을 세션에 추가했습니다.',
    skip: '추천을 건너뛰고 원래 시험을 이어갑니다.'
  };
  practice.querySelector('[data-status]').textContent = messages[choice];
  practice.querySelector('.practice-actions').hidden = false;
  for (const button of practice.querySelectorAll('[data-choice]')) {
    button.hidden = button.dataset.choice === 'reset' ? pending : !pending;
  }
}

document.querySelectorAll('[data-practice]').forEach(practice => setPractice(practice));
function pauseVideos(container, playing = null) {
  container.querySelectorAll('video').forEach(video => {
    if (video !== playing && !video.paused) video.pause();
  });
}
document.querySelector('main').addEventListener('play', event => {
  if (event.target.matches('video')) pauseVideos(event.currentTarget, event.target);
}, true);
document.querySelectorAll('main .record').forEach(record => {
  record.addEventListener('toggle', () => {
    if (!record.open) pauseVideos(record);
  });
});
document.addEventListener('click', event => {
  const button = event.target.closest('[data-choice]');
  if (!button || button.hidden) return;
  const practice = button.closest('[data-practice]');
  setPractice(practice, button.dataset.choice);
  practice.querySelector('button:not([hidden])').focus({ preventScroll: true });
});

function showRecord(id, focus = false) {
  const destination = document.getElementById(id);
  if (!destination) return;
  const record = destination.querySelector(':scope > details.record');
  if (record) record.open = true;
  destination.scrollIntoView({ block: 'start' });
  if (!focus) return;
  const focusTarget = record?.querySelector('summary') ?? destination.querySelector('h1, h2') ?? destination;
  if (!focusTarget.matches('summary')) focusTarget.tabIndex = -1;
  focusTarget.focus({ preventScroll: true });
}

function installPresentation() {
  const deck = document.getElementById('deck');
  if (typeof deck.showModal !== 'function') return;

  const slides = Array.from(document.querySelectorAll('main [data-slide]'));
  const keys = slides.map(slide => slide.dataset.slide);
  // Bookmarks from the original six-slide presentation still open their subjects.
  const formerOrder = ['intro', 'survey', 'coach', 'tomato', 'vqa', 'experience'];
  const stage = document.getElementById('deck-stage');
  const sheet = document.getElementById('deck-sheet');
  const menu = document.getElementById('slide-menu');
  const previous = document.getElementById('deck-prev');
  const next = document.getElementById('deck-next');
  const counter = document.getElementById('deck-count');
  const readProject = document.getElementById('read-project');
  let current = -1;
  let opener = null;
  let group;
  for (const slide of slides) {
    if (group?.label !== slide.dataset.chapter) {
      group = document.createElement('optgroup');
      group.label = slide.dataset.chapter;
      menu.append(group);
    }
    group.append(new Option(slide.dataset.menu, slide.dataset.slide));
  }

  function slideIndex(hash) {
    if (hash === '#slides' || hash === '#slides/') return 0;
    if (!hash.startsWith('#slides/')) return -1;
    const key = hash.slice(8);
    const index = keys.indexOf(formerOrder[Number(key) - 1] ?? key);
    return Math.max(0, index);
  }

  function recordId(slide) {
    return slide.closest('article[id], section[id]')?.id ?? 'top';
  }

  function settle() {
    const page = sheet.firstElementChild;
    const title = page?.matches('.study') ? page.querySelector(':scope > h3') : null;
    if (!title) return;
    title.style.paddingBottom = '';
    const box = getComputedStyle(sheet);
    const room = stage.clientHeight - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom) - page.offsetHeight;
    if (room > 1) title.style.paddingBottom = Math.floor(room / 2) + 'px';
  }

  function render(index) {
    if (index === current && deck.open) return;
    const opening = !deck.open;
    pauseVideos(opening ? document.querySelector('main') : sheet);
    const source = slides[index];
    const page = source.cloneNode(true);
    page.removeAttribute('id');
    page.hidden = false;
    page.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
    page.querySelectorAll('[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
    page.querySelectorAll('video').forEach(video => { video.preload = 'metadata'; });
    page.querySelectorAll('[data-practice]').forEach(practice => setPractice(practice));
    sheet.replaceChildren(page);
    current = index;
    menu.value = keys[index];
    readProject.hash = recordId(source);
    previous.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    counter.textContent = (index + 1) + ' / ' + slides.length;
    stage.setAttribute('aria-label', source.dataset.chapter + ' · ' + source.dataset.menu);
    if (opening) deck.showModal();
    stage.scrollTop = 0;
    if (opening) stage.focus({ preventScroll: true });
    page.querySelectorAll('img').forEach(img => img.addEventListener('load', settle, { once: true }));
    settle();
  }

  window.addEventListener('resize', settle);
  sheet.addEventListener('click', () => requestAnimationFrame(settle));

  function turnTo(index) {
    if (index < 0 || index >= slides.length || index === current) return;
    history.replaceState(history.state, '', '#slides/' + keys[index]);
    render(index);
  }

  function hideDeck() {
    if (!deck.open) return;
    pauseVideos(sheet);
    deck.close();
    sheet.replaceChildren();
    current = -1;
  }

  function readAt(id) {
    hideDeck();
    opener = null;
    history.replaceState(null, '', '#' + id);
    showRecord(id, true);
  }

  function finish() {
    if (history.state?.portfolioPresentation) history.back();
    else readAt(recordId(slides[current]));
  }

  function syncLocation() {
    if (location.hash === '#study-market' || location.hash === '#slides/market') {
      readAt('projects');
      return;
    }
    const index = slideIndex(location.hash);
    if (index >= 0) {
      render(index);
      return;
    }
    const wasOpen = deck.open;
    hideDeck();
    if (wasOpen && opener?.isConnected) {
      (opener.getClientRects().length ? opener : menuButton).focus({ preventScroll: true });
    } else if (location.hash.startsWith('#study-')) {
      showRecord(location.hash.slice(1));
    }
    opener = null;
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const index = slideIndex(link.hash);
    if (index >= 0) {
      event.preventDefault();
      if (deck.open) {
        turnTo(index);
      } else {
        opener = link;
        history.pushState({ portfolioPresentation: true }, '', '#slides/' + keys[index]);
        render(index);
      }
    } else if (deck.contains(link) && deck.open) {
      event.preventDefault();
      readAt(link.hash.slice(1));
    } else if (link.hash.startsWith('#study-')) {
      const record = document.getElementById(link.hash.slice(1))?.querySelector('details');
      if (record) record.open = true;
    }
  });

  menu.addEventListener('change', () => turnTo(keys.indexOf(menu.value)));
  previous.addEventListener('click', () => turnTo(current - 1));
  next.addEventListener('click', () => turnTo(current + 1));
  document.getElementById('close-deck').addEventListener('click', finish);
  deck.addEventListener('cancel', event => {
    event.preventDefault();
    finish();
  });
  deck.addEventListener('keydown', event => {
    if (event.target.closest('select, input, textarea, video') || event.ctrlKey || event.metaKey || event.altKey) return;
    const targets = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 };
    if (!(event.key in targets)) return;
    event.preventDefault();
    turnTo(targets[event.key]);
  });
  let touchStart = null;
  stage.addEventListener('touchstart', event => {
    const touch = event.touches.length === 1 && !event.target.closest('a, button, select, video') ? event.touches[0] : null;
    touchStart = touch ? [touch.clientX, touch.clientY] : null;
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touchStart || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart[0];
    const dy = touch.clientY - touchStart[1];
    touchStart = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 1.5 * Math.abs(dy)) turnTo(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  window.addEventListener('popstate', syncLocation);
  window.addEventListener('hashchange', syncLocation);
  document.documentElement.classList.add('has-deck');
  syncLocation();
}

installPresentation();

let closedBeforePrint = [];
window.addEventListener('beforeprint', () => {
  if (closedBeforePrint.length) return;
  closedBeforePrint = Array.from(document.querySelectorAll('.record:not([open])'));
  closedBeforePrint.forEach(record => { record.open = true; });
});
window.addEventListener('afterprint', () => {
  closedBeforePrint.forEach(record => { record.open = false; });
  closedBeforePrint = [];
});
