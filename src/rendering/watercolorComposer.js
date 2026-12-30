import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const WatercolorPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    tNormal: { value: null },
    tDepth: { value: null },
    tPaper: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uCameraNear: { value: 0.15 },
    uCameraFar: { value: 260 },
    uInkColor: { value: new THREE.Color('#473c32') },
    uPaperColor: { value: new THREE.Color('#fbf6eb') },
    uOutlineStrength: { value: 0.52 },
    uPaperStrength: { value: 0.065 },
    uBleedStrength: { value: 0.85 },
    uSaturation: { value: 0.90 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    #include <packing>
    uniform sampler2D tDiffuse;
    uniform sampler2D tNormal;
    uniform sampler2D tDepth;
    uniform sampler2D tPaper;
    uniform vec2 uResolution;
    uniform float uCameraNear;
    uniform float uCameraFar;
    uniform vec3 uInkColor;
    uniform vec3 uPaperColor;
    uniform float uOutlineStrength;
    uniform float uPaperStrength;
    uniform float uBleedStrength;
    uniform float uSaturation;
    varying vec2 vUv;

    float readLinearDepth(vec2 coord) {
      float fragCoordZ = texture2D(tDepth, coord).x;
      float viewZ = perspectiveDepthToViewZ(fragCoordZ, uCameraNear, uCameraFar);
      return -viewZ;
    }

    void main() {
      vec2 texel = 1.0 / uResolution;

      // Sample cold-press paper grain (tiled cleanly across viewport)
      vec2 paperUv = vUv * (uResolution / 520.0);
      vec3 paper = texture2D(tPaper, paperUv).rgb;

      // Symmetric micro-soften preserving 4x MSAA without any screen-locked UV distortion!
      vec3 colC = texture2D(tDiffuse, vUv).rgb;
      vec3 colL = texture2D(tDiffuse, clamp(vUv - vec2(texel.x * 0.45, 0.0), 0.001, 0.999)).rgb;
      vec3 colR = texture2D(tDiffuse, clamp(vUv + vec2(texel.x * 0.45, 0.0), 0.001, 0.999)).rgb;
      vec3 colD = texture2D(tDiffuse, clamp(vUv - vec2(0.0, texel.y * 0.45), 0.001, 0.999)).rgb;
      vec3 colU = texture2D(tDiffuse, clamp(vUv + vec2(0.0, texel.y * 0.45), 0.001, 0.999)).rgb;
      vec3 color = mix(colC, (colL + colR + colD + colU) * 0.25, 0.10 * uBleedStrength);

      // Gentle pastel watercolor desaturation + airy lightness lift
      float luma = dot(color, vec3(0.299, 0.587, 0.114));
      color = mix(vec3(luma), color, uSaturation);
      color = mix(color, color * 0.96 + uPaperColor * 0.09, 0.42);

      // Sobel architectural sketch edge detection (depth + view-space normal), bilinear-stepped to prevent seam chatter
      vec2 edgeUv = vUv;
      vec2 stepUv = texel * 0.75;
      float dC = readLinearDepth(edgeUv);
      float dL = readLinearDepth(edgeUv - vec2(stepUv.x, 0.0));
      float dR = readLinearDepth(edgeUv + vec2(stepUv.x, 0.0));
      float dU = readLinearDepth(edgeUv + vec2(0.0, stepUv.y));
      float dD = readLinearDepth(edgeUv - vec2(0.0, stepUv.y));

      float depthDiff = (abs(dL - dC) + abs(dR - dC) + abs(dU - dC) + abs(dD - dC)) / max(dC * 0.68, 2.5);
      float depthEdge = smoothstep(0.18, 0.48, depthDiff);

      vec3 nC = texture2D(tNormal, edgeUv).rgb * 2.0 - 1.0;
      vec3 nL = texture2D(tNormal, edgeUv - vec2(stepUv.x, 0.0)).rgb * 2.0 - 1.0;
      vec3 nR = texture2D(tNormal, edgeUv + vec2(stepUv.x, 0.0)).rgb * 2.0 - 1.0;
      vec3 nU = texture2D(tNormal, edgeUv + vec2(0.0, stepUv.y)).rgb * 2.0 - 1.0;
      vec3 nD = texture2D(tNormal, edgeUv - vec2(0.0, stepUv.y)).rgb * 2.0 - 1.0;

      float normDiff = length(nL - nC) + length(nR - nC) + length(nU - nC) + length(nD - nC);
      float normEdge = smoothstep(0.95, 1.85, normDiff);

      // Fade ink lines gently in the far sky/city backdrop so distant silhouettes stay misty
      float distFade = 1.0 - smoothstep(26.0, 78.0, dC);
      float isSky = step(dC, uCameraFar * 0.92);
      float inkMask = clamp(max(depthEdge, normEdge * 0.56), 0.0, 1.0) * distFade * isSky;
      inkMask *= (0.76 + 0.36 * paper.r); // slightly broken pencil/ink tooth

      // Darken-only ink blend so outlines never lighten dark charcoal fence bars
      vec3 inked = min(color, mix(color, uInkColor, 0.88));
      color = mix(color, inked, inkMask * uOutlineStrength);

      // Cold-press watercolor paper fiber texture composite
      vec3 paperMod = mix(vec3(1.0), paper * 1.12, uPaperStrength);
      color *= paperMod;

      // Soft warm watercolor parchment vignette around viewport edges
      vec2 centered = (vUv - 0.5) * vec2(1.08, 1.04);
      float vig = smoothstep(0.46, 0.98, length(centered));
      color = mix(color, uPaperColor * 0.96, vig * 0.24);

      gl_FragColor = vec4(color, 1.0);
    }
  `
};

export function createWatercolorComposer(renderer, scene, camera, paperTexture) {
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const pixelRatio = Math.min(renderer.getPixelRatio(), 2.0);
  const rw = Math.max(1, Math.floor(size.x * pixelRatio));
  const rh = Math.max(1, Math.floor(size.y * pixelRatio));

  // Separate normal + depth target for crisp architectural sketch lines
  const normalTarget = new THREE.WebGLRenderTarget(rw, rh, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.HalfFloatType
  });
  normalTarget.depthTexture = new THREE.DepthTexture(rw, rh);
  normalTarget.depthTexture.type = THREE.UnsignedIntType;

  // Per-tier MeshNormalMaterial cache so normal pre-pass keeps exact same polygonOffset as color pass!
  const normalMatCache = new Map();
  function getNormalMat(tier = 0) {
    if (!normalMatCache.has(tier)) {
      normalMatCache.set(
        tier,
        new THREE.MeshNormalMaterial({
          side: THREE.DoubleSide,
          polygonOffset: tier !== 0,
          polygonOffsetFactor: tier,
          polygonOffsetUnits: tier * 2
        })
      );
    }
    return normalMatCache.get(tier);
  }

  const dayPaper = new THREE.Color('#fbf6eb');
  const nightPaper = new THREE.Color('#1c2638');
  const dayInk = new THREE.Color('#473c32');
  const nightInk = new THREE.Color('#0f1520');

  // 4x hardware MSAA color target so thin fence bars & architectural edges stay razor-smooth
  const colorTarget = new THREE.WebGLRenderTarget(rw, rh, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.HalfFloatType,
    samples: 4
  });
  const composer = new EffectComposer(renderer, colorTarget);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(size.x, size.y);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const wcPass = new ShaderPass(WatercolorPostShader);
  wcPass.uniforms.tNormal.value = normalTarget.texture;
  wcPass.uniforms.tDepth.value = normalTarget.depthTexture;
  wcPass.uniforms.tPaper.value = paperTexture;
  wcPass.uniforms.uResolution.value.set(rw, rh);
  wcPass.uniforms.uCameraNear.value = camera.near;
  wcPass.uniforms.uCameraFar.value = camera.far;
  composer.addPass(wcPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  let qualityMode = 'high';

  function setSize(w, h) {
    const pr = Math.min(renderer.getPixelRatio(), 2.0);
    const nw = Math.max(1, Math.floor(w * pr));
    const nh = Math.max(1, Math.floor(h * pr));
    normalTarget.setSize(nw, nh);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    wcPass.uniforms.uResolution.value.set(nw, nh);
  }

  function render(skipObjects = []) {
    if (qualityMode === 'lite') {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }

    // 1. Render normal + depth buffer with translucent particles/sunbeams/glass hidden & per-tier polygonOffset!
    const prevVisibility = skipObjects.map((o) => o.visible);
    skipObjects.forEach((o) => { o.visible = false; });

    const savedMeshes = [];
    const savedTransparent = [];
    scene.traverse((obj) => {
      if (!obj.isMesh || !obj.visible) return;
      if (obj.material?.transparent) {
        savedTransparent.push(obj);
        obj.visible = false;
        return;
      }
      savedMeshes.push([obj, obj.material]);
      obj.material = getNormalMat(obj.userData?.depthTier || 0);
    });

    const prevBg = scene.background;
    const prevFog = scene.fog;
    scene.background = new THREE.Color(0x8080ff);
    scene.fog = null;

    renderer.setRenderTarget(normalTarget);
    renderer.clear();
    renderer.render(scene, camera);

    savedMeshes.forEach(([obj, mat]) => { obj.material = mat; });
    savedTransparent.forEach((obj) => { obj.visible = true; });
    scene.background = prevBg;
    scene.fog = prevFog;
    renderer.setRenderTarget(null);

    skipObjects.forEach((o, i) => { o.visible = prevVisibility[i]; });

    // 2. Main watercolor render + post-process ink/paper pass
    wcPass.uniforms.uCameraNear.value = camera.near;
    wcPass.uniforms.uCameraFar.value = camera.far;
    composer.render();
  }

  function setQualityMode(mode) {
    qualityMode = mode === 'lite' ? 'lite' : 'high';
    return qualityMode;
  }

  return {
    composer,
    wcPass,
    setSize,
    render,
    setQualityMode,
    getQualityMode: () => qualityMode,
    setOutlineStrength(val) {
      wcPass.uniforms.uOutlineStrength.value = val;
    },
    setPaperStrength(val) {
      wcPass.uniforms.uPaperStrength.value = val;
    },
    setNightFactor(nf) {
      wcPass.uniforms.uPaperColor.value.copy(dayPaper).lerp(nightPaper, nf);
      wcPass.uniforms.uInkColor.value.copy(dayInk).lerp(nightInk, nf);
    }
  };
}
