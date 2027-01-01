/* Big Slick Games' once-per-tab studio arrival. No third-party requests or audio. */
(() => {
  'use strict';
  const root = document.documentElement;
  const pendingClass = 'bsg-intro-pending';
  const seenKey = 'bsg:studio-intro:v1';
  const videoURL = document.currentScript?.dataset.video || '/assets/bsg-intro/bsg-light-up.mp4';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const unmask = () => {
    root.classList.remove(pendingClass);
    delete root.dataset.bsgIntroStart;
  };

  // If the early gate wasn't established (or timed out), never surprise a visitor
  // with a late overlay after the underlying page appeared.
  if (!root.classList.contains(pendingClass) ||
      Date.now() - Number(root.dataset.bsgIntroStart || 0) > 1800 ||
      reduceMotion.matches ||
      document.visibilityState === 'hidden' ||
      typeof HTMLDialogElement === 'undefined' ||
      typeof HTMLDialogElement.prototype.showModal !== 'function' ||
      !document.body) {
    unmask();
    return;
  }
  try {
    if (sessionStorage.getItem(seenKey) === '1') {
      unmask();
      return;
    }
    // Store only this ephemeral preference, never any identity or analytics.
    sessionStorage.setItem(seenKey, '1');
  } catch (_) {
    unmask();
    return;
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'bsg-intro-overlay';
  dialog.setAttribute('aria-label', 'Big Slick Games studio introduction');
  dialog.dataset.phase = 'loading';
  const video = document.createElement('video');
  video.className = 'bsg-intro-video';
  video.defaultMuted = true;
  video.muted = true;
  video.volume = 0;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.setAttribute('muted', '');
  video.setAttribute('aria-hidden', 'true');
  video.setAttribute('tabindex', '-1');
  video.setAttribute('disablepictureinpicture', '');
  video.preload = 'none';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'bsg-intro-skip';
  skip.textContent = 'Skip intro';
  skip.autofocus = true;
  dialog.append(video, skip);
  document.body.prepend(dialog);

  let cleaned = false;
  let revealing = false;
  let endTimer;
  let stallTimer;
  let fadeTimer;
  let loadTimer;
  let maxTimer;
  const phase = value => { dialog.dataset.phase = value; };

  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    clearTimeout(endTimer);
    clearTimeout(stallTimer);
    clearTimeout(fadeTimer);
    clearTimeout(loadTimer);
    clearTimeout(maxTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', cleanup);
    if (reduceMotion.removeEventListener) {
      reduceMotion.removeEventListener('change', onMotion);
    } else if (reduceMotion.removeListener) {
      reduceMotion.removeListener(onMotion);
    }
    unmask();
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (dialog.open) dialog.close();
    dialog.remove();
  }

  function reveal(fast = false) {
    if (cleaned || revealing) return;
    revealing = true;
    clearTimeout(endTimer);
    clearTimeout(stallTimer);
    clearTimeout(loadTimer);
    clearTimeout(maxTimer);
    if (reduceMotion.matches) {
      cleanup();
      return;
    }
    phase('reveal');
    if (fast) dialog.classList.add('bsg-intro-fast');
    dialog.classList.add('bsg-intro-revealing');
    fadeTimer = setTimeout(cleanup, fast ? 180 : 800);
  }

  function onMotion(event) {
    if (event.matches) cleanup();
  }

  function onVisibility() {
    if (document.visibilityState === 'hidden') cleanup();
  }

  function failOpen() {
    if (!cleaned) reveal(true);
  }

  skip.addEventListener('click', () => reveal(true));
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    reveal(true);
  });
  dialog.addEventListener('close', cleanup);
  video.addEventListener('error', failOpen);
  video.addEventListener('playing', () => {
    if (revealing || cleaned) return;
    clearTimeout(loadTimer);
    clearTimeout(stallTimer);
    phase('playing');
  });
  video.addEventListener('waiting', () => {
    if (revealing || cleaned || dialog.dataset.phase === 'black') return;
    clearTimeout(stallTimer);
    stallTimer = setTimeout(failOpen, 1700);
  });
  video.addEventListener('ended', () => {
    if (revealing || cleaned) return;
    clearTimeout(stallTimer);
    phase('black');
    video.style.visibility = 'hidden';
    // Original 6.95 seconds ends with black. Hold that black for one second.
    endTimer = setTimeout(() => reveal(false), 1000);
  });
  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', onMotion);
  } else if (reduceMotion.addListener) {
    reduceMotion.addListener(onMotion);
  }
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', cleanup, { once: true });

  // If the module stylesheet is blocked, fail open rather than show an unstyled dialog.
  if (getComputedStyle(dialog).getPropertyValue("--bsg-intro-ready").trim() !== "1") {
    cleanup();
    return;
  }
  try {
    dialog.showModal(); // Native modal isolates focus without changing site state.
    skip.focus({ preventScroll: true });
  } catch (_) {
    cleanup();
    return;
  }
  unmask();
  loadTimer = setTimeout(failOpen, 1900);
  maxTimer = setTimeout(failOpen, 10500);
  try {
    video.src = videoURL;
    const playback = video.play();
    if (playback && typeof playback.catch === 'function') playback.catch(failOpen);
  } catch (_) {
    failOpen();
  }
})();