// Ghafwa night: a golden 3D crescent (the app icon) over desert dunes.
// In the hero it floats large beside the title; as you scroll it rises into the sky,
// stars twinkle, mist drifts, and near the end the horizon warms into Fajr.
import * as THREE from "three";
import { EffectComposer } from "./jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "./jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "./jsm/environments/RoomEnvironment.js";

const canvas = document.getElementById("sky");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function supportsGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch (e) { return false; }
}
if (canvas && supportsGL()) {
  try { start(); } catch (e) { console.warn("scene disabled", e); }
}

function start() {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = small ? 0.8 : 1.05;

  const NIGHT = new THREE.Color("#140B2E"), DAWN = new THREE.Color("#3b2a6e");
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(NIGHT.clone(), 30, 150);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 700);
  scene.add(camera);

  /* ---------- sky dome ---------- */
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uDawn: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec3 vP; uniform float uDawn;
      void main(){
        float h = vP.y;
        vec3 top = mix(vec3(.035,.02,.10), vec3(.16,.11,.34), uDawn);
        vec3 mid = mix(vec3(.09,.05,.21), vec3(.36,.24,.55), uDawn);
        vec3 hor = mix(vec3(.19,.11,.38), vec3(1.,.74,.50), uDawn);
        vec3 c = mix(hor, mid, smoothstep(-.02,.2,h));
        c = mix(c, top, smoothstep(.2,.75,h));
        float sun = pow(max(dot(vP, normalize(vec3(0.,.03,-1.))),0.), 14.);
        c += vec3(1.,.8,.5) * sun * uDawn * 1.2;
        gl_FragColor = vec4(pow(c, vec3(2.2)),1.);
      }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), domeMat));

  /* ---------- stars ---------- */
  const STARS = small ? 1600 : 3000;
  const sPos = new Float32Array(STARS * 3), sSize = new Float32Array(STARS), sSeed = new Float32Array(STARS);
  for (let i = 0; i < STARS; i++) {
    const r = 260 + Math.random() * 150, th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.96);
    sPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sPos[i * 3 + 1] = r * Math.cos(ph) - 12;
    sPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    sSize[i] = Math.random() < 0.05 ? 3.4 + Math.random() * 2.4 : 1 + Math.random() * 1.6;
    sSeed[i] = Math.random() * 100;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute("aSize", new THREE.BufferAttribute(sSize, 1));
  starGeo.setAttribute("aSeed", new THREE.BufferAttribute(sSeed, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uFade: { value: 1 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: `
      attribute float aSize; attribute float aSeed; uniform float uTime; uniform float uPR; varying float vA; varying float vG;
      void main(){
        vec4 mv = modelViewMatrix*vec4(position,1.);
        float tw = .5 + .5*sin(uTime*(.5+fract(aSeed)*1.9) + aSeed*6.28);
        vA = tw; vG = step(3.,aSize);
        gl_PointSize = aSize * uPR * (.75 + tw*.5);
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float vA; varying float vG; uniform float uFade;
      void main(){
        float d = length(gl_PointCoord-.5);
        float a = smoothstep(.5,0.,d);
        vec3 col = mix(vec3(.9,.88,1.), vec3(1.,.9,.6), vG);
        gl_FragColor = vec4(col*(1.+vG*1.5), a*vA*uFade);
      }`
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* ---------- golden crescent ---------- */
  function crescentShape() {
    // outer circle A (r=1 at origin) minus circle B (offset to the right)
    const bx = 0.42, by = 0.16, br = 0.84, N = 160, pts = [];
    const inB = (x, y) => (x - bx) ** 2 + (y - by) ** 2 < br * br;
    const inA = (x, y) => x * x + y * y < 1;
    const arcA = [], arcB = [];
    for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2; const x = Math.cos(t), y = Math.sin(t); if (!inB(x, y)) arcA.push([t, x, y]); }
    for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2; const x = bx + br * Math.cos(t), y = by + br * Math.sin(t); if (inA(x, y)) arcB.push([t, x, y]); }
    arcA.sort((a, b) => a[0] - b[0]);
    arcB.sort((a, b) => b[0] - a[0]);
    arcA.forEach(p => pts.push(new THREE.Vector2(p[1], p[2])));
    arcB.forEach(p => pts.push(new THREE.Vector2(p[1], p[2])));
    return new THREE.Shape(pts);
  }
  const crescentGeo = new THREE.ExtrudeGeometry(crescentShape(), {
    depth: 0.22, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.06, bevelSegments: 10, curveSegments: 64
  });
  crescentGeo.center();
  const gold = new THREE.MeshPhysicalMaterial({
    color: "#E9BE5C", metalness: 1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15,
    envMap: envTex, envMapIntensity: small ? 0.8 : 1.25, emissive: new THREE.Color("#a7823a"), emissiveIntensity: small ? 0 : 0.12
  });
  const crescent = new THREE.Mesh(crescentGeo, gold);
  crescent.rotation.z = 0.35;
  const crescentRig = new THREE.Group(); // camera-relative rig
  const spinner = new THREE.Group();
  spinner.add(crescent);
  crescentRig.add(spinner);
  // halo behind it
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("243,217,139", "141,114,225"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.set(6.5, 6.5, 1); halo.position.z = -0.6;
  crescentRig.add(halo);
  camera.add(crescentRig);

  function glowTexture(rgbA, rgbB) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, `rgba(${rgbA},.45)`); grd.addColorStop(.3, `rgba(${rgbA},.14)`); grd.addColorStop(.62, `rgba(${rgbB},.07)`); grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // lights for the crescent (camera space) and dunes (world)
  const key = new THREE.DirectionalLight("#fff1cf", small ? 1.4 : 2.4); key.position.set(-3, 4, 5); camera.add(key); key.target = crescent;
  const rim = new THREE.PointLight("#8D72E1", small ? 8 : 40, 30); rim.position.set(3, -1, -3); camera.add(rim);
  const moonLight = new THREE.DirectionalLight("#bfaeff", 0.9); moonLight.position.set(-20, 30, -60); scene.add(moonLight);
  const hemi = new THREE.HemisphereLight("#6B4FBB", "#0b0620", 0.6); scene.add(hemi);

  /* ---------- dunes ---------- */
  const SEG = small ? 150 : 230;
  const duneGeo = new THREE.PlaneGeometry(460, 280, SEG, Math.round(SEG * 0.6));
  duneGeo.rotateX(-Math.PI / 2);
  const pos = duneGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let h = Math.pow(Math.abs(Math.sin(x * 0.035 + z * 0.012 + Math.sin(z * 0.02) * 1.5)), 1.6) * 6.5;
    h += Math.sin(x * 0.011 - z * 0.03) * 3.2 + Math.sin(x * 0.09 + z * 0.05) * 0.5 + Math.sin(x * 0.3 + z * 0.2) * 0.08;
    const far = THREE.MathUtils.smoothstep(-z, 20, 120);
    pos.setY(i, h * (0.6 + far * 1.6) - 6);
  }
  duneGeo.computeVertexNormals();
  const duneMat = new THREE.MeshStandardMaterial({ color: "#2a1b5a", roughness: 0.95, metalness: 0, emissive: "#100827", emissiveIntensity: 0.7 });
  const dunes = new THREE.Mesh(duneGeo, duneMat);
  dunes.position.z = -60;
  scene.add(dunes);

  /* ---------- mist ---------- */
  function mistTexture() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * 512, y = 90 + Math.random() * 90, r = 40 + Math.random() * 90;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, "rgba(150,125,230,.06)"); grd.addColorStop(1, "rgba(150,125,230,0)");
      g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    }
    g.globalCompositeOperation = "destination-in";
    const fade = g.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(.35, "rgba(0,0,0,1)"); fade.addColorStop(.65, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fade; g.fillRect(0, 0, 512, 256);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
  }
  const mistTex = mistTexture(), mists = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 34),
      new THREE.MeshBasicMaterial({ map: mistTex.clone(), transparent: true, opacity: 0.35 - i * 0.06, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.material.map.needsUpdate = true; m.material.map.wrapS = THREE.RepeatWrapping;
    m.position.set(0, -1 + i * 1.6, -25 - i * 22);
    m.userData.speed = 0.004 + i * 0.002;
    scene.add(m); mists.push(m);
  }

  /* ---------- fireflies ---------- */
  const FF = small ? 90 : 170;
  const fPos = new Float32Array(FF * 3), fSeed = new Float32Array(FF);
  for (let i = 0; i < FF; i++) {
    fPos[i * 3] = (Math.random() - 0.5) * 120; fPos[i * 3 + 1] = Math.random() * 18 - 3; fPos[i * 3 + 2] = -Math.random() * 110 + 10;
    fSeed[i] = Math.random() * 100;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
  ffGeo.setAttribute("aSeed", new THREE.BufferAttribute(fSeed, 1));
  const ffMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uBoost: { value: 0 } },
    vertexShader: `
      attribute float aSeed; uniform float uTime; uniform float uPR; uniform float uBoost; varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime*.25 + aSeed)*2.5;
        p.y += sin(uTime*.4 + aSeed*2.)*1.4 + uBoost*sin(uTime*1.3+aSeed)*1.2;
        p.z += cos(uTime*.2 + aSeed)*2.;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        vA = .35 + .65*abs(sin(uTime*.9 + aSeed*3.));
        gl_PointSize = (80./-mv.z) * uPR * (1. + uBoost*.6);
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float vA;
      void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); a*=a;
        gl_FragColor = vec4(vec3(1.,.85,.5)*1.6, a*vA); }`
  });
  scene.add(new THREE.Points(ffGeo, ffMat));

  /* ---------- shooting star ---------- */
  const shootMat = new THREE.LineBasicMaterial({ color: "#fff6d8", transparent: true, opacity: 0, fog: false });
  const shoot = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(7, -2.4, 0)]), shootMat);
  scene.add(shoot);
  let shootT = -1, nextShoot = 3;

  /* ---------- post: bloom ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.28 : 0.65, small ? 0.15 : 0.5, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- state ---------- */
  let mx = 0, my = 0, tmx = 0, tmy = 0, scrollP = 0, sp = 0, heroK = 0, hk = 0, soundBoost = 0, activeSounds = 0, portrait = false;
  addEventListener("pointermove", (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; }, { passive: true });
  const readScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    scrollP = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    heroK = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.9)));
  };
  addEventListener("scroll", readScroll, { passive: true }); readScroll();
  document.addEventListener("ghafwa:sound", (e) => { activeSounds += e.detail.on ? 1 : -1; });

  const dawnEl = document.querySelector(".dawn");
  const dawnAmount = () => {
    if (!dawnEl) return 0;
    const r = dawnEl.getBoundingClientRect();
    return THREE.MathUtils.clamp(1 - (r.top + r.height * 0.35) / innerHeight, 0, 1);
  };

  // crescent placement in camera space: hero (big, beside title) -> sky (small, high)
  const HERO = new THREE.Vector3(), SKY = new THREE.Vector3(), tmp = new THREE.Vector3();
  function resize() {
    const w = innerWidth, h = innerHeight;
    portrait = w < h * 0.9;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = portrait ? 62 : 50;
    camera.updateProjectionMatrix();
    // place hero crescent: left third on desktop (RTL text is on the right), upper middle on phones
    const dist = 10, vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist, vw = vh * camera.aspect;
    if (portrait) HERO.set(0, vh * 0.24, -dist); else HERO.set(-vw * 0.24, vh * 0.02, -dist);
    // far away (x2.6) so it reads as the moon in the sky; keep it in the top-left corner, clear of text
    const far = dist * 2.6, fh = vh * 2.6, fw = fh * camera.aspect;
    SKY.set(-fw * (portrait ? 0.36 : 0.40), fh * (portrait ? 0.38 : 0.36), -far);
  }
  addEventListener("resize", resize); resize();

  const clock = new THREE.Clock();
  let dawnS = 0, visible = true, intro = 0;
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; if (visible) clock.getDelta(); });
  const ease = (x) => 1 - Math.pow(1 - x, 3);

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, motion = reduce ? 0 : 1;
    intro = reduce ? 1 : Math.min(1, intro + dt / 2.2);

    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    sp += (scrollP - sp) * 0.07; hk += (heroK - hk) * 0.08;
    dawnS += (dawnAmount() - dawnS) * 0.05;
    soundBoost += ((activeSounds > 0 ? 1 : 0) - soundBoost) * 0.03;

    camera.position.set(mx * 3 * motion, 7 - sp * 3.5 - my * 1.2 * motion, 34 - sp * 34);
    camera.lookAt(mx * 1.5 * motion, 6 + sp * 3 - dawnS * 4, -60);

    // crescent: intro rise -> hero -> sky -> sets at dawn
    const k = ease(hk);
    tmp.copy(HERO).lerp(SKY, k);
    tmp.y += (1 - ease(intro)) * -2.5 - dawnS * dawnS * 24;
    tmp.y += Math.sin(t * 0.8) * 0.12 * motion * (1 - k * 0.6);
    crescentRig.position.copy(tmp);
    const s = (0.5 + ease(intro) * 0.5) * (portrait ? 1.0 : 1.85) * (1 - k * 0.2);
    crescentRig.scale.setScalar(s);
    spinner.rotation.y = (Math.sin(t * 0.35) * 0.45 + mx * 0.9) * motion + hk * Math.PI * 0.6;
    spinner.rotation.x = (my * 0.5 + Math.sin(t * 0.27) * 0.08) * motion;
    halo.material.opacity = (0.7 + 0.3 * Math.sin(t * 0.9)) * (1 - dawnS * 0.8) * intro * (portrait ? 0.6 : 1);
    crescentRig.visible = dawnS < 0.97;

    starMat.uniforms.uTime.value = t * motion;
    starMat.uniforms.uFade.value = (1 - dawnS * 0.85) * (0.3 + intro * 0.7);
    stars.rotation.y = t * 0.004 * motion + sp * 0.3;
    domeMat.uniforms.uDawn.value = dawnS;
    scene.fog.color.copy(NIGHT).lerp(DAWN, dawnS);
    duneMat.color.set("#2a1b5a").lerp(new THREE.Color("#5a3f8a"), dawnS * 0.8);
    hemi.intensity = 0.6 + dawnS * 0.9;
    mists.forEach((m) => { m.material.map.offset.x += m.userData.speed * dt * motion * 4; });

    ffMat.uniforms.uTime.value = t * motion;
    ffMat.uniforms.uBoost.value = soundBoost;
    bloom.strength = (small ? 0.28 : 0.65) * (1 - dawnS * 0.35);

    if (!reduce) {
      if (shootT < 0 && t > nextShoot) { shootT = 0; shoot.position.set(-50 + Math.random() * 80, 50 + Math.random() * 25, -110); }
      if (shootT >= 0) {
        shootT += dt; shoot.position.x += dt * 70; shoot.position.y -= dt * 24;
        shootMat.opacity = Math.sin(Math.min(1, shootT / 0.9) * Math.PI) * (1 - dawnS);
        if (shootT > 0.9) { shootT = -1; nextShoot = t + 5 + Math.random() * 9; shootMat.opacity = 0; }
      }
    }
    composer.render();
  }
  frame();
  document.documentElement.classList.add("gl-on");
}
