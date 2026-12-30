import './style.css';
import * as THREE from 'three';
import sceneData from './data/scene.json';
import { createWatercolorTextures } from './rendering/watercolorTextures.js';
import { createWatercolorUniforms } from './rendering/watercolorMaterial.js';
import { createWatercolorComposer } from './rendering/watercolorComposer.js';
import { createLightShafts } from './rendering/lightShafts.js';
import { loadOfficialHbcChurch } from './world/churchLoader.js';
import { createSeasonSystem } from './systems/seasonSystem.js';
import { CURATED_ROOMS, createNavigationSystem } from './systems/navigationSystem.js';
import { createAudioSystem } from './systems/audioSystem.js';
import { createHud } from './ui/hud.js';

const appStage = document.querySelector('#app-stage');
const canvas = document.querySelector('#webgl-canvas');
const hudRoot = document.querySelector('#hud-root');

// Gentle watercolor loading overlay while Draco decodes the 2.3 MB official church model
const loaderEl = document.createElement('div');
loaderEl.className = 'loading-overlay';
loaderEl.innerHTML = `
  <div class="loading-title">新竹浸信會 HBC</div>
  <div class="loading-sub" id="loading-status">正在載入 3D 淡水彩模型⋯</div>
`;
document.body.appendChild(loaderEl);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
function detectDefaultQuality(glRenderer) {
  const isMobileLike = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) <= 820;
  if (!isMobileLike) return 'high';
  const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
  const lowCpu = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  let gpuRenderer = '';
  try {
    const gl = glRenderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) gpuRenderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
  } catch {
    gpuRenderer = '';
  }
  const olderGpu = /Adreno \(TM\) [345]|Adreno \(TM\) 61|Mali-G5|Mali-G7[12]|Mali-T|PowerVR|Apple A(?:9|10|11|12)\b/i.test(gpuRenderer);
  return (lowMem || lowCpu || olderGpu) ? 'lite' : 'high';
}

const initialQuality = detectDefaultQuality(renderer);
let currentQuality = initialQuality;
let userPinnedQuality = false;
let simulatedLandscape = false;
let nativeLandscapeLocked = false;

renderer.setPixelRatio(initialQuality === 'lite' ? 1.0 : Math.min(window.devicePixelRatio || 1, 2.0));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = initialQuality === 'high';
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.25, 230);

