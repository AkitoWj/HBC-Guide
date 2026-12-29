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
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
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
  const seasonSys = createSeasonSystem(
    scene,
    sharedUniforms,
    church,
    lightShafts,
    (nf) => wcComposer.setNightFactor(nf)
  );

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

  hud = createHud({
    root: hudRoot,
    rooms: CURATED_ROOMS,
    seasons: seasonSys.SEASONS,
    onSelectSeason: (id) => seasonSys.setSeason(id),
    onChangeHour: (h) => seasonSys.setHour(h),
    onChangeOutline: (val) => wcComposer.setOutlineStrength(val),
    onSelectRoom: (id) => nav.goToRoom(id),
    onToggleMode: (m) => nav.setMode(m),
    onToggleCutaway: (enabled) => {
      church.setCutaway(enabled);
      nav.applyCutawayCamera(enabled);
    },
    onReplayTour: () => {
      nav.setMode('tour');
      hud.setActiveMode('tour');
    },
    onToggleNight: () => seasonSys.toggleNight(),
    onJoystickMove: (x, y) => nav.setJoystick(x, y),
    onToggleBgm: () => bgm.toggle()
  });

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
    toggleBgm: () => bgm.toggle(),
    openAbout: () => hud.openAboutCard(),
    closeAbout: () => hud.closeAboutCard(),
    isAboutOpen: () => hud.isAboutOpen(),
    testTourEnd: () => nav.finishTourNearEnd(),
    getState: () => ({
      mode: nav.getMode(),
      cutaway: church.isCutaway(),
      aboutOpen: hud.isAboutOpen(),
      hudHidden: hud.isHudHidden(),
      bgmPlaying: bgm.isPlaying(),
      isNight: seasonSys.isNightHour(),
      pose: nav.getPlayerPose(),
      season: seasonSys.getCurrentSeason().id,
      hour: seasonSys.getCurrentHour(),
      meshes: church.getMeshCount()
    })
  };

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    wcComposer.setSize(w, h);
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

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    nav.update(dt);
    seasonSys.update(dt, elapsed);
    hud.drawMinimap(nav.getPlayerPose());

    wcComposer.render(noOutlineSkipList);

    if (firstFrame) {
      firstFrame = false;
      loaderEl.classList.add('hidden');
      setTimeout(() => loaderEl.remove(), 500);
      bgm.tryAutoStart();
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
