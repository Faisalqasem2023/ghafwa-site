// Ghafwa night sky: 3D moon over desert dunes, twinkling stars and drifting fireflies.
// Scroll moves the camera through the night; near the end the horizon warms into Fajr.
import * as THREE from "./three.module.min.js";

const canvas = document.getElementById("sky");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function supportsGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch (e) { return false; }
}

if (canvas && supportsGL()) start();

function start() {
  const small = window.innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const NIGHT = new THREE.Color("#140B2E");
  const DAWN = new THREE.Color("#3b2a6e");
  const scene = new THREE.Scene();
  scene.background = NIGHT.clone();
  scene.fog = new THREE.Fog(NIGHT.clone(), 30, 140);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);

  /* ---------- sky dome gradient (with dawn glow at horizon) ---------- */
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uDawn: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec3 vP; uniform float uDawn;
      void main(){
        float h = vP.y;
        vec3 top = mix(vec3(.06,.03,.15), vec3(.16,.11,.34), uDawn);
        vec3 mid = mix(vec3(.12,.07,.27), vec3(.36,.24,.55), uDawn);
        vec3 hor = mix(vec3(.20,.12,.40), vec3(.98,.78,.55), uDawn);
        vec3 c = mix(hor, mid, smoothstep(-.02,.18,h));
        c = mix(c, top, smoothstep(.18,.7,h));
        // warm sun glow toward -z at dawn
        float sun = pow(max(dot(normalize(vP), normalize(vec3(0.,.02,-1.))),0.), 18.);
        c += vec3(1.,.82,.5) * sun * uDawn * .9;
        gl_FragColor = vec4(c,1.);
      }`
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), domeMat);
  scene.add(dome);

  /* ---------- stars ---------- */
  const STARS = small ? 1400 : 2600;
  const sPos = new Float32Array(STARS * 3), sSize = new Float32Array(STARS), sSeed = new Float32Array(STARS);
  for (let i = 0; i < STARS; i++) {
    const r = 220 + Math.random() * 120, th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.95);
    sPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sPos[i * 3 + 1] = r * Math.cos(ph) - 10;
    sPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    sSize[i] = Math.random() < 0.06 ? 3.2 + Math.random() * 2 : 1 + Math.random() * 1.6;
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
        float tw = .55 + .45*sin(uTime*(.6+fract(aSeed)*1.8) + aSeed*6.28);
        vA = tw; vG = step(3.,aSize);
        gl_PointSize = aSize * uPR * (0.8 + tw*.4);
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float vA; varying float vG; uniform float uFade;
      void main(){
        vec2 p = gl_PointCoord-.5; float d = length(p);
        float a = smoothstep(.5,0.,d);
        vec3 col = mix(vec3(.88,.86,1.), vec3(.95,.85,.55), vG);
        gl_FragColor = vec4(col, a*vA*uFade);
      }`
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* ---------- moon ---------- */
  function moonTexture() {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#f6e7b8"; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * 512, y = Math.random() * 256, r = Math.random() < .1 ? 10 + Math.random() * 22 : 1.5 + Math.random() * 6;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, "rgba(150,120,70,.35)"); grd.addColorStop(.7, "rgba(170,140,90,.18)"); grd.addColorStop(1, "rgba(255,240,200,0)");
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 6; i++) { // maria
      const x = Math.random() * 512, y = 60 + Math.random() * 140, r = 30 + Math.random() * 50;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, "rgba(140,110,80,.28)"); grd.addColorStop(1, "rgba(140,110,80,0)");
      g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const moonGroup = new THREE.Group();
  const moonMap = moonTexture();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(7, 64, 48),
    new THREE.MeshStandardMaterial({ map: moonMap, bumpMap: moonMap, bumpScale: 0.25, roughness: 1, metalness: 0, emissive: new THREE.Color("#1c1436"), emissiveIntensity: .45, fog: false })
  );
  moonGroup.add(moon);
  // soft halo sprite
  function haloTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, "rgba(243,217,139,.55)"); grd.addColorStop(.25, "rgba(243,217,139,.18)"); grd.addColorStop(.6, "rgba(141,114,225,.08)"); grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.set(48, 48, 1);
  moonGroup.add(halo);
  moonGroup.position.set(-14, 26, -70);
  scene.add(moonGroup);

  // light that shapes the crescent (rotates with scroll => moon phase)
  const moonSun = new THREE.DirectionalLight("#fff3d6", 4.2);
  moonSun.target = moon;
  scene.add(moonSun);
  // separate moonlight for the dunes
  const moonLight = new THREE.DirectionalLight("#b9a8ff", .8);
  moonLight.position.set(-14, 26, -70);
  scene.add(moonLight);
  const hemi = new THREE.HemisphereLight("#6B4FBB", "#0b0620", .55);
  scene.add(hemi);

  /* ---------- dunes ---------- */
  const SEG = small ? 140 : 220;
  const duneGeo = new THREE.PlaneGeometry(420, 260, SEG, Math.round(SEG * .6));
  duneGeo.rotateX(-Math.PI / 2);
  const pos = duneGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let h = 0;
    h += Math.pow(Math.abs(Math.sin(x * .035 + z * .012 + Math.sin(z * .02) * 1.5)), 1.6) * 6.5;
    h += Math.sin(x * .011 - z * .03) * 3.2;
    h += Math.sin(x * .09 + z * .05) * .5;
    h += Math.sin(x * .3 + z * .2) * .08; // ripples
    const far = THREE.MathUtils.smoothstep(-z, 20, 120);
    pos.setY(i, h * (0.6 + far * 1.6) - 6);
  }
  duneGeo.computeVertexNormals();
  const duneMat = new THREE.MeshStandardMaterial({ color: "#2b1c5c", roughness: .92, metalness: 0, emissive: "#120a2a", emissiveIntensity: .6 });
  const dunes = new THREE.Mesh(duneGeo, duneMat);
  dunes.position.z = -60;
  scene.add(dunes);

  /* ---------- fireflies / dream dust ---------- */
  const FF = small ? 90 : 180;
  const fPos = new Float32Array(FF * 3), fSeed = new Float32Array(FF);
  for (let i = 0; i < FF; i++) {
    fPos[i * 3] = (Math.random() - .5) * 120;
    fPos[i * 3 + 1] = Math.random() * 18 - 3;
    fPos[i * 3 + 2] = -Math.random() * 110 + 10;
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
        vA = .4 + .6*abs(sin(uTime*.9 + aSeed*3.));
        gl_PointSize = (90./-mv.z) * uPR * (1. + uBoost*.6);
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying float vA;
      void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); a*=a;
        gl_FragColor = vec4(vec3(1.,.86,.55), a*vA*.9); }`
  });
  scene.add(new THREE.Points(ffGeo, ffMat));

  /* ---------- shooting star ---------- */
  const shootGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(6, -2, 0)]);
  const shootMat = new THREE.LineBasicMaterial({ color: "#fff6d8", transparent: true, opacity: 0, fog: false });
  const shoot = new THREE.Line(shootGeo, shootMat);
  scene.add(shoot);
  let shootT = -1, nextShoot = 4;

  /* ---------- interaction state ---------- */
  let mx = 0, my = 0, tmx = 0, tmy = 0, scrollP = 0, sp = 0, soundBoost = 0, activeSounds = 0;
  window.addEventListener("pointermove", (e) => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; }, { passive: true });
  const readScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    scrollP = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  };
  window.addEventListener("scroll", readScroll, { passive: true }); readScroll();
  document.addEventListener("ghafwa:sound", (e) => { activeSounds += e.detail.on ? 1 : -1; });

  // dawn is tied to the dawn section position for accuracy
  const dawnEl = document.querySelector(".dawn");
  function dawnAmount() {
    if (!dawnEl) return THREE.MathUtils.smoothstep(scrollP, .75, .92);
    const r = dawnEl.getBoundingClientRect();
    const k = 1 - (r.top + r.height * .35) / innerHeight; // 0 when section enters, 1 when mostly through
    return THREE.MathUtils.clamp(k, 0, 1);
  }

  let portrait = false;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 68 : 55;
    camera.updateProjectionMatrix();
    portrait = w < h;
    moonGroup.position.x = portrait ? -4 : -24;
  }
  window.addEventListener("resize", resize); resize();

  const clock = new THREE.Clock();
  let dawnS = 0, visible = true;
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; if (visible) clock.getDelta(); });

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), .05);
    const t = clock.elapsedTime;
    const motion = reduce ? 0 : 1;

    mx += (tmx - mx) * .04; my += (tmy - my) * .04;
    sp += (scrollP - sp) * .06;
    const dawn = dawnAmount(); dawnS += (dawn - dawnS) * .05;
    soundBoost += ((activeSounds > 0 ? 1 : 0) - soundBoost) * .03;

    // camera glides forward & lower across the night, slight sway with mouse
    camera.position.set(mx * 4 * motion, 7 - sp * 3.5 - my * 1.5 * motion, 34 - sp * 34);
    camera.lookAt(mx * 2 * motion, 6 + sp * 3 - dawnS * 4, -60);

    // moon phase: light sweeps from behind (thin crescent) to front (full) as you scroll
    const ang = THREE.MathUtils.lerp(-2.0, -0.35, Math.min(1, sp * 1.4));
    moonSun.position.copy(moonGroup.position).add(new THREE.Vector3(Math.sin(ang) * 40, 6, Math.cos(ang) * 40));
    moon.rotation.y = t * .03 * motion + sp * 1.2;
    moonGroup.position.y = (portrait ? 40 : 28) - sp * 8 - dawnS * dawnS * 80;
    moonGroup.visible = dawnS < .9;
    halo.material.opacity = 1 - dawnS * .7;

    // stars fade and sky warms at Fajr
    starMat.uniforms.uTime.value = t * motion;
    starMat.uniforms.uFade.value = 1 - dawnS * .85;
    stars.rotation.y = t * .004 * motion + sp * .3;
    domeMat.uniforms.uDawn.value = dawnS;
    scene.fog.color.copy(NIGHT).lerp(DAWN, dawnS);
    duneMat.color.set("#2b1c5c").lerp(new THREE.Color("#5a3f8a"), dawnS * .8);
    hemi.intensity = .55 + dawnS * .8;

    ffMat.uniforms.uTime.value = t * motion;
    ffMat.uniforms.uBoost.value = soundBoost;

    // occasional shooting star
    if (!reduce) {
      if (shootT < 0 && t > nextShoot) { shootT = 0; shoot.position.set(-40 + Math.random() * 80, 45 + Math.random() * 20, -90); }
      if (shootT >= 0) {
        shootT += dt; shoot.position.x += dt * 60; shoot.position.y -= dt * 20;
        shootMat.opacity = Math.sin(Math.min(1, shootT / .9) * Math.PI) * (1 - dawnS);
        if (shootT > .9) { shootT = -1; nextShoot = t + 5 + Math.random() * 9; shootMat.opacity = 0; }
      }
    }

    renderer.render(scene, camera);
  }
  frame();
  document.documentElement.classList.add("gl-on");
}