async function init() {
  const textures = createWatercolorTextures();
  const sharedUniforms = createWatercolorUniforms(textures.pigmentWash);

  const statusEl = loaderEl.querySelector('#loading-status');
  const church = await loadOfficialHbcChurch(sceneData, textures, sharedUniforms, (p) => {
    if (statusEl) {
      statusEl.textContent = `正在載入 3D 淡水彩模型⋯ ${Math.round(p * 100)}%`;
    }
  });
  scene.add(church.root);

  const lightShafts = createLightShafts();
  scene.add(lightShafts.group);

  const wcComposer = createWatercolorComposer(renderer, scene, camera, textures.paperGrain);
  wcComposer.setQualityMode(currentQuality);
  const seasonSys = createSeasonSystem(
    scene,
    sharedUniforms,
    church,
    lightShafts,
    (nf) => wcComposer.setNightFactor(nf)
  );
  seasonSys.setQualityMode(currentQuality);

  let hud = null;
  const bgm = createAudioSystem((playing) => {
    if (hud) hud.setBgmPlayingUI(playing);
  });
  const nav = createNavigationSystem(
    camera,
    canvas,
    church,
    sceneData,
    (room) => { if (hud) hud.setActiveRoom(room); },
    (mode) => { if (hud) hud.setActiveMode(mode); },
    () => { if (hud) hud.openAboutCard(); }
  );
  scene.add(nav.walkRing);

  function syncStageSize() {
    const w = simulatedLandscape ? window.innerHeight : window.innerWidth;
    const h = simulatedLandscape ? window.innerWidth : window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    nav.refreshFov();
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    wcComposer.setSize(w, h);
  }

  function applyQualityMode(mode, { fromAuto = false } = {}) {
    currentQuality = mode === 'lite' ? 'lite' : 'high';
    const isLite = currentQuality === 'lite';
    renderer.setPixelRatio(isLite ? 1.0 : Math.min(window.devicePixelRatio || 1, 2.0));
    renderer.shadowMap.enabled = !isLite;
    wcComposer.setQualityMode(currentQuality);
    seasonSys.setQualityMode(currentQuality);
    syncStageSize();
    if (hud) {
      hud.setQualityUI(currentQuality);
      if (fromAuto) {
        hud.showToast('偵測到裝置較吃力，已自動切換為「輕量順暢模式」', 4200);
      }
    }
    return currentQuality;
  }

  function setSimulatedLandscape(enabled) {
    simulatedLandscape = Boolean(enabled);
    appStage.classList.toggle('simulated-landscape', simulatedLandscape);
    nav.setSimulatedLandscape(simulatedLandscape);
    if (hud) hud.setOrientationUI(simulatedLandscape, simulatedLandscape);
    syncStageSize();
  }

  async function toggleOrientation() {
    if (simulatedLandscape) {
      setSimulatedLandscape(false);
      return { landscape: false, simulated: false };
    }
    if (nativeLandscapeLocked) {
      try {
        if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
        if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
      } catch {
        // Ignore unlock errors
      }
      nativeLandscapeLocked = false;
      if (hud) hud.setOrientationUI(false, false);
      syncStageSize();
      return { landscape: false, simulated: false };
    }

    const isAndroid = /Android/i.test(navigator.userAgent);

    if (isAndroid && document.documentElement.requestFullscreen && screen.orientation && screen.orientation.lock) {
      try {
        const tryNativeLock = async () => {
          await document.documentElement.requestFullscreen();
          await screen.orientation.lock('landscape');
        };
        await Promise.race([
          tryNativeLock(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 550))
        ]);
        nativeLandscapeLocked = true;
        if (hud) hud.setOrientationUI(true, false);
        syncStageSize();
        return { landscape: true, simulated: false };
      } catch {
        try {
          if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
        } catch {
          // Ignore exit errors
        }
      }
    }

    setSimulatedLandscape(true);
    if (hud) hud.showToast('已切換橫向模式，再按一次「直式」可切回', 2800);
    return { landscape: true, simulated: true };
  }

  hud = createHud({
    root: hudRoot,
    rooms: CURATED_ROOMS,
    seasons: seasonSys.SEASONS,
    initialQuality: currentQuality,
    initialInvertLook: nav.isInvertLook(),
    onSelectSeason: (id) => seasonSys.setSeason(id),
    onChangeHour: (h) => seasonSys.setHour(h),
    onChangeOutline: (val) => wcComposer.setOutlineStrength(val),
    onSelectRoom: (id) => nav.goToRoom(id),
    onToggleMode: (m) => {
      if (m === 'tour') hud.closePopovers();
      nav.setMode(m);
    },
    onToggleCutaway: (enabled) => {
      church.setCutaway(enabled);
      nav.applyCutawayCamera(enabled);
    },
    onReplayTour: () => {
      hud.closePopovers();
      nav.setMode('tour');
      hud.setActiveMode('tour');
    },
    onToggleNight: () => seasonSys.toggleNight(),
    onJoystickMove: (x, y) => nav.setJoystick(x, y),
    onToggleBgm: () => bgm.toggle(),
    onStartTourFromWelcome: (playBgm) => {
      if (playBgm) bgm.startFromGesture();
      else bgm.setMuted(true);
      hud.closePopovers();
      nav.setMode('tour');
      hud.setActiveMode('tour');
    },
    onStartWalkFromWelcome: (playBgm) => {
      if (playBgm) bgm.startFromGesture();
      else bgm.setMuted(true);
      hud.setActiveMode('walk');
      nav.flyFromIntroToRoom('gate');
    },
    onToggleOrientation: () => {
      toggleOrientation();
    },
    onToggleQuality: () => {
      userPinnedQuality = true;
      const next = currentQuality === 'high' ? 'lite' : 'high';
      applyQualityMode(next);
    },
    onToggleInvertLook: () => {
      const next = !nav.isInvertLook();
      nav.setInvertLook(next);
      hud.setInvertLookUI(next);
    }
  });

  // Ensure initial aspect & portrait FOV match viewport
  syncStageSize();

  // Start each visit on a randomly chosen season & atmospheric time (morning / afternoon / dusk / night)
  const initialAtmos = seasonSys.randomizeSeasonAndTime();
  hud.syncAtmosphereUI(initialAtmos.season, initialAtmos.hour);

  window.__hbc = {
    goToRoom: (id) => nav.goToRoom(id, true),
    setMode: (m) => {
      nav.setMode(m);
      hud.setActiveMode(m);
    },
    setCutaway: (enabled) => {
      church.setCutaway(enabled);
      hud.setCutawayUI(enabled);
      nav.applyCutawayCamera(enabled);
    },
    setSeason: (id) => {
      const s = seasonSys.setSeason(id);
      if (s) hud.syncAtmosphereUI(s, seasonSys.getCurrentHour());
      return s ? s.id : null;
    },
    setHour: (h) => {
      seasonSys.setHour(h);
      hud.syncAtmosphereUI(seasonSys.getCurrentSeason(), seasonSys.getCurrentHour());
    },
    toggleNight: () => {
      const res = seasonSys.toggleNight();
      hud.syncAtmosphereUI(res.season, res.hour);
      return res;
    },
    randomize: () => {
      const res = seasonSys.randomizeSeasonAndTime();
      hud.syncAtmosphereUI(res.season, res.hour);
      return res;
    },
    setHudHidden: (hidden) => hud.setHudHidden(hidden),
    setQuality: (mode) => {
      userPinnedQuality = true;
      return applyQualityMode(mode);
    },
    setInvertLook: (v) => {
      const next = nav.setInvertLook(v);
      hud.setInvertLookUI(next);
      return next;
    },
    toggleOrientation: () => toggleOrientation(),
    openWelcome: () => hud.openWelcomeCard(),
    closeWelcome: () => hud.closeWelcomeCard(),
    setIntroAerial: () => nav.setIntroAerialView(),
    toggleBgm: () => bgm.toggle(),
    openAbout: () => hud.openAboutCard(),
    closeAbout: () => hud.closeAboutCard(),
    isAboutOpen: () => hud.isAboutOpen(),
    testTourEnd: () => nav.finishTourNearEnd(),
    seekTour: (idx) => nav.seekTourTo(idx),
    getState: () => ({
      mode: nav.getMode(),
      cutaway: church.isCutaway(),
      aboutOpen: hud.isAboutOpen(),
      welcomeOpen: hud.isWelcomeOpen(),
      quality: currentQuality,
      invertLook: nav.isInvertLook(),
      simulatedLandscape,
      hudHidden: hud.isHudHidden(),
      bgmPlaying: bgm.isPlaying(),
      isNight: seasonSys.isNightHour(),
      pose: nav.getPlayerPose(),
      season: seasonSys.getCurrentSeason().id,
      hour: seasonSys.getCurrentHour(),
      meshes: church.getMeshCount()
    })
  };

  const handleViewportChange = () => {
    if (simulatedLandscape && window.innerWidth > window.innerHeight) {
      setSimulatedLandscape(false);
      return;
    }
    syncStageSize();
  };
  window.addEventListener('resize', handleViewportChange);
  window.addEventListener('orientationchange', () => {
    setTimeout(handleViewportChange, 120);
  });

  const noOutlineSkipList = [
    seasonSys.particleGroup,
    lightShafts.group,
    nav.walkRing,
    ...church.thinNoOutlineMeshes
  ];

  // Hide loading overlay gracefully after first frame renders
  const clock = new THREE.Clock();
  let elapsed = 0;
  let firstFrame = true;
  let fpsSampleTime = 0;
  let fpsSampleFrames = 0;

  function animate() {
    requestAnimationFrame(animate);
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    elapsed += dt;

    nav.update(dt);
    seasonSys.update(dt, elapsed);
    hud.drawMinimap(nav.getPlayerPose());

    wcComposer.render(noOutlineSkipList);

    if (firstFrame) {
      firstFrame = false;
      loaderEl.classList.add('hidden');
      setTimeout(() => loaderEl.remove(), 500);
    } else if (currentQuality === 'high' && !userPinnedQuality && !hud.isWelcomeOpen()) {
      // Lightweight rolling FPS watchdog for older phones
      fpsSampleTime += Math.min(rawDt, 0.25);
      fpsSampleFrames += 1;
      if (fpsSampleTime >= 3.5) {
        const avgFps = fpsSampleFrames / fpsSampleTime;
        if (avgFps < 19) {
          applyQualityMode('lite', { fromAuto: true });
        }
        fpsSampleTime = 0;
        fpsSampleFrames = 0;
      }
    }
  }

  animate();
}

init().catch((err) => {
  console.error('Failed to load HBC 3D model:', err);
  const statusEl = loaderEl.querySelector('#loading-status');
  if (statusEl) {
    statusEl.textContent = `載入失敗：${err.message || err}`;
  }
});
