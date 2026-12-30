/**
 * Subpath-safe background music (BGM) controller for `theme.m4a`.
 * Attempts gentle autoplay after first frame, seamlessly unlocks on first user gesture
 * if the browser blocks autoplay, and supports explicit mute/unmute with smooth fade-in.
 */
export function createAudioSystem(onStateChange) {
  const bgmUrl = new URL(`${import.meta.env.BASE_URL || './'}theme.m4a`, document.baseURI).href;
  const audio = new Audio(bgmUrl);
  audio.loop = true;
  audio.preload = 'auto';

  const TARGET_VOLUME = 0.42;
  let userMuted = false;
  let unlockAttached = false;
  let fadeTimer = null;

  function setSafeVolume(v) {
    try {
      audio.volume = Math.max(0, Math.min(1, v));
    } catch {
      // iOS Safari treats audio.volume as read-only
    }
  }

  function clearFade() {
    if (fadeTimer !== null) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function fadeIn() {
    clearFade();
    let v = 0.02;
    setSafeVolume(v);
    fadeTimer = setInterval(() => {
      v += 0.04;
      if (v >= TARGET_VOLUME || audio.paused) {
        setSafeVolume(TARGET_VOLUME);
        clearFade();
        return;
      }
      setSafeVolume(v);
    }, 90);
  }

  function emitState() {
    if (onStateChange) onStateChange(!audio.paused);
  }

  audio.addEventListener('play', emitState);
  audio.addEventListener('pause', emitState);

  function detachUnlockListeners() {
    if (!unlockAttached) return;
    unlockAttached = false;
    window.removeEventListener('pointerdown', handleUnlock, true);
    window.removeEventListener('touchstart', handleUnlock, true);
    window.removeEventListener('keydown', handleUnlock, true);
  }

  function handleUnlock(e) {
    if (userMuted) {
      detachUnlockListeners();
      return;
    }
    if (e.target && e.target.closest && e.target.closest('#hud-bgm-btn')) {
      return;
    }
    detachUnlockListeners();
    playWithFade();
  }

  function attachUnlockListeners() {
    if (unlockAttached || userMuted) return;
    unlockAttached = true;
    window.addEventListener('pointerdown', handleUnlock, true);
    window.addEventListener('touchstart', handleUnlock, true);
    window.addEventListener('keydown', handleUnlock, true);
  }

  function playWithFade() {
    setSafeVolume(0.02);
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        fadeIn();
      }).catch(() => {
        emitState();
        attachUnlockListeners();
      });
    } else {
      fadeIn();
    }
  }

  function tryAutoStart() {
    if (userMuted || !audio.paused) return;
    playWithFade();
  }

  function startFromGesture() {
    userMuted = false;
    detachUnlockListeners();
    if (audio.paused) {
      playWithFade();
    }
    return !audio.paused;
  }

  function setMuted(muted) {
    if (muted) {
      userMuted = true;
      detachUnlockListeners();
      clearFade();
      audio.pause();
      return false;
    }
    return startFromGesture();
  }

  function toggle() {
    if (!audio.paused) {
      return setMuted(true);
    }
    userMuted = false;
    detachUnlockListeners();
    playWithFade();
    return true;
  }

  return {
    tryAutoStart,
    startFromGesture,
    setMuted,
    toggle,
    isPlaying: () => !audio.paused
  };
}
